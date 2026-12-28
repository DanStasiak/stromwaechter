"""Diagnostics for bug reports: what is linked and found, no names and no entity ids."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import DOMAIN, VERSION


async def async_get_config_entry_diagnostics(
    hass: HomeAssistant, entry: ConfigEntry
) -> dict[str, Any]:
    """Describe the house without names."""
    guard = hass.data[DOMAIN]
    s = guard.settings

    def link(entity_id: str) -> str:
        state = hass.states.get(entity_id)
        if state is None:
            return "missing"
        days = len(guard._series.get(entity_id, {}))
        gone = state.state in ("unknown", "unavailable")
        return f"{state.state if gone else 'ok'}, {days} days of history"

    return {
        "version": VERSION,
        "options": dict(entry.options),
        "linked": {
            k: link(s[k]) for k in ("battery", "level", "grid", "house") if s[k]
        },
        "solar": [link(e) for e in s["solar"]],
        "devices": [link(e) for e in s["devices"]],
        "device_hours": s["device_hours"],
        "turned": [s["battery_flip"], s["grid_flip"]],
        "price_known": guard.price() is not None,
        "hints": guard.hints,
        "found": [{k: v for k, v in f.items() if k != "part"} for f in guard.found],
        "warnings": [f["id"] for f in guard.warnings()],
    }
