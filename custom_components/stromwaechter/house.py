"""What the settings look like, and how they are checked."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.helpers import config_validation as cv

from .const import MAX_DEVICES, MAX_PARTS


def _entity(value: Any) -> str:
    return "" if value in (None, "") else cv.entity_id(value)


def _list(limit: int) -> vol.All:
    return vol.All(
        cv.ensure_list,
        [cv.entity_id],
        lambda v: list(dict.fromkeys(v)),
        vol.Length(max=limit),
    )


def _num(low: float, high: float) -> vol.All:
    return vol.All(vol.Coerce(float), vol.Range(min=low, max=high))


SETTINGS = vol.Schema(
    {
        # One sensor for each part of the solar system, or one for all of it
        vol.Optional("solar", default=list): _list(MAX_PARTS),
        # More than 0: it charges
        vol.Optional("battery", default=""): _entity,
        vol.Optional("battery_flip", default=False): cv.boolean,
        vol.Optional("level", default=""): _entity,
        # More than 0: power comes from the grid
        vol.Optional("grid", default=""): _entity,
        vol.Optional("grid_flip", default=False): cv.boolean,
        vol.Optional("house", default=""): _entity,
        # Freezers and fridges
        vol.Optional("devices", default=list): _list(MAX_DEVICES),
        vol.Optional("device_hours", default=5): _num(1, 48),
        # More than this above the usual use at night counts
        vol.Optional("night_watts", default=100): _num(50, 2000),
        # None: from the Energy dashboard
        vol.Optional("price", default=None): vol.Any(None, _num(0, 100)),
        # What you get for a kWh you feed in. None: not known
        vol.Optional("feed_in", default=None): vol.Any(None, _num(0, 100)),
        # Who gets the messages: notify entities or notify actions
        vol.Optional("notify", default=list): vol.All(
            cv.ensure_list,
            [vol.All(str, vol.Match(r"^notify\.[a-z0-9_]+$"))],
            lambda v: list(dict.fromkeys(v)),
            vol.Length(max=5),
        ),
        vol.Optional("notify_clear", default=True): cv.boolean,
        vol.Optional("remind", default=True): cv.boolean,
        # Once a month: what the house used, in plain numbers
        vol.Optional("summary", default=False): cv.boolean,
    }
)


def linked(settings: dict[str, Any]) -> bool:
    """At least one check has what it needs."""
    return bool(settings["solar"] or settings["house"] or settings["devices"]) or bool(
        settings["grid"] and (settings["battery"] or settings["level"])
    )
