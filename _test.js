const fs = require('fs');
const { JSDOM } = require('jsdom');
const html = fs.readFileSync('index.html', 'utf8');
const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true });
const { window } = dom;
window.HTMLCanvasElement.prototype.getContext = () => ({ fillRect(){}, beginPath(){}, arc(){}, fill(){}, stroke(){}, moveTo(){}, lineTo(){}, save(){}, restore(){}, translate(){}, rotate(){}, fillText(){}, createLinearGradient: () => ({ addColorStop(){} }), createRadialGradient: () => ({ addColorStop(){} }), measureText: () => ({ width: 0 }) });
window.requestAnimationFrame = cb => setTimeout(() => cb(Date.now()), 16);
window.cancelAnimationFrame = id => clearTimeout(id);
window.confirm = () => true;
const vm = require('vm');
const all = ['js/data.js', 'js/save.js', 'js/hub.js', 'js/game.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n');
vm.runInContext(all, window, { filename: 'bundle.js' });
// simulate: hub renders, create a warrior, start a run, open panels
vm.runInContext(`renderHub(); save.characters[0] = newChar('warrior', 'Test Exile'); saveSave(save); startRun(save.characters[0]); openPanels(); renderLinkPool(); renderInventory();`, window);
// mobile: touch dock has up/down holds, HUD separators are clean
for (const id of ['#tUp', '#tDown', '#tLeft', '#tRight', '#tDodge', '#tSkill2', '#tBurst'])
  if (!window.document.querySelector(id)) throw new Error('touch button missing: ' + id);
