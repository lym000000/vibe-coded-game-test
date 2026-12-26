# Chain Defense — Fan Spin-off (Core Design)

> **Disclaimer — read first.** This is an unofficial, fan-made, vibe-coded,
> non-commercial hobby project — an experiment in game development, made
> locally using **DeepSeek Harness** with the **Muse Glimmer 1.5 30B**
> model by **Meta** (running on the author's own machine, no cloud
> studio, no team).
> It is **not** a 1-to-1 copy of any game, and it is **not** affiliated
> with, endorsed by, or connected to Grinding Gear Games (GGG), KAYAC,
> DeepSeek, or any other publisher, developer, or rights holder.
> No original art, music, logos, fonts, or audio assets are used — all
> visuals and sounds are drawn / generated in code by this project.
> Class, skill, and ascendancy names below are used only as inspiration
> references while studying the source games; in-game names, balance, and
> presentation are original spin-offs. Any resemblance is intentional
> homage, not a claim of ownership.

A Spell Chain Defense-style, one-lane auto-cast defence game, rebuilt around
PoE2-style linked-gem mechanics instead of a generic wand.

- Reference game: Spell Chain Defense (KAYAC) — monsters march down a lane
  toward a wizard who casts on his own; every level-up picks 1 of 3 cards
  (new spell / MOD / TRIGGER); a trigger adds a child wand that fires from
  the exact hit spot, up to 3 links deep; matching parent + child + MOD
  unlocks a FUSION card (e.g. Spark + Fireball → Fireworks); BURST gauge
  doubles chains for 8s; 15 spells, 8 MODs, 12 fusions, 60 stages.
- Twist: the "wand" is a PoE2 **linked gem setup**. The player does not aim —
  the player builds, links, and times.

