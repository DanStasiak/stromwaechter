"""Status and use at night."""

from __future__ import annotations

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import UnitOfPower
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import DOMAIN, FAIR, GOOD, POOR, UNKNOWN
from .entity import PowerEntity

PARALLEL_UPDATES = 0


class StatusSensor(PowerEntity, SensorEntity):
    """The face of the guardian."""

    _attr_device_class = SensorDeviceClass.ENUM
    _attr_options = [GOOD, FAIR, POOR]

    def read(self) -> None:
        """Unknown when there is nothing to judge."""
        level = self.guard.level()
        self._attr_native_value = None if level == UNKNOWN else level


class NightSensor(PowerEntity, SensorEntity):
    """The quietest hour of the last night."""

    _attr_device_class = SensorDeviceClass.POWER
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_native_unit_of_measurement = UnitOfPower.WATT
    _attr_suggested_display_precision = 0

    def read(self) -> None:
        """With what is usual."""
        now = self.guard.facts.get("night") or {}
        self._attr_native_value = now.get("last")
        usual = now.get("usual")
        self._attr_extra_state_attributes = {
            "usual": None if usual is None else round(usual)
        }


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Two for the house."""
    guard = hass.data[DOMAIN]
    async_add_entities([StatusSensor(guard, "status"), NightSensor(guard, "night_use")])
