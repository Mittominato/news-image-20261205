# The World in One Picture — Saturday 5 December 2026

[![make.fun · news-image-20261205](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![Rank](https://make.fun/badge/news-image-20261205/Mittominato/news-image-20261205/rank.svg)](https://make.fun/bounty/news-image-20261205/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![Reward](https://make.fun/badge/news-image-20261205/Mittominato/news-image-20261205/reward.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)

Entry for the make.fun bounty
[news-image-20261205](https://make.fun/bounty/news-image-20261205) —
"Sum up 5 December's world news in one image" ($100, no entry fee).

`main.ts` (Node 24, stdlib only) draws a 1024×1024 newspaper front page
entirely in code — its own PNG encoder, its own 5×7 bitmap font, its own
vector scenes — and writes it to `./output/entry.png`. No network, no clock,
no randomness: two runs write byte-identical output (verified by running
from two different working directories and comparing SHA-256 hashes).

## What the picture shows

A newspaper front page: the Bitcoin crash leads at the top left, with a
plunging chart and a tumbling gold coin; Lebanon and the Geneva chess draw
sit in the right column; the German embassy in Kyiv, Gagan Narang's
podium, and the UN's $2.8bn hunger appeal fill the bottom row. A ticker
and a sources footer run along the bottom, with a note that the day is
also World Soil Day and International Volunteer Day.

## The day's news — Saturday 5 December 2026

All six stories were first reported in the overnight editions of
Saturday 5 December 2026:

1. **Three soldiers wounded in Beirut** — a grenade and gunfire wound three
   Lebanese soldiers patrolling near a Hezbollah protest on Beirut's
   airport road; the army is investigating.
   *(Al Jazeera, 5 Dec 2026)*
2. **Bitcoin crashes below $50,000** — Bitcoin falls below $50,000 for the
   first time since August 2024, down about 7–8% in a day on fears that AI
   advances could threaten the cryptography behind digital assets; its
   market value slides below $1 trillion.
   *(Wall Street Journal, 5 Dec 2026)*
3. **Draw in Game 9** — World Championship Game 9 in Geneva: defending
   champion Gukesh Dommaraju and challenger Javokhir Sindarov draw in
   41 moves after a wild fight; Sindarov still leads 5.5–3.5 with five
   games left.
   *(Chess.com / The Hindu, 5 Dec 2026)*
4. **Embassy hit in Kyiv** — Germany summons Russia's ambassador after a
   drone strike damages the German embassy building in Kyiv amid Russian
   airstrikes that killed 25 people.
   *(5 Dec 2026 reports)*
5. **Narang takes the top job** — Olympic bronze medallist Gagan Narang
   takes over as Indian Olympic Association president unopposed for a
   four-year term.
   *(5 Dec 2026)*
6. **$2.8bn hunger appeal** — the United Nations appeals for $2.8 billion
   in humanitarian aid to tackle hunger and famine risk in the Horn of
   Africa.
   *(5 Dec 2026)*

Also on Saturday 5 December 2026: World Soil Day and International
Volunteer Day.

## Run it

```sh
node main.ts [output-dir]
```

Defaults to `./output` next to `main.ts` (or `$MAKEFUN_OUTPUT_DIR`).
Output: `entry.png`, 1024×1024, about 26 KiB, deterministic.

Requires only Node.js (tested with Node v24.22.1); no packages to install.

## License

MIT — see [LICENSE](LICENSE).
