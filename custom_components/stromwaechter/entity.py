"""Entities: one device for the whole house."""

from __future__ import annotations

from homeassistant.core import callback
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers.entity import Entity

from .const import DOMAIN
from .guard import Guard


class PowerEntity(Entity):
    """Something about the electricity of the house."""

    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, guard: Guard, kind: str) -> None:
        """Name it after the guardian."""
        self.guard = guard
        self._attr_translation_key = kind
        self._attr_unique_id = kind
        self._attr_device_info = dr.DeviceInfo(
            identifiers={(DOMAIN, "house")},
            name="Stromwächter",
            manufacturer="Stromwächter",
            entry_type=dr.DeviceEntryType.SERVICE,
            configuration_url=f"homeassistant://{DOMAIN}",
        )
        self.read()

    def read(self) -> None:
        """Set the state."""
        raise NotImplementedError

    async def async_added_to_hass(self) -> None:
        """Follow the guardian."""

        @callback
        def changed(_history: bool) -> None:
            self.read()
            self.async_write_ha_state()

        self.async_on_remove(self.guard.listen(changed))