if (window.document.querySelector('#charHud').textContent.includes('\u00c3')) throw new Error('charHud mojibake');
if (window.document.querySelector('#linkBar').textContent.includes('\u00c2')) throw new Error('linkBar mojibake');
if (!window.document.querySelector('#panelsOverlay')) throw new Error('panels missing');
if (!window.document.querySelector('#skillsPanel')) throw new Error('skills panel missing');
// loot filter + batch salvage
vm.runInContext(`
  const ch = save.characters[0];
  ch.gold = 0; ch.lootFilter = { minRarity: "magic", minIlvl: 0 };
  ch.inventory = [
    { id: "t1", slot: "Gloves", rarity: "normal", ilvl: 1, req: 1, bonus: { hp: 5 }, name: "Normal Gloves of Shadow" },
    { id: "t2", slot: "Gloves", rarity: "normal", ilvl: 2, req: 1, bonus: { hp: 6 }, name: "Normal Gloves of Stone" },
    { id: "t3", slot: "Ring", rarity: "magic", ilvl: 2, req: 1, bonus: { dmgPct: 5 }, name: "Magic Ring of Power" },
    { id: "t4", slot: "Helm", rarity: "unique", ilvl: 3, req: 2, bonus: { hp: 12 }, name: "Unique Helm of Ember" },
  ];
  if (passesLootFilter(ch, ch.inventory[0], false)) throw new Error('normal should be filtered out by magic min');
  if (!passesLootFilter(ch, ch.inventory[2], false)) throw new Error('magic should pass');
  if (!passesLootFilter(ch, ch.inventory[0], true)) throw new Error('boss drops always kept');
  renderInventory();
  if (!document.querySelector('[data-batch="normal"]')) throw new Error('batch buttons missing');
  if (!document.querySelector('[data-filter="minRarity"]')) throw new Error('loot filter missing');
  document.querySelector('[data-batch="normal"]').click();
  if (ch.inventory.length !== 2 || ch.gold !== 8) throw new Error('batch normal failed: ' + ch.inventory.length + ' items, ' + ch.gold + 'g');
  renderInventory();
  document.querySelector('[data-batch="belowUnique"]').click();
  if (ch.inventory.length !== 1 || ch.inventory[0].rarity !== "unique" || ch.gold !== 16) throw new Error('batch belowUnique failed');
  // stash tabs filter the grid view
  renderInventory();
  if (!document.querySelector('[data-tab="weapons"]')) throw new Error('stash tabs missing');
  document.querySelector('[data-tab="armour"]').click();
  if (document.querySelectorAll('[data-item]').length !== 1) throw new Error('armour tab should show the helm only');
  document.querySelector('[data-tab="weapons"]').click();
  if (document.querySelectorAll('[data-item]').length !== 0) throw new Error('weapons tab should be empty');
  document.querySelector('[data-tab="all"]').click();
  if (document.querySelectorAll('[data-item]').length !== 1) throw new Error('all tab should show the stash again');
  // endgame: wave 50 boss is a named boss with boss flag + scaling
  G.wave = 50; G.spawnLeft = 1; spawnEnemy();
  const nb = G.enemies[G.enemies.length-1];
  if (!nb.boss || !nb.named || !nb.name) throw new Error('wave 50 boss should be named');
  if (!NAMED_BOSSES.some(x => x.name === nb.name)) throw new Error('named boss not in roster');
  if (nb.r !== 28 || nb.maxHp <= ENEMIES.boss.hp) throw new Error('named boss scaling missing');
  // difficulty: Hard run spawns tougher enemies
  save.characters[0].difficulty = "hard"; startRun(save.characters[0]);
  if (G.diffMul.label !== "Hard") throw new Error('difficulty not applied');
  G.wave = 1; G.spawnLeft = 1; spawnEnemy();
  const hardGoblin = G.enemies[G.enemies.length-1];
  if (hardGoblin.type !== "goblin" || hardGoblin.maxHp <= ENEMIES.goblin.hp) throw new Error('hard HP scaling missing');
  // elite variety: wave 10+ spawns carry a named ELITE_MOD variant
  G.wave = 10; G.spawnLeft = 24; let elite = null;
  for (let i = 0; i < 60 && !elite; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.elite) elite = e; else G.enemies.pop(); }
  if (!elite || !ELITE_MODS.some(m => m.name === elite.eliteKind)) throw new Error('elite variant missing');
  // ancient tier: wave 100+ boss is Ancient, bigger
  G.wave = 100; G.spawnLeft = 1; spawnEnemy();
  const ancient = G.enemies[G.enemies.length-1];
  if (!ancient.ancient || !ancient.name.startsWith('Ancient ') || ancient.r !== 32) throw new Error('ancient boss missing');
  // wave-clear reward + boss-wave HUD flag
  G.wave = 9; G.waveActive = true; G.spawnLeft = 0; G.enemies = []; G.pickups = [];
  update(0.01);
  if (G.wave !== 10) throw new Error('wave should advance on clear');
  if (!G.pickups.some(p => p.kind === "flask") || !G.pickups.some(p => p.kind === "orb")) throw new Error('wave-clear pickup reward missing');
  if (!document.querySelector('#waveHud').textContent.includes('BOSS')) throw new Error('boss-wave HUD flag missing');
  // mini-boss: first spawn on a wave-5 (non-boss) wave
  G.wave = 5; G.spawnLeft = 24; G.miniBossDone = false; spawnEnemy();
  const mb = G.enemies[G.enemies.length-1];
  if (!mb.miniBoss || mb.r <= ENEMIES[mb.type].r) throw new Error('mini-boss missing');
  // gold drops: 60 kills should yield at least one gold pickup
  G.pickups = [];
  for (let i = 0; i < 60; i++) damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (!G.pickups.some(p => p.kind === "gold" && p.val > 0)) throw new Error('gold drop missing');
  // spirit gems: shadow stealth, huntress dodge cd, druid charge, witch explode
  startRun(newChar('shadow', 'Shadow Test')); dodge();
  if (!(G.player.stealthUntil > performance.now())) throw new Error('ghost dance stealth missing');
  startRun(newChar('huntress', 'Huntress Test'));
  if (G.derived.dodgeCd > 0.8) throw new Error('rhoa mount dodge cd missing');
  startRun(newChar('druid', 'Druid Test')); G.charges = 0;
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.charges < 2) throw new Error('trinity charge missing');
  startRun(newChar('witch', 'Witch Test'));
  G.enemies = [{ type: "goblin", x: 100, y: 100, hp: 5, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }];
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (!G.enemies[0].dead) throw new Error('herald of blood explosion missing');
  // remaining spirit gems: derived bonuses + on-hit passives
  startRun(newChar('mercenary', 'Merc Test'));
  if (G.derived.dmgMul < 1.10) throw new Error('war banner dmg missing');
  startRun(newChar('monk', 'Monk Test')); G.charges = 0;
  onHit({ dmg: 10, skill: "base", vx: 0, x: 100, y: 100 }, { x: 100, y: 100, hp: 100, shock: 0, color: "#fff", r: 10, xp: 30, type: "goblin" });
  if (G.charges < 1) throw new Error('martial flow charge missing');
  startRun(newChar('marauder', 'Marauder Test')); G.hp = Math.floor(G.maxHp / 2) - 1;
  const lowHpEnemy = { x: 100, y: 100, hp: 100, shock: 0, color: "#fff", r: 10, xp: 30, type: "goblin" };
  onHit({ dmg: 10, skill: "base", vx: 0, x: 100, y: 100 }, lowHpEnemy);
  if (lowHpEnemy.hp > 89) throw new Error('blood rage low-hp bonus missing');
  // ascendancy: Constant Gale surge scales hit damage
  startRun(newChar('sorceress', 'Gale Test')); G.char.ascendancy = "gale"; G.surge = 5;
  const galeEnemy = { x: 100, y: 100, hp: 100, shock: 0, color: "#fff", r: 10, xp: 30, type: "goblin" };
  onHit({ dmg: 10, skill: "base", vx: 0, x: 100, y: 100 }, galeEnemy);
  if (galeEnemy.hp > 89) throw new Error('constant gale surge missing');
  // Force of Will: mana regen bonus via derived()
  startRun(newChar('sorceress', 'Force Test')); G.char.ascendancy = "force";
  if (derived(G.char).manaRegen < 1.2) throw new Error('force of will regen missing');
  // Jade Heritage: HP bonus via derived()
  startRun(newChar('warrior', 'Jade Test')); G.char.ascendancy = "jade";
  if (derived(G.char).hp < CLASSES.warrior.hp + 20) throw new Error('jade heritage hp missing');
  // Knight: HP bonus via derived()
  startRun(newChar('duelist', 'Knight Test')); G.char.ascendancy = "knight";
  if (derived(G.char).hp < CLASSES.duelist.hp + 20) throw new Error('knight hp missing');
  // passive tree: crit node grants damage
  startRun(newChar('ranger', 'Crit Test')); G.char.nodes.push("crit");
  if (derived(G.char).dmgMul < 1.10) throw new Error('crit node missing');
  // wraith unlocks at wave 15
  G.wave = 15; G.spawnLeft = 24; let wraith = null;
  for (let i = 0; i < 60 && !wraith; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "wraith") wraith = e; else G.enemies.pop(); }
  if (!wraith || !wraith.flying) throw new Error('wraith spawn missing');
  // golem unlocks at wave 20, armoured
  G.wave = 20; G.spawnLeft = 24; let golem = null;
  for (let i = 0; i < 60 && !golem; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "golem") golem = e; else G.enemies.pop(); }
  if (!golem || !golem.armoured) throw new Error('golem spawn missing');
  // resist symmetry + fusion for Warrior
  startRun(newChar('warrior', 'Resist Test'));
  const resistEnemy = { x: 100, y: 100, hp: 100, shock: 0, color: "#fff", r: 10, xp: 30, type: "wraith", resist: "lightning" };
  onHit({ dmg: 10, skill: "lightning", vx: 0, x: 100, y: 100 }, resistEnemy);
  if (resistEnemy.hp > 95) throw new Error('lightning resist halving missing');
  G.links = [{ kind: "skill", id: "fire" }, { kind: "support", id: "chain" }]; G.fused = false;
  const picks = makePicks();
  if (!picks[0] || !picks[0].fusion) throw new Error('warrior fusion not offered');
  // fused fireball splashes wider
  G.fused = true; G.links = [];
  G.enemies = [{ x: 160, y: 100, hp: 100, shock: 0, color: "#fff", r: 10, xp: 30, type: "goblin" }];
  onHit({ dmg: 10, skill: "fire", vx: 0, x: 100, y: 100 }, { x: 100, y: 100, hp: 100, shock: 0, color: "#fff", r: 10, xp: 30, type: "goblin" });
  if (G.enemies[0].hp > 95) throw new Error('fused splash missing');
  // low-HP warning renders without error
  G.hp = Math.floor(G.maxHp * 0.2); draw();
  G.charges = 10; draw();
  // kill streak increments on kills
  G.streak = 0;
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.streak !== 1) throw new Error('streak missing');
  // ×10 streak grants an extra charge
  G.streak = 9; G.charges = 0;
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.charges < 2) throw new Error('streak charge missing');
  // best streak persists on the character
  if (G.char.bestStreak !== 10) throw new Error('best streak missing');
  // ×25 streak heals 10% max HP
  G.streak = 24; G.hp = Math.floor(G.maxHp * 0.5);
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.hp <= Math.floor(G.maxHp * 0.5)) throw new Error('streak heal missing');
  // streak scoring: ×5 streak kill scores 15
  G.streak = 4; G.score = 0;
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.score !== 15) throw new Error('streak score missing: ' + G.score);
  // ×50 streak: full heal + charges refilled
  G.streak = 49; G.hp = 1; G.charges = 0;
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.hp !== G.maxHp || G.charges !== 10) throw new Error('streak 50 capstone missing');
  // ×100 streak: +100 score
  G.streak = 99; G.score = 0;
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.score < 100) throw new Error('streak 100 score missing');
  // ×200 streak: full heal + charges + score
  G.streak = 199; G.hp = 1; G.charges = 0; G.score = 0;
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.hp !== G.maxHp || G.charges !== 10 || G.score < 200) throw new Error('streak 200 capstone missing');
  // ×150 streak: +150 score
  G.streak = 149; G.score = 0;
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.score < 150) throw new Error('streak 150 score missing');
  // ×300 streak: full heal + charges + score
  G.streak = 299; G.hp = 1; G.charges = 0; G.score = 0;
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.hp !== G.maxHp || G.charges !== 10 || G.score < 300) throw new Error('streak 300 capstone missing');
  // ×400 streak: +400 score
  G.streak = 399; G.score = 0;
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.score < 400) throw new Error('streak 400 score missing');
  // ×500 streak: full heal + charges + score
  G.streak = 499; G.hp = 1; G.charges = 0; G.score = 0;
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.hp !== G.maxHp || G.charges !== 10 || G.score < 500) throw new Error('streak 500 capstone missing');
  // ×600 streak: +600 score
  G.streak = 599; G.score = 0;
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.score < 600) throw new Error('streak 600 score missing');
  // ×700 streak: full heal + charges + score
  G.streak = 699; G.hp = 1; G.charges = 0; G.score = 0;
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.hp !== G.maxHp || G.charges !== 10 || G.score < 700) throw new Error('streak 700 capstone missing');
  // ×800 streak: +800 score
  G.streak = 799; G.score = 0;
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.score < 800) throw new Error('streak 800 score missing');
  // ×900 streak: full heal + charges + score
  G.streak = 899; G.hp = 1; G.charges = 0; G.score = 0;
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.hp !== G.maxHp || G.charges !== 10 || G.score < 900) throw new Error('streak 900 capstone missing');
  // ×1000 streak: full heal + charges + score
  G.streak = 999; G.hp = 1; G.charges = 0; G.score = 0;
  damage({ type: "goblin", x: 100, y: 100, hp: 1, shock: 0, color: "#ff5c5c", r: 13, xp: ENEMIES.goblin.xp }, 10);
  if (G.hp !== G.maxHp || G.charges !== 10 || G.score < 1000) throw new Error('streak 1000 capstone missing');
  // ×20 streak: +10% hit damage
  G.streak = 20;
  const streakEnemy = { x: 100, y: 100, hp: 100, shock: 0, color: "#fff", r: 10, xp: 30, type: "goblin" };
  onHit({ dmg: 10, skill: "base", vx: 0, x: 100, y: 100 }, streakEnemy);
  if (streakEnemy.hp > 89) throw new Error('streak damage missing');
  // hydra unlocks at wave 25, fire resist
  G.wave = 25; G.spawnLeft = 24; let hydra = null;
  for (let i = 0; i < 60 && !hydra; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "hydra") hydra = e; else G.enemies.pop(); }
  if (!hydra) throw new Error('hydra spawn missing');
  // spectre unlocks at wave 30, flying
  G.wave = 30; G.spawnLeft = 24; let spectre = null;
  for (let i = 0; i < 120 && !spectre; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "spectre") spectre = e; else G.enemies.pop(); }
  if (!spectre || !spectre.flying) throw new Error('spectre spawn missing');
  // revenant unlocks at wave 35
  G.wave = 35; G.spawnLeft = 24; let revenant = null;
  for (let i = 0; i < 800 && !revenant; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "revenant") revenant = e; else G.enemies.pop(); }
  if (!revenant) throw new Error('revenant spawn missing');
  // abyssal unlocks at wave 40
  G.wave = 40; G.spawnLeft = 24; let abyssal = null;
  for (let i = 0; i < 800 && !abyssal; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "abyssal") abyssal = e; else G.enemies.pop(); }
  if (!abyssal) throw new Error('abyssal spawn missing');
  // hub slot meta shows best streak
  save.characters[0].bestStreak = 42; renderHub();
  if (!document.querySelector('#slots').textContent.includes('Best streak ×42')) throw new Error('slot best streak missing');
  showCharPanel(0);
  if (!document.querySelector('#charPanel').textContent.includes('Best streak: ×42')) throw new Error('panel best streak missing');
  // leaderboard tie-break: same best wave, higher streak first
  save.characters[1] = newChar('ranger', 'Second Exile'); save.characters[1].bestWave = 42; save.characters[1].bestStreak = 10;
  save.characters[0].bestWave = 42; save.characters[0].bestStreak = 5; renderHub();
  const rows = [...document.querySelectorAll('#leaderboard div')].map(d => d.textContent);
  if (!rows[0].includes('Second Exile')) throw new Error('leaderboard tie-break missing');
  // voidlord unlocks at wave 45
  G.wave = 45; G.spawnLeft = 24; let voidlord = null;
  for (let i = 0; i < 2000 && !voidlord; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "voidlord") voidlord = e; else G.enemies.pop(); }
  if (!voidlord) throw new Error('voidlord spawn missing');
  // titan unlocks at wave 50, armoured
  G.wave = 50; G.spawnLeft = 24; let titan = null;
  for (let i = 0; i < 8000 && !titan; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "titan") titan = e; else G.enemies.pop(); }
  if (!titan || !titan.armoured) throw new Error('titan spawn missing');
  // cosmic unlocks at wave 60
  G.wave = 60; G.spawnLeft = 24; let cosmic = null;
  for (let i = 0; i < 8000 && !cosmic; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "cosmic") cosmic = e; else G.enemies.pop(); }
  if (!cosmic) throw new Error('cosmic spawn missing');
  // eternal unlocks at wave 70, flying
  G.wave = 70; G.spawnLeft = 24; let eternal = null;
  for (let i = 0; i < 8000 && !eternal; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "eternal") eternal = e; else G.enemies.pop(); }
  if (!eternal || !eternal.flying) throw new Error('eternal spawn missing');
  // godking unlocks at wave 80, armoured
  G.wave = 80; G.spawnLeft = 24; let godking = null;
  for (let i = 0; i < 32768 && !godking; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "godking") godking = e; else G.enemies.pop(); }
  if (!godking || !godking.armoured) throw new Error('godking spawn missing');
  // overlord unlocks at wave 90, armoured
  G.wave = 90; G.spawnLeft = 24; let overlord = null;
  for (let i = 0; i < 32000 && !overlord; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "overlord") overlord = e; else G.enemies.pop(); }
  if (!overlord || !overlord.armoured) throw new Error('overlord spawn missing');
  // voidemperor unlocks at wave 100, flying
  G.wave = 100; G.spawnLeft = 24; let voidemperor = null;
  for (let i = 0; i < 32000 && !voidemperor; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "voidemperor") voidemperor = e; else G.enemies.pop(); }
  if (!voidemperor || !voidemperor.flying) throw new Error('voidemperor spawn missing');
  // celestial unlocks at wave 110, armoured
  G.wave = 110; G.spawnLeft = 24; let celestial = null;
  for (let i = 0; i < 64000 && !celestial; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "celestial") celestial = e; else G.enemies.pop(); }
  if (!celestial || !celestial.armoured) throw new Error('celestial spawn missing');
  // omega unlocks at wave 120, flying
  G.wave = 120; G.spawnLeft = 24; let omega = null;
  for (let i = 0; i < 128000 && !omega; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "omega") omega = e; else G.enemies.pop(); }
  if (!omega || !omega.flying) throw new Error('omega spawn missing');
  // dreadnought unlocks at wave 130, armoured
  G.wave = 130; G.spawnLeft = 24; let dreadnought = null;
  for (let i = 0; i < 512000 && !dreadnought; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "dreadnought") dreadnought = e; else G.enemies.pop(); }
  if (!dreadnought || !dreadnought.armoured) throw new Error('dreadnought spawn missing');
  // destroyer unlocks at wave 140, armoured
  G.wave = 140; G.spawnLeft = 24; let destroyer = null;
  for (let i = 0; i < 512000 && !destroyer; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "destroyer") destroyer = e; else G.enemies.pop(); }
  if (!destroyer || !destroyer.armoured) throw new Error('destroyer spawn missing');
  // supremeone unlocks at wave 150, flying
  G.wave = 150; G.spawnLeft = 24; let supremeone = null;
  for (let i = 0; i < 2048000 && !supremeone; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "supremeone") supremeone = e; else G.enemies.pop(); }
  if (!supremeone || !supremeone.flying) throw new Error('supremeone spawn missing');
  // architect unlocks at wave 160, armoured
  G.wave = 160; G.spawnLeft = 24; let architect = null;
  for (let i = 0; i < 2048000 && !architect; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "architect") architect = e; else G.enemies.pop(); }
  if (!architect || !architect.armoured) throw new Error('architect spawn missing');
  // ultimate unlocks at wave 170, flying
  G.wave = 170; G.spawnLeft = 24; let ultimate = null;
  for (let i = 0; i < 8192000 && !ultimate; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "ultimate") ultimate = e; else G.enemies.pop(); }
  if (!ultimate || !ultimate.flying) throw new Error('ultimate spawn missing');
  // finalone unlocks at wave 180, armoured
  G.wave = 180; G.spawnLeft = 24; let finalone = null;
  for (let i = 0; i < 8192000 && !finalone; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "finalone") finalone = e; else G.enemies.pop(); }
  if (!finalone || !finalone.armoured) throw new Error('finalone spawn missing');
  // onetrue unlocks at wave 190, flying
  G.wave = 190; G.spawnLeft = 24; let onetrue = null;
  for (let i = 0; i < 131072000 && !onetrue; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "onetrue") onetrue = e; else G.enemies.pop(); }
  if (!onetrue || !onetrue.flying) throw new Error('onetrue spawn missing');
  // absolute unlocks at wave 200, armoured
  G.wave = 200; G.spawnLeft = 24; let absolute = null;
  for (let i = 0; i < 32768000 && !absolute; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "absolute") absolute = e; else G.enemies.pop(); }
  if (!absolute || !absolute.armoured) throw new Error('absolute spawn missing');
  // infinity unlocks at wave 210, flying
  G.wave = 210; G.spawnLeft = 24; let infinity = null;
  for (let i = 0; i < 131072000 && !infinity; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "infinity") infinity = e; else G.enemies.pop(); }
  if (!infinity || !infinity.flying) throw new Error('infinity spawn missing');
  // endbringer unlocks at wave 220, armoured
  G.wave = 220; G.spawnLeft = 24; let endbringer = null;
  for (let i = 0; i < 131072000 && !endbringer; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "endbringer") endbringer = e; else G.enemies.pop(); }
  if (!endbringer || !endbringer.armoured) throw new Error('endbringer spawn missing');
  // finale unlocks at wave 230, flying
  G.wave = 230; G.spawnLeft = 24; let finale = null;
  for (let i = 0; i < 524288000 && !finale; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "finale") finale = e; else G.enemies.pop(); }
  if (!finale || !finale.flying) throw new Error('finale spawn missing');
  // truefinal unlocks at wave 240, armoured
  G.wave = 240; G.spawnLeft = 24; let truefinal = null;
  for (let i = 0; i < 524288000 && !truefinal; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "truefinal") truefinal = e; else G.enemies.pop(); }
  if (!truefinal || !truefinal.armoured) throw new Error('truefinal spawn missing');
  // prime unlocks at wave 250, armoured
  G.wave = 250; G.spawnLeft = 24; let prime = null;
  for (let i = 0; i < 2097152000 && !prime; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "prime") prime = e; else G.enemies.pop(); }
  if (!prime || !prime.armoured) throw new Error('prime spawn missing');
  // grandfinal unlocks at wave 260, flying
  G.wave = 260; G.spawnLeft = 24; let grandfinal = null;
  for (let i = 0; i < 524288000 && !grandfinal; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "grandfinal") grandfinal = e; else G.enemies.pop(); }
  if (!grandfinal || !grandfinal.flying) throw new Error('grandfinal spawn missing');
  // omegaprime unlocks at wave 270, flying
  G.wave = 270; G.spawnLeft = 24; let omegaprime = null;
  for (let i = 0; i < 2097152000 && !omegaprime; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "omegaprime") omegaprime = e; else G.enemies.pop(); }
  if (!omegaprime || !omegaprime.flying) throw new Error('omegaprime spawn missing');
  // finalboss unlocks at wave 280, flying
  G.wave = 280; G.spawnLeft = 24; let finalboss = null;
  for (let i = 0; i < 2097152000 && !finalboss; i++){ spawnEnemy(); const e = G.enemies[G.enemies.length-1]; if (e.type === "finalboss") finalboss = e; else G.enemies.pop(); }
  if (!finalboss || !finalboss.flying) throw new Error('finalboss spawn missing');
`, window);
console.log('SMOKE OK: hub + startRun + panels + loot filter + batch salvage');