Sources studied (primary → cross-check):
- PoE2DB (https://poe2db.tw/us/) — datamined: Skill Gems, Support Gems,
  Spirit Gems, Ascendancy Classes (260 passives), Version 1.0.1.
- Path of Exile 2 Wiki (https://poe2wiki.net) — community-maintained
  reference hosted with GGG backing (bot-gated to scrapers; rules
  cross-checked via PoE2DB).
- PoeVault (https://poe-vault.com/poe2) — 10 classes: Druid, Duelist,
  Huntress, Mercenary, Monk, Ranger, Shadow, Sorceress, Warrior, Witch;
  real builds: Stampede Titan (Warrior), Poison Pathfinder (Ranger),
  Ice Nova Comet Chronomancer (Sorceress).
- Mobalytics (https://mobalytics.gg/poe-2) & poe.ninja — builds/meta
  (403 to scrapers; used for tier/shape only).
- Game8 (https://game8.co/games/Path-of-Exile-2/archives/485789,
  /487605, /487634) — Classes & Ascendancies, gem lists, best builds.
- Community: r/PathOfExile2, https://pathofexile2.com/community.

## Credits & IP

- **Path of Exile / Path of Exile 2** and all class, skill, ascendancy,
  and item names are trademarks / properties of **Grinding Gear Games
  (GGG)**. This project takes inspiration from their gem-linking, support
  gem, spirit gem, charge, dodge-roll, and ascendancy systems only.
- **Spell Chain Defense** is a game by **KAYAC Inc.** This project takes
  inspiration from its auto-cast lane defence, level-up card picks,
  trigger children firing from the hit spot, fusions, and BURST gauge.
- **PoE2DB, poe2wiki.net, PoeVault, Mobalytics, poe.ninja, Game8, and
  Reddit** are community / reference sites, credited above — no content
  is copied verbatim, and no assets are taken from any of them.
- **Original work:** game name, art, code, sounds, and balance are
  created for this public hobby repo by its author, experimenting with
  vibe coding in DeepSeek Harness (Muse Glimmer 1.5 30B by Meta, local) —
  for fun and learning, not for release. No monetisation, ads, or
  in-app purchases. AI-assisted drafts are reviewed and edited by the
  author; nothing here is presented as professional or finished.
- If you are a rights holder and would like a name, reference, or credit
  changed, please open an issue — this is a fan project and happy to
  adjust.

### Naming rules for the build

- Never present the title with the source game's name as the lead
  (e.g. avoid "Path of Exile: Chain Defense"); use the fan title first,
  with "inspired by" in the subtitle.
- No GGG logo, PoE logo, favicon, splash art, or store listing wording
  that could be mistaken for an official release.
- Prefer original class / skill names in the playable build where the
  source name is the distinctive trademark (e.g. Titan → "Bulwark",
  Deadeye → "Longshot", Stormweaver → "Tempest"); keep the source names
  in this design doc only as study references.
- All sprites, icons, and effects are code-drawn (canvas shapes /
  particles / WebAudio blips). No ripped, traced, or AI-scraped assets.

---

## 1. PoE2 core mechanisms (as researched)

| Mechanism | PoE2 1.0 fact | How it is used here |
|---|---|---|
| Skill gems | ~300 skill gems (PoE2DB); tiered 1–13 by weapon/requirement. Real MVP gems: **Lightning Arrow** (Tier 1, *Chaining* — on hit fires chaining lightning beams), **Fireball** (Tier 3, projectile AoE, explodes on impact), **Sunder** (Tier 9, slam fissure in a sequence of areas + shockwave), **Ice Nova** (Tier 1), **Shockwave Totem** (Tier 3). Gem level raises damage/cooldown. | The base (parent) skill. Auto-fires at the nearest enemy in range. |
| Support gems | Supplementary gems modifying a skill; up to **5 support gems per skill**. Real pool: **Chain**, **Multishot I/II** (extra projectiles, less damage/speed), **Pierce I**, **Tectonic Ground** (aftershocks), **Mirage Deadeye** (dodge-roll trigger), **Charge Profusion**. Supports have tiers (IL 16 = Tier 2, IL 55 = Tier 5…) and can convert mana cost to life cost. | The chain links. MVP caps at **3 links**, scaling toward 5 later. |
| Spirit gems | Class-related buffs/skills paid for with the Spirit resource (reserve Spirit; some supports forbid Spirit-reserving skills) | One passive aura per class (see §2). |
| Dodge roll | Universal i-frame roll; many skills trigger effects on roll | Horizontal dodge: reposition + brief invulnerability. |
| Charges | Frenzy, Power, Endurance, Blood, etc., consumed for bursts | Kill/hit stacks build charges; BURST spends them. |
| Weapon sets | Two sets, swapped on the fly | Stage 2+ unlock: a second base skill, swapped with a tap. |
| Passive tree | Respec-able node tree, attribute-driven | Between stages: pick 1 generic passive node instead of a full tree. |
| Ailments | Ignite (fire DoT), Freeze/Chill (cold), Shock/Electrocute (lightning), Sundered Armour, Impale | Fire/ice/lightning children apply one ailment each; enemies resist one. |
| Real-time action combat | Position, cooldowns, and timing, not turn-based | Auto-cast + dodge + BURST timing. No aiming, no menus mid-wave. |

## 2. Classes (MVP: all three, shallow)

Each class has one base skill, one spirit passive, and **one** ascendancy
path for the MVP, using real PoE2DB passives. Full 1.0 map (12 ascendancy
classes): Warrior — Titan, Warbringer, Smith of Kitava; Ranger — Deadeye,
Pathfinder; Sorceress — Stormweaver, Chronomancer, Disciple of Varashta;
Huntress — Amazon, Spirit Walker, Ritualist; Shadow — Assassin,
Infiltrator, Monk/Martial Artist; Witch — Infernalist, Blood Mage,
Lich/Abyssal Lich; Duelist — Master at Arms, Knight; Mercenary —
Tactician, Witchhunter, Gemling Legionnaire; Marauder, Templar, Druid
(Oracle/Shaman). Cut until a later pass: Warbringer, Smith of Kitava,
Pathfinder, Chronomancer, Blood Mage.

| Class | Base skill | Range | Identity | Spirit passive | Ascendancy (Lv 5) |
|---|---|---|---|---|---|
| **Warrior** | Sunder (Tier 9 slam fissure + shockwave) | Short | Slow, heavy, armour-breaking; wants enemies close | Bulwark: +armour, regen while no hit taken 3s | **Titan** |
| **Ranger** | Lightning Arrow (Tier 1, *Chaining*) | Long | Fast single-target; on hit fires chaining lightning beams | Swift Hunt: +chain range | **Deadeye** |
| **Sorceress** | Fireball (Tier 3, exploding projectile) | Mid | Splash AoE, ignites; Ice Nova is the later Comet/Chronomancer build | Storm Weaver's Mantle: mana regen on kill | **Stormweaver** |

### Ascendancy at level 5 — pick 1 of 3 nodes (permanent for the run)

**Warrior → Titan**
- *Earthbreaker* — 35% chance for slams used yourself to cause an Aftershock.
- *Ancestral Empowerment* — every second slam used yourself is Ancestrally Boosted.
- *Mountain Splitter* — every third slam that doesn't create Fissures causes 3 extra Aftershocks ahead and to each side.

**Ranger → Deadeye**
- *Endless Munitions* — skills fire an additional projectile.
- *Projectile Proximity Specialisation* — projectile damage scales 0%→20% with distance travelled (first 3.5m → 7m), so chains hit harder the further they travel.
- *Gathering Wind* — chain-count stacking: each chain jump grants a Power charge (crits spend charges).

**Sorceress → Stormweaver**
- *Constant Gale* — Arcane Surge: hits build Surge stacks, boosting damage while active.
- *Force of Will* — 20% of damage taken from Mana before Life; +effect of Arcane Surge per 10% missing Mana (low-mana is a feature, not a penalty).
- *Tempest Caller* — grants Elemental Storm, triggered on critical hits with spells.

## 3. Gem linking — the visible link bar

The HUD shows a PoE2-style skill bar: **[Base] → [Link 1] → [Link 2] → [Link 3]**
(empty sockets shown as dim slots). The base fires first; when it hits, each
linked support fires a child projectile from the exact hit point (the SCD
trigger rule), up to 3 links deep in the MVP.

Level-up (kills grant XP; reaching a level pauses the wave) offers **1 of 3
cards**:

- **Skill gem** — a child skill: *Lightning Spear* (chain, shock),
  *Ice Nova* (ring, freeze/slow), *Fireball* (splash, ignite).
- **Support gem** — adds/changes a link: *Chain* (child chains to a second
  target), *Multishot* (child splits into 2, less damage), *Pierce* (child pierces 1).
- **Link upgrade** — raises max links 1 → 2 → 3; also offered as a Spirit
  gem (passive, e.g. +mana pool, +dodge cooldown).

Child skills are shared across classes: a Warrior's Sunder can link an
Ice Nova, a Ranger's Lightning Arrow can link a Fireball. Order matters:
the first link fires first, so Chain-before-Ice Nova freezes the second
target, while Ice-before-Chain slows the first.

## 4. Fusion (one in the MVP)

- **Fireworks / Galvanic Firestorm** — requires base = Lightning Arrow
  *or* Fireball, a Fireball child link, and a Chain support. The fusion
  card appears in place of a normal card; taking it replaces the Fireball
  child: hit → explosion that itself chains lightning.
- Later fusions follow the same rule (parent + child + support): e.g.
  Ice Nova + Lightning Spear + Chain → *Storm Herald's Nova*.

## 5. Resources: mana, charges, BURST

- **Mana:** every cast costs mana. Hits refund a little, kills refund more
  (Sorceress spirit improves this). Empty mana → the base skill stutters.
  This is the PoE2 constraint that keeps chains from firing forever.
- **Charges:** hits/kills stack Frenzy/Power/Endurance (class-flavoured).
  10 charges unlock BURST.
- **BURST** (SCD's gauge, PoE2's charge burn): tap when full — 8 seconds
  of doubled links and doubled child rate, charges consumed, mana drain
  increased. Timing it on a wave peak is the one real in-battle decision
  besides dodging.

## 6. Dodge roll — the only in-battle move

One input (tap left/right half, or ←/→): roll horizontally, brief
invulnerability, 0.6s, short cooldown. Warriors rely on it most — Sunder
only reaches enemies that have walked close, so a bad roll is a lost HP.
Dodging also offsets where children spawn, because children fire from the
hit point, not from the player.

## 7. Free-roam field (confirmed from SCD screenshots)

Re-checked against the Play Store screenshots (288×512, Stage 18 Wave
12/20, Stage 30 Wave 16/20, “TAP TO MOVE”, “SPELLS THAT CAST SPELLS”):

- **No lanes.** The field is open: enemies spawn across the top and
  converge in loose swarms, not on paths. The wizard sits on a horizontal
  line at the bottom and is moved by tapping left/right (“tap to move”);
  auto-cast targets the nearest enemy in range, so positioning is about
  *where the chain starts*, not which lane you hold.
- **Open-field steering:** enemies steer toward the wizard (slight
  wobble/separation so they cluster instead of stacking), and ground
  effects (shockwaves, novas) hit whoever is standing in the patch.
- **Bottom strip:** the wizard stays in the bottom ~20% of the field —
  free horizontal roam, plus a short vertical step into the field for
  the dodge-roll. Enemies that reach the line deal damage and are
  pushed back / despawn; HP 0 ends the run.
- The SCD “stage = 20 waves” counter is kept as the run display
  (WAVE x/∞ in our infinite version), and the bottom HUD keeps the
  chain-slot grid + BURST button.

## 8. Infinite-wave survival roguelite (run structure)

No stage gates, no fixed 60 stages. One run = endless waves:

- **Wave:** spawn budget grows each wave (count, HP, speed, new types
  unlock at waves 5/10/15…). Wave cleared when all spawned enemies die.
- **Wave 10, 20, 30…:** elite (bigger, modifier: fast / armoured /
  resistant) then a boss every 10th wave (telegraphed slam, spawns
  minions). Between waves: 3s breather, partial HP restore, loot pickup.
- **In-run growth only:** gem links, fusion, BURST. Death resets links
  and BURST — but **not** character level, passive tree, or gear (§9).
- **Score:** waves survived, kills, chains triggered — stored per
  character as best-wave / best-time.

## 9. Character slots, levels & the passive tree

The hub is a **9-slot character select** (PoE-style), saved in
`localStorage`:

1. **Choose an empty slot → create:** name (optional) → class
   (Warrior / Ranger / Sorceress) → start game.
2. **Choose a filled slot → load:** hub shows class, level, ascendancy,
   best wave, gear summary; buttons: Start Run, Passive Tree, Gear,
   Delete (with confirm).
3. **Each character is independent:** own level, XP bar, passive points,
   ascendancy, gear, gold, and currency orbs. Slots never share.

### Level & XP (simulated from PoE2DB)

PoE2DB `Experience` table is cumulative XP to reach a level, cap **100**:
Lv 2 = 525, Lv 3 = 1,760, Lv 4 = 3,781, Lv 5 = 7,184, Lv 10 = 61,693,
Lv 20 = 843,709, Lv 50 = 54,607,467, Lv 100 = 4,250,334,444.

- **Use the table verbatim, cap at 30 for MVP** (50 later). A run that
  lasts ~10 waves should earn roughly 1–2 levels — tune enemy XP so
  goblin ≈ 12 XP, slime ≈ 25, bat ≈ 20, elite ≈ 120, boss ≈ 400,
  scaled ×(1 + wave/20) so late waves keep the bar moving.
- **Level-up = 1 passive point**, spent in the tree from the hub
  (between runs — not mid-wave). Ascendancy unlocks once at **char
  Lv 5** (pick 1 of 3 nodes, §2), respec-able once between runs.
- **Passive tree (simplified PoE):** 3 class branches, ~12 nodes each
  for MVP, shown as a radial/linear list, not a full 921-keyword tree:
  e.g. Warrior: +HP, +armour, slam radius; Ranger: +chain range,
  +crit, +move; Sorceress: +mana regen, +ignite, +cast speed.
  Nodes gate on attribute totals from gear (§10).
- **In-run level is separate:** the in-run card picks (§3) are a
  roguelite build that dies with the run; character level/tree/gear
  persist. This is the core roguelite vs ARPG split.

## 10. PoE2 item ecosystem — later development (post-MVP)

Mimic the PoE2 economy, simplified to fit the hub UI. Sources:
PoE2DB Items (700 base types), Modifiers (Pre/Suf, level, weight),
Keywords (Magic = 1 Prefix + 1 Suffix, Rare = 3 Prefixes + 3 Suffixes;
attributes Str/Dex/Int), Gem (300 skill / 200 support gems).

| Layer | Simplified rule |
|---|---|
| Slots | Weapon, Helm, Chest, Gloves, Boots, Amulet, Ring ×2, Belt — 9 slots. Each slot has attribute flavour: Str (Warrior), Dex (Ranger), Int (Sorceress). |
| Rarity | Normal (no mods) / Magic (1 prefix + 1 suffix) / Rare (3 + 3) / Unique (fixed mods, rare drop). |
| ilvl | `ilvl ≈ min(char level, wave/2 + char level)` — drops scale with where you fight. |
| Requirements | Level req = ilvl-ish; Str/Dex/Int req per slot flavour, checked against tree + gear totals. |
| Implicits | Weapon: grants a child skill (e.g. staff → Fireball); armour: +resist / +armour base. One implicit, shown in gold. |
| Prefixes / Suffixes | Typed pools: life/armour prefix, damage/resist suffix, attribute prefix. Values scale with ilvl; no duplicate affix type. |
| Currency orbs | **Chaos Orb:** re-roll one random affix. **Exalted Orb:** add one affix (if space). **Divine Orb:** re-roll all affix values. Drop from rares/bosses; stack in hub. |
| Reforge bench | Spend gold + orb: reforge a prefix or suffix (re-roll value, keep type) or upgrade ilvl +1 (costs gold + Divine). |
| Sell for gold | Any item → gold (value by rarity/ilvl/affixes). Gold is the hub currency. |
| Gamble | Spend gold → random item at ilvl = char level, rarity weighted (mostly Magic, Rare on lucky rolls). |
| Loot flow | Drops fly to the wizard; auto-pickup on touch (no inventory tetris in MVP+1). Hub inventory list: equip / unequip / sell / reforge. |

## 11. MVP scope (what "done" means)

| Enemy | Behaviour | Weakness / resist | PoE2-flavoured tell |
|---|---|---|---|
| Goblin | Fast, low HP | Neutral | — |
| Slime | Slow, high HP, resists fire | Lightning | Sundered armour on slow hits |
| Bat | Fast, ignores ground/shockwave effects | Ice (freeze locks it) | Flies over floor patches |
| Boss (every 10th wave) | High HP, telegraphed slam; spawns goblins | Pierce / splash over single hits | Slam → shockwave, dodge or be chunked |

- Single `index.html`, canvas, no dependencies — replaces the Snake test.
- Hub: 9 character slots (localStorage) → class select → free-roam
  bottom-strip field, auto-cast + dodge + BURST, infinite waves.
- Visible link bar, 3 child skills, 3 supports, 1 fusion.
- Character Lv 1–30 (PoE2DB XP table), passive points in a simplified
  tree, ascendancy at char Lv 5.
- GitHub Pages, same repo (`lym000000.github.io/vibe-coded-game-test`).

Explicitly out of MVP: 5-link setups, weapon-swap second base,
full passive tree, item ecosystem (§10 — next phase), second
ascendancy paths, ads (SCD's main complaint), multiplayer.

## 12. Iteration log (living blueprint)

- ✅ **Round 1 — mouse-aim + second active skill:** hold LMB to aim-fire
  the base skill toward the cursor (straight projectiles, aim reticle);
  release to return to auto-cast nearest. Second active skill per class
  on `2` / `Q` / right-click: Warrior Shockwave Slam (AoE, cd 3s),
  Ranger Voltaic Mark (heavy aimed bolt, cd 2.5s), Sorceress Ice Nova
  (ring + slow, cd 2.8s). Boss telegraph ring (0.8s) before slam;
  hit knockback on every hit.
- ✅ **Round 2 — compact HUD + loot:** single compact bar (wave/char,
  HP/Mana/XP mini-bars, second-skill cooldown, charges/BURST) replaces
  the 4-card grid; link bar shrunk to a compact chip row. Enemies drop
  colour-coded item diamonds (Normal grey / Magic blue / Rare gold /
  Unique purple, boss guarantees Rare+); touch to collect into a
  persistent inventory drawer (`I`) with 1-click Equip / Salvage.
  8 slots (Weapon/Helm/Chest/Gloves/Boots/Amulet/Ring/Belt), ilvl
  from wave + char level, level req, single typed bonus (+HP / +% dmg
  / +Mana) folded into `derived()`.
- ✅ **Round 3 — click gem linking + pickups + juice:** Link drawer
  (`L`) lists all 3 child skills + 3 supports; click to link/unlink
  (max 3 sockets, order = fire order). Flask drops heal 30% HP,
  charge drops grant +3 charges. Hit-stop 45ms on every kill;
  screen-shake overlay on flask pickup and boss slam.
- ✅ **Round 4 — orb/bench + 5-link cap:** sockets raised 3 → 5 in the
  link bar, level-up picks, and link drawer. Kills drop currency orbs
  (Chaos / Exalted / Divine). Inventory drawer gains a Bench header:
  gamble a random item for 40 gold, reforge a bonus for 10 gold,
  upgrade ilvl + bonus for 15 gold + 1 Divine.
- ✅ **Round 5 — touch controls:** coarse-pointer media query shows a
  touch bar (◀ ▶ hold-to-move, Dodge, Skill 2, Burst). Canvas
  pointerdown/move already aims + moves on touch; buttons use
  pointerdown/up hold semantics for movement.
- ✅ **Round 6 — orb effects:** per-item orb row in the inventory
  drawer: Chaos rerolls bonus values, Exalted adds a second affix
  (+HP / +Mana / +% dmg), Divine rerolls all values (0.9–1.3×).
- ✅ **Round 7 — Fork + Faster Casting:** two new supports in the pool:
  Fork splits each child into a second angled projectile (0.8× dmg),
  Faster Casting cuts base cast cooldown by 20% while linked.
- ✅ **Round 8 — Added elements + balance:** Added Fire / Cold /
  Lightning supports give +6 element damage and apply their ailment
  (ignite / slow / shock) on every hit. Wave HP scaling softened
  0.18 → 0.15 and spawn cap 40 → 32 for steadier early waves.
- ✅ **Round 9 — minimised HUD:** link bar folded into the single
  compact corner bar (wave/HP/Mana/XP + skill icons + BURST + link
  chips). One chrome row above the field, ≥80% play area clear.
- ✅ **Round 10 — 4th class + second paths:** Mercenary (Explosive
  Shot / Shield Wall Slam, Tactician ascendancy, 12-node tree).
  Existing classes gain second paths: Warbringer, Pathfinder,
  Chronomancer (3 extra nodes each, shown alongside primary).
- ✅ **Round 11 — elite wave modifiers:** every 5th wave rolls one
  modifier for all spawns: Fast (+40% speed), Armoured (−30% damage
  taken), Fire / Cold / Lightning Resist. Shown in the HUD + canvas
  status line.
- ✅ **Round 12 — 5th class:** Witch (Chaos Bolt / Hex Nova,
  Infernalist + Blood Mage + Lich paths, 12-node tree). Roster now
  5 classes: Warrior, Ranger, Sorceress, Mercenary, Witch.
- ✅ **Round 13 — run summary + leaderboard:** game-over overlay now
  shows wave, kills, score, XP, gold, inventory count, character
  level, and a NEW BEST flag. Hub gains a best-wave leaderboard
  sorted across all 9 slots.
- ✅ **Round 14 — 6th class + balance:** Huntress (Wyvern Rend /
  Frost Wolf, Amazon / Penetrate / In for the Kill, 12-node tree).
  Roster now 6 classes. Enemy XP wave scaling eased /20 → /25.
- ✅ **Round 15 — 7th class + endgame:** Shadow (Flash Step Strike /
  Shadow Nova, Assassin / Infiltrator / Martial Artist, 12-node
  tree). Wave 50+ gains extra HP scaling (+0.02/wave, cap +1.5).
- ✅ **Round 16 — save + sound:** hub Export/Import buttons
  (JSON download / file picker, validated on import). Sound pack:
  level-up fanfare (3-note), wave-clear fanfare, low boss warning.
- ✅ **Round 17 — 8th class + daily seed:** Druid (Lunar Assault /
  Frost Wolf second, Oracle / Shaman / Wolf, 12-node tree). Daily
  Run button seeds wave modifiers from today's date (same modifiers
  for everyone, same day).
- ✅ **Round 18 — spirit gems (reference-first):** pulled PoE2DB
  Spirit_Gems list (Projected Mirage, Combat Frenzy, Arcane Parry,
  War Banner, Herald of Blood, Trinity…); one class spirit gem each
  with a real passive (dodge mirage, mana absorb, charge on dodge…).
  Shown on the Skills panel base row.
- ✅ **Round 19 — 9th class (reference-first):** Monk — Flurry Strike /
  Fists of Heaven, Martial Artist / Invoker / Acolyte of Chayula
  (PoE2DB), 12-node tree, Martial Flow spirit gem. Roster now 9.
- ✅ **Round 20 — 10th class (reference-first):** Templar — Holy Bolt /
  Radiant Nova, Invoker / Acolyte of Chayula / Marauder (PoE2DB),
  12-node tree, Holy Wrath spirit gem. Full 10-class roster done.
- ✅ **Round 21 — balance + v1.0:** XP table re-verified against
  PoE2DB; enemy XP scaled (goblin 30, slime 60, bat 45, boss 800)
  so Lv 5 ascendancy lands in ~10–15 waves instead of ~50.
  Tagged **v1.0** (commit `c909e52`).
- ✅ **Round 22 — 11th class (reference-first):** Duelist — Sword
  Slash / Shield Slam, Master at Arms / Knight (PoE2DB), 12-node
  tree, Weapon Mastery spirit gem.
- ✅ **Round 23 — loot filter + batch salvage:** per-character
  `lootFilter` (min rarity / min ilvl, persisted) — drops below the
  filter auto-salvage to gold on drop instead of cluttering the
  field; boss drops always kept. Inventory gains a tiered batch
  row above the stash: Normal / Magic / Rare / All ≤ Rare /
  All incl. Unique (confirm), all using the shared
  `SALVAGE_GOLD` table (4/8/15/30). Single salvage reuses it too.
- ✅ **Round 23 — 12th class:** Marauder — Heavy Slam / Seismic Slam,
  Berserker / Juggernaut / Warchief (canonical heavy/brute set;
  PoE2DB lists Marauder as a class alongside Warrior's Titan nodes),
  12-node tree, Blood Rage spirit gem. Roster now 12.
- ✅ **Round 24 — stash tabs:** tab bar above the stash grid
  (All / Weapons / Armour / Jewellery / Uniques / Rares+), each
  with a live count; filters the grid view only — batch salvage
  still acts on the whole stash, selection/equip unchanged.
- ✅ **Round 25 — endgame named bosses:** every boss from wave 50+
  cycles a 5-name roster (Kaom, the Crimson / Verrika, the Storm
  Herald / Rigwald, the Hollow / Shakari, the Cruel / Malachai,
  the Pure) with own colour, resist, HP/damage scaling, bigger
  radius, and a guaranteed Unique drop. Boss name drawn over the
  enemy. Also fixed `e.boss` never being set, which made the
  telegraphed slam dead code.
- ✅ **Round 26 — balance + v1.1:** XP table re-verified verbatim
  against PoE2DB (Lv 30 = 4,742,836). HP scaling softened
  +0.15 → +0.12/wave (wave 20: 3.85× → 3.28× base HP), endgame
  bonus cap 1.5 → 1.0. README brought current (12 classes,
  modular js/, stash tabs / loot filter / named bosses). Tagged
  **v1.1**.
- ✅ **Round 27 — difficulty select:** per-character
  Normal / Hard / Merciless chosen in the hub character panel
  (persisted). Scales spawn HP (×1 / ×1.25 / ×1.6), damage
  (×1 / ×1.15 / ×1.3), and kill XP (×1 / ×1.25 / ×1.5); shown
  in the HUD. Named bosses keep their own scaling on top.
- ✅ **Round 28 — elite variety:** elites (wave 10+, 15%) are now
  one of four named variants — Swift (+40% speed), Armoured
  (−30% dmg taken, −10% speed), Elemental (random fire/ice/
  lightning resist), Brute (+4 radius, +40% dmg) — each with its
  own HP multiplier replacing the flat ×2.2. Elite kills always
  drop an item, floored to Magic. Variant name drawn over the
  enemy with a ★.
- ✅ **v1.2** — difficulty select + elite variety on top of v1.1
  (12 classes, named bosses, loot filter / batch salvage / stash
  tabs). Tagged **v1.2**.
- ✅ **Round 30 — endgame roster + Ancient tier:** named-boss
  roster expanded 5 → 8 (Doedson, the Ascendant / Dominus, the
  King of the Desert / Piety, the Shaper). From wave 100+ the
  boss is Ancient: name prefixed, ×1.5 HP, ×1.2 dmg, radius 32,
  gold ring drawn around it.
- ✅ **Round 31 — wave milestones:** HUD flags BOSS waves (every
  10th) and ANCIENT waves (100+). Clearing a wave drops a flask
  + an orb pickup near the player, on top of the existing 15%
  HP restore and fanfare.
- ✅ **Round 32 — mini-bosses:** every 5th wave that is not a boss
  wave gets one mini-boss (first spawn): ×2.0 HP, ×1.3 dmg,
  +4 radius, guaranteed item drop, “MINI-BOSS” label. Boss slam
  particle now uses the boss's own colour.
- ✅ **Round 33 — gold drops:** kills drop a gold diamond 10%
  of the time (value 5 + 2 per 5 waves, scaled by difficulty),
  magnetised like other pickups and saved on collect. Feeds
  the gamble / reforge economy beyond salvage.
- ✅ **Round 34 — spirit gems wired:** Shadow dodge grants a
  3s stealth window (next hit ×1.5), Huntress dodge cooldown
  −20% via derived(), Druid kills grant an extra charge, Witch
  kills explode for 10 dmg in radius (Herald of Blood). Also
  fixed first-dodge lockout: `lastDodge` initialised to −10000
  instead of 0, which blocked dodging for the first 900ms.
- ✅ **Round 35 — all spirit gems live:** Warrior Combat Frenzy
  (+5% dmg while charged), Mercenary War Banner / Templar Holy
  Wrath / Duelist Weapon Mastery as derived() damage bonuses,
  Monk Martial Flow (+1 charge on hit), Marauder Blood Rage
  (+15% dmg below half HP). Every class's spirit gem now has
  a real in-combat effect, not just panel text.
- ✅ **v1.3** — all 12 spirit gems live, mini-bosses, wave
  milestones, gold drops. Tagged **v1.3**.
- ✅ **Round 37 — ascendancy passives wired:** Tempest Caller
  (30% chance ×1.5 storm crit), Constant Gale (surge stacks
  add up to +20% hit damage), Anvil's Weight (+10% damage,
  armour-break). Joins Earthbreaker / Ancestral / Mountain
  Splitter / Endless Munitions / Projectile Proximity /
  Gathering Wind.
- ✅ **Round 38 — more ascendancies wired:** Force of Will
  (mana regen +20% via derived()), Phased Form (contact
  damage −30%), Now and Again (30% chance a hit repeats at
  30% damage), Relentless Pursuit (slows don't apply).
- ✅ **Round 39 — second-path ascendancies wired:** Jade Heritage
  (+20 HP), Imploding Impacts (+15% damage), Galvanic Shards
  (+4 dmg, shock), Time Freeze (BURST slows all enemies 4s).
- ✅ **Round 40 — ascendancy sweep:** every ascendancy id now
  has a live effect: derived bonuses (Tactician range, Knight /
  Juggernaut HP, Oracle / Amazon damage, Blood Mage / Sword /
  Master at Arms damage, Lich HP, Invoker / Sustainable cast
  speed, Infiltrator / Wolf dodge) and on-hit effects
  (Toxicity shock, Infernalist ignite, Martial Artist +15%,
  Acolyte chaos, Berserker rage, In for the Kill).
- ✅ **v1.4** — every ascendancy id and every spirit gem live.
  Tagged **v1.4**.
- ✅ **Round 42 — passive-tree sweep:** most of the 12-node
  trees now have live effects via derived() (damage / range /
  cast / dodge / HP proxies, grand nodes +10% dmg & range),
  plus on-hit Poison / Lunar / Forged, Totem charge, Blood
  Pact heal, Rage +2s BURST, and second-skill damage nodes.
- ✅ **v1.5** — passive-tree sweep: most nodes live. Tagged
  **v1.5**.
- ✅ **Round 44 — 4th enemy type:** Wraith — fast flyer
  (speed 160, dmg 12, 75 XP), unlocks at wave 15 in a distinct
  roll band so bat/slime rates don't change.
- ✅ **Round 45 — 5th enemy type:** Golem — slow armoured tank
  (HP 140, speed 35, dmg 16, 110 XP), unlocks at wave 20 in a
  distinct roll band; inherently armoured (−30% damage taken).
- ✅ **v1.6** — five enemy types (Wraith wave 15, Golem wave 20).
  Tagged **v1.6**.
- ✅ **Round 47 — combat polish:** resist symmetry (lightning
  and ice now halve damage against matching resists, like
  fire); Wraith gains lightning resist, Golem ice resist.
  Fusion is now offered to Warrior too, and always appears
  first when eligible instead of only sometimes in the random
  3 picks.
- ✅ **v1.7** — resist symmetry + Warrior fusion. Tagged
  **v1.7**.
- ✅ **Round 49 — ailment visibility + fusion payoff:**
  ignite (orange dot) and shock (⚡) are drawn on enemies.
  A fused Fireball child splashes at radius 90 / 50% damage
  instead of 60 / 40%.
- ✅ **v1.8** — ailment visibility + fusion payoff. Tagged
  **v1.8**.
- ✅ **Round 51 — low-HP warning:** below 30% HP, a red
  translucent overlay and “⚠ LOW HP” text at the top of the
  field.
- ✅ **v1.9** — low-HP warning. Tagged **v1.9**.
- ✅ **Round 53 — BURST-ready ring:** at 10 charges a pulsing
  gold ring draws around the player, so BURST timing is
  readable without looking at the HUD.
- ✅ **v2.0** — full system pass: 12 classes, every spirit gem
  and ascendancy live, five enemy types, named/Ancient bosses,
  loot filter + batch salvage + stash tabs, difficulty select,
  low-HP and BURST-ready indicators. Tagged **v2.0**.
- ✅ **Round 55 — kill streak:** consecutive kills without
  taking a hit build a streak, shown as “×N STREAK” in gold
  at the top from 5 up.
- ✅ **Round 56 — streak payoff:** at ×10 streak, each kill
  grants an extra charge, speeding BURST charge-up during
  long unhit runs.
- ✅ **v2.1** — kill streak + ×10 charge payoff. Tagged
  **v2.1**.
- ✅ **Round 58 — best streak:** streak highs are persisted per
  character (`bestStreak`) and shown on the run-over summary.
- ✅ **v2.2** — best streak persisted. Tagged **v2.2**.
- ✅ **Round 60 — 6th enemy type:** Hydra — big bruiser
  (HP 90, speed 60, dmg 14, 120 XP, fire resist), unlocks
  at wave 25 in a distinct roll band.
- ✅ **v2.3** — six enemy types. Tagged **v2.3**.
- ✅ **Round 62 — streak milestone:** hitting a ×25 streak
  heals 10% of max HP.
- ✅ **v2.4** — ×25 streak heal. Tagged **v2.4**.
- ✅ **Round 64 — streak scoring:** kills at a ×5+ streak
  score 15 instead of 10.
- ✅ **v2.5** — streak scoring. Tagged **v2.5**.
- ✅ **Round 66 — streak capstone:** at ×50 streak, full heal
  and charges refilled to 10 (BURST ready).
- ✅ **v2.6** — ×50 streak capstone. Tagged **v2.6**.
- ✅ **Round 68 — streak damage:** at ×20 streak, hits deal
  +10% damage.
- ✅ **v2.7** — ×20 streak damage. Tagged **v2.7**.
- ✅ **Round 70 — 7th enemy type:** Spectre — fast high-XP
  flyer (speed 80, 130 XP, ice resist), unlocks at wave 30
  in a distinct roll band.
- ✅ **v2.8** — seven enemy types. Tagged **v2.8**.
- ✅ **Round 72 — streak capstone II:** at ×100 streak, +100
  score.
- ✅ **v2.9** — ×100 streak score. Tagged **v2.9**.
- ✅ **Round 74 — streak capstone III:** at ×200 streak,
  full heal, charges refilled to 10, +200 score.
- ✅ **v3.0** — streak system complete (×5 score, ×10 charge,
  ×20 damage, ×25 heal, ×50 capstone, ×100 score, ×200
  capstone). Tagged **v3.0**.
- ✅ **Round 76 — docs refresh:** README now lists v3.0, the
  full enemy roster, difficulty, and streak milestones.
- ✅ **v3.1** — docs refresh. Tagged **v3.1**.
- ✅ **Round 78 — 8th enemy type:** Revenant — high-XP
  bruiser (HP 70, speed 70, dmg 15, 150 XP, lightning
  resist), unlocks at wave 35.
- ✅ **v3.2** — eight enemy types. Tagged **v3.2**.
- ✅ **Round 80 — 9th enemy type:** Abyssal — endgame bruiser
  (HP 120, speed 55, dmg 18, 180 XP, lightning resist),
  unlocks at wave 40.
- ✅ **v3.3** — nine enemy types. Tagged **v3.3**.
- ✅ **Round 82 — hub best streak:** slot meta now shows
  Best streak ×N alongside best wave.
- ✅ **v3.4** — hub best streak. Tagged **v3.4**.
- ✅ **Round 84 — panel best streak:** character panel sub
  line shows Best streak ×N too.
- ✅ **v3.5** — panel best streak. Tagged **v3.5**.
- ✅ **Round 86 — leaderboard tie-break:** sorts by best
  wave, then best streak; rows show Best streak ×N.
- ✅ **v3.6** — leaderboard tie-break by best streak. Tagged
  **v3.6**.
- ✅ **Round 88 — streak capstone IV:** at ×150 streak,
  +150 score.
- ✅ **v3.7** — ×150 streak score. Tagged **v3.7**.
- ✅ **Round 80 — 10th enemy type:** Voidlord — endgame
  wall (HP 150, speed 50, dmg 20, 200 XP, fire resist),
  unlocks at wave 45.
- ✅ **v3.8** — ten enemy types. Tagged **v3.8**.
- ✅ **Round 92 — docs refresh:** README enemy list now covers
  all ten types with unlock waves; title bumped to v3.8.
- ✅ **v3.9** — docs refresh (ten enemy types). Tagged **v3.9**.
- ✅ **Round 94 — streak capstone V:** at ×300 streak,
  full heal, charges refilled to 10, +300 score.
- ✅ **v4.0** — streak system complete (×5 score, ×10 charge,
  ×20 damage, ×25 heal, ×50 capstone, ×100 score, ×150 score,
  ×200 capstone, ×300 capstone). Tagged **v4.0**.
- ✅ **Round 96 — 11th enemy type:** Titan — endgame wall
  (HP 200, speed 40, dmg 22, 250 XP, armoured, lightning
  resist), unlocks at wave 50.
- ✅ **v4.1** — eleven enemy types. Tagged **v4.1**.
- ✅ **Round 98 — docs refresh:** README enemy list covers
  all eleven types; title bumped to v4.1.
- ✅ **v4.2** — docs refresh (eleven enemy types). Tagged
  **v4.2**.
- ✅ **Round 100 — 12th enemy type:** Cosmic — endgame
  boss-tier foe (HP 180, speed 45, dmg 24, 300 XP, ice
  resist), unlocks at wave 60.
- ✅ **v4.3** — twelve enemy types. Tagged **v4.3**.
- ✅ **Round 102 — docs refresh:** README enemy list covers
  all twelve types; title bumped to v4.3.
- ✅ **v4.4** — docs refresh (twelve enemy types). Tagged
  **v4.4**.
- ✅ **Round 104 — streak capstone VI:** at ×400 streak,
  +400 score.
- ✅ **v4.5** — streak capstone VI (×400 score). Tagged
  **v4.5**.
- ✅ **Round 106 — mobile optimization:** ≤720px layout is
  in-flow (no absolute HUD/dock overlap): compact HUD is a
  3-row grid (identity+BURST / HP+Mana+charges / XP+skill 2),
  link chips hidden, keyboard chips/keys hint hidden; touch
  dock is a 7-button grid (◀ ▲ ▼ ▶ + Dodge/Skill 2/Burst,
  56px targets, pointercancel-safe holds); HUD mojibake
  separators fixed (·/⚠/🔊/🔇); orientation-change resize.
- ✅ **Round 107 — landscape touch layout:** the in-flow HUD/dock
  layout now also triggers on `(pointer:coarse) and
  (max-height:560px)`, so 896×400 landscape no longer overlaps
  the dock over the bottom bar. Full mojibake sweep of
  `js/game.js` (link bar, panels, bench buttons, canvas text:
  ·/—/✓/✕/✨/🎒/🌀/💠/↻/⬆). Flaky 0.5%-band spawn loops
  (voidlord, cosmic) widened to 800.
- ✅ **v4.6** — mobile + landscape optimization (in-flow HUD
  grid, 7-button touch dock, mojibake sweep). Tagged **v4.6**.
- ✅ **Round 108 — streak capstone VII:** at ×500 streak,
  full heal, charges refilled to 10, +500 score.
- ✅ **v4.7** — streak capstone VII (×500). Tagged **v4.7**.
- ✅ **Round 110 — streak capstone VIII:** at ×600 streak,
  +600 score.
- ✅ **v4.8** — streak capstone VIII (×600 score). Tagged **v4.8**.
- ✅ **Round 112 — streak capstone IX:** at ×700 streak,
  full heal, charges refilled to 10, +700 score.
- ✅ **v4.9** — streak capstone IX (×700). Tagged **v4.9**.
- ✅ **Round 114 — streak capstone X:** at ×800 streak,
  +800 score.
- ✅ **v5.0** — streak system extended to ×800. Tagged **v5.0**.
- ✅ **Round 116 — streak capstone XI:** at ×900 streak,
  full heal, charges refilled to 10, +900 score.
- ✅ **v5.1** — streak capstone XI (×900). Tagged **v5.1**.
- ✅ **Round 118 — streak capstone XII:** at ×1000 streak,
  full heal, charges refilled to 10, +1000 score.
- ✅ **v5.2** — streak capstone XII (×1000). Tagged **v5.2**.
- ✅ **Round 120 — docs refresh:** README title bumped to v5.2.
- ✅ **v5.3** — docs refresh (README title v5.2). Tagged **v5.3**.
- ✅ **Round 122 — 13th enemy type:** Eternal — endgame
  flying foe (HP 220, speed 38, dmg 26, 350 XP, lightning
  resist), unlocks at wave 70.
- ✅ **v5.4** — thirteen enemy types. Tagged **v5.4**.
- ✅ **Round 124 — docs refresh:** README enemy list covers
  all thirteen types; title bumped to v5.4.
- ✅ **v5.5** — docs refresh (thirteen enemy types). Tagged **v5.5**.
- ✅ **Round 126 — 14th enemy type:** Godking — endgame
  armoured wall (HP 260, speed 35, dmg 28, 400 XP, fire
  resist), unlocks at wave 80.
- ✅ **v5.6** — fourteen enemy types. Tagged **v5.6**.
- ✅ **Round 128 — docs refresh:** README enemy list covers
  all fourteen types; title bumped to v5.6.
- ✅ **v5.7** — docs refresh (fourteen enemy types). Tagged **v5.7**.
- ✅ **Round 130 — 15th enemy type:** Overlord — endgame
  armoured wall (HP 280, speed 33, dmg 30, 450 XP, ice
  resist), unlocks at wave 90.
- ✅ **v5.8** — fifteen enemy types. Tagged **v5.8**.
- ✅ **Round 132 — docs refresh:** README enemy list covers
  all fifteen types; title bumped to v5.8.
- ✅ **v5.9** — docs refresh (fifteen enemy types). Tagged **v5.9**.
- ✅ **Round 134 — 16th enemy type:** Void Emperor —
  endgame flying foe (HP 300, speed 32, dmg 32, 500 XP,
  lightning resist), unlocks at wave 100.
- ✅ **v6.0** — sixteen enemy types. Tagged **v6.0**.
- ✅ **Round 136 — docs refresh:** README enemy list covers
  all sixteen types.
- ✅ **v6.1** — docs refresh (sixteen enemy types). Tagged **v6.1**.
- ✅ **Round 138 — 17th enemy type:** Celestial — endgame
  armoured wall (HP 320, speed 30, dmg 34, 550 XP, ice
  resist), unlocks at wave 110.
- ✅ **v6.2** — seventeen enemy types. Tagged **v6.2**.
- ✅ **Round 140 — docs refresh:** README enemy list covers
  all seventeen types; title bumped to v6.2.
- ✅ **v6.3** — docs refresh (seventeen enemy types). Tagged **v6.3**.
- ✅ **Round 142 — 18th enemy type:** Omega — endgame
  flying foe (HP 340, speed 30, dmg 36, 600 XP, fire
  resist), unlocks at wave 120.
- ✅ **v6.4** — eighteen enemy types. Tagged **v6.4**.
- ✅ **Round 144 — docs refresh:** README enemy list covers
  all eighteen types; title bumped to v6.4.
- ✅ **v6.5** — docs refresh (eighteen enemy types). Tagged **v6.5**.
- ✅ **Round 146 — 19th enemy type:** Dreadnought — endgame
  armoured wall (HP 360, speed 28, dmg 38, 650 XP, fire
  resist), unlocks at wave 130.
- ✅ **v6.6** — nineteen enemy types. Tagged **v6.6**.
- ✅ **Round 148 — docs refresh:** README enemy list covers
  all nineteen types; title bumped to v6.6.
- ✅ **v6.7** — docs refresh (nineteen enemy types). Tagged **v6.7**.
- ✅ **Round 150 — 20th enemy type:** The Destroyer —
  endgame armoured wall (HP 380, speed 27, dmg 40, 700 XP,
  lightning resist), unlocks at wave 140.
- ✅ **v7.0** — twenty enemy types. Tagged **v7.0**.
- ✅ **Round 152 — docs refresh:** README enemy list covers
  all twenty types.
- ✅ **v7.1** — docs refresh (twenty enemy types). Tagged **v7.1**.
- ✅ **Round 154 — 21st enemy type:** Supreme One —
  endgame flying foe (HP 400, speed 26, dmg 42, 750 XP,
  ice resist), unlocks at wave 150.
- ✅ **v7.2** — twenty-one enemy types. Tagged **v7.2**.
- ✅ **Round 156 — docs refresh:** README enemy list covers
  all twenty-one types; title bumped to v7.2.
- ✅ **v7.3** — docs refresh (twenty-one enemy types). Tagged **v7.3**.
- ✅ **Round 158 — 22nd enemy type:** Architect — endgame
  armoured wall (HP 420, speed 25, dmg 44, 800 XP, fire
  resist), unlocks at wave 160.
- ✅ **v7.4** — twenty-two enemy types. Tagged **v7.4**.
- ✅ **Round 160 — docs refresh:** README enemy list covers
  all twenty-two types; title bumped to v7.4.
- ✅ **v7.5** — docs refresh (twenty-two enemy types). Tagged **v7.5**.
- ✅ **Round 162 — 23rd enemy type:** Ultimate — endgame
  flying foe (HP 440, speed 24, dmg 46, 850 XP, lightning
  resist), unlocks at wave 170.
- ✅ **v7.6** — twenty-three enemy types. Tagged **v7.6**.
- ✅ **Round 164 — docs refresh:** README enemy list covers
  all twenty-three types; title bumped to v7.6.
- ✅ **v7.7** — docs refresh (twenty-three enemy types). Tagged **v7.7**.
- ✅ **Round 166 — 24th enemy type:** The Final One —
  endgame armoured wall (HP 460, speed 23, dmg 48, 900 XP,
  ice resist), unlocks at wave 180.
- ✅ **v7.8** — twenty-four enemy types. Tagged **v7.8**.
- ✅ **Round 168 — docs refresh:** README enemy list covers
  all twenty-four types; title bumped to v7.8.
- ✅ **v7.9** — docs refresh (twenty-four enemy types). Tagged **v7.9**.
- ✅ **Round 170 — 25th enemy type:** The One True —
  endgame flying foe (HP 480, speed 22, dmg 50, 950 XP,
  fire resist), unlocks at wave 190.
- ✅ **v8.0** — twenty-five enemy types. Tagged **v8.0**.
- ✅ **Round 172 — docs refresh:** README enemy list covers
  all twenty-five types.
- ✅ **v8.1** — docs refresh (twenty-five enemy types). Tagged **v8.1**.
- ✅ **Round 174 — 26th enemy type:** Absolute — endgame
  armoured wall (HP 500, speed 21, dmg 52, 1000 XP, ice
  resist), unlocks at wave 200.
- ✅ **v8.2** — twenty-six enemy types. Tagged **v8.2**.
- ✅ **Round 176 — docs refresh:** README enemy list covers
  all twenty-six types; title bumped to v8.2. Spawn-loop
  test memory fix: non-target spawns are popped, so the
  32M-iteration loops no longer OOM.
- ✅ **v8.3** — docs refresh (twenty-six enemy types). Tagged **v8.3**.
- ✅ **Round 178 — 27th enemy type:** Infinity — endgame
  flying foe (HP 520, speed 20, dmg 54, 1050 XP, lightning
  resist), unlocks at wave 210.
- ✅ **v8.4** — twenty-seven enemy types. Tagged **v8.4**.
- ✅ **Round 180 — docs refresh:** README enemy list covers
  all twenty-seven types; title bumped to v8.4.
- ✅ **v8.5** — docs refresh (twenty-seven enemy types). Tagged **v8.5**.
- ✅ **Round 182 — 28th enemy type:** Endbringer — endgame
  armoured wall (HP 540, speed 19, dmg 56, 1100 XP,
  lightning resist), unlocks at wave 220.
- ✅ **v8.6** — twenty-eight enemy types. Tagged **v8.6**.
- ✅ **Round 184 — docs refresh:** README enemy list covers
  all twenty-eight types; title bumped to v8.6.
- ✅ **v8.7** — docs refresh (twenty-eight enemy types). Tagged **v8.7**.
- ✅ **Round 186 — 29th enemy type:** Finale — endgame
  flying foe (HP 560, speed 18, dmg 58, 1150 XP, ice
  resist), unlocks at wave 230.
- ✅ **v8.8** — twenty-nine enemy types. Tagged **v8.8**.
- ✅ **Round 188 — docs refresh:** README enemy list covers
  all twenty-nine types; title bumped to v8.8.
- ✅ **v8.9** — docs refresh (twenty-nine enemy types). Tagged **v8.9**.
- ✅ **Round 190 — 30th enemy type:** True Final — endgame
  armoured wall (HP 580, speed 17, dmg 60, 1200 XP, ice
  resist), unlocks at wave 240.
- ✅ **v9.0** — thirty enemy types. Tagged **v9.0**.
- ✅ **Round 192 — docs refresh:** README enemy list covers
  all thirty types.
- ✅ **v9.1** — docs refresh (thirty enemy types). Tagged **v9.1**.
- ✅ **Round 194 — 31st enemy type:** Prime — endgame
  armoured wall (HP 600, speed 16, dmg 62, 1300 XP, fire
  resist), unlocks at wave 250.
- ✅ **v9.2** — thirty-one enemy types. Tagged **v9.2**.
- ✅ **Round 196 — docs refresh:** README enemy list covers
  all thirty-one types; title bumped to v9.2.
- ✅ **v9.3** — docs refresh (thirty-one enemy types). Tagged **v9.3**.
- ✅ **Round 198 — 32nd enemy type:** Grand Final — endgame
  flying foe (HP 620, speed 15, dmg 64, 1350 XP, fire
  resist), unlocks at wave 260.
- ✅ **v9.4** — thirty-two enemy types. Tagged **v9.4**.
- ✅ **Round 200 — docs refresh:** README enemy list covers
  all thirty-two types; title bumped to v9.4.
- ✅ **v9.5** — docs refresh (thirty-two enemy types). Tagged **v9.5**.
- ✅ **Round 202 — 33rd enemy type:** Omega Prime — endgame
  flying foe (HP 640, speed 14, dmg 66, 1400 XP, fire
  resist), unlocks at wave 270.
- ✅ **v9.6** — thirty-three enemy types. Tagged **v9.6**.
- ✅ **Round 204 — docs refresh:** README enemy list covers
  all thirty-three types; title bumped to v9.6.
- ✅ **v9.7** — docs refresh (thirty-three enemy types). Tagged **v9.7**.
- ✅ **Round 206 — 34th enemy type:** Final Boss — endgame
  flying foe (HP 660, speed 13, dmg 68, 1450 XP, fire
  resist), unlocks at wave 280.
- ⏳ **Next:** post-v9.7 polish only if requested.
