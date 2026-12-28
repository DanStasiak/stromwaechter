"""The checks. Plain arithmetic on hourly means, no Home Assistant and no AI.

A series is {date: [24 values or None]}, always in watts, or percent for the battery level.
Every check walks through all days it is given. That is how the same code says what is wrong
today and what it would have told you last spring.
"""

from __future__ import annotations

from datetime import date, timedelta
from statistics import median
from typing import Any

Row = list[float | None]
Series = dict[date, Row]
ONE = timedelta(days=1)

# Battery: this much went to the grid while next to nothing went into the battery.
EXPORT_KWH = 3
CHARGE_KWH = 0.3
FULL_LEVEL = 90
BATTERY_DAYS = 2
KEPT = 0.9  # what comes back out of a battery

# Solar parts: the best days of two weeks against the best days of the two weeks before.
WINDOW = 14
WEAK = 0.8
RIGHT = 0.9
WEAK_DAYS = 3
ENOUGH = 0.15  # of the best day of the year, below that the sun is too weak to compare
KEPT_DAYS = 60
SEEN_DAYS = 8

# No solar power at all
NOTHING = 0.01  # of the best day of the year
SUNNY = 0.45

# Night: the quietest hour between 1 and 5
NIGHT = range(1, 5)
NIGHT_FACTOR = 1.35
NIGHT_WATTS = 100
NIGHT_DAYS = 3
NIGHT_BACK = 28
NIGHT_KNOWN = 10


def span(*series: Series) -> list[date]:
    """Every day from the first to the last."""
    days = [d for s in series for d in s]
    if not days:
        return []
    first, last = min(days), max(days)
    return [first + ONE * n for n in range((last - first).days + 1)]


def energy(row: Row | None, sign: int = 1) -> float | None:
    """kWh of a day in one direction, None without a reading."""
    values = [v for v in row or () if v is not None]
    return sum(max(sign * v, 0) for v in values) / 1000 if values else None


def finding(kind: str, start: date, told: date, **more: Any) -> dict[str, Any]:
    """One thing that went wrong."""
    return {"id": kind, "start": start, "told": told, "end": None, **more}


# ---- battery ----


