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


def reserve(since, until, low=10, high=50):
    """A battery that stops at `high` between two days."""
    power, level, grid = {}, {}, {}
    for d in days():
        stop = high if since <= d < until else low
        level[d] = [stop if h < 10 or h > 20 else 90 for h in range(24)]
        power[d] = [2000 if h in (10, 11) else 0 for h in range(24)]
        grid[d] = [400 if h < 10 or h > 20 else -100 for h in range(24)]
    return power, level, grid


def test_battery_stops_early():
    a = date(2026, 3, 7)
    assert c.floor(*reserve(a, a), TODAY)[0] == []
    (row,), _ = c.floor(*reserve(a, a + c.ONE * 12), TODAY)
    assert (row["start"], row["told"]) == (a, a + 2 * c.ONE)
    assert (row["usual"], row["floor"]) == (10, 50) and "used_to" not in row
    assert row["end"] == a + c.ONE * 13
    (row,), now = c.floor(*reserve(a, TODAY), TODAY)
    assert row["used_to"] and now["usual"] == 50
    # In summer it is still half full in the morning, and nothing is bought.
    power, level, grid = reserve(a, TODAY)
    grid = {d: [min(v, 0) for v in r] for d, r in grid.items()}
    assert c.floor(power, level, grid, TODAY)[0] == []


def test_battery_size():
    power, level = {}, {}
    for d in days(60):
        watts = [
            1200 if 9 <= h < 15 else -1200 if 17 <= h < 23 else 0 for h in range(24)
        ]
        now, power[d], level[d] = 20.0, watts, []
        for w in watts:
            level[d].append(now + w / 1000 / 12 * 100 / 2)
            now += w / 1000 / 12 * 100
    size = c.size(power, level)
    assert set(size) == {"2026-01", "2026-02"}
    assert all(abs(v - 12) < 0.1 for v in size.values())
    assert c.size({}, level) == {}


def test_freezer_needs_more():
    a = date(2026, 5, 4)
    flat = lambda f: {  # noqa: E731
        d: [30 * (f if a <= d < a + 9 * c.ONE else 1)] * 24 for d in days()
    }
    assert c.more(flat(1.4), TODAY) == []
    (row,) = c.more(flat(2), TODAY)
    assert (row["start"], row["told"], row["end"]) == (a, a + c.ONE, a + 9 * c.ONE)
    assert abs(row["daily"] - 1.44) < 0.01 and abs(row["kwh"] - 0.72 * 9) < 0.01


def test_usual_pause():
    top = {d: [60 if h % 3 == 0 else 0 for h in range(24)] for d in days(60)}
    assert c.usual_pause(top, 1) == 2
    assert c.usual_pause({START: [60] * 24}, 1) is None


def test_month():
    a, b = START, START + 9 * c.ONE
    grid = {d: [500] * 12 + [-250] * 12 for d in days(10)}
    use = {d: [1000] * 24 for d in days(10)}
    one = {d: [100] * 24 for d in days(10)}
    row = c.month({"x": one, "y": one}, use, grid, a, b)
    assert row["house"] == 240 and round(row["solar"], 3) == 48
    assert row["bought"] == 60 and row["sold"] == 30 and row["own"] == 0.75
    # Half of the hours are missing: no number is better than a wrong one.
    assert c.month({"x": one}, use, {}, a, a + 20 * c.ONE) is None


def test_night_limit_of_your_own():
    use = {d: [300 + (150 if d >= date(2026, 6, 1) else 0)] * 24 for d in days(160)}
    assert len(c.night(use, TODAY)[0]) == 1
    assert c.night(use, TODAY, 200)[0] == []


def test_phases():
    """The quietest hour per phase, and a load that was plugged in somewhere else."""
    today = date(2026, 12, 28)
    days = [today - timedelta(days=n) for n in range(30, 0, -1)]
    parts = {"a": {}, "b": {}, "c": {}}
    grid = {}
    for d in days:
        late = (today - d).days <= 2
        x, y, z = (150, 60, 270) if late else (250, 60, 175)
        parts["a"][d], parts["b"][d], parts["c"][d] = [x] * 24, [y] * 24, [z] * 24
        grid[d] = [x + y + z] * 24
    rows = c.phases(parts, grid, {}, today)
    assert [r["watts"] for r in rows] == [150, 60, 270]
    assert [r["before"] for r in rows] == [250, 60, 175]
    assert c.moved(rows) == {"from": "a", "to": "c", "watts": 98}
    # A battery that works at night hides what the house draws
    busy = {d: [-400] * 24 for d in days}
    assert c.phases(parts, grid, busy, today) == []
    # Phases that do not add up to the grid belong to something else
    assert c.phases(parts, {d: [2000] * 24 for d in days}, {}, today) == []
    # Only more on one phase is not a move
    rows[0]["watts"] = 250
    assert c.moved(rows) is None
