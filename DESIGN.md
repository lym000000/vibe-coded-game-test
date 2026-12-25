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

## 7. Enemies & stages (MVP)

| Enemy | Behaviour | Weakness / resist | PoE2-flavoured tell |
|---|---|---|---|
| Goblin | Fast, low HP | Neutral | — |
| Slime | Slow, high HP, resists fire | Lightning | Sundered armour on slow hits |
| Bat | Fast, ignores ground/shockwave effects | Ice (freeze locks it) | Flies over floor patches |
| Boss: Armored Knight (Stage 3) | High HP, telegraphed slam; spawns goblins | Pierce / splash over single hits | Slam → shockwave, dodge or be chunked |

Stages: 1 = goblins only (tutorial, first link), 2 = slimes + bats,
3 = boss. Between stages: pick 1 passive node, base gem levels up
(+damage / −cooldown), HP partially restored. Player HP: enemies that
reach the bottom deal damage; HP 0 ends the run (3-star goal = full HP,
as in SCD).

## 8. MVP scope (what "done" means)

- Single `index.html`, canvas, no dependencies — replaces the Snake test.
- Class select → single vertical lane → auto-cast + dodge + BURST.
- Visible link bar, 3 child skills, 3 supports, 1 fusion, ascendancy at Lv 5.
- 3 stages, 3 enemy types + 1 boss, mana/charges, XP/level-up cards.
- GitHub Pages, same repo (`lym000000.github.io/vibe-coded-game-test`).

Explicitly out of MVP: Mercenary/Witch/Huntress/Druid/Duelist/Shadow,
5-link setups, weapon-swap second base, full passive tree, gear/gems,
endless mode, ads (SCD's main complaint), multiplayer, sound packs.
