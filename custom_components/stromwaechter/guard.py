"""The guardian: reads the hourly history, runs the checks and warns.

It never switches anything.
"""

from __future__ import annotations

import logging
from collections.abc import Callable
from datetime import date, datetime, timedelta
from typing import Any

import voluptuous as vol
from homeassistant.components.recorder import get_instance, statistics
from homeassistant.core import HomeAssistant, State, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import (
    async_track_time_change,
    async_track_time_interval,
)
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from . import checks
from .const import (
    DAYS_BACK,
    DEVICE_SILENT,
    DOMAIN,
    EVENING,
    EVENT_WARNING,
    FAIR,
    GOOD,
    MORNING,
    NOTES,
    PAGES,
    POOR,
    RAN,
    REMIND_EVERY,
    RUNS_FROM,
    SENSOR_SILENT,
    STORAGE_VERSION,
    UNKNOWN,
    URGENT,
    WARNINGS,
)
from .house import SETTINGS, linked
from .notify import async_send, say

_LOGGER = logging.getLogger(__name__)
TICK = timedelta(seconds=60)
SAVE_DELAY = 5
GONE = ("unknown", "unavailable", "")
WATT = {"mW": 0.001, "W": 1, "kW": 1000, "MW": 1e6}


class PowerError(ServiceValidationError):
    """A request that is refused. `code` goes to the page."""

    def __init__(self, code: str, message: str | None = None) -> None:
        """Keep the code next to the text."""
        super().__init__(message or code)
        self.code = code


def as_float(value: Any) -> float | None:
    """A finite number, or None."""
    try:
        out = float(value)
    except (TypeError, ValueError):
        return None
    return out if out == out and abs(out) != float("inf") else None


def number(state: State | None, units: dict[str, float] | None = None) -> float | None:
    """The state as a number in our unit, or None."""
    if state is None or state.state in GONE:
        return None
    value = as_float(state.state)
    if value is None or units is None:
        return value
    return value * units.get(state.attributes.get("unit_of_measurement") or "", 1)


def when(text: str | None) -> datetime | None:
    """Read a stored time."""
    return dt_util.parse_datetime(text) if text else None