def battery(
    power: Series, level: Series, grid: Series, today: date
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """The battery takes nothing although there is power to spare."""
    out: list[dict[str, Any]] = []
    now: dict[str, Any] = {}
    idle: list[date] = []
    cur: dict[str, Any] | None = None
    best = 0.0
    for day in span(power, level):
        if day > today:
            break
        levels = [v for v in level.get(day) or () if v is not None]
        charged, given = energy(power.get(day)), energy(power.get(day), -1)
        if power:
            moved = charged is not None and charged >= CHARGE_KWH
            known = charged is not None
        else:
            moved = bool(levels) and max(levels) - min(levels) >= 3
            known = bool(levels)
        spare, drawn = energy(grid.get(day), -1), energy(grid.get(day))
        if day == today - ONE:
            now["yesterday"] = [charged, given]
        if not known:
            continue
        best = max(best, given or 0)
        if moved or (levels and max(levels) >= FULL_LEVEL):
            if moved:
                now["moved"] = day
            if cur:
                cur["end"] = day
            cur, idle = None, []
            continue
        if cur:
            cur["kwh"] += KEPT * min(spare or 0, drawn or 0, best or 5)
            cur["spare"] += spare or 0
        if spare is None or spare <= EXPORT_KWH:
            continue
        idle.append(day)
        if cur is None and len(idle) >= BATTERY_DAYS:
            lost = KEPT * sum(
                min(energy(grid.get(d), -1) or 0, energy(grid.get(d)) or 0, best or 5)
                for d in idle
            )
            all_spare = sum(energy(grid.get(d), -1) or 0 for d in idle)
            cur = finding("battery", idle[0], day, kwh=lost, spare=all_spare)
            out.append(cur)
    return out, now


# ---- solar ----


def _best(series: Series, days: list[date]) -> dict[date, float]:
    """kWh of a day made of the second best value of each hour in the last two weeks.

    So clouds do not count, and neither does one odd value.
    """
    out = {}
    for i, day in enumerate(days):
        rows = [series[d] for d in days[max(0, i - WINDOW + 1) : i + 1] if d in series]
        if len(rows) < SEEN_DAYS:
            continue
        total = 0.0
        for hour in range(24):
            values = sorted(v for r in rows if (v := r[hour]) is not None)
            if len(values) > 1:
                total += max(values[-2], 0)
        out[day] = total / 1000
    return out


def solar_parts(
    parts: dict[str, Series], today: date
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """One part of the solar system falls behind the others."""
    out: list[dict[str, Any]] = []
    now: dict[str, Any] = {}
    parts = {k: v for k, v in parts.items() if v}
    if len(parts) < 2:
        return out, now
    days = [d for d in span(*parts.values()) if d < today]
    best = {k: _best(v, days) for k, v in parts.items()}
    need = {k: ENOUGH * max(b.values(), default=0) for k, b in best.items()}
    cur: dict[str, Any] | None = None
    usual, weak, quiet = 0.0, 0, None
    for day in days:
        before = day - ONE * WINDOW
        now = {}
        if any(day not in b for b in best.values()):
            weak = 0
            continue
        made = {k: b[day] for k, b in best.items()}
        if cur:
            part = cur["part"]
            rest = sum(made.values()) - made[part]
            if rest < need[part]:
                continue
            ratio = made[part] / rest / usual
            now = {"part": part, "ratio": ratio}
            if ratio >= RIGHT or (day - cur["told"]).days >= KEPT_DAYS:
                cur["end"], quiet = day, day + ONE * 2 * WINDOW
                cur["used_to"] = ratio < RIGHT
                cur, weak = None, 0
            else:
                missing = rest * usual - made[part]
                cur.update(ratio=ratio, daily=missing)
                cur["kwh"] += missing * 0.5  # not every day is a best day
            continue
        if (quiet and day < quiet) or any(before not in b for b in best.values()):
            weak = 0
            continue
        was = {k: b[before] for k, b in best.items()}
        if any(was[k] < need[k] or not was[k] for k in parts) or not any(
            made[k] >= need[k] for k in parts
        ):
            weak = 0
            continue

        def ratio_of(
            k: str, made: dict[str, float] = made, was: dict[str, float] = was
        ) -> float:
            rest = sum(made.values()) - made[k]
            return (
                made[k] / rest / (was[k] / (sum(was.values()) - was[k])) if rest else 9
            )

        part = min(parts, key=ratio_of)
        ratio = ratio_of(part)
        now = {"part": part, "ratio": ratio}
        weak = weak + 1 if ratio < WEAK else 0
        if weak >= WEAK_DAYS:
            usual = was[part] / (sum(was.values()) - was[part])
            missing = (sum(made.values()) - made[part]) * usual - made[part]
            cur = finding(
                "solar_part",
                day - ONE * (WEAK_DAYS - 1),
                day,
                part=part,
                ratio=ratio,
                daily=missing,
                kwh=missing * 0.5 * WEAK_DAYS,
            )
            out.append(cur)
    return out, now


def no_solar(
    parts: dict[str, Series], running: set[date], today: date
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Whole days without any solar power. Snow can do that in winter, so there it takes longer."""
    out: list[dict[str, Any]] = []
    parts = {k: v for k, v in parts.items() if v}
    if not parts:
        return out, {}
    first = min(min(s) for s in parts.values())
    made = {
        d: sum(energy(s.get(d)) or 0 for s in parts.values())
        for d in sorted(running)
        if first <= d < today
    }
    peak = max(made.values(), default=0)
    now = {"yesterday": made.get(today - ONE)}
    if peak < 0.2:
        return out, now
    dark: list[date] = []
    cur: dict[str, Any] | None = None
    recent: list[float] = []
    for day, kwh in made.items():
        if kwh > NOTHING * peak:
            if cur:
                cur["end"] = day
            cur, dark = None, []
            recent = [*recent[-13:], kwh]
            continue
        dark.append(day)
        usual = median(recent) if recent else 0
        if cur:
            cur["kwh"] += cur["usual"]
        elif len(dark) >= (1 if usual >= SUNNY * peak else 5):
            cur = finding("no_solar", dark[0], day, kwh=usual * len(dark), usual=usual)
            out.append(cur)
    return out, now


# ---- night ----


def quietest(row: Row | None) -> float | None:
    """The quietest hour of the night. Needs at least three of the four."""
    values = [v for h in NIGHT if row and (v := row[h]) is not None and v > 0]
    return min(values) if len(values) >= 3 else None


def night(house: Series, today: date) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Something new runs around the clock."""
    out: list[dict[str, Any]] = []
    known: list[tuple[date, float]] = []
    high: list[tuple[date, float]] = []
    cur: dict[str, Any] | None = None
    calm = 0
    now: dict[str, Any] = {"nights": {}}
    for day in span(house):
        if day > today or (value := quietest(house.get(day))) is None:
            continue
        now["nights"][day] = value
        back = [v for d, v in known if (day - d).days <= NIGHT_BACK]
        usual = (
            cur["usual"] if cur else median(back) if len(back) >= NIGHT_KNOWN else None
        )
        now.update(last=value, usual=usual)
        if usual is None:
            known.append((day, value))
            continue
        if value > usual * NIGHT_FACTOR and value > usual + NIGHT_WATTS:
            calm = 0
            high.append((day, value))
            if cur is None and len(high) >= NIGHT_DAYS:
                cur = finding("night", high[0][0], day, usual=usual, watts=0, kwh=0)
                out.append(cur)
            if cur:
                cur["watts"] = median(v for _, v in high[-7:]) - usual
                cur["kwh"] = cur["watts"] * 24 / 1000 * ((day - cur["start"]).days + 1)
                if (day - cur["start"]).days >= NIGHT_BACK:
                    # Four weeks of it: this is how the house is now.
                    cur["end"], cur["used_to"] = day, True
                    known, high, cur = high, [], None
            continue
        calm += 1
        if cur is None:
            high = []
            known.append((day, value))
        elif calm >= 2:
            cur["end"], cur, high = day, None, []
            known.append((day, value))
    return out, now


# ---- devices ----


def pauses(top: Series, hours: int, watts: float, today: date) -> list[dict[str, Any]]:
    """A freezer that drew nothing for hours. Only whole hours with a reading count."""
    out: list[dict[str, Any]] = []
    # Zeros before it ran for the first time are no pause.
    since, count, ran = None, 0, False
    for day in span(top):
        if day > today:
            break
        for hour, value in enumerate(top.get(day) or [None] * 24):
            if value is None:
                continue
            if value < watts:
                if not ran:
                    continue
                since, count = since or (day, hour), count + 1
                continue
            ran = True
            if since and count >= hours:
                out.append(
                    finding("device", since[0], since[0], hour=since[1], hours=count)
                )
                out[-1]["end"] = day
            since, count = None, 0
    return out


# ---- signs ----


def battery_turned(power: Series, level: Series) -> bool:
    """The level falls while the battery seems to charge: the sensor counts the other way round."""
    up = down = 0.0
    for day in level:
        a, b = level[day], power.get(day)
        if not b:
            continue
        for hour in range(1, 24):
            x, y, w = a[hour - 1], a[hour], b[hour]
            if x is None or y is None or w is None or abs(y - x) < 2 or abs(w) < 100:
                continue
            if (y - x) * w > 0:
                up += abs(y - x)
            else:
                down += abs(y - x)
    return down > 60 and down > 3 * up


def grid_turned(grid: Series, parts: dict[str, Series]) -> bool:
    """It seems to feed in at night and to draw at noon."""
    night_, noon = [], []
    sunny = {
        d for s in parts.values() for d, row in s.items() if (energy(row) or 0) > 3
    }
    for day in sunny & set(grid):
        row = grid[day]
        night_ += [v for h in NIGHT if (v := row[h]) is not None]
        noon += [v for h in (12, 13) if (v := row[h]) is not None]
    return (
        len(noon) > 20
        and len(night_) > 20
        and median(night_) < -50
        and median(noon) > 100
    )
