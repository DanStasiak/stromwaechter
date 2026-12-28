"""Stromwächter: notices when electricity is wasted without anybody seeing it."""

from __future__ import annotations

from pathlib import Path

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_HOMEASSISTANT_STOP, Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.start import async_at_started
from homeassistant.helpers.typing import ConfigType

from .api import async_register
from .const import CONF_ADMIN_ONLY, DOMAIN, URL_STATIC, VERSION
from .guard import Guard

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
PLATFORMS = [Platform.BINARY_SENSOR, Platform.SENSOR]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register the parts that stay for the whole run."""
    async_register(hass)
    await hass.http.async_register_static_paths(
        [StaticPathConfig(URL_STATIC, str(Path(__file__).parent / "frontend"), False)]
    )
    # The card for dashboards. It loads the page code only where a card is shown.
    frontend.add_extra_js_url(hass, f"{URL_STATIC}/card.js?v={VERSION}")
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Load the settings, begin to watch and show the panel."""
    guard = Guard(hass)
    await guard.async_load()
    guard.admin_only = entry.options.get(CONF_ADMIN_ONLY, False)
    hass.data[DOMAIN] = guard

    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=DOMAIN,
        webcomponent_name="stromwaechter-panel",
        sidebar_title="Stromwächter",
        sidebar_icon="mdi:home-lightning-bolt",
        module_url=f"{URL_STATIC}/panel.js?v={VERSION}",
        embed_iframe=False,
        require_admin=guard.admin_only,
        config={"version": VERSION},
    )
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)

    async def begin(_hass: HomeAssistant) -> None:
        await guard.async_start()

    entry.async_on_unload(async_at_started(hass, begin))

    async def closing(_event: object) -> None:
        await guard.async_flush()

    entry.async_on_unload(hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, closing))
    entry.async_on_unload(entry.add_update_listener(_options_changed))
    return True


async def _options_changed(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Take the panel away. What it knows stays on disk."""
    guard: Guard = hass.data[DOMAIN]
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    guard.stop_watching()
    frontend.async_remove_panel(hass, DOMAIN)
    hass.data.pop(DOMAIN)
    await guard.async_flush()
    return True
