<p align="center"><img src="https://raw.githubusercontent.com/DanStasiak/stromwaechter/main/custom_components/stromwaechter/brand/logo%402x.png" width="440" alt="Stromwächter"></p>

<p align="center"><b>The guardian for your electricity in Home Assistant.</b><br>It speaks up when something quietly stops working or quietly costs money.</p>

[Deutsch](README.de.md)

<p align="center"><img src="https://raw.githubusercontent.com/DanStasiak/stromwaechter/main/docs/page.webp" width="820" alt="The page of Stromwächter"></p>

## Why
A home battery stood still for 65 sunny days. The power went to the grid for little money and came back for a lot. Every number was in Home Assistant the whole time, but nobody looks at charts every day. Stromwächter does. It would have said so on the second day.

## What it does
- **Battery:** it does not charge although there is solar power to spare.
- **Battery stops early:** it keeps half of its power back while you buy from the grid, for example because somebody set a reserve.
- **Solar parts:** one string, roof side or inverter falls behind the others.
- **Solar power:** none at all, although the sun should give some.
- **Night:** the house uses more than usual in its quietest hour, so something new runs around the clock.
- **Freezers and fridges:** one has not run for hours, its meter has gone silent, or it needs far more than usual, as with a door left ajar.
- **It looks back.** Right after the set-up it reads up to 400 days of your history and shows what it would have noticed, and when. So you see at once whether it fits your house. What you have read moves into a history with one tap.
- **The days behind every finding** as small charts, and as numbers to copy for the installer.
- **Your months:** used, made, bought and sold, next to the same days a year earlier. On request once a month as a message.
- **How much fits into your battery**, worked out from your own readings, now and a year ago.
- **Your inverter and your battery on one page:** status, yield, and power, voltage and current of every part and phase. The sensors are found by themselves.
- **What draws power at night?** A list of your metered devices, which of them draw more than before, and how much goes through no meter at all.
- **Explain with AI (optional).** With an [AI Task](https://www.home-assistant.io/integrations/ai_task/) in Home Assistant, a button names likely causes, what to look at first, and writes a message to the installer. You send it yourself.
- **Messages** to your phone, WhatsApp or e-mail: once for each thing, a reminder once a week, and one when all is well again. A freezer cannot wait, everything else comes in the daytime.
- **A card for your dashboards.** English and German, light and dark, phone and desktop.

It only watches and advises. It never switches anything. The checks are plain arithmetic at home: no cloud, no account, no AI.

It is not another chart of your energy, and it does not switch devices when the sun shines. Home Assistant and other integrations do that well.

## What you need
One of these is enough. All of them are sensors in **watts** that record statistics, as most do:

| For this check | You need |
|---|---|
| Solar power | the power of your solar system |
| Solar parts | one sensor for each string, side or inverter |
| Battery | power or level of the battery, and power from the grid |
| Night | the use of the whole house; without a solar system the grid sensor will do |
| Freezers and fridges | a plug that measures power |

## Install
[![Open in Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=DanStasiak&repository=stromwaechter&category=integration)

1. Tap the button above, or add `https://github.com/DanStasiak/stromwaechter` in the Marketplace as your own repository. Install **Stromwächter** and restart Home Assistant.
2. Settings, Devices & services, Add integration, **Stromwächter**.
3. Open Stromwächter in the sidebar and tap **Choose sensors**. What your Energy dashboard knows is filled in.

If a sensor counts the other way round, Stromwächter notices and offers to turn it.

## The card
```yaml
type: custom:stromwaechter-card
# title: Electricity
# compact: true       # one line, more only when something is wrong
# night: false        # hide the chart of the nights
# ai: false           # hide the AI
# language: de
```

<p align="center"><img src="https://raw.githubusercontent.com/DanStasiak/stromwaechter/main/docs/cards.webp" width="820" alt="The card, with a warning and without"></p>

## How it judges
| Warning | When |
|---|---|
| Battery does not charge | on two days more than 3 kWh went to the grid, while the battery was not full and took in less than 0.3 kWh |
| Battery stops early | on three days, for three hours or more, it rested at least 15 % higher than before while the house bought more than 200 W |
| Solar part falls behind | in its best hours of two weeks it makes less than 80 % of what the other parts lead to expect, three days in a row |
| No solar power | one whole day without any, in the dark weeks five days, because of snow |
| More at night | three nights at least 100 W (you can change that) and 35 % above usual, in the quietest hour between 1 and 5 |
| Freezer stands still | it drew less than 5 W for longer than your limit, 5 hours to begin with |
| Freezer needs more | two whole days at least 60 % and 0.3 kWh above the four weeks before |
| No reading | a freezer meter for 2 hours, another sensor for a day |

## What it cannot do
- See small things: less than about 200 W at night, or less than about a quarter of a solar part, often stays unnoticed.
- Compare solar parts in deep winter. The page tells you when the sun is too weak.
- Notice a loss that hits all solar parts alike. It shows how much fits into the battery, but does not warn about it.
- Tell snow from a fault. It tells you what it saw, and you look.
- Warn you while Home Assistant or your internet is off.

## Good to know
- Leave work on solar system, battery and fuse box to an electrician.
- When you ask the AI, the numbers of that warning and the names of your meters go to the AI you chose, and that service may charge for it. It only advises and can be wrong.
- The binary sensor **Attention** and the event `stromwaechter_warning` are there for your own automations.

## The family
<p align="center"><img src="https://raw.githubusercontent.com/DanStasiak/stromwaechter/main/docs/family.webp" width="820" alt="The five guardians side by side"></p>

[Blattwächter](https://github.com/DanStasiak/blattwaechter), [Wasserwächter](https://github.com/DanStasiak/wasserwaechter), [Luftwächter](https://github.com/DanStasiak/luftwaechter-ha) and [Spawächter](https://github.com/DanStasiak/spawaechter) watch over plants, water, air and the hot tub. All of them work alone. Together they share one bar, one look and one language. How they talk to each other: [FAMILY.md](https://github.com/DanStasiak/wasserwaechter/blob/main/docs/FAMILY.md). Try them in the small house on [stasiak.net](https://www.stasiak.net/#house).

## Support
Stromwächter is free. If it finds something in your house: [buy me a coffee](https://buymeacoffee.com/dstasiak) or [use PayPal](https://paypal.biz/DanStasiak). More from me: [stasiak.net](https://www.stasiak.net).

MIT license. Fonts: Figtree and Gabarito, SIL Open Font License.
