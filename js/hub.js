"use strict";
// ---------- DOM ----------
const $ = id => document.getElementById(id);
const hubEl=$("hub"), createEl=$("create"), treeEl=$("treeModal"), gameArea=$("gameArea");
let soundOn = true, audioCtx = null;
function beep(f, d=0.07){ if(!soundOn) return; try{ audioCtx = audioCtx || new (window.AudioContext||window.webkitAudioContext)(); const o=audioCtx.createOscillator(), g=audioCtx.createGain(); o.type="square"; o.frequency.value=f; g.gain.setValueAtTime(0.04, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime+d); o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime+d); }catch{} }

// ---------- hub ----------
function renderHub(){
  renderSlots();
  if (hubSlot >= 0 && save.characters[hubSlot]) showCharPanel(hubSlot);
  else $("charPanel").classList.add("hidden");
}
$("exportBtn").onclick = () => {
  const blob = new Blob([JSON.stringify(save, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "chain-defense-save.json"; a.click(); URL.revokeObjectURL(a.href);
};
$("importBtn").onclick = () => $("importFile").click();
$("importFile").addEventListener("change", e => {
  const f = e.target.files[0]; if (!f) return;
  const reader = new FileReader();
  reader.onload = () => { try { const parsed = JSON.parse(reader.result); if (Array.isArray(parsed.characters)) { save = parsed; saveSave(save); renderHub(); } } catch {} };
  reader.readAsText(f);
});
function renderSlots(){
  hubEl.classList.remove("hidden"); createEl.classList.add("hidden"); treeEl.classList.add("hidden"); gameArea.classList.add("hidden");
  // best-wave leaderboard
  let lb = document.querySelector("#leaderboard");
  if (!lb){ lb = document.createElement("div"); lb.id = "leaderboard"; lb.className = "card"; lb.style.marginTop = "14px"; hubEl.appendChild(lb); }
  const sorted = [...save.characters].sort((a,b) => (b.bestWave||0) - (a.bestWave||0) || (b.bestStreak||0) - (a.bestStreak||0));
  lb.innerHTML = `<h3 style="margin-top:0">🏆 Best-wave leaderboard</h3>` + (sorted.length
    ? sorted.map((c,i) => `<div style="padding:4px 0;border-bottom:1px solid var(--line)">${i+1}. <b>${escapeHtml(c.name)}</b> — ${CLASSES[c.class].name} Lv ${c.level} · Best wave ${c.bestWave||0} · Best streak ×${c.bestStreak||0}</div>`).join("")
    : `<p class="sub">No characters yet — create one above.</p>`);
  const box = $("slots"); box.innerHTML = "";
  for (let i=0;i<9;i++){
    const c = save.characters[i];
    const b = document.createElement("button"); b.className = "card slot" + (c ? "" : " empty");
    if (c){
      b.innerHTML = `<b>${escapeHtml(c.name)}</b><span class="cls">${CLASSES[c.class].name} · Lv ${c.level}</span><span class="meta">${c.ascendancy ? CLASSES[c.class].ascendancy+" — "+(ASCENDANCY[c.class].find(a=>a.id===c.ascendancy)||{}).name : "No ascendancy"} · Best wave ${c.bestWave||0} · Best streak ×${c.bestStreak||0}</span><span class="meta">Passive pts ${c.passivePoints} · Gold ${c.gold||0}</span>`;
      b.onclick = () => openChar(i);
    } else {
      b.innerHTML = `<b>+ Empty slot ${i+1}</b><span class="meta">Create a new character</span>`;
      b.onclick = () => openCreate(i);
    }
    box.appendChild(b);
  }
}
function openChar(i){
  hubSlot = i; currentChar = save.characters[i];
  renderSlots();
  showCharPanel(i);
}
function showCharPanel(i){
  currentChar = save.characters[i];
  const p = $("charPanel");
  p.classList.remove("hidden");
  p.innerHTML = `<h3 style="margin-top:0">${escapeHtml(currentChar.name)} — ${CLASSES[currentChar.class].name} Lv ${currentChar.level}</h3>
    <p class="sub" style="text-align:left">Ascendancy: ${currentChar.ascendancy ? (ASCENDANCY[currentChar.class].find(a=>a.id===currentChar.ascendancy)||{}).name : "none (unlocks at Lv 5)"} · Best wave: ${currentChar.bestWave||0} · Best streak: ×${currentChar.bestStreak||0} · Passive points: ${currentChar.passivePoints}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn primary" id="startRun">▶ Start run</button>
      <button class="btn" id="dailyRun">📅 Daily run</button>
      <button class="btn" id="openTree">Passive tree</button>
      <button class="btn danger" id="delChar">Delete</button>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px">
      <b style="font-size:.9rem">Difficulty:</b>
      ${Object.entries(DIFFICULTIES).map(([k, d]) => `<button class="btn${(currentChar.difficulty||"normal")===k?" primary":""}" style="padding:6px 12px" data-diff="${k}">${d.label}${k==="hard"?" (HP +25% · XP +25%)":k==="merciless"?" (HP +60% · XP +50%)":""}</button>`).join("")}
    </div>`;
  p.querySelectorAll("[data-diff]").forEach(btn => btn.onclick = () => { currentChar.difficulty = btn.dataset.diff; saveSave(save); showCharPanel(i); });
  $("dailyRun").onclick = () => startRun(currentChar, true);
  $("startRun").onclick = () => startRun(currentChar);
  $("openTree").onclick = () => openTree(currentChar);
  $("delChar").onclick = () => { if (confirm("Delete "+currentChar.name+"?")) { save.characters.splice(i,1); saveSave(save); hubSlot=-1; renderHub(); } };
}
function openCreate(i){
  hubSlot = i; createEl.classList.remove("hidden"); hubEl.classList.add("hidden");
  const row = $("classRow"); row.innerHTML = "";
  for (const [key, c] of Object.entries(CLASSES)){
    const b = document.createElement("button"); b.className = "card classcard";
    b.innerHTML = `<b>${c.name}</b> — ${c.base}<br><small>Range ${c.range} · HP ${c.hp} · DMG ${c.dmg}<br>Ascendancy: ${c.ascendancy}<br>Spirit: ${c.spirit}</small>`;
    b.onclick = () => { const name = $("charName").value.trim(); const ch = newChar(key, name); save.characters[i] = ch; saveSave(save); openChar(i); };
    row.appendChild(b);
  }
}
function openTree(ch){
  hubEl.classList.add("hidden"); treeEl.classList.remove("hidden");
  $("treeChar").textContent = `${ch.name} — ${CLASSES[ch.class].name} Lv ${ch.level}`;
  $("treePoints").textContent = ch.passivePoints;
  const list = $("treeList"); list.innerHTML = "";
  for (const n of TREES[ch.class]){
    const owned = ch.nodes.includes(n.id);
    const b = document.createElement("button"); b.className = "card pick"; b.disabled = !owned && ch.passivePoints<=0;
    b.innerHTML = `<b>${n.name}</b><small>${n.desc}</small><br><small>${owned ? "✓ Taken" : "1 passive point"}</small>`;
    b.onclick = () => { if (ch.nodes.includes(n.id)) { ch.nodes = ch.nodes.filter(x=>x!==n.id); ch.passivePoints++; } else if (ch.passivePoints>0) { ch.nodes.push(n.id); ch.passivePoints--; } saveSave(save); openTree(ch); };
    list.appendChild(b);
  }
}
$("cancelCreate").onclick = renderHub;
$("closeTree").onclick = () => { saveSave(save); renderHub(); };
$("respecBtn").onclick = () => { if (!currentChar) return; currentChar.passivePoints += currentChar.nodes.length; currentChar.nodes = []; saveSave(save); openTree(currentChar); };
function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

