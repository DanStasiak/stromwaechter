"""Attention: something needs you."""

from __future__ import annotations

from homeassistant.components.binary_sensor import (
    BinarySensorDeviceClass,
    BinarySensorEntity,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import DOMAIN
from .entity import PowerEntity

PARALLEL_UPDATES = 0


class AttentionSensor(PowerEntity, BinarySensorEntity):
    """On while there is a warning."""

    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def read(self) -> None:
        """List the reasons."""
        rows = self.guard.warnings() if self.guard.ready else []
        self._attr_is_on = bool(rows)
        self._attr_extra_state_attributes = {
            "reasons": list(dict.fromkeys(f["id"] for f in rows)),
            "guardian": DOMAIN,
            "level": self.guard.level(),
            "messages": [self.guard.words(f) for f in rows],
        }


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """One for the house."""
    async_add_entities([AttentionSensor(hass.data[DOMAIN], "attention")])
