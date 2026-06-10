# Date & Time Display — Format Spec

**Owner:** Paul Lawrence (Design) · **Requested by:** Stefan Dalecki (Tech Lead, Ariad + Validate)
**Status:** Draft for review · **Last updated:** 2026-06-10
**Design-system home:** [Atoms — Format Tokens (Figma)](https://www.figma.com/design/tyw6BTM9LNOpFQpbw8ZkXo/Atoms-Design-Systems?node-id=29209-6020)

---

## Goal

One unified, predictable way to display dates and times across Ariad and Ariad Validate — fewer formats to support, no ambiguity for an international audience.

**The principle:** we don't pick *one* format. We pick a small set of named formats, each mapped to a context. A timestamp in an audit log has a different job than "edited 2 min ago" in an activity feed.

---

## The format tokens

| Token | When to use | Example |
|---|---|---|
| **`Relative`** | Activity feeds, "last updated / last edited," anything recent (< ~7 days) | `just now` · `2 minutes ago` · `3 hours ago` · `4 days ago` |
| **`Date`** | Tables, list metadata, anywhere day-precision is enough | `May 27, 2026` |
| **`DateTime`** | Detail views, scheduled items, deadlines — anything needing the clock | `May 27, 2026 · 2:30 PM` |
| **`Precise`** | Audit logs, exports, Validate evidence, anything technical or legal | `2026-05-27 14:30 UTC` |
| **`Raw`** | The machine-canonical value: hover/expand reveal, copy-to-clipboard, CSV/JSON exports, API responses, debug views | `2026-05-27T14:30:00Z` |

**`Precise` vs `Raw`** — they're easy to confuse:
- `Precise` is for a **human reading** a technical surface (space-separated, the word `UTC`, minute precision). It's still designed copy.
- `Raw` is the **machine value** — strict ISO 8601 (`T` separator, `Z` for UTC, full seconds). It's for copying into another tool, parsing, or exporting — never the default visible layer. It's the thing that sits *behind* a human format on hover.

Optional helpers:
- **`DayLabel`** — calendar / schedule headers: `Tuesday` (long), `Tue` (compact)
- **`MonthLabel`** — chart axes where the year is already established by context: `January` (long), `Jan` (compact). **Year-less by design** — only use it where the surrounding surface fixes the year.
- **`MonthYear`** — month **selectors / pickers** (`◀ May 2026 ▶`) and any month shown on its own: `May 2026`. A selector *establishes* the period, so it must carry the year — `MonthLabel` alone (`May`) is ambiguous the moment data crosses a year boundary. Spelled month, never `2026-05` or `05/2026` (rule 1). **No timezone:** a calendar month is a span label, not a moment — the same month for every viewer, so it takes no offset.

---

## The rules

1. **Never use all-numeric ambiguous dates.** No `05/27/2026` or `27/05/2026` anywhere in the UI. Always spell the month. This single rule kills the DD/MM vs MM/DD problem — `May 6, 2026` reads the same to a US and a European user; `05/06/2026` does not.

2. **Relative time always carries an absolute tooltip.** Hovering `2 minutes ago` reveals the full `DateTime`. Recency is the headline; precision is one hover away.

3. **Relative flips to absolute past a threshold.** After ~7 days, show the `Date` instead of "32 days ago." Relative is for *recent*; old events get a real date.

4. **Default to a date; show the clock only when it matters.** Most surfaces only need `Date` — Ariad rarely needs hours/minutes. Reach for `DateTime`/`Precise` only when the time-of-day is genuinely meaningful (schedules, logs, deadlines). Fewer clocks shown = fewer timezone questions to answer.

5. **When you show a time, always label its zone.** A clock value without a zone is ambiguous. The zone rides *with* the value (see Timezones → Labeling). Dates alone (`Date`, `MonthYear`) carry no zone — they're not moments.

6. **Always store UTC; convert at display.** *Which* zone you convert to depends on what the time means — see the Timezones section. Store the timestamp, never a pre-formatted string, so the display zone can be chosen at render time.

### Relative-time thresholds

| Elapsed | Display |
|---|---|
| < 1 min | `just now` |
| 1–59 min | `N minutes ago` |
| 1–23 hr | `N hours ago` |
| 1–6 days | `N days ago` |
| ≥ 7 days | flip to `Date` (`May 27, 2026`) |

---

## Timezones

The display zone depends on **what the time means**, not on a global setting. Three cases:

| Case | What it is | Display in | Why |
|---|---|---|---|
| **A. Project-scoped** | anything inside a project — created/edited/approved, workflow times, schedules, deadlines | **The project's configured timezone** | Ariad has **no per-user local clock** — everything in a project is relative to the project's configured zone. It's the one zone everyone on that project shares, so it's the same for every viewer regardless of where they sit |
| **B. System / processing windows** | execution windows, batch ranges | **UTC** (leave it) | A canonical machine boundary. Converting a clean UTC day to local smears it across *two* local days and reads worse |
| **C. Global surfaces** | notifications, agent cards — not scoped to a single project | **Browser-local, labeled** (or relative) | No project context to inherit, so the reader's own zone is the only sensible default. *Prefer `Relative`* here to dodge zones entirely |

Underneath all three: **store UTC, convert at display.** The only variable is *which* zone you convert to — and it's driven by the surface, not a guess.

> **Architecture note:** Ariad does not detect a user's timezone today (no IP/geo lookup). That's a *product* choice, not a technical limit — the browser exposes its IANA zone for free via `Intl.DateTimeFormat().resolvedOptions().timeZone`, no server work. Case C (global surfaces) is where that becomes worth using.

### Labeling the zone

1. **Attach the zone to the value** — never a separate "Timezone:" row floating away from the time it modifies.
2. **The offset is the load-bearing part** — `(UTC−3)`. Bare abbreviations (`BRT`, `MDT`) look precise but aren't universally understood; use them only as optional context, never alone.
3. **Never double the zone notation.** `GMT−3 (UTC−3)` says the same thing twice — `GMT−3` *is* `UTC−3`. Pick the offset form: `(UTC−3)`.
4. **`UTC` is the one safe abbreviation** — everyone parses it. Use it plainly for cases B (system) and the `Precise`/`Raw` tokens.
5. **Label once per value or range** — not `(UTC)` on both the start and end of a window.
6. **Any abbreviation must be date-derived, never hardcoded.** `MDT` is `UTC−6` in summer but `MST` (`UTC−7`) in winter — the same project time flips across DST. A static `MDT` string is wrong half the year. Derive it from the zone **+ the date**. (On client-rendered global surfaces this is free: `Intl.DateTimeFormat(undefined, { timeZoneName: 'short' })` returns the date-correct abbreviation automatically.)

### Abbreviation: when it earns its place

The abbreviation (`MDT`) is always optional flavor on top of the load-bearing offset. Where to bother:

- **`Precise` / `Raw`** → **never** — these are canonical/UTC; a regional abbreviation is noise on the layer designed to be locale-free.
- **Project-scoped `DateTime` (case A)** → **optional, and costly** — it must be computed backend-side from project-zone + date. Lean offset-only (`(UTC−6)`) unless there's a clear reason; if you add it, flag that it can't be a static string.
- **Global / browser-local (case C)** → **optional, and cheap** — it's the user's *own* zone (so they recognize it) and `Intl` returns it date-correct for free. Still not *needed* (the offset already confirms their zone), but the safest place to include it if you want the friendlier read.

### What this looks like

One screen can legitimately show **more than one zone** — as long as each is labeled:

- Execution window (B): `Covers: May 19, 2026 (UTC)`
- Schedule "Starts" (A): `May 15, 2026 · 6:46 PM (UTC−3)` *(the project's zone)*
- Notification hover (C): `May 6, 2026 · 11:33 AM (UTC−6)` *(reader's browser-local)*

The bug to avoid isn't *having* multiple zones — it's leaving a time without its zone, or writing each in a different format.

---

## Worked examples (from real screens)

### Execution / processing window — case B

A workflow run whose window is a full UTC day. Collapse a clean day to a date; show the raw boundaries on hover.

| | |
|---|---|
| **Before** | `Start Date (UTC): 2026-05-19T00:00:00Z \| End Date (UTC): 2026-05-19T23:59:59Z` |
| **After** | **`Covers: May 19, 2026 (UTC)`** — raw ISO range on hover (`Raw` token) |

Range logic when the window spans multiple full days:
- Same month → `Covers: May 19–21, 2026 (UTC)`
- Crosses month → `Covers: May 30 – Jun 2, 2026 (UTC)`
- Crosses year → `Covers: Dec 30, 2025 – Jan 2, 2026 (UTC)`
- Ragged (not clean day boundaries) → don't collapse: `May 19, 6:00 AM – May 21, 6:00 PM, 2026 (UTC)`

### Notification — case C (global, browser-local)

List item leads with `Relative` (flips to `Date` past 7 days); hover reveals the full `DateTime` in the reader's zone.

| | |
|---|---|
| **Before** (hover) | `May 26, 2026 - 11:33 AM GMT-3 (UTC-3)` |
| **After** (hover) | **`May 26, 2026 · 11:33 AM (UTC−3)`** |

Fixes: dropped the doubled zone (`GMT-3 (UTC-3)` → `(UTC−3)`), `·` separator not `-`, AM/PM kept. List item itself: `2 hours ago` when fresh → `May 26, 2026` once older than 7 days.

---

## Clock convention — decided

**Human-facing surfaces use 12-hour AM/PM.** Technical tokens stay 24-hour.

- **`Relative`, `Date`, `DateTime`** → **AM/PM** (`May 27, 2026 · 2:30 PM`)
- **`Precise`, `Raw`** → **24-hour** (`2026-05-27 14:30 UTC`, `2026-05-27T14:30:00Z`) — these are UTC/ISO values, which are inherently 24-hour; converting them to AM/PM would be wrong.

Rationale: AM/PM reads more naturally on the product surfaces most people live in; the technical/audit layer stays 24-hour because that's the canonical machine convention. The split is by *token*, not by guesswork — so it's unambiguous to implement.

---

## Effort & timeline

| Phase | Scope | Effort |
|---|---|---|
| **Define formats** | This spec — token table + rules + clock convention | ~1–2 hrs · ready EoD Fri (2026-05-30) |
| **Tokenize in design system** | Add as reusable tokens/components so it's not a one-off | Small — partner with Kristelle |
| **Roll out across the app** | Find/replace every timestamp instance to match | The real work — ~1 sprint for eng, scoped by Stefan's audit |

> Defining ≠ shipping. The decision is a couple of hours; consistent rollout across every surface is a sprint. Flagging so the split is explicit.

---

## Next steps

1. **Stefan** — send the audit of existing timestamp instances so we map tokens to real contexts.
2. **Paul + Kristelle** — land the tokens in the design system.
3. **Eng** — roll out against the audit list.
