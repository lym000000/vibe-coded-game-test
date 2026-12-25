"use strict";
// ---------- persistence ----------
function loadSave(){ try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && Array.isArray(s.characters)) return s; } catch {} return { characters: [] }; }
function saveSave(s){ try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch {} }
let save = loadSave();
let currentChar = null, hubSlot = -1;
function newChar(cls, name){
  return { id: Date.now()+"-"+Math.random().toString(36).slice(2,7), name: name || ("Exile "+(save.characters.length+1)),
    class: cls, level: 1, xp: 0, passivePoints: 0, nodes: [], ascendancy: null,
    bestWave: 0, gold: 0, orbs: { chaos: 0, exalted: 0, divine: 0 }, lootFilter: { minRarity: "normal", minIlvl: 0 }, difficulty: "normal", created: Date.now() };
}
function xpToNext(l){ return l >= LEVEL_CAP ? Infinity : XP_TABLE[l+1] - XP_TABLE[l]; }