def _iso(value: Any) -> Any:
    """Dates as text, for the page and the disk."""
    if isinstance(value, dict):
        return {_iso(k): _iso(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [_iso(v) for v in value]
    if isinstance(value, date):
        return value.isoformat()
    return round(value, 3) if isinstance(value, float) else value


def read_hours(
    hass: HomeAssistant, wanted: dict[str, str], start: datetime
) -> dict[str, checks.Series]:
    """Hourly values from the long-term statistics. Runs in the executor."""
    out: dict[str, checks.Series] = {}
    for entity_id, kind in wanted.items():
        rows = statistics.statistics_during_period(
            hass, start, None, {entity_id}, "hour", {"power": "W"}, {kind}
        )
        series: checks.Series = {}
        for row in rows.get(entity_id, []):
            at = dt_util.as_local(dt_util.utc_from_timestamp(row["start"]))
            series.setdefault(at.date(), [None] * 24)[at.hour] = row.get(kind)
        out[entity_id] = series
    return out


class Guard:
    """The house, its history and its warnings."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Prepare an empty guardian."""
        self.hass = hass
        self._store: Store[dict[str, Any]] = Store(
            hass, STORAGE_VERSION, DOMAIN, private=True
        )
        self.settings: dict[str, Any] = SETTINGS({})
        # What must survive a restart: what was told, what is known, answers of the AI
        self.mem: dict[str, Any] = {}
        # Everything that was found, the oldest first
        self.found: list[dict[str, Any]] = []
        self.facts: dict[str, Any] = {}
        self.hints: list[str] = []
        self.since: str | None = None
        self.ready = False
        self.energy_price: float | None = None
        self.admin_only = False
        self._series: dict[str, checks.Series] = {}
        self._begun = dt_util.utcnow()
        self._looking = False
        self._again = False
        self._listeners: list[Callable[[bool], None]] = []
        self._stops: list[Callable[[], None]] = []

    # ---- life cycle ----

    async def async_load(self) -> None:
        """Read everything from disk."""
        data = await self._store.async_load() or {}
        try:
            self.settings = SETTINGS(data.get("settings") or {})
        except vol.Invalid as err:
            _LOGGER.error("The settings could not be read: %s", err)
        self.mem = dict(data.get("mem") or {})
        self.found = [f for f in data.get("found") or [] if isinstance(f, dict)]

    def _data(self) -> dict[str, Any]:
        return {"settings": self.settings, "mem": self.mem, "found": self.found}

    @callback
    def save(self) -> None:
        """Write soon."""
        self._store.async_delay_save(self._data, SAVE_DELAY)

    async def async_flush(self) -> None:
        """Write now."""
        await self._store.async_save(self._data())

    async def async_start(self) -> None:
        """Begin to watch."""
        self._begun = dt_util.utcnow()
        self._stops = [
            async_track_time_interval(
                self.hass, self.async_tick, TICK, cancel_on_shutdown=True
            ),
            # The hour is written a few seconds after it ends.
            async_track_time_change(self.hass, self.async_hour, minute=7, second=0),
        ]
        await self.async_look()

    @callback
    def stop_watching(self) -> None:
        """Let go of all listeners."""
        for stop in self._stops:
            stop()
        self._stops = []

    @callback
    def listen(self, listener: Callable[[bool], None]) -> Callable[[], None]:
        """Call `listener(history_changed)` on every change."""
        self._listeners.append(listener)

        @callback
        def remove() -> None:
            if listener in self._listeners:
                self._listeners.remove(listener)

        return remove

    @callback
    def tell(self, history: bool = False) -> None:
        """Tell the page and the entities."""
        for listener in [*self._listeners, *self.hass.data.get(PAGES, ())]:
            listener(history)

    # ---- history ----

    def wanted(self) -> dict[str, str]:
        """Which values of which sensors the checks need."""
        s = self.settings
        out = {e: "mean" for e in [*s["solar"], s["battery"], s["level"]] if e}
        out |= {e: "mean" for e in (s["grid"], s["house"]) if e}
        return out | {e: "max" for e in s["devices"] if e not in out}

    async def async_hour(self, _now: Any = None) -> None:
        """Every hour there is one more hour. Once a day everything is read afresh."""
        await self.async_look(whole=dt_util.now().hour == 3)

    async def async_look(self, whole: bool = False) -> None:
        """Read what is new and run all checks. Two at once would only do the same twice."""
        if self._looking:
            self._again = True
            return
        self._looking = True
        try:
            await self._look(whole)
            while self._again:
                self._again = False
                await self._look(True)
        finally:
            self._looking = False

    async def _look(self, whole: bool) -> None:
        await self._read_price()
        wanted = self.wanted()
        today = dt_util.now().date()
        old = (
            {}
            if whole
            else {k: v for k, v in self._series.items() if v and k in wanted}
        )
        fresh = {k: v for k, v in wanted.items() if k not in old}
        midnight = dt_util.start_of_local_day()
        try:
            job = get_instance(self.hass).async_add_executor_job
            new = {}
            if fresh:
                start = midnight - timedelta(days=DAYS_BACK)
                new |= await job(read_hours, self.hass, fresh, start)
            if old:
                known = {k: v for k, v in wanted.items() if k in old}
                start = midnight - timedelta(days=2)
                new |= await job(read_hours, self.hass, known, start)
        except Exception:
            _LOGGER.exception("The history could not be read")
            return
        first = today - timedelta(days=DAYS_BACK)
        self._series = {
            k: {
                d: row
                for d, row in {**old.get(k, {}), **new.get(k, {})}.items()
                if d >= first
            }
            for k in wanted
        }
        found, facts, hints = await self.hass.async_add_executor_job(self._judge, today)
        self._merge(found)
        self.facts, self.hints, self.ready = facts, hints, True
        days = [d for s in self._series.values() for d in s]
        self.since = min(days).isoformat() if days else None
        self.async_tick()
        self.save()
        self.tell(True)

    def _of(self, name: str, turned: bool = False) -> checks.Series:
        series = self._series.get(self.settings[name], {})
        if not turned:
            return series
        return {d: [None if v is None else -v for v in r] for d, r in series.items()}

    def _judge(self, today: date) -> tuple[list[dict], dict[str, Any], list[str]]:
        """All checks over the whole history. Runs in the executor."""
        s = self.settings
        grid = self._of("grid", s["grid_flip"])
        power = self._of("battery", s["battery_flip"])
        level, house = self._of("level"), self._of("house")
        parts = {e: self._series.get(e, {}) for e in s["solar"]}
        found: list[dict[str, Any]] = []
        facts: dict[str, Any] = {}
        if (s["battery"] or s["level"]) and s["grid"]:
            out, facts["battery"] = checks.battery(power, level, grid, today)
            found += out
        if len(parts) > 1:
            out, facts["solar_part"] = checks.solar_parts(parts, today)
            found += out
        if parts:
            # Days on which Home Assistant ran, seen from any other sensor
            others = [self._series[e] for e in self._series if e not in parts]
            running = {d for x in others or list(parts.values()) for d in x}
            out, facts["no_solar"] = checks.no_solar(parts, running, today)
            found += out
        if s["house"]:
            out, facts["night"] = checks.night(house, today)
            nights = facts["night"].pop("nights")
            facts["night"]["nights"] = dict(list(nights.items())[-60:])
            found += out
        for entity_id in s["devices"]:
            series = self._series.get(entity_id, {})
            for item in checks.pauses(series, int(s["device_hours"]), RAN, today):
                found.append({**item, "part": entity_id})
        hints = []
        if checks.battery_turned(power, level):
            hints.append("battery_flip")
        if checks.grid_turned(grid, parts):
            hints.append("grid_flip")
        found.sort(key=lambda f: f["start"])
        return _iso(found), _iso(facts), hints

    def _merge(self, found: list[dict[str, Any]]) -> None:
        """What is older than the history stays as it was noted."""
        first = min((d for s in self._series.values() for d in s), default=None)
        old = [
            f for f in self.found if f["end"] and first and f["end"] < first.isoformat()
        ]
        self.found = [*old, *found][-NOTES:]

    async def _read_price(self) -> None:
        """The price of the Energy dashboard."""
        self.energy_price = None
        if "energy" not in self.hass.config.components:
            return
        # Imported here: Home Assistant can run without it.
        from homeassistant.components.energy.data import async_get_manager

        data = (await async_get_manager(self.hass)).data or {}
        for source in data.get("energy_sources", []):
            if source.get("type") != "grid":
                continue
            for flow in [source, *(source.get("flow_from") or [])]:
                fixed = as_float(flow.get("number_energy_price"))
                live = number(
                    self.hass.states.get(flow.get("entity_energy_price") or "")
                )
                if self.energy_price is None:
                    self.energy_price = live if live is not None else fixed

    def price(self) -> float | None:
        """What a kWh costs."""
        own = self.settings["price"]
        return own if own is not None else self.energy_price

    # ---- warnings ----

    @staticmethod
    def key(item: dict[str, Any]) -> str:
        """One thing that happened once."""
        return f"{item['id']}|{item.get('part') or ''}|{item['start']}"

    def money(self, item: dict[str, Any]) -> float | None:
        """What it cost so far. None when a price is missing."""
        price, feed_in = self.price(), self.settings["feed_in"]
        kwh = item.get("kwh")
        if price is None or kwh is None:
            return None
        if item["id"] == "night":
            return kwh * price
        if item["id"] == "battery":
            return None if feed_in is None else kwh * max(price - feed_in, 0)
        return None

    def _quiet_since(self, entity_id: str) -> datetime:
        """Since when a sensor says nothing. Kept over a restart."""
        text = dt_util.utcnow().isoformat(timespec="seconds")
        return when(self.mem.setdefault("quiet", {}).setdefault(entity_id, text))

    def live(self) -> list[dict[str, Any]]:
        """Everything that is wrong now, whether you know about it or not."""
        out = [f for f in self.found if f["end"] is None]
        now = dt_util.utcnow()
        seen = self.mem.setdefault("seen", {})
        for entity_id in self.settings["devices"]:
            state = self.hass.states.get(entity_id)
            watts = number(state, WATT)
            if watts is None:
                since = self._quiet_since(entity_id)
                told = self.mem.get("told") or {}
                if key := next(
                    (k for k in told if k.startswith(f"device|{entity_id}|")), None
                ):
                    # It stood still and now it says nothing: that is not good news.
                    start = key.rpartition("|")[2]
                    out.append(
                        {"id": "device", "part": entity_id, "start": start, "end": None}
                    )
                    continue
                if now - since >= timedelta(hours=DEVICE_SILENT):
                    out.append(
                        {
                            "id": "device_silent",
                            "part": entity_id,
                            "start": since.isoformat(timespec="minutes"),
                            "end": None,
                        }
                    )
                continue
            quiet = self.mem.setdefault("quiet", {}).pop(entity_id, None)
            if quiet and now - when(quiet) > timedelta(minutes=30):
                # It may have run while nobody could see it.
                seen[entity_id] = now.isoformat(timespec="seconds")
            if watts >= RUNS_FROM or entity_id not in seen:
                seen[entity_id] = now.isoformat(timespec="seconds")
                continue
            last = when(seen[entity_id])
            limit = timedelta(hours=self.settings["device_hours"])
            # After a start it gets a little time to show that it runs.
            if now - last >= limit and now - self._begun >= timedelta(minutes=30):
                out.append(
                    {
                        "id": "device",
                        "part": entity_id,
                        "start": last.isoformat(timespec="minutes"),
                        "end": None,
                    }
                )
        for name in ("battery", "level", "grid", "house"):
            entity_id = self.settings[name]
            if not entity_id:
                continue
            if number(self.hass.states.get(entity_id)) is not None:
                self.mem.setdefault("quiet", {}).pop(entity_id, None)
                continue
            since = self._quiet_since(entity_id)
            if now - since >= timedelta(hours=SENSOR_SILENT):
                out.append(
                    {
                        "id": "silent",
                        "part": entity_id,
                        "start": since.isoformat(timespec="minutes"),
                        "end": None,
                    }
                )
        return out

    def warnings(self) -> list[dict[str, Any]]:
        """What is wrong and not yet known, the worst first."""
        known = self.mem.get("known") or {}
        rows = [f for f in self.live() if self.key(f) not in known]
        return sorted(rows, key=lambda f: list(WARNINGS).index(f["id"]))

    def level(self) -> str:
        """One of good, fair, poor, unknown."""
        if not linked(self.settings) or not self.ready:
            return UNKNOWN
        levels = [WARNINGS[f["id"]] for f in self.warnings()]
        return POOR if POOR in levels else FAIR if levels else GOOD

    @callback
    def async_tick(self, _now: Any = None) -> None:
        """Every minute: the devices, the messages, the page."""
        if self.ready:
            self._speak(self.warnings())
        self.tell()

    @callback
    def _speak(self, rows: list[dict[str, Any]]) -> None:
        """Tell each thing once, remind once a week, and say when it is over."""
        told: dict[str, dict[str, Any]] = self.mem.setdefault("told", {})
        now = dt_util.now()
        today = now.date()
        day = MORNING <= now.hour < EVENING
        changed = False
        by_key = {self.key(f): f for f in rows}
        for key, item in by_key.items():
            if key in told:
                due = date.fromisoformat(told[key]["on"]) + timedelta(days=REMIND_EVERY)
                if self.settings["remind"] and day and today >= due:
                    self._send([say(self.hass, "still"), self.words(item)])
                    told[key]["on"], changed = today.isoformat(), True
                continue
            if not day and item["id"] not in URGENT:
                continue
            self._send([self.words(item)])
            told[key] = {"on": today.isoformat(), "id": item["id"]}
            told[key]["part"] = item.get("part")
            changed = True
            self.hass.bus.async_fire(
                EVENT_WARNING,
                {
                    "warning": item["id"],
                    "level": WARNINGS[item["id"]],
                    "entity_id": item.get("part"),
                    "since": item["start"],
                },
            )
        running = {self.key(f) for f in self.live()}
        for key in [k for k in told if k not in running]:
            item = told.pop(key)
            (self.mem.get("ai") or {}).pop(key, None)
            changed = True
            if (self.mem.get("known") or {}).pop(key, None):
                # You knew about it, so its end is no news.
                self.mem.setdefault("noted", {})[key] = today.isoformat()
                continue
            # Something that turned into the new normal is not repaired.
            row = next((f for f in self.found if self.key(f) == key), {})
            if self.settings["notify_clear"] and not row.get("used_to"):
                name = say(self.hass, f"n_{item['id']}", name=self.name(item))
                self._send([say(self.hass, "clear", name=name)])
        for key in [k for k in self.mem.get("known") or {} if k not in running]:
            self.mem["known"].pop(key)
            self.mem.setdefault("noted", {})[key] = today.isoformat()
            changed = True
        if changed:
            self.save()

    def name(self, item: dict[str, Any]) -> str:
        """The name of a sensor, without the words that every meter has."""
        part = item.get("part")
        state = self.hass.states.get(part) if part else None
        return state.name if state else part or ""

    def words(self, item: dict[str, Any]) -> str:
        """One warning as a message."""
        kwh = item.get("kwh") or 0
        text = say(
            self.hass,
            item["id"],
            name=self.name(item),
            days=self.days(item),
            kwh=f"{kwh:.0f}",
            watts=f"{item.get('watts') or 0:.0f}",
            less=f"{(1 - min(item.get('ratio') or 0, 1)) * 100:.0f}",
            hours=f"{self.settings['device_hours']:g}",
        )
        price = self.price()
        if item["id"] == "night" and price is not None:
            year = (item.get("watts") or 0) * 8.76 * price
            text += " " + say(
                self.hass, "year", money=f"{year:.0f} {self.hass.config.currency}"
            )
        return text

    @staticmethod
    def days(item: dict[str, Any]) -> int:
        """How many days it lasts, the first one included."""
        start = date.fromisoformat(item["start"][:10])
        end = item.get("end")
        last = date.fromisoformat(end[:10]) if end else dt_util.now().date()
        return (last - start).days + (0 if end else 1)

    def _send(self, lines: list[str]) -> None:
        if targets := self.settings["notify"]:
            self.hass.async_create_task(
                async_send(self.hass, targets, "\n".join(lines))
            )

    async def async_test(self, targets: list[str]) -> list[str]:
        """Send a test message. Returns who was not reached."""
        try:
            targets = SETTINGS({"notify": targets})["notify"]
        except vol.Invalid as err:
            raise PowerError("invalid", str(err)) from err
        if not targets:
            raise PowerError("no_target")
        return await async_send(self.hass, targets, say(self.hass, "test"))

    # ---- requests of the page ----

    async def async_save_settings(self, data: dict[str, Any]) -> None:
        """Check, keep and look back at once."""
        try:
            settings = SETTINGS(data)
        except vol.Invalid as err:
            raise PowerError("invalid", str(err)) from err
        before, self.settings = self.settings, settings
        for name in ("quiet", "seen"):
            rows = self.mem.get(name) or {}
            self.mem[name] = {k: v for k, v in rows.items() if k in self.wanted()}
        # Only the messages changed: nothing to look back for.
        rest = ("notify", "notify_clear", "remind", "price", "feed_in")
        if any(before[k] != settings[k] for k in settings if k not in rest):
            self.ready = False
            self.found = []
            await self.async_look()
            if not self.ready:
                raise PowerError("no_history")
        await self.async_flush()
        self.tell(True)

    @callback
    def set_known(self, key: str, known: bool) -> None:
        """You know about it: no more warnings, until it is over."""
        if not any(self.key(f) == key for f in self.live()):
            raise PowerError("not_found")
        rows = self.mem.setdefault("known", {})
        if known:
            rows[key] = dt_util.now().date().isoformat()
        else:
            rows.pop(key, None)
        self.save()
        self.tell(True)

    @callback
    def set_noted(self, keys: list[str], noted: bool) -> None:
        """You have read about it: it moves into the history."""
        past = {self.key(f) for f in self.found if f["end"]}
        if not past.issuperset(keys):
            raise PowerError("not_found")
        rows = self.mem.setdefault("noted", {})
        for key in keys:
            if noted:
                rows[key] = dt_util.now().date().isoformat()
            else:
                rows.pop(key, None)
        self.save()
        self.tell(True)

    async def async_night(self) -> list[dict[str, Any]]:
        """Which meters draw power at night, and which of them draw more than before."""
        main = {k for k in self.wanted() if k not in self.settings["devices"]}
        registry = er.async_get(self.hass)

        def device(entity_id: str) -> str | None:
            entry = registry.async_get(entity_id)
            return entry.device_id if entry else None

        # Inverter, battery and grid meter have many sensors for the same power.
        same = {device(e) for e in main} - {None}
        names = await self._device_names(device)
        ids = await statistics.async_list_statistic_ids(self.hass, None, "mean")
        wanted = {
            r["statistic_id"]: "mean"
            for r in ids
            if r.get("unit_class") == "power"
            and r["statistic_id"] not in main
            and device(r["statistic_id"]) not in same
            and self.hass.states.get(r["statistic_id"])
        }
        start = dt_util.start_of_local_day() - timedelta(days=35)
        data = await get_instance(self.hass).async_add_executor_job(
            read_hours, self.hass, wanted, start
        )
        most = (self.facts.get("night") or {}).get("last") or 1e9
        rows = self._night_rows(data, dt_util.now().date(), most)
        for row in rows:
            row["name"] = names.get(device(row["entity_id"])) or row["name"]
        return rows

    async def _device_names(
        self, device: Callable[[str], str | None]
    ) -> dict[str | None, str]:
        """What you call your devices in the Energy dashboard."""
        if "energy" not in self.hass.config.components:
            return {}
        from homeassistant.components.energy.data import async_get_manager

        data = (await async_get_manager(self.hass)).data or {}
        out: dict[str | None, list[str]] = {}
        for item in data.get("device_consumption") or []:
            if item.get("name") and (key := device(item["stat_consumption"])):
                out.setdefault(key, []).append(item["name"])
        # A double switch has two names: then the name of the sensor says more.
        return {k: v[0] for k, v in out.items() if len(v) == 1}

    def _night_rows(
        self, data: dict[str, checks.Series], today: date, most: float
    ) -> list[dict[str, Any]]:
        out = []
        for entity_id, series in data.items():
            nights = {}
            for day, row in series.items():
                values = [v for h in checks.NIGHT if (v := row[h]) is not None]
                if len(values) >= 3:
                    nights[day] = sum(values) / len(values)
            new = [v for d, v in nights.items() if (today - d).days < 3]
            old = [v for d, v in nights.items() if (today - d).days >= 7]
            if not new:
                continue
            now = checks.median(new)
            before = checks.median(old) if len(old) >= 7 else None
            if now < 2 or now > most * 0.8:
                continue
            state = self.hass.states.get(entity_id)
            out.append(
                {
                    "entity_id": entity_id,
                    "name": state.name if state else entity_id,
                    "watts": round(now, 1),
                    "before": None if before is None else round(before, 1),
                }
            )
        return sorted(out, key=lambda r: -r["watts"])[:15]

    # ---- views ----

    def snapshot(self) -> dict[str, Any]:
        """Everything the page shows."""
        known = self.mem.get("known") or {}
        ai = self.mem.get("ai") or {}
        noted = self.mem.get("noted") or {}

        def row(item: dict[str, Any]) -> dict[str, Any]:
            key = self.key(item)
            return {
                **item,
                "key": key,
                "name": self.name(item),
                "level": WARNINGS[item["id"]],
                "days": self.days(item),
                "money": self.money(item),
                "known": known.get(key),
                "noted": noted.get(key),
                "ai": ai.get(key),
            }

        live = [row(f) for f in self.live()]
        return {
            "ready": self.ready,
            "linked": linked(self.settings),
            "level": self.level(),
            "warnings": [row(f) for f in self.warnings()],
            "known": [f for f in live if f["known"]],
            "past": [row(f) for f in reversed(self.found) if f["end"]],
            "facts": self.facts,
            "hints": self.hints,
            "empty": [e for e in self._series if not self._series[e]],
            "since": self.since,
            "seen": self.mem.get("seen") or {},
            "settings": self.settings,
            "price": self.price(),
            "price_auto": self.energy_price,
            "currency": self.hass.config.currency,
        }

    def export(self) -> dict[str, Any]:
        """Settings and findings, for a backup."""
        return self._data()
