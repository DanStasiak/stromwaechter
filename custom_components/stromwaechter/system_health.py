"""Lines for Settings → System → Repairs → System information."""

from __future__ import annotations

from typing import Any

from homeassistant.components import system_health
from homeassistant.core import HomeAssistant, callback

from . import ai
from .const import DOMAIN, VERSION


@callback
def async_register(
    hass: HomeAssistant, register: system_health.SystemHealthRegistration
) -> None:
    """Register the lines."""
    register.async_register_info(_info)


async def _info(hass: HomeAssistant) -> dict[str, Any]:
    info: dict[str, Any] = {"version": VERSION, "ai_task": ai.available(hass)}
    if guard := hass.data.get(DOMAIN):
        info["history_since"] = guard.since or "-"
        info["warnings"] = len(guard.warnings()) if guard.ready else 0
    return info
