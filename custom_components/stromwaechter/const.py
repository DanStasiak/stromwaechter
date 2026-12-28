"""Constants for Stromwächter."""

from __future__ import annotations

DOMAIN = "stromwaechter"
VERSION = "0.3.0"
STORAGE_VERSION = 1
CONF_ADMIN_ONLY = "admin_only"
URL_STATIC = "/stromwaechter_static"

# Open pages. They outlive a reload of the integration.
PAGES = f"{DOMAIN}_pages"

EVENT_WARNING = f"{DOMAIN}_warning"

GOOD, FAIR, POOR, UNKNOWN = "good", "fair", "poor", "unknown"

# How bad each warning is.
WARNINGS = {
    "battery": POOR,
    "no_solar": POOR,
    "device": POOR,
    "solar_part": FAIR,
    "floor": FAIR,
    "device_more": FAIR,
    "night": FAIR,
    "device_silent": FAIR,
    "silent": FAIR,
}
# These may wake you up. The others wait for the morning.
URGENT = {"device", "device_silent"}
MORNING, EVENING = 8, 21
REMIND_EVERY = 7  # days

DAYS_BACK = 400
MAX_PARTS = 6
MAX_DEVICES = 10
RUNS_FROM = 5  # watts, from here on a freezer counts as running
RAN = 1  # the same for the hourly means of the past
DEVICE_SILENT = 2  # hours without a reading
SENSOR_SILENT = 24  # hours
NOTES = 60  # findings kept
DAYS_SHOWN = 120  # in the chart of one finding
AROUND = 7  # days before and after it
