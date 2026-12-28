<p align="center"><img src="https://raw.githubusercontent.com/DanStasiak/stromwaechter/main/custom_components/stromwaechter/brand/logo%402x.png" width="440" alt="Stromwächter"></p>

<p align="center"><b>Der Wächter für deinen Strom in Home Assistant.</b><br>Er meldet sich, wenn etwas still aufhört zu arbeiten oder still Geld kostet.</p>

[English](README.md)

<p align="center"><img src="https://raw.githubusercontent.com/DanStasiak/stromwaechter/main/docs/page-de.webp" width="820" alt="Die Seite von Stromwächter"></p>

## Warum
Eine Hausbatterie stand 65 sonnige Tage lang still. Der Strom ging für wenig Geld ins Netz und kam für viel Geld zurück. Alle Zahlen standen die ganze Zeit in Home Assistant, aber niemand sieht jeden Tag auf Diagramme. Stromwächter schon. Er hätte es am zweiten Tag gesagt.

## Was er kann
- **Batterie:** Sie lädt nicht, obwohl Solarstrom übrig ist.
- **Batterie hört früh auf:** Sie behält die Hälfte für sich, während du Strom kaufst, zum Beispiel weil jemand eine Reserve eingestellt hat.
- **Teile der Solaranlage:** Ein Strang, eine Dachseite oder ein Wechselrichter fällt hinter die anderen zurück.
- **Solarstrom:** gar keiner, obwohl die Sonne welchen liefern müsste.
- **Nacht:** Das Haus braucht in seiner ruhigsten Stunde mehr als sonst, also läuft etwas Neues rund um die Uhr.
- **Gefrier- und Kühlschränke:** Einer lief seit Stunden nicht, sein Zähler ist verstummt, oder er braucht viel mehr als sonst, etwa bei offener Tür.
- **Er blickt zurück.** Gleich nach dem Einrichten liest er bis zu 400 Tage deiner Aufzeichnungen und zeigt, was er wann bemerkt hätte. So siehst du sofort, ob er zu deinem Haus passt. Was du gelesen hast, wandert mit einem Tipp in den Verlauf.
- **Die Tage hinter jedem Fund** als kleine Diagramme und als Zahlen zum Kopieren für den Installateur.
- **Deine Monate:** verbraucht, erzeugt, gekauft und verkauft, neben denselben Tagen im Jahr davor. Auf Wunsch einmal im Monat als Nachricht.
- **Wie viel in deine Batterie passt**, aus deinen eigenen Messwerten berechnet, jetzt und vor einem Jahr.
- **Dein Wechselrichter und deine Batterie auf einer Seite:** Status, Ertrag und Leistung, Spannung und Stromstärke jedes Teils und jeder Phase. Die Sensoren findet er selbst.
- **Was zieht nachts Strom?** Eine Liste deiner Geräte mit Zähler, welche mehr ziehen als vorher, und wie viel durch gar keinen Zähler läuft.
- **Mit KI erklären (freiwillig).** Mit einem [AI Task](https://www.home-assistant.io/integrations/ai_task/) in Home Assistant nennt ein Knopf wahrscheinliche Ursachen, was du zuerst ansehen solltest, und schreibt eine Nachricht an den Installateur. Du verschickst sie selbst.
- **Nachrichten** aufs Handy, per WhatsApp oder E-Mail: eine für jede Sache, einmal in der Woche eine Erinnerung und eine, wenn wieder alles gut ist. Ein Gefrierschrank kann nicht warten, alles andere kommt am Tag.
- **Eine Karte für deine Dashboards.** Deutsch und Englisch, hell und dunkel, Handy und Computer.

Er passt nur auf und rät. Er schaltet nie etwas. Die Prüfungen sind einfaches Rechnen bei dir zu Hause: keine Cloud, kein Konto, keine KI.

Er ist kein weiteres Energiediagramm und schaltet keine Geräte ein, wenn die Sonne scheint. Das können Home Assistant und andere Integrationen gut.

## Was du brauchst
Eines davon reicht. Alles sind Sensoren in **Watt**, die Statistiken schreiben, wie es die meisten tun:

| Für diese Prüfung | brauchst du |
|---|---|
| Solarstrom | die Leistung deiner Solaranlage |
| Teile der Solaranlage | je einen Sensor für jeden Strang, jede Seite oder jeden Wechselrichter |
| Batterie | Leistung oder Füllstand der Batterie, dazu die Leistung aus dem Netz |
| Nacht | den Verbrauch des ganzen Hauses; ohne Solaranlage passt auch der Netzsensor |
| Gefrier- und Kühlschränke | eine Steckdose, die Leistung misst |

## Installieren
[![In Home Assistant öffnen](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=DanStasiak&repository=stromwaechter&category=integration)

1. Tippe auf den Knopf oben, oder trage `https://github.com/DanStasiak/stromwaechter` im Marketplace als eigenes Repository ein. Installiere **Stromwächter** und starte Home Assistant neu.
2. Einstellungen, Geräte & Dienste, Integration hinzufügen, **Stromwächter**.
3. Öffne Stromwächter in der Seitenleiste und tippe auf **Sensoren auswählen**. Was dein Energie-Dashboard kennt, ist schon eingetragen.

Zählt ein Sensor andersherum, merkt Stromwächter das und bietet an, ihn umzudrehen.

## Die Karte
```yaml
type: custom:stromwaechter-card
# title: Unser Strom
# compact: true       # eine Zeile, mehr nur, wenn etwas nicht stimmt
# night: false        # das Diagramm der Nächte ausblenden
# ai: false           # die KI ausblenden
# language: de
```

<p align="center"><img src="https://raw.githubusercontent.com/DanStasiak/stromwaechter/main/docs/cards-de.webp" width="820" alt="Die Karte, mit einer Warnung und ohne"></p>

## Wie er urteilt
| Warnung | Wann |
|---|---|
| Batterie lädt nicht | an zwei Tagen gingen mehr als 3 kWh ins Netz, während die Batterie nicht voll war und weniger als 0,3 kWh aufnahm |
| Batterie hört früh auf | an drei Tagen ruhte sie drei Stunden oder länger mindestens 15 % höher als vorher, während das Haus mehr als 200 W kaufte |
| Teil der Solaranlage lässt nach | in seinen besten Stunden aus zwei Wochen bringt er weniger als 80 % von dem, was die anderen Teile erwarten lassen, drei Tage hintereinander |
| Kein Solarstrom | ein ganzer Tag ohne, in den dunklen Wochen fünf Tage, wegen Schnee |
| Mehr in der Nacht | drei Nächte mindestens 100 W (änderbar) und 35 % über dem Üblichen, in der ruhigsten Stunde zwischen 1 und 5 Uhr |
| Gefrierschrank steht still | er zog länger als deine Grenze weniger als 5 W, zu Beginn 5 Stunden |
| Gefrierschrank braucht mehr | zwei ganze Tage mindestens 60 % und 0,3 kWh mehr als in den vier Wochen davor |
| Kein Messwert | der Zähler eines Gefrierschranks 2 Stunden, ein anderer Sensor einen Tag |

## Was er nicht kann
- Kleines sehen: Weniger als etwa 200 W in der Nacht oder weniger als etwa ein Viertel eines Solarteils bleibt oft unbemerkt.
- Teile der Solaranlage im tiefen Winter vergleichen. Die Seite sagt dir, wann die Sonne zu schwach ist.
- Einen Verlust bemerken, der alle Solarteile gleich trifft. Er zeigt, wie viel in die Batterie passt, warnt aber nicht davor.
- Schnee von einer Störung unterscheiden. Er sagt, was er sah, und du siehst nach.
- Dich warnen, während Home Assistant oder dein Internet aus ist.

## Gut zu wissen
- Überlass Arbeiten an Solaranlage, Batterie und Sicherungskasten einem Elektriker.
- Wenn du die KI fragst, gehen die Zahlen dieser Warnung und die Namen deiner Zähler an die KI, die du gewählt hast, und dieser Dienst kann dafür Geld verlangen. Sie rät nur und kann sich irren.
- Für eigene Automationen gibt es den Binärsensor **Aufmerksamkeit** und das Ereignis `stromwaechter_warning`.

## Die Familie
<p align="center"><img src="https://raw.githubusercontent.com/DanStasiak/stromwaechter/main/docs/family.webp" width="820" alt="Die fünf Wächter nebeneinander"></p>

[Blattwächter](https://github.com/DanStasiak/blattwaechter), [Wasserwächter](https://github.com/DanStasiak/wasserwaechter), [Luftwächter](https://github.com/DanStasiak/luftwaechter-ha) und [Spawächter](https://github.com/DanStasiak/spawaechter) passen auf Pflanzen, Wasser, Luft und den Whirlpool auf. Jeder arbeitet allein. Zusammen teilen sie eine Leiste, ein Aussehen und eine Sprache. Wie sie miteinander reden: [FAMILY.md](https://github.com/DanStasiak/wasserwaechter/blob/main/docs/FAMILY.md). Zum Ausprobieren gibt es ein kleines Haus auf [stasiak.net](https://www.stasiak.net/de.html#house).

## Unterstützen
Stromwächter ist kostenlos. Wenn er in deinem Haus etwas findet: [spendier mir einen Kaffee](https://buymeacoffee.com/dstasiak) oder [nimm PayPal](https://paypal.biz/DanStasiak). Mehr von mir: [stasiak.net](https://www.stasiak.net).

MIT-Lizenz. Schriften: Figtree und Gabarito, SIL Open Font License.
