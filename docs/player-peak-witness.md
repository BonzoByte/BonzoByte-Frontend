# Resolving a player's Peak TS

`PlayerPeakWitnessService.resolve(player)` is cold. Subscribe on a single intentional interaction, not when rendering a directory cell. An absent, nonfinite or unknown-tour peak needs no HTTP request. A successful result contains a canonical internal `matchId` for the existing match link; the source `matchTPId` is for identity checks only. The opponent is the other side by player TP ID, whether the player won or lost.

The resolver checks the displayed row against the already-loaded, versioned player index. It reads the current public player manifest, requires the **same immutable version**, and checks that the player's TS and membership responses both carry the manifest's current release. Thus a rolling release may advance without invalidating an unchanged player directory. It does not reload the whole directory or use the existing TP-only match-list cache. A changed version, missing generation header, mixed releases, HTTP failure (including denied access), timeout or in-flight account change is retryable; the service caches neither misses nor failures. If the index version itself changed, refresh the directory before resolving a new row.

Compare the unrounded published value, by exact numerical equality, to the player's `s.M_ALL[].t` (global Match **post** mean). A higher value in that same series contradicts the supplied maximum. For ties, choose the lowest **numeric** match TP among the exact candidates that can actually be verified. A held/missing, locked, unfinished, ineligible, wrong-tour, wrong-player or ambiguous candidate does not qualify. Only another *exact* tie can replace it. The published numeric metric is never changed. Identical duplicate records count once; contradictory claims to a winning identity cannot produce a link, but unrelated legacy duplicates do not invalidate the player's career.

Membership must contain a finished eligible row with the matching TP ID and source day, both player IDs/names in published order, the expected tour and a unique positive internal ID (`l44`). No name/date guessing, TP-as-canonical fallback, inferred aliases, detail scans or next-highest approximations. The legacy link endpoint translates identity but does not attest this player's rating or supply the archive generation, so this resolver does not call it. If the relevant publication evidence is absent, leave the number visible without a link.

Focused, local HTTP-fixture tests (PowerShell; set `CHROME_BIN` if Chrome is not auto-detected):

```powershell
& ./node_modules/.bin/ng.cmd test --watch=false --browsers=ChromeHeadless --include=src/app/core/services/player-peak-witness.service.spec.ts
```
