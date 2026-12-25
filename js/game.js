"use strict";
// ---------- game ----------
const canvas = $("game"), ctx = canvas.getContext("2d");
let W = canvas.width, H = canvas.height, STRIP_TOP = H - 120;
function resizeCanvas(){
  const shell = canvas.parentElement;
  if (!shell || !shell.clientWidth) return;
  canvas.width = shell.clientWidth; canvas.height = shell.clientHeight;
  W = canvas.width; H = canvas.height; STRIP_TOP = Math.max(60, H - 120);
  if (G && G.player){ G.player.y = Math.max(STRIP_TOP, Math.min(H-24, G.player.y)); G.player.ty = G.player.y; }
}
addEventListener("resize", resizeCanvas);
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
  return d;
}
function dailySeed(){ const d = new Date(); return d.getFullYear()*10000 + (d.getMonth()+1)*100 + d.getDate(); }
function startRun(ch, daily){
  normalizeChar(ch);
  currentChar = ch;
  const cls = CLASSES[ch.class], d = derived(ch);
  G = {
    char: ch, cls, derived: d,
    player: { x: W/2, y: H-60, tx: W/2, ty: H-60, dodgeUntil: 0, lastDodge: 0 },
    mouse: { x: W/2, y: 200, down: false },
    enemies: [], projectiles: [], particles: [], pickups: [],
    wave: 1, spawnLeft: 0, spawnTimer: 0, waveActive: false, waveDone: false,
    hp: d.hp, maxHp: d.hp, mana: cls.mana + (d.maxManaBonus||0), maxMana: cls.mana + (d.maxManaBonus||0), charges: 0, burstUntil: 0,
    links: [], fused: false, castTimer: 0, secTimer: 0, castCount: 0, score: 0, kills: 0,
    runXp: 0, paused: false, over: false, seed: daily ? dailySeed() : Math.floor(Math.random()*999999),
  };
  hubEl.classList.add("hidden"); createEl.classList.add("hidden"); treeEl.classList.add("hidden");
  gameArea.classList.remove("hidden");
  $("charHud").textContent = `${ch.name} · ${cls.name} Lv ${ch.level}`;
  $("overOverlay").classList.add("hidden"); $("pauseOverlay").classList.add("hidden");
  resizeCanvas();
  updateLinkBar(); nextWave(); state = "running"; lastT = performance.now();
  cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  if (ch.level >= 5 && !ch.ascendancy) showAscendancy();
}
function nextWave(){
  const n = G.wave;
  G.spawnLeft = Math.min(32, 4 + n*2); G.spawnTimer = 0.4; G.waveActive = true; G.waveDone = false;
  if (n % 10 === 0) G.spawnLeft += 1; // boss counts as one spawn
  if (n % 5 === 0){
    let s = (G.seed || 1) + n * 7919; s = (s * 1103515245 + 12345) >>> 0;
    G.waveMod = ["Fast", "Armoured", "Fire Resist", "Cold Resist", "Lightning Resist"][s % 5];
  } else G.waveMod = null;
  $("waveHud").textContent = String(n) + (G.waveMod ? " ⚡" + G.waveMod : "");
}
function spawnEnemy(){
  const n = G.wave; let type = "goblin";
  const roll = Math.random();
  if (n % 10 === 0 && G.spawnLeft === 1) type = "boss";
  else if (n >= 10 && roll < 0.12) type = "boss";
  else if (n >= 4 && roll < 0.30) type = "bat";
  else if (n >= 2 && roll < 0.45) type = "slime";
  const base = ENEMIES[type];
  const hpScale = 1 + (n-1)*0.15 + (n >= 50 ? Math.min(1.5, (n-50)*0.02) : 0);
  const mod = G.waveMod;
  G.enemies.push({ type, x: 40 + Math.random()*(W-80), y: 30 + Math.random()*60,
    hp: base.hp * hpScale, maxHp: base.hp * hpScale, speed: base.speed * (1 + Math.min(0.5, n*0.01)) * (mod === "Fast" ? 1.4 : 1),
    dmg: base.dmg, xp: base.xp, color: base.color, r: base.r, flying: !!base.flying,
    resist: mod === "Fire Resist" ? "fire" : mod === "Cold Resist" ? "ice" : mod === "Lightning Resist" ? "lightning" : base.resist,
    armoured: mod === "Armoured", waveMod: mod,
    elite: n>=10 && Math.random()<0.15 && type!=="boss", ignite: 0, slowUntil: 0, shock: 0, wobble: Math.random()*6.28 });
  if (G.enemies[G.enemies.length-1].elite) { G.enemies[G.enemies.length-1].hp *= 2.2; G.enemies[G.enemies.length-1].maxHp *= 2.2; }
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
      damage(e, cls.secDmg * G.derived.dmgMul);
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
  // knockback away from player (straight shots push more)
  const ka = Math.atan2(e.y - G.player.y, e.x - G.player.x), kp = proj.vx ? 10 : 6;
  e.x += Math.cos(ka)*kp; e.y += Math.sin(ka)*kp;
  if (proj.skill === "fire" && e.resist !== "fire") e.ignite = 6; else if (proj.skill === "fire" && e.resist === "fire") dmg *= 0.5;
  if (proj.skill === "ice") e.slowUntil = performance.now() + 2000;
  if (proj.skill === "lightning") e.shock = Math.min(10, e.shock + 2);
  if (G.links.some(l=>l.kind==="support"&&l.id==="addedFire")){ dmg += 6; e.ignite = Math.max(e.ignite||0, 4); }
  if (G.links.some(l=>l.kind==="support"&&l.id==="addedCold")){ dmg += 6; e.slowUntil = performance.now() + 1500; }
  if (G.links.some(l=>l.kind==="support"&&l.id==="addedLightning")){ dmg += 6; e.shock = Math.min(10, e.shock + 2); }
  damage(e, dmg);
  if (proj.skill === "fire") splash(e, dmg*0.4);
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
function splash(e, dmg){
  for (const o of G.enemies) if (o !== e && Math.hypot(o.x-e.x, o.y-e.y) < 60) damage(o, dmg);
}
function damage(e, amt){
  if (e.armoured) amt *= 0.7;
  e.hp -= amt; if (e.shock > 0) e.hp -= e.shock * 0.3;
  if (e.hp <= 0 && !e.dead){
    e.dead = true; G.kills++; G.charges = Math.min(10, G.charges + (G.derived.endurance ? 2 : 1));
    G.score += 10;
    const xp = Math.round(e.xp * (1 + (G.wave-1)/25));
    G.runXp += xp; gainXp(xp);
    if (G.char.ascendancy === "earthbreaker" && Math.random() < 0.35) spawnAftershock(e, 1);
    if (G.char.ascendancy === "gale") G.surge = Math.min(10, (G.surge||0) + 1);
    G.particles.push({ x: e.x, y: e.y, life: 1, r: 12, color: e.color });
    beep(300 + Math.random()*200, 0.06);
    G.hitStopUntil = performance.now() + 45;
    if (e.type === "boss" || Math.random() < 0.35){
      const it = rollItem(G.char);
      if (e.type === "boss" && it.rarity === "normal") it.rarity = "rare";
      G.pickups.push({ x: e.x, y: e.y, kind: "item", item: it });
    }
    if (Math.random() < 0.20) G.pickups.push({ x: e.x + 14, y: e.y, kind: "flask" });
    if (Math.random() < 0.15) G.pickups.push({ x: e.x - 14, y: e.y, kind: "charge" });
    if (Math.random() < 0.12) G.pickups.push({ x: e.x, y: e.y - 14, kind: "orb", orb: Math.random() < 0.6 ? "chaos" : Math.random() < 0.7 ? "exalted" : "divine" });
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
  const fusedEligible = !G.fused && (G.cls.name==="Ranger" || G.cls.name==="Sorceress") && G.links.some(l=>l.kind==="skill"&&l.id==="fire") && G.links.some(l=>l.kind==="support"&&l.id==="chain");
  if (fusedEligible) pool.push({ title: "★ FUSION: Fireworks", desc: "Fireball child explodes and chains lightning. Replaces Fireball link.", fusion:true });
  const picks = [], used = new Set();
  while (picks.length < 3 && pool.length){
    const i = Math.floor(Math.random()*pool.length); const p = pool.splice(i,1)[0];
    if (p.fusion) picks.unshift(p); else picks.push(p);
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
  for (let i = G.links.length; i < 5; i++) html += `<div class="gemslot empty">Empty socket</div>`;
  html += `<span style="color:var(--muted);font-size:.85rem">Links: ${G.links.length}/5 · Score ${G.score} · Kills ${G.kills}</span>`;
  bar.innerHTML = html;
}
function renderInventory(){
  const list = $("invPanel"); list.innerHTML = "";
  const ch = G.char;
  list.innerHTML = `<h3 style="margin-top:0">🎒 Inventory</h3><p style="color:var(--muted);font-size:.85rem;margin:0 0 10px">Equipment grid · Stash below · Gold ${ch.gold||0}</p>`;
  // Equipment grid (PoE2-style slots)
  const grid = document.createElement("div"); grid.style.cssText = "display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px";
  for (const slot of SLOTS){
    const it = ch.equipped[slot];
    const cell = document.createElement("div"); cell.style.cssText = `border:1px solid ${it ? RARITY[it.rarity].color : "var(--line)"};border-radius:8px;padding:8px 4px;text-align:center;background:${it ? "#101c3d" : "transparent"};font-size:.75rem`;
    cell.innerHTML = it ? `<b style="color:${RARITY[it.rarity].color}">${it.slot}</b><br><small>${escapeHtml(it.name)}</small>` : `${slot}<br><small style="color:var(--muted)">empty</small>`;
    grid.appendChild(cell);
  }
  list.appendChild(grid);
  // Bench header: orbs + gamble
  const bench = document.createElement("div"); bench.className = "card";
  bench.innerHTML = `<b style="color:var(--gold)">⚒ Bench</b> <small>Chaos ${ch.orbs.chaos||0} · Exalted ${ch.orbs.exalted||0} · Divine ${ch.orbs.divine||0} · Gold ${ch.gold||0}</small>`;
  const gb = document.createElement("button"); gb.className = "btn primary"; gb.style.padding = "6px 12px"; gb.textContent = "🎲 Gamble 40g";
  gb.disabled = (ch.gold||0) < 40;
  gb.onclick = () => { ch.gold -= 40; ch.inventory.push(rollItem(ch)); saveSave(save); renderInventory(); };
  bench.appendChild(document.createElement("br")); bench.appendChild(gb);
  list.appendChild(bench);
  const equipped = Object.values(ch.equipped);
  if (equipped.length){
    const h = document.createElement("div"); h.innerHTML = `<b style="color:var(--accent)">Equipped</b>`;
    list.appendChild(h);
    for (const it of equipped){
      const d = document.createElement("div"); d.className = "card pick";
      d.innerHTML = `<b style="color:${RARITY[it.rarity].color}">${escapeHtml(it.name)}</b><small>${itemText(it)} · equipped in ${it.slot}</small>`;
      const un = document.createElement("button"); un.className = "btn"; un.style.padding = "6px 12px"; un.style.marginTop = "6px"; un.textContent = "Unequip";
      un.onclick = () => { delete ch.equipped[it.slot]; ch.inventory.push(it); saveSave(save); renderInventory(); };
      d.appendChild(un); list.appendChild(d);
    }
  }
  if (!ch.inventory.length){
    const d = document.createElement("div"); d.className = "card"; d.textContent = "No drops yet — kill enemies, touch the coloured diamonds.";
    list.appendChild(d);
  }
  for (const it of ch.inventory){
    const d = document.createElement("div"); d.className = "card pick";
    d.innerHTML = `<b style="color:${RARITY[it.rarity].color}">${escapeHtml(it.name)}</b><small>${itemText(it)}</small>`;
    const row = document.createElement("div"); row.style.display = "flex"; row.style.gap = "6px"; row.style.marginTop = "6px";
    const eq = document.createElement("button"); eq.className = "btn primary"; eq.style.padding = "6px 12px"; eq.textContent = "Equip";
    eq.disabled = it.req > ch.level;
    eq.onclick = () => { ch.equipped[it.slot] = it; ch.inventory = ch.inventory.filter(x => x !== it); saveSave(save); renderInventory(); };
    const sv = document.createElement("button"); sv.className = "btn"; sv.style.padding = "6px 12px"; sv.textContent = `Salvage +${it.rarity==="unique"?30:it.rarity==="rare"?15:it.rarity==="magic"?8:4}g`;
    sv.onclick = () => { ch.gold += it.rarity==="unique"?30:it.rarity==="rare"?15:it.rarity==="magic"?8:4; ch.inventory = ch.inventory.filter(x => x !== it); saveSave(save); renderInventory(); };
    const rf = document.createElement("button"); rf.className = "btn"; rf.style.padding = "6px 12px"; rf.textContent = "⚒ Reforge 10g";
    rf.disabled = (ch.gold||0) < 10;
    rf.onclick = () => { ch.gold -= 10; for (const k of Object.keys(it.bonus)) it.bonus[k] = Math.max(1, Math.round(it.bonus[k] * (0.85 + Math.random()*0.5))); saveSave(save); renderInventory(); };
    const up = document.createElement("button"); up.className = "btn"; up.style.padding = "6px 12px"; up.textContent = "⬆ Upgrade 15g+💠";
    up.disabled = (ch.gold||0) < 15 || (ch.orbs.divine||0) < 1;
    up.onclick = () => { ch.gold -= 15; ch.orbs.divine -= 1; it.ilvl++; it.req++; for (const k of Object.keys(it.bonus)) it.bonus[k] = Math.round(it.bonus[k] * 1.2); saveSave(save); renderInventory(); };
    const orbsRow = document.createElement("div"); orbsRow.style.display = "flex"; orbsRow.style.gap = "6px"; orbsRow.style.marginTop = "6px";
    const chaos = document.createElement("button"); chaos.className = "btn"; chaos.style.padding = "6px 10px"; chaos.textContent = "🔵 Chaos";
    chaos.disabled = (ch.orbs.chaos||0) < 1;
    chaos.onclick = () => { ch.orbs.chaos--; for (const k of Object.keys(it.bonus)) it.bonus[k] = Math.max(1, Math.round(it.bonus[k] * (0.85 + Math.random()*0.5))); saveSave(save); renderInventory(); };
    const exalt = document.createElement("button"); exalt.className = "btn"; exalt.style.padding = "6px 10px"; exalt.textContent = "🟡 Exalted";
    exalt.disabled = (ch.orbs.exalted||0) < 1;
    exalt.onclick = () => { ch.orbs.exalted--; if (!it.bonus.hp) it.bonus.hp = 10 + Math.floor(Math.random()*15); if (!it.bonus.mana) it.bonus.mana = 10 + Math.floor(Math.random()*10); if (!it.bonus.dmgPct) it.bonus.dmgPct = 4 + Math.floor(Math.random()*7); saveSave(save); renderInventory(); };
    const divine = document.createElement("button"); divine.className = "btn"; divine.style.padding = "6px 10px"; divine.textContent = "💠 Divine";
    divine.disabled = (ch.orbs.divine||0) < 1;
    divine.onclick = () => { ch.orbs.divine--; for (const k of Object.keys(it.bonus)) it.bonus[k] = Math.max(1, Math.round(it.bonus[k] * (0.9 + Math.random()*0.4))); saveSave(save); renderInventory(); };
    orbsRow.appendChild(chaos); orbsRow.appendChild(exalt); orbsRow.appendChild(divine);
    row.appendChild(eq); row.appendChild(sv); row.appendChild(rf); row.appendChild(up); d.appendChild(row); d.appendChild(orbsRow);
    list.appendChild(d);
  }
}
function openInventory(){ openPanels(); }
function closeInventory(){ closePanels(); }
function renderLinkPool(){
  const pool = $("skillsPanel"); pool.innerHTML = "";
  pool.innerHTML = `<h3 style="margin-top:0">⚔ Skills</h3><p style="color:var(--muted);font-size:.85rem;margin:0 0 10px">Support Gem Capacity: ${G.links.length}/5 sockets · click to link / unlink</p>`;
  const baseRow = document.createElement("div"); baseRow.className = "card pick";
  baseRow.innerHTML = `<b>${G.cls.base}</b> <small>base · Lv ${G.char.level}</small><br><small>${G.cls.secondary} (skill 2)</small>`;
  pool.appendChild(baseRow);
  const all = [...Object.entries(SKILLS).map(([id,s]) => ({id, ...s, kind:"skill"})),
               ...Object.entries(SUPPORTS).map(([id,s]) => ({id, ...s, kind:"support"}))];
  for (const g of all){
    const linked = G.links.some(l => l.kind === g.kind && l.id === g.id);
    const d = document.createElement("div"); d.className = "card pick";
    d.innerHTML = `<b>${g.name}</b><small>${g.desc}</small><br><small>${linked ? "✓ Linked" : G.links.length >= 5 ? "Sockets full (5/5)" : "Click to link"}</small>`;
    if (!linked && G.links.length < 5) d.onclick = () => { G.links.push({kind:g.kind, id:g.id}); updateLinkBar(); renderLinkPool(); };
    if (linked) d.onclick = () => { G.links = G.links.filter(l => !(l.kind===g.kind && l.id===g.id)); updateLinkBar(); renderLinkPool(); };
    pool.appendChild(d);
  }
}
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
  p.x = Math.max(24, Math.min(W-24, p.x)); p.y = Math.max(STRIP_TOP, Math.min(H-24, p.y));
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
    G.wave++; nextWave(); fanfare();
    if (G.wave % 10 === 0) setTimeout(() => beep(196, 0.2), 200);
  }
  // enemies
  for (const e of G.enemies){
    if (e.dead) continue;
    const slowed = performance.now() < e.slowUntil ? 0.55 : 1;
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
        G.particles.push({ x: e.x, y: e.y, life: 1, r: 60, color: "#d8e6ff" });
      }
    }
    if (d < e.r + 16){
      if (performance.now() >= p.dodgeUntil){
        G.hp -= e.dmg; e.y = Math.max(30, e.y - 30);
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
      else if (pk.kind === "gold") G.char.gold += pk.val;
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
  $("secHud").textContent = `⚡ 2: ${G.cls.secondary} ${G.secTimer > 0 ? Math.ceil(G.secTimer) + "s" : "ready"}`;
}
function endRun(){
  if (G.over) return; G.over = true; state = "over"; cancelAnimationFrame(raf);
  const isRecord = G.wave > (G.char.bestWave||0);
  if (G.char.bestWave < G.wave) G.char.bestWave = G.wave;
  saveSave(save);
  $("overText").innerHTML = `<b style="color:var(--pink)">WAVE ${G.wave}</b>${isRecord ? " ★ NEW BEST!" : ""}<br>` +
    `${G.kills} kills · ${G.score} score · ${G.runXp} XP earned<br>` +
    `Gold: ${G.char.gold||0} · Inventory: ${G.char.inventory.length} items<br>` +
    `Character Lv ${G.char.level} · Best wave ${G.char.bestWave}`;
  $("overOverlay").classList.remove("hidden");
}
function draw(){
  ctx.fillStyle = "#0a1020"; ctx.fillRect(0,0,W,H);
  // field grid
  ctx.strokeStyle = "rgba(70,110,200,.12)";
  for (let x=1;x<W/60;x++){ ctx.beginPath(); ctx.moveTo(x*60,0); ctx.lineTo(x*60,H); ctx.stroke(); }
  for (let y=1;y<H/60;y++){ ctx.beginPath(); ctx.moveTo(0,y*60); ctx.lineTo(W,y*60); ctx.stroke(); }
  // strip line
  ctx.strokeStyle = "#26365f"; ctx.beginPath(); ctx.moveTo(0, STRIP_TOP); ctx.lineTo(W, STRIP_TOP); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.06)"; ctx.fillRect(0, STRIP_TOP, W, H-STRIP_TOP);
  // pickups
  for (const pk of G.pickups){
    const col = pk.kind === "item" ? RARITY[pk.item.rarity].color : pk.kind === "flask" ? "#ff3860" : pk.kind === "charge" ? "#ffd166" : "#6ab8ff";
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
    ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(e.x-14, e.y-e.r-9, 28, 4);
    ctx.fillStyle = "#ff3860"; ctx.fillRect(e.x-14, e.y-e.r-9, 28*Math.max(0,e.hp/e.maxHp), 4);
    if (e.elite){ ctx.fillStyle = "#ffd166"; ctx.font = "bold 11px sans-serif"; ctx.textAlign="center"; ctx.fillText("★", e.x, e.y-e.r-12); }
  }
  // projectiles
  for (const pr of G.projectiles){
    ctx.fillStyle = pr.skill==="base" ? G.cls.color : (SKILLS[pr.skill]?.color || "#fff");
    ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.skill==="base" ? 6 : 8, 0, Math.PI*2); ctx.fill();
  }
  // particles
  for (const pt of G.particles){ ctx.globalAlpha = Math.max(0, pt.life); ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI*2); ctx.fill(); }
  ctx.globalAlpha = 1;
  // player
  const p = G.player;
  ctx.fillStyle = G.cls.color; ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = "#0a1020"; ctx.fillRect(p.x-6, p.y-6, 12, 12);
  ctx.fillStyle = G.cls.color; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center"; ctx.fillText(G.cls.name, p.x, p.y+30);
  if (performance.now() < p.dodgeUntil){ ctx.strokeStyle = "#fff"; ctx.beginPath(); ctx.arc(p.x, p.y, 22, 0, Math.PI*2); ctx.stroke(); }
  if (G.shakeUntil && performance.now() < G.shakeUntil){ ctx.save(); ctx.translate((Math.random()-0.5)*8, (Math.random()-0.5)*8); ctx.fillStyle = "rgba(255,255,255,.06)"; ctx.fillRect(-10,-10,W+20,H+20); ctx.restore(); }
  if (G.mouse && G.mouse.down){
    ctx.strokeStyle = G.cls.color; ctx.beginPath(); ctx.arc(G.mouse.x, G.mouse.y, 10, 0, Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x, p.y-14); ctx.lineTo(G.mouse.x, G.mouse.y); ctx.stroke();
  }
  if (G.burstUntil > performance.now()){ ctx.fillStyle = "rgba(255,209,102,.15)"; ctx.fillRect(0,0,W,H); }
  ctx.fillStyle = "#93a7cf"; ctx.font = "13px sans-serif"; ctx.textAlign = "left";
  ctx.fillText(`WAVE ${G.wave}${G.waveMod ? " · ⚡" + G.waveMod : ""} · ${G.waveActive ? G.enemies.length + " enemies" : "wave cleared"} · HP ${Math.max(0,Math.round(G.hp))}/${G.maxHp}`, 12, 20);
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
  if ((k === "2" || k === "q") && G && state === "running") useSecondary();
  if (k === "i" && G && state === "running") openInventory();
  if (k === "l" && G && state === "running") openPanels();
});
addEventListener("keyup", e => keys.delete(e.key.toLowerCase()));
canvas.addEventListener("pointerdown", e => {
  if (!G || state !== "running") return;
  const rect = canvas.getBoundingClientRect();
  const cx = (e.clientX - rect.left) * W / rect.width, cy = (e.clientY - rect.top) * H / rect.height;
  if (e.button === 2){ useSecondary(); return; }
  G.mouse.x = cx; G.mouse.y = cy; G.mouse.down = true;
  G.player.tx = Math.max(24, Math.min(W-24, cx));
  G.player.ty = Math.max(STRIP_TOP, Math.min(H-24, cy));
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
  p.tx = Math.max(24, Math.min(W-24, p.x + (keys.has("arrowleft")||keys.has("a") ? -180 : keys.has("arrowright")||keys.has("d") ? 180 : 120)));
  beep(660, 0.06);
}
function activateBurst(){
  if (!G || G.charges < 10) return;
  G.charges = 0; G.burstUntil = performance.now() + 8000; beep(880, 0.15);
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
function touchHold(el, key){ el.addEventListener("pointerdown", e => { e.preventDefault(); keys.add(key); }); el.addEventListener("pointerup", () => keys.delete(key)); el.addEventListener("pointerleave", () => keys.delete(key)); }
touchHold($("tLeft"), "arrowleft"); touchHold($("tRight"), "arrowright");
$("tDodge").addEventListener("click", () => { if (G && state === "running") dodge(); });
$("tSkill2").addEventListener("click", () => { if (G && state === "running") useSecondary(); });
$("tBurst").addEventListener("click", () => { if (G && state === "running") activateBurst(); });
renderHub();
