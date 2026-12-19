# Lumen island redesign plan

Decided 2026-12-18. This replaces the cave world with an archipelago at night.

## Why

- Give Lumen its own identity, away from Hollow Knight.
- Be less of a typical Metroidvania: open order, few hard locks, the goal always in sight.
- Light stays the core verb: moonlight shows silhouettes only, so the lantern is still how you see.

## Decisions

| Topic | Decision |
|---|---|
| Structure | Full redesign. The surface is the focus, not caves. |
| World | An archipelago: a main island plus islets, each its own area map, linked at edges, bridges, low-tide sea paths and boats. Areas are wider than tall. |
| Order | Open order. Most islets reachable early; abilities add routes and shortcuts instead of being hard locks. |
| Goal | The dark lighthouse on the main island's peak, visible from the start. |
| Progress meter | For now: each boss beaten lights one of the lighthouse's 5 lamps. The user finds this too typical, so it lives behind one hook (`lighthouseProgress()`) and can be swapped later without a redesign. |
| Bosses | All 5 kept, no cave lairs. Each gets a surface arena. |
| Final boss | Relighting the lighthouse starts it. Phase 1: the Dark Lens (rotating lens, its sweeping beam drains oil, bend it back into its cracked facets with Prism while climbing the stair). Phase 2: the Night Tide (a storm shape climbs out of the sea; keep the gallery wicks lit; at the end the lighthouse beam is the weapon). |
| Systems kept | Oil is life, abilities, beacons and travel, the Keeper's Chart, tides, Keeper's Log, the editor (made area-aware). |

## Islands (working names)

```
            Rime Shelf (N, ice cliffs)  - Rime Warden
                    |
 Gale Stacks (W) -- MAIN ISLAND -- Ember Caldera (E)
 Gale Roc nest      shore, hills,    Forgeheart
                    fog wood,
                    lighthouse peak
                    |
            Wreck Reef (S, tide pier) - Lightless
 Sporemother: the fog wood on the main island's slopes
```

## Surface gating (shortcuts, not hard locks where possible)

| Ability | Surface use |
|---|---|
| Flashstep | chasms, broken bridges |
| Prism | red/blue sealed ruins |
| Light Blade | thorn brush, wreck debris |
| Lightline | hooks on sea stacks and cliffs |
| Ember Shell | burning heath by the caldera |
| Tides | coves and sea paths open at low tide |

## Phases

1. (Done in v0.48.0, except an archipelago overview on the chart: the chart shows the current zone.) Engine: area maps of their own size (`W`/`H` per area), exits between areas, per-area saved state (seen tiles, lamps, beacons, enemies), area-aware chart; night sky, moon, sea and horizon backdrop; open-sky terrain art (no back wall outdoors, grass and rock edges). First area: the main island shore, roughed in. The old cave world stays reachable as a temporary legacy area so bosses and abilities stay testable.
2. (Done in v0.49.0: four islets reached by boat from each island's west dock; all five bosses in open-sky arenas; the caves are no longer reachable. Bridges, tide paths and ability shortcuts between islands are not built yet.) Islets roughed in, with bridges, sea paths and boats; bosses moved to surface arenas.
3. (Done in v0.50.0: `tools/check-islands.js` checks each island from its dock over every ability subset; every boss arena opens with no ability, so bosses can be fought in any order; each ability opens one optional item on another island (Prism: Gale's blue-seal hut, Ember Shell: Rime's fire shrine and the Caldera's east crater, Flashstep: the wicks and flasks on high stacks, Lightline: the Reef Wick); one flask per island; a new log per island; the Sporemother's arch can be climbed around on the old branches. Links between islands are still only the boat.) Open-order progression, `tools/check-progression.js` made area-aware, lore, one flask per area.
4. The lighthouse climb, Dark Lens and Night Tide, the ending. Decided 2026-12-19: the door opens at all 5 lamps; the climb is its own zone (`tower`); the ending is a cutscene (the beam sweeps the archipelago, dawn, closing log, credits) and then free roam with the lighthouse lit; built in two releases.
   - 4a (done in v0.51.0): the `tower` zone (entrance hall, lower stair, landing with a beacon, lamp room), the door on Keeper's Isle (`need: 5`), the Dark Lens fight. The Lens: a sweeping beam that drinks oil (stone blocks it), an aimed strike (a warning line tracks you, sets, then fires; stone blocks it too), then a rest where its three facets crack open; each facet is red, blue or white glass and burns only under that hue. Phase 2 (one facet gone): faster, two beams, falling glass. Simplified from the plan: the Prism is used by matching hues, not by bending the Lens's beam back.
   - 4a revised (v0.52.0): the user found 4a too simple ("not just shine your light at spots"). Target: firm (5-10 tries), about 4 minutes for a good run. Facets are sealed; the only way in is to parry the Lens's aimed strike with the Light Blade as it lands, which sends it back up the line and cracks the facet on that line (the pane the aim runs through glints); a cracked facet burns only under its hue for `T.lensOpen` s. Phase 2 (one facet gone): two beams, two strikes in a row, strikes that are not parried break the step they land on (it grows back after `T.lensRegrow` s; five light hooks for the Lightline), shades (wisps) spawn. Phase 3 (one left): a wall of dark light sweeps the whole shaft (Ember Shell, Flashstep or stone), and the last facet changes hue every `T.lensFlip` damage.
   - 4b (done in v0.54.0): zone `gallery` (the lighthouse top, open sky, Murk sea below; reached from the Lens room after the Lens). The Night Tide: four gallery wicks charge the great lamp (more lit, faster; `T.tideCharge`); its arms reach for a wick (burn or slash them before they land: that makes its heart rise for `T.tideExpose` s on that side), waves cross the gallery from phase 2 (jump, hook, Flashstep; they put wicks out and also make the heart rise), phase 3 adds lightning, wicks that gutter on their own and arms that grab for you. Relight wicks with the beam or the Ember Shell. With the lamp full, Interact at it fires the lighthouse beam down the side you face: it must catch the risen heart. Three hits. Then the ending: the beam turns, dawn, a closing log, credits, and free roam on Keeper's Isle with the lighthouse lit (`lighthouseLit`, beams in `drawLighthouseGlow`). No save system yet, so the lit state lasts the session.
5. Remove the legacy caves; polish, weather (wind gusts, rain dimming the lantern).
   Decided 2026-12-19, in five releases: 5a save system (done in v0.56.0: autosave, Continue / New game); 5b (done in v0.57.0) bake the boss arenas into island data (`ARENAS`), then remove the caves, the editor and `tools/check-progression.js`; 5c (done in v0.58.0) per-island weather with light gameplay (Gale gusts push you, rain on the Isle and Reef dims the lantern's reach, Rime snow and Ember ash for look); 5d (done in v0.59.0) archipelago chart (all islands, beaten guardians) and a boat crossing scene; 5e (done in v0.60.0) island links (a skiff at each island's east end, past its last gate, rows on round the ring) and a feel pass (the checker now flags traps, empty stretches and enemies in rock; three sea traps got climb-out ledges, a murk inside rock was moved, Lighthouse Rise got a wing).
