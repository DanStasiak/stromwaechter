"""Websocket commands used by the page."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import async_call_later

from . import ai
from .const import DOMAIN, PAGES, VERSION
from .guard import Guard, PowerError

GATHER = 0.5
Handler = Callable[[HomeAssistant, Guard, Any, dict[str, Any]], Awaitable[Any]]


def _command(kind: str, extra: dict[Any, Any] | None = None, *, write: bool = True):
    """Shared checks and error answers."""

    def decorate(func: Handler):
        @websocket_api.websocket_command(
            {vol.Required("type"): f"{DOMAIN}/{kind}", **(extra or {})}
        )
        @websocket_api.async_response
        async def wrapper(
            hass: HomeAssistant,
            connection: websocket_api.ActiveConnection,
            msg: dict[str, Any],
        ) -> None:
            guard: Guard | None = hass.data.get(DOMAIN)
            if guard is None:
                connection.send_error(msg["id"], "not_ready", "Not set up")
                return
            if not connection.user.is_admin and (write or guard.admin_only):
                connection.send_error(msg["id"], "unauthorized", "Not allowed")
                return
            try:
                result = await func(hass, guard, connection, msg)
            except PowerError as err:
                connection.send_error(msg["id"], err.code, str(err))
            except HomeAssistantError as err:
                connection.send_error(msg["id"], "device_error", str(err))
            else:
                connection.send_result(msg["id"], result)

        return wrapper

    return decorate


@_command("subscribe", write=False)
async def ws_subscribe(hass, guard, connection, msg):
    """Everything now, then every change. Quick changes are gathered."""
    waiting: dict[str, Any] = {"stop": None}
    pages = hass.data.setdefault(PAGES, [])

    @callback
    def send(_now: Any) -> None:
        waiting["stop"] = None
        # After a reload of the integration there is a new guardian.
        if (guard := hass.data.get(DOMAIN)) is None:
            return
        data = guard.snapshot()
        data.update(
            version=VERSION, can_write=connection.user.is_admin, ai=ai.available(hass)
        )
        connection.send_event(msg["id"], data)

    @callback
    def changed(_history: bool) -> None:
        if waiting["stop"] is None:
            waiting["stop"] = async_call_later(hass, GATHER, send)

    pages.append(changed)

    @callback
    def end() -> None:
        if changed in pages:
            pages.remove(changed)
        if waiting["stop"]:
            waiting["stop"]()
            waiting["stop"] = None

    connection.subscriptions[msg["id"]] = end
    waiting["stop"] = async_call_later(hass, 0, send)


@_command("save_settings", {vol.Required("data"): dict})
async def ws_save_settings(hass, guard, connection, msg):
    """Sensors, price and messages."""
    await guard.async_save_settings(msg["data"])


@_command(
    "known", {vol.Required("key"): str, vol.Optional("undo", default=False): bool}
)
async def ws_known(hass, guard, connection, msg):
    """You know about it."""
    guard.set_known(msg["key"], not msg["undo"])


@_command(
    "noted",
    {vol.Required("keys"): [str], vol.Optional("undo", default=False): bool},
)
async def ws_noted(hass, guard, connection, msg):
    """You have read what was found."""
    guard.set_noted(msg["keys"], not msg["undo"])


@_command("test_message", {vol.Required("targets"): [str]})
async def ws_test_message(hass, guard, connection, msg):
    """Try the messages before they are needed."""
    return {"failed": await guard.async_test(msg["targets"])}


@_command("night", write=False)
async def ws_night(hass, guard, connection, msg):
    """What draws power at night, and how much of it has a meter."""
    return {
        "meters": await guard.async_night(),
        "house": guard.night_of_house(),
        **await guard.async_phases(),
    }


@_command("days", {vol.Required("key"): str}, write=False)
async def ws_days(hass, guard, connection, msg):
    """The days around one finding."""
    return guard.days_of(msg["key"])


@_command("restore", {vol.Required("data"): dict})
async def ws_restore(hass, guard, connection, msg):
    """Settings and notes from a backup."""
    await guard.async_restore(msg["data"])


@_command(
    "ask_ai", {vol.Required("key"): str, vol.Optional("language"): vol.In(["en", "de"])}
)
async def ws_ask_ai(hass, guard, connection, msg):
    """What a warning means and what to do."""
    return await ai.async_ask(hass, guard, msg["key"], msg.get("language"))


@_command("export")
async def ws_export(hass, guard, connection, msg):
    """Settings and findings."""
    return guard.export()


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register all commands."""
    for command in (
        ws_subscribe,
        ws_save_settings,
        ws_known,
        ws_noted,
        ws_test_message,
        ws_night,
        ws_ask_ai,
        ws_export,
        ws_days,
        ws_restore,
    ):
        websocket_api.async_register_command(hass, command)
