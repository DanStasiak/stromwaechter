"""Messages to a phone or a messenger, in the words of a person."""

from __future__ import annotations

import logging
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

# English, German
TEXT = {
    "battery": (
        "Your battery has not charged for {days} days, although there was solar power to spare. About {kwh} kWh were sold and bought back instead. Please look at its display or app.",
        "Deine Batterie lädt seit {days} Tagen nicht, obwohl Solarstrom übrig war. Etwa {kwh} kWh wurden stattdessen verkauft und zurückgekauft. Bitte sieh auf ihr Display oder in ihre App.",
    ),
    "no_solar": (
        "No solar power for {days} days. In winter snow can be the reason. Otherwise please look at the inverter and its breaker.",
        "Seit {days} Tagen kein Solarstrom. Im Winter kann Schnee der Grund sein. Sonst sieh bitte nach dem Wechselrichter und seiner Sicherung.",
    ),
    "solar_part": (
        "{name} makes about {less} % less than usual, compared with the rest of your solar system. Please look for shade, dirt or a fault.",
        "{name} bringt etwa {less} % weniger als sonst, verglichen mit dem Rest deiner Solaranlage. Bitte sieh nach Schatten, Schmutz oder einer Störung.",
    ),
    "night": (
        "Your house has used about {watts} W more than usual every night for {days} days. Something new seems to run around the clock.",
        "Dein Haus braucht seit {days} Tagen jede Nacht etwa {watts} W mehr als sonst. Etwas Neues scheint rund um die Uhr zu laufen.",
    ),
    "floor": (
        "Your battery has stopped at about {floor} % for {days} days, although the house was buying power. It used to go down to about {usual} %. Somebody may have set a reserve for power cuts. Please look in its app whether you want that.",
        "Deine Batterie hört seit {days} Tagen bei etwa {floor} % auf, obwohl das Haus Strom kaufte. Früher ging sie bis etwa {usual} %. Vielleicht hat jemand eine Reserve für Stromausfälle eingestellt. Bitte sieh in ihrer App nach, ob du das willst.",
    ),
    "device_more": (
        "{name} needs about {daily} kWh a day, usually {usual_kwh}. Please check that the door closes tightly, and look for ice.",
        "{name} braucht etwa {daily} kWh am Tag, üblich sind {usual_kwh}. Bitte prüfe, ob die Tür dicht schließt, und sieh nach Eis.",
    ),
    "year": (
        "That would cost up to {money} a year.",
        "Das kostet im Jahr bis zu {money}.",
    ),
    "device": (
        "{name} has not run for more than {hours} hours. Please check that it has power and is still cold.",
        "{name} lief seit mehr als {hours} Stunden nicht. Bitte prüfe, ob das Gerät Strom hat und noch kalt ist.",
    ),
    "device_silent": (
        "{name} gives no reading. Either the meter is offline or the device has no power. Please have a look.",
        "{name} liefert keinen Wert. Entweder ist der Zähler offline oder das Gerät hat keinen Strom. Bitte sieh nach.",
    ),
    "silent": (
        "{name} has given no reading for a day. Until it does, I cannot watch everything.",
        "{name} liefert seit einem Tag keinen Wert. Bis dahin kann ich nicht auf alles aufpassen.",
    ),
    "n_battery": ("The battery", "Die Batterie"),
    "n_floor": ("The battery", "Die Batterie"),
    "n_device_more": ("{name}", "{name}"),
    "n_no_solar": ("The solar system", "Die Solaranlage"),
    "n_solar_part": ("{name}", "{name}"),
    "n_night": ("The use at night", "Der Verbrauch in der Nacht"),
    "n_device": ("{name}", "{name}"),
    "n_device_silent": ("{name}", "{name}"),
    "n_silent": ("{name}", "{name}"),
    "clear": ("{name}: all is well again.", "{name}: wieder alles in Ordnung."),
    "still": ("Still open.", "Noch offen."),
    "month": (
        "{month}: the house used {house} kWh.",
        "{month}: Das Haus brauchte {house} kWh.",
    ),
    "month_no_house": ("{month}", "{month}"),
    "before": ("A year earlier: {kwh} kWh.", "Im Jahr davor: {kwh} kWh."),
    "solar": ("The sun gave {kwh} kWh.", "Die Sonne gab {kwh} kWh."),
    "bought": ("Bought: {kwh} kWh.", "Gekauft: {kwh} kWh."),
    "cost": ("That is about {money}.", "Das sind etwa {money}."),
    "sold": ("Sold: {kwh} kWh.", "Verkauft: {kwh} kWh."),
    "own": (
        "{share} % of your power was your own.",
        "{share} % deines Stroms waren dein eigener.",
    ),
    "test": (
        "Your electricity is being watched. This is a test message.",
        "Dein Strom wird bewacht. Das ist eine Testnachricht.",
    ),
}


MONTHS = (
    "January February March April May June July August September October November December",
    "Januar Februar März April Mai Juni Juli August September Oktober November Dezember",
)


def month_name(hass: HomeAssistant, number: int) -> str:
    """The month in the language of this Home Assistant."""
    german = hass.config.language.startswith("de")
    return MONTHS[1 if german else 0].split()[number - 1]


def say(hass: HomeAssistant, kind: str, **more: Any) -> str:
    """One text in the language of this Home Assistant."""
    return TEXT[kind][1 if hass.config.language.startswith("de") else 0].format(**more)


async def async_send(
    hass: HomeAssistant, targets: list[str], message: str
) -> list[str]:
    """Send it to all. Returns those it did not reach."""
    failed = []
    for target in targets:
        data: dict[str, Any] = {"title": "Stromwächter", "message": message}
        name = target.removeprefix("notify.")
        if name.startswith("mobile_app_"):
            # A tap on the message opens the page.
            page = f"/{DOMAIN}"
            data["data"] = {"url": page, "clickAction": page, "group": DOMAIN}
        try:
            if hass.states.get(target):
                await hass.services.async_call(
                    "notify",
                    "send_message",
                    {"entity_id": target, **data},
                    blocking=True,
                )
            elif hass.services.has_service("notify", name):
                await hass.services.async_call("notify", name, data, blocking=True)
            else:
                raise HomeAssistantError("not found")
        except Exception as err:  # noqa: BLE001 - one bad target must not stop the rest
            _LOGGER.warning("No message to %s: %s", target, err)
            failed.append(target)
    return failed
