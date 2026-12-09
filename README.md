# 9 — recent runners

**Live app:** <https://jobsaboba.github.io/9/>

Every horse on **today's UK and Ireland racecards** whose previous run was
**nine days ago or less** — 1–9 days inclusive. A horse that ran yesterday is
in; a horse that last ran ten days ago is out.

## What the app shows

- Every qualifying runner, race by race, in off time order.
- A **days badge** coloured by freshness: 1–3 days hot, 4–6 days warm, 7–9
  days cool.
- The horse's **last run**: finish, course, distance, date and price, taken
  from the same Sporting Life racecard. Hovering the line shows the race
  comment.
- Current trainer, jockey, form figures, saddle cloth, morning price and, as
  the afternoon progresses, today's finishing position.
- **Doubtful** runners are included and clearly marked. Declared
  non-runners and withdrawn horses are excluded.
- The day filter (1d–9d), course filter and search box narrow the list
  without changing the underlying card.
- The date strip keeps every day from launch. The first nine days were
  backfilled so there is history to browse; one tab is added per day after
  that.

## The rule

`last_ran_days` on the Sporting Life racecard is the number of calendar days
since the horse's previous run. The app keeps every runner where:

```
1 <= last_ran_days <= 9
```

The last-run detail is only attached when the card's previous result actually
falls on that date. If a horse's latest start was outside the GB/IE feed
(for example a run in France), it still qualifies on `last_ran_days` but the
LTO line is omitted.

## Sources and timing

- **Races and runners:** the family's full-racing store,
  `~/racing-scripts/ult_store/<date>.json`, built from Sporting Life's GB/IE
  racecards.
- **Last-run detail and results:** the cached Sporting Life racecard for each
  race (`~/racing-scripts/cache/res-<date>-<race_id>.html`).
- **Morning publish:** 07:15, after a full refresh of today's cards.
- **Through the afternoon:** the family results-refresh loop rebuilds and
  pushes the day every 30 minutes from 13:00 to 23:30, so finishing
  positions appear as races settle.

## Commands

```bash
python3 /home/dave/racing-scripts/nine.py                 # console readout
python3 /home/dave/racing-scripts/nine.py --date 2026-12-08
python3 /home/dave/racing-scripts/nine.py --refresh       # refresh today's cards first
python3 /home/dave/racing-scripts/nine.py --backfill 9    # last nine days, console
python3 /home/dave/racing-scripts/nine.py --publish       # build today, commit and push
python3 /home/dave/racing-scripts/nine.py --backfill 9 --publish
```

Useful options: `--min-days`, `--max-days`, `--json`, `--no-push`,
`--no-color`, `--open`.

## Files

| Path | Purpose |
| --- | --- |
| `/home/dave/racing-scripts/nine.py` | builder, console output, publisher |
| `/home/dave/.local/bin/nine` | CLI wrapper |
| `/home/dave/.local/bin/nine-morning.sh` | 07:15 cron publish |
| `/home/dave/projects/9/` | static PWA |
| `/home/dave/projects/9/data/<date>.json` | one compact card per day |
| `/home/dave/projects/9/data/index.json` | day list and per-day counts |

## Limits

- The rule uses Sporting Life's published `last_ran_days`. If the source has
  no previous run (a debutant) or is missing the field, the horse cannot be
  placed in the window.
- The racecard feed covers GB and Ireland. A previous run elsewhere is not
  shown in the LTO detail.
- Current results settle best-effort from the racecard refresh; a race that
  has not been refreshed yet shows no finishing position.
- This is a finder, not a tipping or staking service.
