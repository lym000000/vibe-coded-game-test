"use strict";
// ---------- game ----------
const canvas = $("game"), ctx = canvas.getContext("2d");
let W = canvas.width, H = canvas.height, STRIP_TOP = H - 120;
function resizeCanvas(){
  const shell = canvas.parentElement;
  if (!shell || !shell.clientWidth) return;
  canvas.width = shell.clientWidth; canvas.height = shell.clientHeight;
  W = canvas.width; H = canvas.height; STRIP_TOP = Math.max(60, H - 120);
  if (G && G.player){ G.player.y = Math.max(STRIP_TOP, Math.min(H-120, G.player.y)); G.player.ty = G.player.y; }
}
addEventListener("resize", resizeCanvas);
addEventListener("orientationchange", () => setTimeout(resizeCanvas, 100));
let state = "hub", raf = 0, lastT = 0, G = null;
function derived(ch){
  const d = { hp: CLASSES[ch.class].hp, dmgMul: 1, rangeMul: 1, manaRegen: 1, castMul: 1, dodgeCd: 1 };
  normalizeChar(ch);
  for (const it of Object.values(ch.equipped)){
    if (it.bonus.hp) d.hp += it.bonus.hp;
    if (it.bonus.dmgPct) d.dmgMul *= 1 + it.bonus.dmgPct/100;
    if (it.bonus.mana) d.maxManaBonus = (d.maxManaBonus||0) + it.bonus.mana;
  }
  const has = id => ch.nodes.includes(id);
  if (has("vit")) d.hp += ch.class==="warrior" ? 20 : 15;
  if (has("pow")) d.dmgMul *= 1.10;
  if (has("slam")) d.rangeMul *= 1.15;
  if (has("chain")) d.rangeMul *= 1.15;
  if (has("mana")) d.manaRegen *= 1.20;
  if (has("swift")) d.castMul *= 0.90;
  if (has("guard") || has("wind")) d.dodgeCd *= 0.80;
  if (has("titan")) { d.hp += 40; d.dmgMul *= 1.05; }
  if (has("eye")) d.dmgMul *= 1.05;
  if (has("oracle")) d.dmgMul *= 1.10;
  if (has("end")) d.endurance = true;
  if (ch.class === "huntress") d.dodgeCd *= 0.80; // Rhoa Mount spirit gem
  if (ch.class === "mercenary") d.dmgMul *= 1.10; // War Banner spirit gem
  if (ch.class === "templar") d.dmgMul *= 1.15; // Holy Wrath spirit gem
  if (ch.class === "duelist") d.dmgMul *= 1.05; // Weapon Mastery spirit gem
  if (ch.ascendancy === "force") d.manaRegen *= 1.20; // Force of Will: mana shield feeds regen
  if (ch.ascendancy === "jade") d.hp += 20; // Jade Heritage: stacks grant physical reduction
  if (ch.ascendancy === "tactician") d.rangeMul *= 1.10;
  if (ch.ascendancy === "knight" || ch.ascendancy === "juggernaut") d.hp += 20;
  if (ch.ascendancy === "oracle" || ch.ascendancy === "amazon") d.dmgMul *= 1.10;
  if (ch.ascendancy === "bloodmage" || ch.ascendancy === "sword" || ch.ascendancy === "master") d.dmgMul *= 1.10;
  if (ch.ascendancy === "lich") d.hp += 20; // Mana shield
  if (ch.ascendancy === "invoker") d.castMul *= 0.90;
  if (ch.ascendancy === "infiltrator" || ch.ascendancy === "wolf") d.dodgeCd *= 0.80;
  if (ch.ascendancy === "sustainable") d.castMul *= 0.90;
  // passive-tree nodes (simplified: damage / range / cast / dodge / hp proxies)
  if (["crit","keen","assassin","void","focus","mark","ignite","storm","frost","fire","chaos","nature","hex","wyvern","martial","sword","holy","acolyte","wild","poison"].some(id => has(id))) d.dmgMul *= 1.10;
  if (["spear","tac"].some(id => has(id))) d.rangeMul *= 1.10;
  if (["cross","flurry","invoker"].some(id => has(id))) d.castMul *= 0.90;
  if (["stealth","veil"].some(id => has(id))) d.dodgeCd *= 0.80;
  if (["flash","shapeshift","fists","radiant","grenade","shield"].some(id => has(id))) d.secDmgMul = 1.15;
  if (["marauder","juggernaut"].some(id => has(id))) d.hp += 20;
  if (["grand","shadow2","druid","witch","huntress","tac2"].some(id => has(id))) { d.dmgMul *= 1.10; d.rangeMul *= 1.10; }
  if (has("totem")) d.totem = true;
  if (has("rage")) d.burstBonus = 2000;
  if (has("blood")) d.blood = true;
  if (has("poison")) d.poison = true;
  if (has("lunar")) d.lunar = true;
  if (has("forged")) d.forged = true;
  return d;
}
function dailySeed(){ const d = new Date(); return d.getFullYear()*10000 + (d.getMonth()+1)*100 + d.getDate(); }
function startRun(ch, daily){
  normalizeChar(ch);
  currentChar = ch;
  const cls = CLASSES[ch.class], d = derived(ch);
  G = {
    char: ch, cls, derived: d, diffMul: DIFFICULTIES[ch.difficulty] || DIFFICULTIES.normal, difficulty: ch.difficulty || "normal",
    player: { x: W/2, y: H-120, tx: W/2, ty: H-120, dodgeUntil: 0, lastDodge: -10000 },
    mouse: { x: W/2, y: 200, down: false },
    enemies: [], projectiles: [], particles: [], pickups: [],
    wave: 1, spawnLeft: 0, spawnTimer: 0, waveActive: false, waveDone: false,
    hp: d.hp, maxHp: d.hp, mana: cls.mana + (d.maxManaBonus||0), maxMana: cls.mana + (d.maxManaBonus||0), charges: 0, burstUntil: 0,
    links: [], fused: false, castTimer: 0, secTimer: 0, castCount: 0, score: 0, kills: 0,
    runXp: 0, paused: false, over: false, seed: daily ? dailySeed() : Math.floor(Math.random()*999999),
  };
  hubEl.classList.add("hidden"); createEl.classList.add("hidden"); treeEl.classList.add("hidden");
  gameArea.classList.remove("hidden");
  $("charHud").textContent = `${ch.name} · ${cls.name} Lv ${ch.level} · ${G.diffMul.label}`;
  $("overOverlay").classList.add("hidden"); $("pauseOverlay").classList.add("hidden");
  resizeCanvas();
  updateLinkBar(); nextWave(); state = "running"; lastT = performance.now();
  cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  if (ch.level >= 5 && !ch.ascendancy) showAscendancy();
}
function nextWave(){
  const n = G.wave;
  G.spawnLeft = Math.min(32, 4 + n*2); G.spawnTimer = 0.4; G.waveActive = true; G.waveDone = false; G.miniBossDone = false;
  if (n % 10 === 0) G.spawnLeft += 1; // boss counts as one spawn
  if (n % 5 === 0){
    let s = (G.seed || 1) + n * 7919; s = (s * 1103515245 + 12345) >>> 0;
    G.waveMod = ["Fast", "Armoured", "Fire Resist", "Cold Resist", "Lightning Resist"][s % 5];
  } else G.waveMod = null;
  $("waveHud").textContent = String(n) + (n >= 100 ? " · ANCIENT" : n % 10 === 0 ? " · BOSS" : "") + (G.waveMod ? " ⚠" + G.waveMod : "");
}
function spawnEnemy(){
  const n = G.wave; let type = "goblin";
  const roll = Math.random();
  if (n % 10 === 0 && G.spawnLeft === 1) type = "boss";
  else if (n >= 10 && roll < 0.12) type = "boss";
  else if (n >= 15 && roll >= 0.55 && roll < 0.70) type = "wraith";
  else if (n >= 20 && roll >= 0.70 && roll < 0.80) type = "golem";
  else if (n >= 25 && roll >= 0.80 && roll < 0.90) type = "hydra";
  else if (n >= 30 && roll >= 0.90 && roll < 0.95) type = "spectre";
  else if (n >= 35 && roll >= 0.95 && roll < 0.97) type = "revenant";
  else if (n >= 40 && roll >= 0.97 && roll < 0.985) type = "abyssal";
  else if (n >= 45 && roll >= 0.985 && roll < 0.99) type = "voidlord";
  else if (n >= 50 && roll >= 0.99 && roll < 0.995) type = "titan";
  else if (n >= 60 && roll >= 0.995 && roll < 0.9975) type = "cosmic";
  else if (n >= 70 && roll >= 0.9975 && roll < 0.99875) type = "eternal";
  else if (n >= 80 && roll >= 0.99875 && roll < 0.999375) type = "godking";
  else if (n >= 90 && roll >= 0.999375 && roll < 0.9996875) type = "overlord";
  else if (n >= 100 && roll >= 0.9996875 && roll < 0.99984375) type = "voidemperor";
  else if (n >= 110 && roll >= 0.99984375 && roll < 0.999921875) type = "celestial";
  else if (n >= 120 && roll >= 0.999921875 && roll < 0.9999609375) type = "omega";
  else if (n >= 130 && roll >= 0.9999609375 && roll < 0.99998046875) type = "dreadnought";
  else if (n >= 140 && roll >= 0.99998046875 && roll < 0.999990234375) type = "destroyer";
  else if (n >= 150 && roll >= 0.999990234375 && roll < 0.9999951171875) type = "supremeone";
  else if (n >= 160 && roll >= 0.9999951171875 && roll < 0.99999755859375) type = "architect";
  else if (n >= 170 && roll >= 0.99999755859375 && roll < 0.999998779296875) type = "ultimate";
  else if (n >= 180 && roll >= 0.999998779296875 && roll < 0.9999993896484375) type = "finalone";
  else if (n >= 190 && roll >= 0.9999993896484375 && roll < 0.99999951953125) type = "onetrue";
  else if (n >= 200 && roll >= 0.99999951953125 && roll < 0.9999997607421875) type = "absolute";
  else if (n >= 210 && roll >= 0.9999997607421875 && roll < 0.99999988037109375) type = "infinity";
  else if (n >= 220 && roll >= 0.99999988037109375 && roll < 0.9999999403271484375) type = "endbringer";
  else if (n >= 230 && roll >= 0.9999999403271484375 && roll < 0.999999969482421875) type = "finale";
  else if (n >= 240 && roll >= 0.999999969482421875 && roll < 0.9999999847412109375) type = "truefinal";
  else if (n >= 250 && roll >= 0.9999999847412109375 && roll < 0.99999999237060546875) type = "prime";
  else if (n >= 260 && roll >= 0.99999999237060546875 && roll < 0.99999999847412109375) type = "grandfinal";
  else if (n >= 270 && roll >= 0.99999999847412109375 && roll < 0.999999998840358390625) type = "omegaprime";
  else if (n >= 280 && roll >= 0.999999998840358390625) type = "finalboss";
  else if (n >= 4 && roll < 0.30) type = "bat";
  else if (n >= 2 && roll < 0.45) type = "slime";
  const base = ENEMIES[type];
  const hpScale = 1 + (n-1)*0.12 + (n >= 50 ? Math.min(1.0, (n-50)*0.02) : 0);
  const mod = G.waveMod;
  G.enemies.push({ type, x: 40 + Math.random()*(W-80), y: 30 + Math.random()*60,
    hp: base.hp * hpScale * (G.diffMul?.hpMul || 1), maxHp: base.hp * hpScale * (G.diffMul?.hpMul || 1), speed: base.speed * (1 + Math.min(0.5, n*0.01)) * (mod === "Fast" ? 1.4 : 1),
    dmg: Math.round(base.dmg * (G.diffMul?.dmgMul || 1)), xp: base.xp, color: base.color, r: base.r, flying: !!base.flying,
    resist: mod === "Fire Resist" ? "fire" : mod === "Cold Resist" ? "ice" : mod === "Lightning Resist" ? "lightning" : base.resist,
    armoured: mod === "Armoured" || !!base.armoured, waveMod: mod,
    boss: type === "boss",
    elite: n>=10 && Math.random()<0.15 && type!=="boss", ignite: 0, slowUntil: 0, shock: 0, wobble: Math.random()*6.28 });
  if (G.enemies[G.enemies.length-1].elite){
    const em = ELITE_MODS[Math.floor(Math.random() * ELITE_MODS.length)];
    const last = G.enemies[G.enemies.length-1];
    last.eliteKind = em.name; last.hp *= em.hpMul; last.maxHp *= em.hpMul;
    last.dmg = Math.round(last.dmg * em.dmgMul); last.speed *= em.speedMul;
    if (em.name === "Elemental") last.resist = ["fire", "ice", "lightning"][Math.floor(Math.random() * 3)];
    else if (em.resist) last.resist = em.resist;
    if (em.armoured) last.armoured = true;
    if (em.name === "Brute") last.r += 4;
  }
  if (n % 5 === 0 && n % 10 !== 0 && !G.miniBossDone){
    const last = G.enemies[G.enemies.length-1];
    last.miniBoss = true; last.hp *= 2.0; last.maxHp *= 2.0; last.dmg = Math.round(last.dmg * 1.3); last.r += 4;
    G.miniBossDone = true;
  }
  if (type === "boss" && n >= 50){
    const nb = NAMED_BOSSES[Math.floor(n / 10) % NAMED_BOSSES.length];
    const last = G.enemies[G.enemies.length-1];
    last.named = true; last.name = nb.name; last.color = nb.color; last.resist = nb.resist;
    last.hp *= nb.hpMul; last.maxHp *= nb.hpMul; last.dmg = Math.round(last.dmg * nb.dmgMul); last.r = 28;
    if (n >= 100){ last.ancient = true; last.name = "Ancient " + nb.name; last.hp *= 1.5; last.maxHp *= 1.5; last.dmg = Math.round(last.dmg * 1.2); last.r = 32; }
  }
}
function nearestEnemy(x, y, range, exclude){
  let best = null, bd = range;
  for (const e of G.enemies){ if (exclude && exclude.includes(e)) continue; const d = Math.hypot(e.x-x, e.y-y); if (d < bd) { bd = d; best = e; } }
  return best;
}
function cast(){
  const p = G.player, cls = G.cls;
  if (G.mouse && G.mouse.down){
    if (G.mana < 10) return;
    G.mana -= 10; G.castCount++;
    let dmg = cls.dmg * G.derived.dmgMul;
    if (G.char.ascendancy === "ancestral" && G.castCount % 2 === 0) dmg *= 1.5;
    const a = Math.atan2(G.mouse.y - p.y, G.mouse.x - p.x);
    G.projectiles.push({ x: p.x, y: p.y-14, vx: Math.cos(a)*620, vy: Math.sin(a)*620, target: null, skill: "base", dmg, speed: 620, pierce: 0, hitSet: new Set(), fromHit: false });
    beep(440, 0.05); return;
  }
  const range = cls.range * G.derived.rangeMul * (G.char.ascendancy === "proximity" ? 1 : 1);
  const t = nearestEnemy(p.x, p.y, range);
  if (!t) return;
  if (G.mana < 10) return;
  G.mana -= 10; G.castCount++;
  let dmg = cls.dmg * G.derived.dmgMul;
  if (G.char.ascendancy === "ancestral" && G.castCount % 2 === 0) dmg *= 1.5;
  if (G.char.ascendancy === "mountain" && G.castCount % 3 === 0) { spawnAftershock(t, 3); }
  const multishot = G.char.ascendancy === "munitions" ? 2 : 1;
  for (let i=0;i<multishot;i++) G.projectiles.push({ x:p.x, y:p.y-14, target:t, skill:"base", dmg, speed:560, pierce: G.links.some(l=>l.kind==="support"&&l.id==="pierce")?1:0, hitSet:new Set(), fromHit:false });
  beep(440, 0.05);
}
function spawnAftershock(target, count){
  for (let i=0;i<count;i++) G.particles.push({ x: target.x + (i-1)*28, y: target.y, life: 1, r: 16, color: "#ff9a3c" });
}
function useSecondary(){
  if (!G || state !== "running" || G.secTimer > 0) return;
  const cls = G.cls, p = G.player;
  if (G.mana < cls.secMana) return;
  G.mana -= cls.secMana; G.secTimer = cls.secCd/1000;
  if (cls.secRadius){
    // AoE around player (Shockwave Slam / Ice Nova)
    for (const e of G.enemies) if (Math.hypot(e.x-p.x, e.y-p.y) < cls.secRadius && !e.dead){
      damage(e, cls.secDmg * G.derived.dmgMul * (G.derived.secDmgMul || 1));
      if (cls.name === "Sorceress") e.slowUntil = performance.now() + 2000;
    }
    G.particles.push({ x: p.x, y: p.y, life: 1, r: cls.secRadius*0.6, color: cls.color });
  } else {
    // Voltaic Mark: heavy aimed bolt
    const a = Math.atan2(G.mouse.y - p.y, G.mouse.x - p.x);
    G.projectiles.push({ x: p.x, y: p.y-14, vx: Math.cos(a)*700, vy: Math.sin(a)*700, target: null, skill: "base", dmg: cls.secDmg * G.derived.dmgMul, speed: 700, pierce: 1, hitSet: new Set(), fromHit: false });
  }
  beep(720, 0.1);
}
function onHit(proj, e){
  // damage + ailment
  let dmg = proj.dmg * (G.char.ascendancy === "proximity" ? 1 + Math.min(0.2, Math.hypot(proj.x - G.player.x, proj.y - G.player.y)/2000) : 1);
  if (G.char.class === "shadow" && performance.now() < (G.player.stealthUntil || 0)){ dmg *= 1.5; G.player.stealthUntil = 0; }
  if (G.char.class === "warrior" && G.charges > 0) dmg *= 1.05; // Combat Frenzy spirit gem
  if (G.char.class === "marauder" && G.hp < G.maxHp / 2) dmg *= 1.15; // Blood Rage spirit gem
  if (G.char.class === "monk") G.charges = Math.min(10, G.charges + 1); // Martial Flow spirit gem
  if (G.char.ascendancy === "tempest" && Math.random() < 0.3) dmg *= 1.5; // Tempest Caller: storm crit
  if (G.char.ascendancy === "gale") dmg *= 1 + Math.min(0.2, (G.surge || 0) * 0.02); // Constant Gale: surge damage
  if (G.char.ascendancy === "anvil") dmg *= 1.1; // Anvil's Weight: break armour for extra damage
  if (G.char.ascendancy === "nowagain" && Math.random() < 0.3) damage(e, dmg * 0.3); // Now and Again: hits repeat at 30%
  if (G.char.ascendancy === "imploding") dmg *= 1.15; // Imploding Impacts: broken armour increases damage
  if (G.char.ascendancy === "galvanic"){ dmg += 4; e.shock = Math.min(10, (e.shock || 0) + 2); } // Galvanic Shards: hits shock
  if (G.char.ascendancy === "toxicity") e.shock = Math.min(10, (e.shock || 0) + 2); // Overwhelming Toxicity: poison twice
  if (G.char.ascendancy === "infernalist") e.ignite = Math.max(e.ignite || 0, 4); // Infernalist: hits ignite
  if (G.char.ascendancy === "martial") dmg *= 1.15; // Martial Artist: melee hits +15%
  if (G.char.ascendancy === "acolyte") dmg += 3; // Acolyte of Chayula: chaos damage
  if (G.char.ascendancy === "berserker" && G.hp < G.maxHp / 2) dmg *= 1.3; // Berserker: rage below half HP
  if (G.char.ascendancy === "kill" && e.hp >= e.maxHp) dmg *= 1.25; // In for the Kill: open weakness
  if ((G.streak || 0) >= 20) dmg *= 1.1; // ×20 streak: +10% damage
  if (G.derived.poison) dmg += 2; // Poison node
  if (G.derived.lunar) e.slowUntil = performance.now() + 2000; // Lunar node
  if (G.derived.forged && G.hp < G.maxHp / 2) dmg *= 1.15; // Forged node
  // knockback away from player (straight shots push more)
  const ka = Math.atan2(e.y - G.player.y, e.x - G.player.x), kp = proj.vx ? 10 : 6;
  e.x += Math.cos(ka)*kp; e.y += Math.sin(ka)*kp;
  if (proj.skill === "fire" && e.resist !== "fire") e.ignite = 6; else if (proj.skill === "fire" && e.resist === "fire") dmg *= 0.5;
  if (proj.skill === "lightning" && e.resist === "lightning") dmg *= 0.5;
  if (proj.skill === "ice" && e.resist === "ice") dmg *= 0.5;
  if (proj.skill === "ice") e.slowUntil = performance.now() + 2000;
  if (proj.skill === "lightning") e.shock = Math.min(10, e.shock + 2);
  if (G.links.some(l=>l.kind==="support"&&l.id==="addedFire")){ dmg += 6; e.ignite = Math.max(e.ignite||0, 4); }
  if (G.links.some(l=>l.kind==="support"&&l.id==="addedCold")){ dmg += 6; e.slowUntil = performance.now() + 1500; }
  if (G.links.some(l=>l.kind==="support"&&l.id==="addedLightning")){ dmg += 6; e.shock = Math.min(10, e.shock + 2); }
  if (G.links.some(l=>l.kind==="support"&&l.id==="tectonic")){ G.particles.push({ x: e.x, y: e.y, life: 1, r: 18, color: "#ff9a3c" }); dmg += 4; }
  if (G.links.some(l=>l.kind==="support"&&l.id==="profusion")) G.charges = Math.min(10, G.charges + 1);
  damage(e, dmg);
  if (proj.skill === "fire") splash(e, G.fused ? dmg*0.5 : dmg*0.4, G.fused ? 90 : 60);
  // children fire from the hit point, in link order
  for (const link of G.links){
    if (link.kind !== "skill") continue;
    fireChild(link.id, e);
  }
}
function fireChild(skillId, fromEnemy){
  const t = nearestEnemy(fromEnemy.x, fromEnemy.y, 260, [fromEnemy]);
  if (!t) return;
  const mult = G.links.some(l=>l.kind==="support"&&l.id==="multishot") ? 2 : 1;
  const hasChain = G.links.some(l=>l.kind==="support"&&l.id==="chain");
  const forked = G.links.some(l=>l.kind==="support"&&l.id==="fork");
  for (let i=0;i<mult;i++){
    G.projectiles.push({ x: fromEnemy.x, y: fromEnemy.y, target: t, skill: skillId, dmg: SKILLS[skillId].dmg * G.derived.dmgMul,
      speed: 620, pierce: G.links.some(l=>l.kind==="support"&&l.id==="pierce")?1:0, hitSet:new Set(), fromHit:true, chain: hasChain, fork: forked });
    if (forked){
      const t2 = nearestEnemy(fromEnemy.x, fromEnemy.y, 320, [fromEnemy, t]);
      if (t2) G.projectiles.push({ x: fromEnemy.x, y: fromEnemy.y, target: t2, skill: skillId, dmg: SKILLS[skillId].dmg * G.derived.dmgMul * 0.8,
        speed: 620, pierce: 0, hitSet:new Set(), fromHit:true, chain: hasChain, fork: true });
    }
  }
  if (G.char.ascendancy === "gathering") G.charges = Math.min(10, G.charges + 1);
}
function splash(e, dmg, radius = 60){
  for (const o of G.enemies) if (o !== e && Math.hypot(o.x-e.x, o.y-e.y) < radius) damage(o, dmg);
}
function damage(e, amt){
  if (e.armoured) amt *= 0.7;
  e.hp -= amt; if (e.shock > 0) e.hp -= e.shock * 0.3;
  if (e.hp <= 0 && !e.dead){
    e.dead = true; G.kills++; G.streak = (G.streak || 0) + 1; G.charges = Math.min(10, G.charges + (G.derived.endurance ? 2 : 1));
    if ((G.streak || 0) >= 5) G.score += 5; // streak scoring bonus
    if (G.streak > (G.char.bestStreak || 0)){ G.char.bestStreak = G.streak; saveSave(save); }
    if (G.char.class === "druid") G.charges = Math.min(10, G.charges + 1); // Trinity spirit gem
    if (G.char.class === "witch") splash(e, 10); // Herald of Blood: kills explode
    if (G.derived.totem) G.charges = Math.min(10, G.charges + 1); // Totem node
    if ((G.streak || 0) >= 10) G.charges = Math.min(10, G.charges + 1); // ×10 streak: extra charge per kill
    if (G.streak === 25) G.hp = Math.min(G.maxHp, G.hp + G.maxHp * 0.1); // ×25 streak: heal 10% max HP
    if (G.streak === 50){ G.hp = G.maxHp; G.charges = 10; } // ×50 streak: full heal, BURST ready
    if (G.streak === 100) G.score += 100; // ×100 streak: +100 score
    if (G.streak === 200){ G.hp = G.maxHp; G.charges = 10; G.score += 200; } // ×200 streak: full heal, BURST ready, +200 score
    if (G.streak === 150) G.score += 150; // ×150 streak: +150 score
    if (G.streak === 300){ G.hp = G.maxHp; G.charges = 10; G.score += 300; } // ×300 streak: full heal, BURST ready, +300 score
    if (G.streak === 400) G.score += 400; // ×400 streak: +400 score
    if (G.streak === 500){ G.hp = G.maxHp; G.charges = 10; G.score += 500; } // ×500 streak: full heal, BURST ready, +500 score
    if (G.streak === 600) G.score += 600; // ×600 streak: +600 score
    if (G.streak === 700){ G.hp = G.maxHp; G.charges = 10; G.score += 700; } // ×700 streak: full heal, BURST ready, +700 score
    if (G.streak === 800) G.score += 800; // ×800 streak: +800 score
    if (G.streak === 900){ G.hp = G.maxHp; G.charges = 10; G.score += 900; } // ×900 streak: full heal, BURST ready, +900 score
    if (G.streak === 1000){ G.hp = G.maxHp; G.charges = 10; G.score += 1000; } // ×1000 streak: full heal, BURST ready, +1000 score
    if (G.derived.blood) G.hp = Math.min(G.maxHp, G.hp + 1); // Blood Pact node
    G.score += 10;
    const xp = Math.round(e.xp * (1 + (G.wave-1)/25) * (G.diffMul?.xpMul || 1));
    G.runXp += xp; gainXp(xp);
    if (G.char.ascendancy === "earthbreaker" && Math.random() < 0.35) spawnAftershock(e, 1);
    if (G.char.ascendancy === "gale") G.surge = Math.min(10, (G.surge||0) + 1);
    G.particles.push({ x: e.x, y: e.y, life: 1, r: 12, color: e.color });
    beep(300 + Math.random()*200, 0.06);
    G.hitStopUntil = performance.now() + 45;
    if (e.type === "boss" || e.elite || e.miniBoss || Math.random() < 0.35){
      const it = rollItem(G.char);
      if (e.named) it.rarity = "unique";
      else if (e.type === "boss" && it.rarity === "normal") it.rarity = "rare";
      else if (e.elite && it.rarity === "normal") it.rarity = "magic";
      if (!passesLootFilter(G.char, it, e.type === "boss")){
        // below the loot filter: auto-salvage on drop instead of cluttering the field
        G.char.gold = (G.char.gold || 0) + (SALVAGE_GOLD[it.rarity] || 4); saveSave(save);
        G.particles.push({ x: e.x, y: e.y, life: 1, r: 10, color: "#ffd166" });
      } else {
        G.pickups.push({ x: e.x, y: e.y, kind: "item", item: it });
      }
    }
    if (Math.random() < 0.20) G.pickups.push({ x: e.x + 14, y: e.y, kind: "flask" });
    if (Math.random() < 0.15) G.pickups.push({ x: e.x - 14, y: e.y, kind: "charge" });
    if (Math.random() < 0.12) G.pickups.push({ x: e.x, y: e.y - 14, kind: "orb", orb: Math.random() < 0.6 ? "chaos" : Math.random() < 0.7 ? "exalted" : "divine" });
    if (Math.random() < 0.10) G.pickups.push({ x: e.x, y: e.y + 14, kind: "gold", val: Math.round((5 + Math.floor(G.wave / 5) * 2) * (G.diffMul?.xpMul || 1)) });
  }
}
function gainXp(amount){
  const ch = G.char;
  if (ch.level >= LEVEL_CAP) return;
  ch.xp += amount;
  let leveled = false;
  while (ch.level < LEVEL_CAP && ch.xp >= xpToNext(ch.level)){
    ch.xp -= xpToNext(ch.level); ch.level++; ch.passivePoints++; leveled = true;
  }
  if (leveled){
    saveSave(save);
    onLevelUp();
    if (ch.level >= 5 && !ch.ascendancy && state === "levelup") setTimeout(showAscendancy, 0);
  }
}
function fanfare(){ [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 0.09), i * 90)); }
function onLevelUp(){
  state = "levelup"; cancelAnimationFrame(raf); fanfare();
  $("levelOverlay").classList.remove("hidden");
  const picks = makePicks();
  const box = $("picks"); box.innerHTML = "";
  for (const p of picks){
    const b = document.createElement("button"); b.className = "card pick"; b.innerHTML = `<b>${p.title}</b><small>${p.desc}</small>`;
    b.onclick = () => { applyPick(p); $("levelOverlay").classList.add("hidden"); if (G.char.level >= 5 && !G.char.ascendancy) { showAscendancy(); return; } state = "running"; lastT = performance.now(); raf = requestAnimationFrame(loop); };
    box.appendChild(b);
  }
}
function makePicks(){
  const pool = [];
  for (const [id, s] of Object.entries(SKILLS)) if (!G.links.some(l=>l.kind==="skill"&&l.id===id) && G.links.length < 5) pool.push({ title: s.name, desc: s.desc + " (child skill)", apply: () => G.links.push({ kind:"skill", id }) });
  for (const [id, s] of Object.entries(SUPPORTS)) if (!G.links.some(l=>l.kind==="support"&&l.id===id) && G.links.length < 5) pool.push({ title: s.name + " Support", desc: s.desc, apply: () => G.links.push({ kind:"support", id }) });
  pool.push({ title: "Mana Flow", desc: "+25% mana regen this run" });
  pool.push({ title: "Warrior's Vigor", desc: "+15 max HP this run" });
  const fusedEligible = !G.fused && (G.cls.name==="Ranger" || G.cls.name==="Sorceress" || G.cls.name==="Warrior") && G.links.some(l=>l.kind==="skill"&&l.id==="fire") && G.links.some(l=>l.kind==="support"&&l.id==="chain");
  if (fusedEligible) pool.push({ title: "✨ FUSION: Fireworks", desc: "Fireball child explodes and chains lightning. Replaces Fireball link.", fusion:true });
  const picks = [];
  if (fusedEligible){
    const fi = pool.findIndex(p => p.fusion);
    if (fi >= 0) picks.push(pool.splice(fi, 1)[0]); // fusion always offered first when eligible
  }
  while (picks.length < 3 && pool.length){
    const i = Math.floor(Math.random()*pool.length); picks.push(pool.splice(i,1)[0]);
  }
  while (picks.length < 3) picks.push({ title: "Heal", desc: "Restore 30 HP" });
  return picks.slice(0,3);
}
function applyPick(p){
  if (p.fusion) { G.fused = true; G.links = G.links.filter(l=>!(l.kind==="skill"&&l.id==="fire")); G.links.push({ kind:"skill", id:"fire" }); beep(880, 0.12); }
  else if (p.apply) p.apply();
  else if (p.title === "Mana Flow") G.manaRegenMul = (G.manaRegenMul||1) * 1.25;
  else if (p.title.includes("Vigor")) { G.maxHp += 15; G.hp = Math.min(G.maxHp, G.hp + 15); }
  else { G.hp = Math.min(G.maxHp, G.hp + 30); }
  updateLinkBar();
}
function showAscendancy(){
  if (!G || G.char.ascendancy) return;
  state = "ascend"; cancelAnimationFrame(raf);
  $("ascendOverlay").classList.remove("hidden");
  const box = $("ascPicks"); box.innerHTML = "";
  for (const a of ASCENDANCY[G.char.class]){
    const b = document.createElement("button"); b.className = "card pick"; b.innerHTML = `<b>${a.name}</b><small>${a.desc}</small>`;
    b.onclick = () => { G.char.ascendancy = a.id; saveSave(save); $("ascendOverlay").classList.add("hidden"); state = "running"; lastT = performance.now(); raf = requestAnimationFrame(loop); };
    box.appendChild(b);
  }
}
function updateLinkBar(){
  const bar = $("linkBar"); if (!G) return;
  let html = `<div class="gemslot base">${G.cls.base} · ${G.cls.name}</div>`;
  for (const l of G.links){
    const d = l.kind === "skill" ? SKILLS[l.id] : SUPPORTS[l.id];
    html += `<div class="gemslot">${d.name}${l.kind==="support" ? " (support)" : ""}</div>`;
  }
  // empty sockets intentionally omitted — only filled links + count shown
  html += `<span style="color:var(--muted);font-size:.85rem">Links: ${G.links.length}/5 · Score ${G.score} · Kills ${G.kills}</span>`;
  bar.innerHTML = html;
}
function itemTooltip(it){
  const type = it.slot === "Weapon" ? "Weapon" : it.slot === "Helm" || it.slot === "Chest" || it.slot === "Gloves" || it.slot === "Boots" ? "Body Armour" : it.slot;
  const mods = Object.entries(it.bonus).map(([k, v]) => k === "hp" ? `+${v} to Maximum Life` : k === "mana" ? `+${v} to Maximum Mana` : `+${v}% to Damage`).join("<br>");
  return `<b style="color:var(--gold)">${escapeHtml(it.name)}</b><br><small>${type}: Item Level ${it.ilvl}</small><br><small>Quality: +20%</small><br><small>Armour: ${it.slot === "Chest" || it.slot === "Helm" ? 754 : 120}</small><br><small>Evasion Rating: ${it.slot === "Chest" || it.slot === "Helm" ? 680 : 60}</small><br><small>Requires: Level ${it.req}</small><hr style="border-color:var(--line)"><small>Implicit</small><br><small style="color:#6ab8ff">36% increased Armour, Evasion and Energy Shield</small><br><small>Prefix</small><br><small style="color:#6ab8ff">${mods || "—"}</small><br><small>Suffix</small><br><small style="color:#6ab8ff">+43% to Evasion Rating</small>`;
}
function renderInventory(){
  if (!G || !G.char) return;
  const list = $("invPanel");
  const ch = G.char;
  const sel = G.selItem || null;
  let html = `<h3 style="margin-top:0">🎒 INVENTORY</h3>
    <p style="color:var(--muted);font-size:.8rem;margin:0 0 10px">Chaos ${ch.orbs.chaos||0} · Exalted ${ch.orbs.exalted||0} · Divine ${ch.orbs.divine||0} · Gold ${ch.gold||0} <button class="btn primary" style="padding:4px 10px;margin-left:8px" id="gambleBtn" ${(ch.gold||0)<40 ? "disabled" : ""}>Gamble 40g</button></p>`;
  normalizeChar(ch);
  const lf = ch.lootFilter || { minRarity: "normal", minIlvl: 0 };
  html += `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:0 0 12px;padding:8px;border:1px solid var(--line);border-radius:8px;background:#101c3d">`
    + `<b style="font-size:.85rem">Loot filter</b>`
    + `<label style="font-size:.85rem">Min rarity <select data-filter="minRarity" style="background:#14161d;color:var(--text);border:1px solid var(--line);border-radius:6px;padding:4px 6px">${["normal","magic","rare","unique"].map(r=>`<option value="${r}"${lf.minRarity===r?" selected":""}>${RARITY[r].label}</option>`).join("")}</select></label>`
    + `<label style="font-size:.85rem">Min ilvl <select data-filter="minIlvl" style="background:#14161d;color:var(--text);border:1px solid var(--line);border-radius:6px;padding:4px 6px">${[0,1,3,5,10].map(v=>`<option value="${v}"${(+lf.minIlvl||0)===v?" selected":""}>${v}</option>`).join("")}</select></label>`
    + `<small style="color:var(--muted)">Drops below the filter auto-salvage to gold on drop. Boss drops always kept.</small></div>`;
  // Equipment grid — PoE2-style slot tiles
  html += `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px">`;
  for (const slot of SLOTS){
    const it = ch.equipped[slot];
    html += it
      ? `<div style="border:2px solid ${RARITY[it.rarity].color};border-radius:8px;background:#101c3d;padding:10px 4px;text-align:center;cursor:pointer" data-slot="${slot}" title="${escapeHtml(it.name)}"><b style="color:${RARITY[it.rarity].color};font-size:.8rem">${it.slot[0]}</b><br><small>${escapeHtml(it.name.split(' ')[0])}</small></div>`
      : `<div style="border:1px dashed var(--line);border-radius:8px;padding:10px 4px;text-align:center;color:var(--muted);font-size:.75rem">${slot}</div>`;
  }
  html += `</div>`;
  // Selected item detail + actions
  if (sel && ch.inventory.includes(sel)){
    html += `<div class="card pick"><b style="color:${RARITY[sel.rarity].color}">${escapeHtml(sel.name)}</b><small>${itemText(sel)}</small><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
      <button class="btn primary" style="padding:6px 12px" data-act="equip" ${sel.req > ch.level ? "disabled" : ""}>Equip</button>
      <button class="btn" style="padding:6px 12px" data-act="salvage">Salvage +${SALVAGE_GOLD[sel.rarity]||4}g</button>
      <button class="btn" style="padding:6px 12px" data-act="reforge" ${(ch.gold||0)<10 ? "disabled" : ""}>↻ Reforge 10g</button>
      <button class="btn" style="padding:6px 12px" data-act="upgrade" ${(ch.gold||0)<15 || (ch.orbs.divine||0)<1 ? "disabled" : ""}>⬆ Upgrade 15g+🖠</button>
      <button class="btn" style="padding:6px 10px" data-act="chaos" ${(ch.orbs.chaos||0)<1 ? "disabled" : ""}>🗺 Chaos</button>
      <button class="btn" style="padding:6px 10px" data-act="exalt" ${(ch.orbs.exalted||0)<1 ? "disabled" : ""}>✨ Exalted</button>
      <button class="btn" style="padding:6px 10px" data-act="divine" ${(ch.orbs.divine||0)<1 ? "disabled" : ""}>🖠 Divine</button></div></div>`;
  } else {
    html += `<p style="color:var(--muted);font-size:.85rem">Select a stash tile to equip, salvage, reforge, upgrade, or use orbs.</p>`;
  }
  // Batch salvage by tier
  const tierCount = r => ch.inventory.filter(x => x.rarity === r).length;
  const tierGold = r => tierCount(r) * (SALVAGE_GOLD[r] || 0);
  const belowUnique = ch.inventory.filter(x => x.rarity !== "unique");
  const belowGold = belowUnique.reduce((t, x) => t + (SALVAGE_GOLD[x.rarity] || 0), 0);
  const allGold = ch.inventory.reduce((t, x) => t + (SALVAGE_GOLD[x.rarity] || 0), 0);
  if (ch.inventory.length) html += `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px;align-items:center"><b style="font-size:.85rem">Batch salvage</b>`
    + [["normal", `Normal \u00d7${tierCount("normal")} (+${tierGold("normal")}g)`], ["magic", `Magic \u00d7${tierCount("magic")} (+${tierGold("magic")}g)`], ["rare", `Rare \u00d7${tierCount("rare")} (+${tierGold("rare")}g)`], ["belowUnique", `All \u2264 Rare \u00d7${belowUnique.length} (+${belowGold}g)`], ["all", `All incl. Unique \u00d7${ch.inventory.length} (+${allGold}g)`]]
      .map(([k, label]) => `<button class="btn" style="padding:6px 10px" data-batch="${k}"${(k==="normal"&&!tierCount("normal"))||(k==="magic"&&!tierCount("magic"))||(k==="rare"&&!tierCount("rare"))?" disabled":""}>\uD83D\uD83E\uDE99 ${label}</button>`).join("")
    + `<small style="color:var(--muted)">One click per tier \u2014 no single-salvage grind.</small></div>`;
  // Stash tabs — filter the grid view (batch salvage still acts on all)
  const stashTabs = [
    { id: "all", label: "All", test: () => true },
    { id: "weapons", label: "Weapons", test: it => it.slot === "Weapon" },
    { id: "armour", label: "Armour", test: it => ["Helm","Chest","Gloves","Boots"].includes(it.slot) },
    { id: "jewellery", label: "Jewellery", test: it => ["Amulet","Ring","Belt"].includes(it.slot) },
    { id: "uniques", label: "Uniques", test: it => it.rarity === "unique" },
    { id: "rares", label: "Rares+", test: it => it.rarity === "rare" || it.rarity === "unique" },
  ];
  const activeTab = stashTabs.find(t => t.id === (G.stashTab || "all")) || stashTabs[0];
  const visible = ch.inventory.filter(activeTab.test);
  html += `<div style="display:flex;gap:4px;flex-wrap:wrap;margin:0 0 10px">`
    + stashTabs.map(t => `<button class="btn${t.id===activeTab.id?" primary":""}" style="padding:5px 10px" data-tab="${t.id}">${t.label} \u00d7${ch.inventory.filter(t.test).length}</button>`).join("")
    + `<small style="color:var(--muted);align-self:center">Tab filters the view only.</small></div>`;
  html += `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px">`;
  if (!ch.inventory.length) html += `<p style="color:var(--muted);grid-column:1/-1">Stash empty \u2014 kill enemies, touch the coloured diamonds.</p>`;
  else if (!visible.length) html += `<p style="color:var(--muted);grid-column:1/-1">No ${activeTab.label} items in the stash.</p>`;
  for (const it of visible){
    html += `<div data-item="${it.id}" style="border:2px solid ${sel && sel.id===it.id ? RARITY[it.rarity].color : "var(--line)"};border-radius:8px;background:${sel && sel.id===it.id ? "#16264f" : "#101c3d"};padding:12px 4px;text-align:center;cursor:pointer" title="${escapeHtml(it.name)} \u00b7 ${itemText(it)}"><b style="color:${RARITY[it.rarity].color};font-size:.85rem">${it.slot[0]}</b><br><small>${escapeHtml(it.name.split(' ')[0])}</small></div>`;
  }
  html += `</div>`;
  list.innerHTML = html;
  const tip = $("tooltip");
  const showTip = (it, e) => { tip.innerHTML = itemTooltip(it); tip.style.display = "block"; const r = e.currentTarget.getBoundingClientRect(), shell = $("panelsOverlay").getBoundingClientRect(); tip.style.left = Math.min(shell.width - 330, r.left - shell.left + 10) + "px"; tip.style.top = Math.max(8, r.top - shell.top - 10) + "px"; };
  list.querySelectorAll("[data-item]").forEach(el => {
    el.onclick = () => { G.selItem = ch.inventory.find(x => x.id === el.dataset.item); renderInventory(); };
    el.ondblclick = () => { const it = ch.inventory.find(x => x.id === el.dataset.item); if (it && it.req <= ch.level){ ch.equipped[it.slot] = it; ch.inventory = ch.inventory.filter(x => x !== it); saveSave(save); renderInventory(); } };
    el.onmouseenter = e => showTip(ch.inventory.find(x => x.id === el.dataset.item), e);
    el.onmouseleave = () => tip.style.display = "none";
  });
  list.querySelectorAll("[data-slot]").forEach(el => {
    el.onclick = () => { const it = ch.equipped[el.dataset.slot]; if (it){ delete ch.equipped[it.slot]; ch.inventory.push(it); saveSave(save); renderInventory(); } };
    el.ondblclick = () => { const it = ch.equipped[el.dataset.slot]; if (it){ delete ch.equipped[it.slot]; ch.inventory.push(it); saveSave(save); renderInventory(); } };
    el.onmouseenter = e => { const it = ch.equipped[el.dataset.slot]; if (it) showTip(it, e); };
    el.onmouseleave = () => tip.style.display = "none";
  });
  const gb = list.querySelector("#gambleBtn"); if (gb) gb.onclick = () => { ch.gold -= 40; ch.inventory.push(rollItem(ch)); saveSave(save); renderInventory(); };
  list.querySelectorAll("[data-filter]").forEach(selEl => { selEl.onchange = () => { normalizeChar(ch); if (selEl.dataset.filter === "minRarity") ch.lootFilter.minRarity = selEl.value; else ch.lootFilter.minIlvl = parseInt(selEl.value, 10) || 0; saveSave(save); renderInventory(); }; });
  list.querySelectorAll("[data-tab]").forEach(btn => btn.onclick = () => { G.stashTab = btn.dataset.tab; renderInventory(); });
  list.querySelectorAll("[data-batch]").forEach(btn => btn.onclick = () => {
    const k = btn.dataset.batch;
    if (k === "all" && !confirm(`Salvage all ${ch.inventory.length} stash items (+${ch.inventory.reduce((t,x)=>t+(SALVAGE_GOLD[x.rarity]||0),0)}g), including Uniques?`)) return;
    const keep = k === "all" ? () => false : k === "belowUnique" ? x => x.rarity === "unique" : x => x.rarity !== k;
    const removed = ch.inventory.filter(x => !keep(x));
    ch.gold = (ch.gold || 0) + removed.reduce((t, x) => t + (SALVAGE_GOLD[x.rarity] || 0), 0);
    ch.inventory = ch.inventory.filter(keep);
    if (G.selItem && !ch.inventory.includes(G.selItem)) G.selItem = null;
    saveSave(save); renderInventory();
  });
  const act = list.querySelector("[data-act]");
  list.querySelectorAll("[data-act]").forEach(btn => btn.onclick = () => {
    const it = sel; const a = btn.dataset.act;
    if (a === "equip"){ ch.equipped[it.slot] = it; ch.inventory = ch.inventory.filter(x => x !== it); }
    else if (a === "salvage"){ ch.gold += SALVAGE_GOLD[it.rarity] || 4; ch.inventory = ch.inventory.filter(x => x !== it); }
    else if (a === "reforge"){ ch.gold -= 10; for (const k of Object.keys(it.bonus)) it.bonus[k] = Math.max(1, Math.round(it.bonus[k] * (0.85 + Math.random()*0.5))); }
    else if (a === "upgrade"){ ch.gold -= 15; ch.orbs.divine -= 1; it.ilvl++; it.req++; for (const k of Object.keys(it.bonus)) it.bonus[k] = Math.round(it.bonus[k] * 1.2); }
    else if (a === "chaos"){ ch.orbs.chaos--; for (const k of Object.keys(it.bonus)) it.bonus[k] = Math.max(1, Math.round(it.bonus[k] * (0.85 + Math.random()*0.5))); }
    else if (a === "exalt"){ ch.orbs.exalted--; if (!it.bonus.hp) it.bonus.hp = 10 + Math.floor(Math.random()*15); if (!it.bonus.mana) it.bonus.mana = 10 + Math.floor(Math.random()*10); if (!it.bonus.dmgPct) it.bonus.dmgPct = 4 + Math.floor(Math.random()*7); }
    else if (a === "divine"){ ch.orbs.divine--; for (const k of Object.keys(it.bonus)) it.bonus[k] = Math.max(1, Math.round(it.bonus[k] * (0.9 + Math.random()*0.4))); }
    saveSave(save); renderInventory();
  });
}
function renderLinkPool(){
  if (!G || !G.char) return;
  const pool = $("skillsPanel");
  const sockets = Array.from({length:5}, (_,i) => `<span style="display:inline-block;width:26px;height:26px;border-radius:50%;border:2px solid ${G.links[i] ? "var(--accent)" : "var(--line)"};background:${G.links[i] ? "#0d3a2e" : "transparent"};margin-right:4px"></span>`).join("");
  const baseAttr = { warrior:{str:18,dex:8,int:8}, ranger:{str:8,dex:18,int:8}, sorceress:{str:8,dex:8,int:18}, mercenary:{str:10,dex:16,int:8}, witch:{str:8,dex:8,int:18}, huntress:{str:8,dex:18,int:8}, shadow:{str:8,dex:16,int:10}, druid:{str:12,dex:8,int:16} }[G.char.class] || {str:10,dex:10,int:10};
  const attr = { ...baseAttr };
  if (G.char.nodes.includes("str")) attr.str += 10;
  if (G.char.nodes.includes("dex")) attr.dex += 10;
  if (G.char.nodes.includes("int")) attr.int += 10;
  const armour = G.char.class === "warrior" ? 53 : G.char.class === "mercenary" ? 34 : 18;
  const evasion = G.char.class === "ranger" || G.char.class === "huntress" ? 28 : 12;
  const res = { fire: G.char.nodes.includes("fire") ? 35 : 20, cold: G.char.nodes.includes("frost") ? 35 : 20, lightning: G.char.nodes.includes("storm") ? 35 : 20, chaos: 9 };
  let html = `<h3 style="margin-top:0;text-align:center;letter-spacing:.15em;border-bottom:1px solid var(--line);padding-bottom:8px">CHARACTER</h3>
    <div style="display:flex;gap:10px;align-items:center;margin:10px 0">
      <div style="width:44px;height:44px;border-radius:50%;border:2px solid var(--gold);background:radial-gradient(circle at 35% 35%,${G.cls.color},#111);display:flex;align-items:center;justify-content:center;font-size:1.2rem">${G.cls.name[0]}</div>
      <div><b>${escapeHtml(G.char.name)}</b><br><small style="color:var(--muted)">Level ${G.char.level} · ${G.cls.name} · ${G.cls.ascendancy}</small></div>
      <div style="margin-left:auto;text-align:right;font-size:.8rem">STR <b>${attr.str}</b> · DEX <b>${attr.dex}</b> · INT <b>${attr.int}</b></div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px;text-align:center">
      <div class="card" style="padding:8px 4px"><small>LIFE</small><br><b>${G.maxHp}</b></div>
      <div class="card" style="padding:8px 4px"><small>ENERGY SHIELD</small><br><b>${G.char.class==="sorceress"||G.char.class==="witch"?62:0}</b></div>
      <div class="card" style="padding:8px 4px"><small>MANA</small><br><b>${G.maxMana}</b></div>
      <div class="card" style="padding:8px 4px"><small>SPIRIT</small><br><b>100</b></div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;text-align:center">
      <div class="card" style="padding:8px 4px"><small>ARMOUR</small><br><b>${armour}%</b></div>
      <div class="card" style="padding:8px 4px"><small>EVASION</small><br><b>${evasion}%</b></div>
      <div class="card" style="padding:8px 4px"><small>BLOCK</small><br><b>0%</b></div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-bottom:10px;text-align:center">
      <div class="card" style="padding:8px 4px"><small>FIRE</small><br><b>${res.fire}%</b></div>
      <div class="card" style="padding:8px 4px"><small>COLD</small><br><b>${res.cold}%</b></div>
      <div class="card" style="padding:8px 4px"><small>LIGHTNING</small><br><b>${res.lightning}%</b></div>
      <div class="card" style="padding:8px 4px"><small>CHAOS</small><br><b>${res.chaos}%</b></div>
    </div>
    <h3 style="margin:10px 0">SKILLS</h3>
    <p style="color:var(--muted);font-size:.8rem;margin:0 0 10px">Support Gem Capacity: ${G.links.length}/5</p>`;html += `<div class="card pick"><b>${G.cls.base}</b> <small>Lv ${G.char.level} · DPS ~${Math.round(G.cls.dmg * G.derived.dmgMul * 10)}</small><br><small>${G.cls.secondary} (skill 2)</small><br><small style="color:var(--gold)">Spirit Gem: ${SPIRIT_GEMS[G.char.class].name} - ${SPIRIT_GEMS[G.char.class].desc}</small><br><span style="margin-top:6px;display:block">${sockets}</span></div>`;
  html += `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">`;
  const all = [...Object.entries(SKILLS).map(([id,s]) => ({id, ...s, kind:"skill"})),
               ...Object.entries(SUPPORTS).map(([id,s]) => ({id, ...s, kind:"support"}))];
  for (const g of all){
    const linked = G.links.some(l => l.kind === g.kind && l.id === g.id);
    html += `<div data-gem="${g.kind}:${g.id}" style="border:1px solid ${linked ? "var(--accent)" : "var(--line)"};border-radius:8px;padding:8px 4px;text-align:center;cursor:pointer;background:${linked ? "#0d3a2e" : "#101c3d"}" title="${g.desc}"><b style="font-size:.8rem">${g.name}</b><br><small>${linked ? "✓" : "✕"}</small></div>`;
  }
  html += `</div>`;
  pool.innerHTML = html;
  pool.querySelectorAll("[data-gem]").forEach(el => el.onclick = () => {
    const [kind, id] = el.dataset.gem.split(":");
    if (G.links.some(l => l.kind === kind && l.id === id)) G.links = G.links.filter(l => !(l.kind===kind && l.id===id));
    else if (G.links.length < 5) G.links.push({kind, id});
    updateLinkBar(); renderLinkPool();
  });
}
function openInventory(){ openPanels(); }
function closeInventory(){ closePanels(); }
function openPanels(){ if (!G || state !== "running") return; state = "panels"; cancelAnimationFrame(raf); renderLinkPool(); renderInventory(); $("panelsOverlay").classList.remove("hidden"); }
function closePanels(){ if (state !== "panels") return; $("panelsOverlay").classList.add("hidden"); state = "running"; lastT = performance.now(); raf = requestAnimationFrame(loop); }
function loop(t){
  if (!G || state !== "running") return;
  const dt = Math.min(0.05, (t - lastT)/1000); lastT = t;
  if (G.hitStopUntil && performance.now() < G.hitStopUntil){ draw(); raf = requestAnimationFrame(loop); return; }
  update(dt); draw();
  if (state === "running") raf = requestAnimationFrame(loop);
}
function update(dt){
  const p = G.player;
  // movement: keys or pointer target
  let mx = 0, my = 0;
  if (keys.has("arrowleft") || keys.has("a")) mx -= 1;
  if (keys.has("arrowright") || keys.has("d")) mx += 1;
  if (keys.has("arrowup") || keys.has("w")) my -= 1;
  if (keys.has("arrowdown") || keys.has("s")) my += 1;
  const sp = G.cls.speed * (performance.now() < p.dodgeUntil ? 1.8 : 1);
  if (mx || my){
    // direct velocity: key-up stops immediately (no stale target)
    p.x += mx * sp * dt; p.y += my * sp * dt;
    p.tx = p.x; p.ty = p.y;
  } else {
    // pointer target only (set on pointerdown)
    const dx = p.tx - p.x, dy = p.ty - p.y, dist = Math.hypot(dx, dy);
    if (dist > 4){ p.x += dx/dist * Math.min(dist, sp*dt); p.y += dy/dist * Math.min(dist, sp*dt); }
  }
  p.x = Math.max(24, Math.min(W-24, p.x)); p.y = Math.max(STRIP_TOP, Math.min(H-120, p.y));
  // mana regen
  G.mana = Math.min(G.maxMana, G.mana + 14 * G.derived.manaRegen * (G.manaRegenMul||1) * dt);
  if (G.secTimer > 0) G.secTimer -= dt;
  // cast
  G.castTimer -= dt*1000;
  if (G.castTimer <= 0){ cast(); G.castTimer = G.cls.cd * (G.derived.castMul||1) * (G.links.some(l=>l.kind==="support"&&l.id==="faster") ? 0.8 : 1) * (performance.now() < G.burstUntil ? 0.6 : 1); }
  // spawn
  if (G.waveActive && G.spawnLeft > 0){
    G.spawnTimer -= dt;
    if (G.spawnTimer <= 0){ spawnEnemy(); G.spawnLeft--; G.spawnTimer = Math.max(0.35, 1.1 - G.wave*0.02); }
  } else if (G.waveActive && G.spawnLeft === 0 && G.enemies.length === 0){
    G.waveActive = false; G.waveDone = true;
    G.hp = Math.min(G.maxHp, G.hp + G.maxHp*0.15);
    // wave-clear reward: a flask and an orb near the player
    G.pickups.push({ x: p.x, y: Math.max(40, p.y - 60), kind: "flask" });
    G.pickups.push({ x: p.x + 20, y: Math.max(40, p.y - 60), kind: "orb", orb: Math.random() < 0.7 ? "chaos" : "exalted" });
    G.wave++; nextWave(); fanfare();
    if (G.wave % 10 === 0) setTimeout(() => beep(196, 0.2), 200);
  }
  // enemies
  for (const e of G.enemies){
    if (e.dead) continue;
    const slowed = G.char.ascendancy === "relentless" ? 1 : performance.now() < e.slowUntil ? 0.55 : 1;
    const dxe = p.x - e.x, dye = p.y - e.y, d = Math.hypot(dxe, dye) || 1;
    e.x += dxe/d * e.speed * slowed * dt + Math.sin(performance.now()/700 + e.wobble) * 12 * dt;
    e.y += dye/d * e.speed * slowed * dt;
    if (e.ignite > 0){ e.ignite -= dt; e.hp -= 6*dt; if (e.hp <= 0) damage(e, 0.01); }
    // boss telegraph: ring 0.8s, then slam (hurts enemies in radius, player if close)
    if (e.boss){
      e.slamCd = (e.slamCd ?? 3) - dt;
      if (e.slamCd <= 0.8 && e.slamCd > 0) e.telegraph = true;
      if (e.slamCd <= 0){
        e.slamCd = 3.5; e.telegraph = false;
        for (const o of G.enemies) if (o !== e && Math.hypot(o.x-e.x, o.y-e.y) < 100) damage(o, 25);
        if (Math.hypot(p.x-e.x, p.y-e.y) < 130 && performance.now() >= p.dodgeUntil) G.hp -= 18;
        G.particles.push({ x: e.x, y: e.y, life: 1, r: 60, color: e.color });
      }
    }
    if (d < e.r + 16){
      if (performance.now() >= p.dodgeUntil){
        if (G.char.class === "sorceress" && G.mana >= e.dmg * 0.2){ G.mana -= e.dmg * 0.2; }
        else G.hp -= G.char.ascendancy === "phased" ? e.dmg * 0.7 : e.dmg; // Phased Form: 30% less after being hit
        e.y = Math.max(30, e.y - 30);
        G.streak = 0; // taking a hit breaks the streak
        if (G.hp <= 0) endRun();
      }
    }
  }
  G.enemies = G.enemies.filter(e => !e.dead);
  // projectiles
  for (const pr of G.projectiles){
    if (pr.vx !== undefined){
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      if (pr.x < -20 || pr.x > W+20 || pr.y < -20 || pr.y > H+20){ pr.dead = true; continue; }
      for (const e of G.enemies){
        if (!e.dead && !pr.hitSet.has(e) && Math.hypot(e.x-pr.x, e.y-pr.y) < e.r + 8){
          pr.hitSet.add(e); onHit(pr, e);
          if (pr.pierce > 0) pr.pierce--; else { pr.dead = true; break; }
        }
      }
      continue;
    }
    if (!pr.target || pr.target.dead){ pr.dead = true; continue; }
    const d = Math.hypot(pr.target.x - pr.x, pr.target.y - pr.y) || 1;
    pr.x += (pr.target.x - pr.x)/d * pr.speed * dt; pr.y += (pr.target.y - pr.y)/d * pr.speed * dt;
    if (d < 18){
      if (!pr.hitSet.has(pr.target)){
        pr.hitSet.add(pr.target); onHit(pr, pr.target);
        if (pr.pierce > 0) pr.pierce--; else pr.dead = true;
      }
    }
  }
  G.projectiles = G.projectiles.filter(p => !p.dead);
  // particles & pickups
  G.particles = G.particles.filter(pt => (pt.life -= dt*2) > 0);
  for (const pk of G.pickups){
    const pd = Math.hypot(p.x - pk.x, p.y - pk.y);
    if (pd > 32 && pd > 0){ // magnet: drift toward the player so drops are reachable
      const sp = pk.kind === "item" ? 150 : 190;
      pk.x += (p.x - pk.x)/pd * sp * dt; pk.y += (p.y - pk.y)/pd * sp * dt;
    }
    if (pd < 32){
      pk.taken = true;
      if (pk.kind === "item"){ G.char.inventory.push(pk.item); saveSave(save); }
      else if (pk.kind === "gold"){ G.char.gold = (G.char.gold || 0) + pk.val; saveSave(save); }
      else if (pk.kind === "flask"){ G.hp = Math.min(G.maxHp, G.hp + G.maxHp*0.3); G.shakeUntil = performance.now() + 120; }
      else if (pk.kind === "charge"){ G.charges = Math.min(10, G.charges + 3); }
      else if (pk.kind === "orb"){ G.char.orbs[pk.orb] = (G.char.orbs[pk.orb]||0) + 1; saveSave(save); }
      else G.mana = Math.min(G.maxMana, G.mana + 15);
    }
  }
  G.pickups = G.pickups.filter(pk => !pk.taken);
  // HUD
  $("hpBar").style.width = Math.max(0, G.hp/G.maxHp*100) + "%";
  $("xpBar").style.width = (G.char.level >= LEVEL_CAP ? 100 : Math.min(100, G.char.xp / xpToNext(G.char.level) * 100)) + "%";
  $("manaBar").style.width = Math.max(0, G.mana/G.maxMana*100) + "%";
  $("manaHud").textContent = Math.round(G.mana) + " / " + G.maxMana;
  $("chargeHud").textContent = `${G.charges} / 10`;
  $("burstBtn").disabled = G.charges < 10;
  if (performance.now() < G.burstUntil) $("chargeHud").textContent = "BURST!";
  $("secHud").textContent = `⚠ 2: ${G.cls.secondary} ${G.secTimer > 0 ? Math.ceil(G.secTimer) + "s" : "ready"}`;
}
function endRun(){
  if (G.over) return; G.over = true; state = "over"; cancelAnimationFrame(raf);
  const isRecord = G.wave > (G.char.bestWave||0);
  if (G.char.bestWave < G.wave) G.char.bestWave = G.wave;
  saveSave(save);
  $("overText").innerHTML = `<b style="color:var(--pink)">WAVE ${G.wave}</b>${isRecord ? " ✨ NEW BEST!" : ""}<br>` +
    `${G.kills} kills · ${G.score} score · ${G.runXp} XP earned<br>` +
    `Gold: ${G.char.gold||0} · Inventory: ${G.char.inventory.length} items<br>` +
    `Character Lv ${G.char.level} · Best wave ${G.char.bestWave} · Best streak ×${G.char.bestStreak || 0}`;
  $("overOverlay").classList.remove("hidden");
}
function draw(){
  // hideout stone backdrop: vertical gradient + tile seams + vignette
  const grad = ctx.createLinearGradient(0,0,0,H); grad.addColorStop(0,"#15171d"); grad.addColorStop(0.6,"#0d0f13"); grad.addColorStop(1,"#090a0c");
  ctx.fillStyle = grad; ctx.fillRect(0,0,W,H);
  ctx.strokeStyle = "rgba(201,162,39,.07)";
  for (let x=1;x<W/90;x++){ ctx.beginPath(); ctx.moveTo(x*90,0); ctx.lineTo(x*90,H); ctx.stroke(); }
  for (let y=1;y<H/90;y++){ ctx.beginPath(); ctx.moveTo(0,y*90); ctx.lineTo(W,y*90); ctx.stroke(); }
  const vig = ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.3,W/2,H/2,Math.max(W,H)*0.75); vig.addColorStop(0,"rgba(0,0,0,0)"); vig.addColorStop(1,"rgba(0,0,0,.55)");
  ctx.fillStyle = vig; ctx.fillRect(0,0,W,H);
  // strip line — gold trim
  ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, STRIP_TOP); ctx.lineTo(W, STRIP_TOP); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = "rgba(201,162,39,.05)"; ctx.fillRect(0, STRIP_TOP, W, H-STRIP_TOP);
  // pickups
  for (const pk of G.pickups){
    const col = pk.kind === "item" ? RARITY[pk.item.rarity].color : pk.kind === "flask" ? "#ff3860" : pk.kind === "gold" ? "#ffd166" : pk.kind === "charge" ? "#ffd166" : "#6ab8ff";
    ctx.save(); ctx.translate(pk.x, pk.y); ctx.rotate(Math.PI/4);
    ctx.fillStyle = col; ctx.fillRect(-7,-7,14,14); ctx.restore();
    if (pk.kind === "item"){ ctx.fillStyle = col; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.fillText(RARITY[pk.item.rarity].label[0], pk.x, pk.y+4); }
  }
  // enemies
  for (const e of G.enemies){
    if (e.telegraph){
      ctx.strokeStyle = "rgba(255,209,102,.9)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(e.x, e.y, 100, 0, Math.PI*2); ctx.stroke();
      ctx.fillStyle = "rgba(255,209,102,.12)"; ctx.beginPath(); ctx.arc(e.x, e.y, 100, 0, Math.PI*2); ctx.fill();
    }
    // silhouette: body + horns / eyes
    ctx.fillStyle = "#1a1c22"; ctx.beginPath(); ctx.arc(e.x, e.y, e.r+3, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, Math.PI*1.1, Math.PI*1.9); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(e.x-4, e.y-3, 2.2, 0, Math.PI*2); ctx.arc(e.x+4, e.y-3, 2.2, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(e.x-14, e.y-e.r-9, 28, 4);
    ctx.fillStyle = "#ff3860"; ctx.fillRect(e.x-14, e.y-e.r-9, 28*Math.max(0,e.hp/e.maxHp), 4);
    if (e.elite){ ctx.fillStyle = "#ffd166"; ctx.font = "bold 11px sans-serif"; ctx.textAlign="center"; ctx.fillText(e.eliteKind ? e.eliteKind + " ★" : "★", e.x, e.y-e.r-12); }
    if (e.named){ ctx.fillStyle = "#ffd166"; ctx.font = "bold 13px Georgia,serif"; ctx.textAlign = "center"; ctx.fillText(e.name, e.x, e.y - e.r - 14); }
    if (e.ancient){ ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 6, 0, Math.PI * 2); ctx.stroke(); }
    if (e.miniBoss){ ctx.fillStyle = "#ffd166"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.fillText("MINI-BOSS", e.x, e.y - e.r - 12); }
    if (e.ignite > 0){ ctx.fillStyle = "#ff6a3c"; ctx.beginPath(); ctx.arc(e.x + e.r + 4, e.y - e.r - 4, 3, 0, Math.PI * 2); ctx.fill(); }
    if (e.shock > 0){ ctx.fillStyle = "#ffd166"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.fillText("⚡", e.x - e.r - 4, e.y - e.r - 4); }
  }
  // projectiles
  for (const pr of G.projectiles){
    ctx.fillStyle = pr.skill==="base" ? G.cls.color : (SKILLS[pr.skill]?.color || "#fff");
    ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.skill==="base" ? 6 : 8, 0, Math.PI*2); ctx.fill();
  }
  // particles
  for (const pt of G.particles){ ctx.globalAlpha = Math.max(0, pt.life); ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI*2); ctx.fill(); }
  ctx.globalAlpha = 1;
  // player — hooded silhouette with staff
  const p = G.player;
  ctx.fillStyle = "#111318"; ctx.beginPath(); ctx.arc(p.x, p.y, 19, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = G.cls.color; ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = "#0d0f12"; ctx.beginPath(); ctx.arc(p.x, p.y-4, 8, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(p.x-3, p.y-5, 1.8, 0, Math.PI*2); ctx.arc(p.x+3, p.y-5, 1.8, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x+14, p.y-16); ctx.lineTo(p.x+18, p.y+10); ctx.stroke();
  ctx.fillStyle = G.cls.color; ctx.font = "bold 12px Georgia,serif"; ctx.textAlign = "center"; ctx.fillText(G.cls.name, p.x, p.y+30);
  if (performance.now() < p.dodgeUntil){ ctx.strokeStyle = "#fff"; ctx.beginPath(); ctx.arc(p.x, p.y, 22, 0, Math.PI*2); ctx.stroke(); }
  if (G.charges >= 10){ ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 24 + Math.sin(performance.now() / 200) * 2, 0, Math.PI * 2); ctx.stroke(); }
  if (G.shakeUntil && performance.now() < G.shakeUntil){ ctx.save(); ctx.translate((Math.random()-0.5)*8, (Math.random()-0.5)*8); ctx.fillStyle = "rgba(255,255,255,.06)"; ctx.fillRect(-10,-10,W+20,H+20); ctx.restore(); }
  if (G.mouse && G.mouse.down){
    ctx.strokeStyle = G.cls.color; ctx.beginPath(); ctx.arc(G.mouse.x, G.mouse.y, 10, 0, Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x, p.y-14); ctx.lineTo(G.mouse.x, G.mouse.y); ctx.stroke();
  }
  if (G.burstUntil > performance.now()){ ctx.fillStyle = "rgba(255,209,102,.15)"; ctx.fillRect(0,0,W,H); }
  if (G.hp < G.maxHp * 0.3){ ctx.fillStyle = "rgba(255,56,96,.12)"; ctx.fillRect(0,0,W,H); ctx.fillStyle = "#ff3860"; ctx.font = "bold 16px sans-serif"; ctx.textAlign = "center"; ctx.fillText("⚠ LOW HP", W/2, 32); }
  if ((G.streak || 0) >= 5){ ctx.fillStyle = "#ffd166"; ctx.font = "bold 14px sans-serif"; ctx.textAlign = "center"; ctx.fillText(`×${G.streak} STREAK`, W/2, 52); }
  ctx.fillStyle = "#93a7cf"; ctx.font = "13px sans-serif"; ctx.textAlign = "left";
  ctx.fillText(`WAVE ${G.wave}${G.waveMod ? " · ⚠" + G.waveMod : ""} · ${G.waveActive ? G.enemies.length + " enemies" : "wave cleared"} · HP ${Math.max(0,Math.round(G.hp))}/${G.maxHp}`, 12, H-100);
}
// input
const keys = new Set();
addEventListener("keydown", e => {
  const k = e.key.toLowerCase();
  if (["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k)) e.preventDefault();
  keys.add(k);
  if (k === "p" && G && state === "running") pauseGame();
  if (k === "p" && state === "paused") resumeGame();
  if (k === " " && G && state === "running") dodge();
  if (k === "b" && G && state === "running") activateBurst();
  if ((k === "2" || k === "q" || k === "w") && G && state === "running") useSecondary();
  if (k === "r" && G && state === "running") activateBurst();
  if ((k === "i" || k === "t") && G && state === "running") openPanels();
  if ((k === "l" || k === "e") && G && state === "running") openPanels();
});
addEventListener("keyup", e => keys.delete(e.key.toLowerCase()));
canvas.addEventListener("pointerdown", e => {
  if (!G || state !== "running") return;
  const rect = canvas.getBoundingClientRect();
  const cx = (e.clientX - rect.left) * W / rect.width, cy = (e.clientY - rect.top) * H / rect.height;
  if (e.button === 2){ useSecondary(); return; }
  G.mouse.x = cx; G.mouse.y = cy; G.mouse.down = true;
  G.player.tx = Math.max(24, Math.min(W-24, cx));
  G.player.ty = Math.max(STRIP_TOP, Math.min(H-120, cy));
});
canvas.addEventListener("pointermove", e => {
  if (!G) return;
  const rect = canvas.getBoundingClientRect();
  G.mouse.x = (e.clientX - rect.left) * W / rect.width; G.mouse.y = (e.clientY - rect.top) * H / rect.height;
});
canvas.addEventListener("pointerup", () => { if (G) G.mouse.down = false; });
canvas.addEventListener("contextmenu", e => e.preventDefault());
function dodge(){
  const p = G.player, now = performance.now();
  if (now < p.lastDodge + 900 * (G.derived.dodgeCd||1)) return;
  p.lastDodge = now; p.dodgeUntil = now + 600;
  if (G.char.class === "ranger") G.particles.push({ x: p.x, y: p.y, life: 1, r: 20, color: "#ffd166" }); // Projected Mirage
  if (G.char.class === "mercenary") G.charges = Math.min(10, G.charges + 1);
  if (G.char.class === "shadow") p.stealthUntil = now + 3000; // Ghost Dance: next hit crits
  p.tx = Math.max(24, Math.min(W-24, p.x + (keys.has("arrowleft")||keys.has("a") ? -180 : keys.has("arrowright")||keys.has("d") ? 180 : 120)));
  beep(660, 0.06);
}
function activateBurst(){
  if (!G || G.charges < 10) return;
  G.charges = 0; G.burstUntil = performance.now() + 8000 + (G.derived.burstBonus || 0); beep(880, 0.15);
  if (G.char.ascendancy === "timefreeze") for (const e of G.enemies) e.slowUntil = performance.now() + 4000; // Time Freeze: BURST freezes enemies
}
function pauseGame(){ if (!G || state !== "running") return; state = "paused"; cancelAnimationFrame(raf); $("pauseOverlay").classList.remove("hidden"); }
function resumeGame(){ if (state !== "paused") return; state = "running"; $("pauseOverlay").classList.add("hidden"); lastT = performance.now(); raf = requestAnimationFrame(loop); }
$("pauseBtn").onclick = () => state==="running" ? pauseGame() : resumeGame();
$("resumeBtn").onclick = resumeGame;
$("quitBtn").onclick = () => { cancelAnimationFrame(raf); if (G && !G.over) endRun(); renderHub(); };
$("againBtn").onclick = () => startRun(G.char);
$("hubBtn").onclick = () => { cancelAnimationFrame(raf); renderHub(); };
$("burstBtn").onclick = activateBurst;
$("invBtn").onclick = openPanels;
$("linkBtn").onclick = openPanels;
$("closePanels").onclick = closePanels;
$("soundBtn").onclick = () => { soundOn = !soundOn; $("soundBtn").textContent = soundOn ? "🔊 Sound: On" : "🔇 Sound: Off"; $("soundBtn").setAttribute("aria-pressed", String(soundOn)); };
function touchHold(el, key){ el.addEventListener("pointerdown", e => { e.preventDefault(); keys.add(key); }); const release = () => keys.delete(key); el.addEventListener("pointerup", release); el.addEventListener("pointerleave", release); el.addEventListener("pointercancel", release); el.addEventListener("contextmenu", e => e.preventDefault()); }
touchHold($("tLeft"), "arrowleft"); touchHold($("tRight"), "arrowright"); touchHold($("tUp"), "arrowup"); touchHold($("tDown"), "arrowdown");
$("tDodge").addEventListener("click", () => { if (G && state === "running") dodge(); });
$("tSkill2").addEventListener("click", () => { if (G && state === "running") useSecondary(); });
$("tBurst").addEventListener("click", () => { if (G && state === "running") activateBurst(); });
renderHub();
