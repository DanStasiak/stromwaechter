"""Shared test set-up."""

import pytest
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

DOMAIN = "stromwaechter"


@pytest.fixture(autouse=True)
def _custom(recorder_mock, enable_custom_integrations):
    """Allow the integration to load."""


@pytest.fixture
async def entry(hass, tmp_path, freezer):
    """An empty guardian at noon."""
    await hass.config.async_set_time_zone("UTC")
    freezer.move_to("2026-12-01 12:00:00+00:00")
    hass.config.config_dir = str(tmp_path)
    assert await async_setup_component(hass, "http", {})
    item = MockConfigEntry(domain=DOMAIN, options={"admin_only": False})
    item.add_to_hass(hass)
    assert await hass.config_entries.async_setup(item.entry_id)
    await hass.async_block_till_done()
    return item
