"""Tests for Stromwächter inside Home Assistant."""

import json
import re
from datetime import timedelta
from pathlib import Path

import pytest
from homeassistant.components.recorder.models import StatisticMeanType
from homeassistant.components.recorder.statistics import async_import_statistics
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import (
    async_capture_events,
    async_fire_time_changed,
    async_mock_service,
)
from pytest_homeassistant_custom_component.components.recorder.common import (
    async_wait_recording_done,
)

from custom_components.stromwaechter.const import VERSION
from custom_components.stromwaechter.guard import PowerError

from .conftest import DOMAIN

ROOT = Path(__file__).parents[1] / "custom_components" / DOMAIN
ATTENTION = "binary_sensor.stromwachter_attention"


async def history(hass, entity, value, days=60, unit="W"):
    """Hourly means of the past, value(days ago, hour)."""
    end = dt_util.utcnow().replace(minute=0, second=0, microsecond=0)
    rows = []
    for n in range(days * 24, 0, -1):
        at = end - timedelta(hours=n)
        v = value((end.date() - at.date()).days, at.hour)
        if v is not None:
            rows.append({"start": at, "mean": v, "min": v, "max": v})
    meta = {
        "source": "recorder",
        "statistic_id": entity,
        "name": None,
        "unit_of_measurement": unit,
        "unit_class": "power" if unit != "%" else None,
        "has_sum": False,
        "mean_type": StatisticMeanType.ARITHMETIC,
    }
    now = value(0, 12)
    hass.states.async_set(
        entity,
        str(now),
        {"unit_of_measurement": unit, "friendly_name": entity.split(".")[1].title()},
    )
    async_import_statistics(hass, meta, rows)
    await async_wait_recording_done(hass)


