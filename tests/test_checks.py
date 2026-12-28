"""Tests for the arithmetic, on made-up houses."""

import math
import random
from datetime import date, timedelta

from custom_components.stromwaechter import checks as c

START = date(2026, 1, 1)
TODAY = date(2026, 12, 1)


def days(n=334):
    return [START + timedelta(days=i) for i in range(n)]


def sun(size, shift=0, seed=1, change=None):
    """A roof: bright in summer, clouds by chance, the same clouds for every part."""
    out, rng = {}, random.Random(seed)
    for d in days():
        season = 0.55 - 0.45 * math.cos(
            2 * math.pi * (d.timetuple().tm_yday + 10) / 365
        )
        cloud = rng.choice([0.15, 0.4, 0.8, 1, 1])
        top = size * season * cloud * (change(d) if change else 1)
        out[d] = [
            max(0, top * math.sin((h - 5 - shift) / 14 * math.pi))
            if 5 + shift < h < 19 + shift
            else 0
            for h in range(24)
        ]
    return out


def house(battery_dead=(None, None)):
    """Sells 6 kWh a day in the sun, buys 5 in the evening, the battery moves 4."""
    power, level, grid = {}, {}, {}
    for d in days():
        dead = battery_dead[0] and battery_dead[0] <= d < battery_dead[1]
        power[d] = [
            0 if dead else 1000 if 10 <= h < 14 else -1000 if 18 <= h < 22 else 0
            for h in range(24)
        ]
        level[d] = [6 if dead else 20 if h < 10 else 80 for h in range(24)]
        grid[d] = [
            -1500 if 10 <= h < 14 else 1250 if 18 <= h < 22 else 0 for h in range(24)
        ]
    return power, level, grid


def test_battery():
    assert c.battery(*house(), TODAY)[0] == []
    a, b = date(2026, 3, 7), date(2026, 5, 11)
    (row,), _ = c.battery(*house((a, b)), TODAY)
    assert (row["start"], row["told"], row["end"]) == (a, a + c.ONE, b)
    assert row["spare"] == 65 * 6 and round(row["kwh"]) == 234


def test_battery_in_winter_and_full():
    """No power to spare or a full battery: nothing to complain about."""
    power, level, grid = house((START, TODAY + c.ONE))
    dark = {d: [400] * 24 for d in grid}
    assert c.battery(power, level, dark, TODAY)[0] == []
    full = {d: [100] * 24 for d in level}
    assert c.battery(power, full, grid, TODAY)[0] == []


def test_battery_without_power_sensor():
    a = date(2026, 6, 1)
    _, level, grid = house((a, TODAY + c.ONE))
    (row,), _ = c.battery({}, level, grid, TODAY)
    assert row["start"] == a and row["end"] is None


def test_solar_parts():
    east, west = sun(3000), sun(4000, shift=2)
    assert c.solar_parts({"e": east, "w": west}, TODAY)[0] == []
    a = date(2026, 6, 1)
    for left, limit in ((0, 16), (0.6, 16)):
        weak = sun(4000, shift=2, change=lambda d, left=left: left if d >= a else 1)
        rows, _ = c.solar_parts({"e": east, "w": weak}, TODAY)
        assert rows[0]["part"] == "w" and 0 < (rows[0]["told"] - a).days <= limit


def test_solar_part_repaired():
    """After the repair the other part is not blamed."""
    a, b = date(2026, 5, 1), date(2026, 6, 1)
    weak = sun(4000, shift=2, change=lambda d: 0.5 if a <= d < b else 1)
    rows, _ = c.solar_parts({"e": sun(3000), "w": weak}, TODAY)
    assert len(rows) == 1 and b <= rows[0]["end"] <= b + timedelta(days=20)
    assert not rows[0]["used_to"]


def test_three_parts():
    a = date(2026, 6, 1)
    parts = {
        "a": sun(2000),
        "b": sun(2000, 1),
        "c": sun(2000, 2, change=lambda d: 0.5 if d >= a else 1),
    }
    rows, _ = c.solar_parts(parts, TODAY)
    assert rows[0]["part"] == "c"


def test_no_solar():
    roof = sun(5000)
    running = set(days())
    for d in (date(2026, 1, 20), date(2026, 1, 21), date(2026, 7, 5)):
        roof[d] = [0] * 24
    rows, _ = c.no_solar({"r": roof}, running, TODAY)
    # Two dark days in January may be snow, one in July is a fault.
    assert [r["start"] for r in rows] == [date(2026, 7, 5)]
    # The inverter is dead and says nothing, but Home Assistant ran.
    for i in range(3):
        roof.pop(date(2026, 8, 1) + timedelta(days=i))
    assert len(c.no_solar({"r": roof}, running, TODAY)[0]) == 2
    # Home Assistant was off: nobody can know.
    gone = running - {date(2026, 8, 1) + timedelta(days=i) for i in range(3)}
    assert len(c.no_solar({"r": roof}, gone, TODAY)[0]) == 1


def test_night():
    rng = random.Random(2)
    a, b = date(2026, 4, 1), date(2026, 4, 11)

    def row(d, more=0):
        return [
            300 + rng.uniform(-30, 60) + (more if a <= d < b else 0) for _ in range(24)
        ]

    assert c.night({d: row(d) for d in days()}, TODAY)[0] == []
    (found,), now = c.night({d: row(d, 200) for d in days()}, TODAY)
    assert found["start"] == a and found["told"] == a + timedelta(days=2)
    assert 150 < found["watts"] < 250 and found["end"] == b + c.ONE
    assert 280 < now["usual"] < 330


def test_night_new_normal():
    a = date(2026, 4, 1)
    (found,), now = c.night(
        {d: [300 + (300 if d >= a else 0)] * 24 for d in days()}, TODAY
    )
    assert found["used_to"] and now["usual"] == 600


def test_pauses():
    top = {d: [60] * 24 for d in days(5)}
    d = START + c.ONE
    top[d] = [60, 60] + [0] * 6 + [None] * 3 + [60] * 13
    (row,) = c.pauses(top, 5, 1, TODAY)
    assert (row["start"], row["hour"], row["hours"]) == (d, 2, 6)
    assert c.pauses(top, 7, 1, TODAY) == []
    top[START] = [0] * 24
    top[d] = [0] * 8 + [60] * 16
    assert c.pauses(top, 5, 1, TODAY) == []


def test_signs():
    power, level, grid = house()
    turned = {d: [-v for v in r] for d, r in power.items()}
    # Level and power of the made-up house do not move together, so build one that does.
    for d in level:
        level[d] = [
            20 + 15 * max(0, min(4, h - 9)) - 15 * max(0, min(4, h - 17))
            for h in range(24)
        ]
    assert not c.battery_turned(power, level) and c.battery_turned(turned, level)
    grid = {d: [300 if h < 9 else v for h, v in enumerate(r)] for d, r in grid.items()}
    other = {d: [-v for v in r] for d, r in grid.items()}
    roof = {"r": sun(5000)}
    assert not c.grid_turned(grid, roof) and c.grid_turned(other, roof)