async def go(hass, freezer, minutes, step=1):
    for _ in range(int(minutes // step)):
        freezer.tick(timedelta(minutes=step))
        async_fire_time_changed(hass, dt_util.utcnow())
        await hass.async_block_till_done(wait_background_tasks=True)


async def broken_battery(hass, since=10):
    dead = lambda d: d < since  # noqa: E731
    await history(
        hass,
        "sensor.battery",
        lambda d, h: (
            0 if dead(d) else 1000 if 10 <= h < 14 else -1000 if 18 <= h < 22 else 0
        ),
    )
    await history(hass, "sensor.level", lambda d, h: 6 if dead(d) else 50, unit="%")
    await history(
        hass,
        "sensor.grid",
        lambda d, h: -1500 if 10 <= h < 14 else 1250 if 18 <= h < 22 else 100,
    )
    return {"battery": "sensor.battery", "level": "sensor.level", "grid": "sensor.grid"}


async def test_empty(hass, entry):
    guard = hass.data[DOMAIN]
    assert guard.level() == "unknown" and not guard.snapshot()["linked"]
    assert hass.states.get(ATTENTION).state == "off"


async def test_battery_from_history(hass, entry, freezer):
    """The past is there at once, one message is sent, and it can be put aside."""
    guard, told = hass.data[DOMAIN], async_capture_events(hass, f"{DOMAIN}_warning")
    sent = async_mock_service(hass, "notify", "phone")
    links = await broken_battery(hass)
    await guard.async_save_settings(
        {**links, "price": 0.4, "feed_in": 0.1, "notify": ["notify.phone"]}
    )
    await hass.async_block_till_done()
    (row,) = guard.warnings()
    assert row["id"] == "battery" and guard.days(row) == 10
    assert guard.level() == "poor"
    assert [e.data["warning"] for e in told] == ["battery"] and len(sent) == 1
    assert "10 days" in sent[0].data["message"]
    state = hass.states.get(ATTENTION)
    assert state.state == "on" and state.attributes["guardian"] == DOMAIN
    assert state.attributes["reasons"] == ["battery"]
    view = guard.snapshot()["warnings"][0]
    assert view["money"] == pytest.approx(view["kwh"] * 0.3)
    # A week later it is still open
    await go(hass, freezer, 60 * 24 * 7, 60)
    assert len(sent) == 2 and "Still open" in sent[1].data["message"]
    guard.set_known(guard.key(row), True)
    assert guard.warnings() == [] and guard.level() == "good"
    assert len(guard.snapshot()["known"]) == 1
    guard.set_known(guard.key(row), False)
    assert guard.level() == "poor"
    with pytest.raises(PowerError):
        guard.set_known("nothing", True)


async def test_noted(hass, entry):
    """What you have read moves into the history and comes back on request."""
    guard = hass.data[DOMAIN]
    links = await broken_battery(hass, 0)
    await history(
        hass,
        "sensor.battery",
        lambda d, h: 0 if 20 <= d < 30 else 1000 if 10 <= h < 14 else -1000,
    )
    await history(
        hass, "sensor.level", lambda d, h: 6 if 20 <= d < 30 else 50, unit="%"
    )
    await guard.async_save_settings(links)
    (row,) = guard.snapshot()["past"]
    assert row["noted"] is None and guard.warnings() == []
    guard.set_noted([row["key"]], True)
    assert guard.snapshot()["past"][0]["noted"] == "2026-12-01"
    assert guard.export()["mem"]["noted"]
    guard.set_noted([row["key"]], False)
    assert guard.snapshot()["past"][0]["noted"] is None
    with pytest.raises(PowerError):
        guard.set_noted(["nothing"], True)


async def test_restart_does_not_say_all_is_well(hass, entry, freezer):
    guard = hass.data[DOMAIN]
    sent = async_mock_service(hass, "notify", "phone")
    links = await broken_battery(hass)
    await guard.async_save_settings({**links, "notify": ["notify.phone"]})
    await hass.async_block_till_done()
    assert len(sent) == 1
    for name in links.values():
        hass.states.async_set(name, "unavailable")
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    await go(hass, freezer, 10)
    assert len(sent) == 1 and hass.data[DOMAIN].level() == "poor"


async def test_night_waits_for_the_morning(hass, entry, freezer):
    guard = hass.data[DOMAIN]
    freezer.move_to("2026-12-02 05:30:00+00:00")
    sent = async_mock_service(hass, "notify", "phone")
    await history(hass, "sensor.house", lambda d, h: 300 + (250 if d < 3 else 0))
    await history(hass, "sensor.heater", lambda d, h: 260 if d < 3 else 10)
    await history(hass, "sensor.lamp", lambda d, h: 0.5)
    await guard.async_save_settings(
        {"house": "sensor.house", "price": 0.3, "notify": ["notify.phone"]}
    )
    await hass.async_block_till_done()
    assert [f["id"] for f in guard.warnings()] == ["night"] and not sent
    freezer.move_to("2026-12-02 08:01:00+00:00")
    async_fire_time_changed(hass, dt_util.utcnow())
    await hass.async_block_till_done()
    assert "250 W" in sent[0].data["message"] and "657" in sent[0].data["message"]
    rows = await guard.async_night()
    assert [r["entity_id"] for r in rows] == ["sensor.heater"]
    assert rows[0]["before"] == 10
    assert float(hass.states.get("sensor.stromwachter_use_at_night").state) == 550


async def test_freezer(hass, entry, freezer):
    guard = hass.data[DOMAIN]
    sent = async_mock_service(hass, "notify", "phone")
    watts = {"unit_of_measurement": "W", "friendly_name": "Freezer"}
    hass.states.async_set("sensor.freezer", "60", watts)
    await guard.async_save_settings(
        {"devices": ["sensor.freezer"], "notify": ["notify.phone"]}
    )
    hass.states.async_set("sensor.freezer", "0", watts)
    await go(hass, freezer, 290, 5)
    assert not sent
    await go(hass, freezer, 20, 5)
    assert len(sent) == 1 and "Freezer" in sent[0].data["message"]
    # Its plug goes offline: that is no all-clear.
    hass.states.async_set("sensor.freezer", "unavailable")
    await go(hass, freezer, 60, 5)
    assert len(sent) == 1 and guard.level() == "poor"
    hass.states.async_set("sensor.freezer", "70", watts)
    await go(hass, freezer, 5)
    assert len(sent) == 2 and "all is well" in sent[1].data["message"]
    # Without a reading for two hours
    hass.states.async_set("sensor.freezer", "unavailable")
    await go(hass, freezer, 130, 5)
    assert [f["id"] for f in guard.warnings()] == ["device_silent"]


async def test_turned_sensor_is_noticed(hass, entry):
    guard = hass.data[DOMAIN]
    level = lambda h: 20 + 15 * max(0, min(4, h - 9)) - 15 * max(0, min(4, h - 17))  # noqa: E731
    await history(
        hass,
        "sensor.battery",
        lambda d, h: -1000 if 10 <= h < 14 else 1000 if 18 <= h < 22 else 0,
    )
    await history(hass, "sensor.level", lambda d, h: level(h), unit="%")
    await history(hass, "sensor.grid", lambda d, h: 100)
    links = {
        "battery": "sensor.battery",
        "level": "sensor.level",
        "grid": "sensor.grid",
    }
    await guard.async_save_settings(links)
    assert guard.hints == ["battery_flip"]
    await guard.async_save_settings({**links, "battery_flip": True})
    assert guard.hints == []


async def test_ai(hass, entry, hass_ws_client):
    guard = hass.data[DOMAIN]
    links = await broken_battery(hass)
    await guard.async_save_settings(links)
    key = guard.key(guard.warnings()[0])
    client = await hass_ws_client(hass)

    async def ask():
        await client.send_json_auto_id(
            {"type": f"{DOMAIN}/ask_ai", "key": key, "language": "de"}
        )
        return await client.receive_json()

    assert (await ask())["error"]["code"] == "no_ai"
    asked = async_mock_service(
        hass,
        "ai_task",
        "generate_data",
        response={
            "data": {
                "text": "It stands still.",
                "steps": "- Look at the display\n- Call",
                "letter": "Dear all",
            }
        },
    )
    assert (await ask())["result"]["steps"] == ["Look at the display", "Call"]
    text = asked[0].data["instructions"]
    assert "German" in text and "charged, discharged, sold, bought" in text
    assert "0.0, 0.0, 6.0" in text
    assert guard.snapshot()["warnings"][0]["ai"]["letter"] == "Dear all"


async def test_days_and_backup(hass, entry, hass_ws_client):
    """The numbers behind a finding, and everything back from a file."""
    guard = hass.data[DOMAIN]
    links = await broken_battery(hass)
    await guard.async_save_settings({**links, "night_watts": 150})
    key = guard.key(guard.warnings()[0])
    client = await hass_ws_client(hass)

    async def ask(kind, **more):
        await client.send_json_auto_id({"type": f"{DOMAIN}/{kind}", **more})
        return await client.receive_json()

    data = (await ask("days", key=key))["result"]
    assert [x["name"] for x in data["columns"]] == ["charged", "sold", "bought"]
    assert len(data["days"]) == 17 and data["from"] == "2026-11-22"
    assert (
        data["columns"][0]["values"][0] == 4 and data["columns"][0]["values"][-1] == 0
    )
    assert (await ask("days", key="x"))["error"]["code"] == "no_days"
    guard.set_known(key, True)
    kept = json.loads(json.dumps(guard.export()))
    await guard.async_save_settings({})
    assert (await ask("restore", data={"x": 1}))["error"]["code"] == "no_backup"
    assert (await ask("restore", data=kept))["success"]
    assert guard.settings["night_watts"] == 150 and guard.warnings() == []
    assert [f["key"] for f in guard.snapshot()["known"]] == [key]


async def test_message_of_the_month(hass, entry, freezer):
    """On the first of the month, once, and never when it is off."""
    guard = hass.data[DOMAIN]
    sent = async_mock_service(hass, "notify", "mobile_app_dan")
    await history(hass, "sensor.house", lambda d, h: 500, days=62)
    links = {"house": "sensor.house", "notify": ["notify.mobile_app_dan"]}
    await guard.async_save_settings(links)
    await go(hass, freezer, 5)
    assert not sent
    await guard.async_save_settings({**links, "summary": True})
    await go(hass, freezer, 60 * 24, 30)
    (call,) = sent
    assert call.data["message"] == "November 2026: the house used 360 kWh."
    assert call.data["data"]["url"] == "/stromwaechter"
    row = {
        "start": "2026-11-01",
        "now": {"house": 500, "solar": 100, "bought": 400, "sold": 0.2, "own": 0.2},
        "before": {"house": 600},
    }
    hass.config.language = "de"
    guard.settings["price"] = 0.5
    assert guard.month_words(row).splitlines() == [
        "November 2026: Das Haus brauchte 500 kWh. Im Jahr davor: 600 kWh.",
        "Die Sonne gab 100 kWh.",
        "Gekauft: 400 kWh. Das sind etwa 200 EUR.",
        "20 % deines Stroms waren dein eigener.",
    ]


async def test_page_and_rights(
    hass, entry, hass_ws_client, hass_read_only_access_token
):
    client = await hass_ws_client(hass, hass_read_only_access_token)
    await client.send_json_auto_id({"type": f"{DOMAIN}/save_settings", "data": {}})
    assert (await client.receive_json())["error"]["code"] == "unauthorized"
    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe"})
    assert (await client.receive_json())["success"]


async def test_bad_settings(hass, entry):
    guard = hass.data[DOMAIN]
    for data in ({"solar": ["nonsense"]}, {"device_hours": 0}, {"notify": ["light.x"]}):
        with pytest.raises(PowerError):
            await guard.async_save_settings(data)


def test_files_fit_together():
    manifest = json.loads((ROOT / "manifest.json").read_text())
    assert manifest["version"] == VERSION
    en, de = (
        json.loads((ROOT / "translations" / f"{x}.json").read_text())
        for x in ("en", "de")
    )
    assert json.loads((ROOT / "strings.json").read_text()) == en

    def keys(x):
        return {k: keys(v) for k, v in x.items()} if isinstance(x, dict) else None

    assert keys(en) == keys(de)
    page = (ROOT / "frontend" / "panel.js").read_text()
    used = set(re.findall(r'this\.t\("(\w+)"', page))
    known = set(re.findall(r"[{,\s](\w+): (?:\[|FAM\.TX)", page))
    assert {u for u in used if not u.endswith("_")} - known - {
        "good",
        "fair",
        "poor",
        "unknown",
    } == set()
