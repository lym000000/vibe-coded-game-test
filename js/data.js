"use strict";

"use strict";
// ---------- data ----------
const SAVE_KEY = "chain-defense-save-v1";
// PoE2DB Experience: cumulative XP to reach level (cap 100). MVP cap 30.
const XP_TABLE = [0,0,525,1760,3781,7184,12186,19324,29377,43181,61693,85990,117506,157384,207736,269997,346462,439268,551295,685171,843709,1030734,1249629,1504995,1800847,2142652,2535122,2984677,3496798,4080655,4742836];
const LEVEL_CAP = 30;
const CLASSES = {
  warrior: { name:"Warrior", base:"Sunder", secondary:"Shockwave Slam", secCd:3000, secMana:25, secDmg:24, secRadius:130, range:150, dmg:20, cd:900, hp:160, mana:80, speed:340, color:"#ff9a3c", spirit:"Bulwark: +armour, regen when unhit 3s", ascendancy:"Titan" },
  ranger:  { name:"Ranger",  base:"Lightning Arrow", secondary:"Voltaic Mark", secCd:2500, secMana:20, secDmg:32, secRadius:0, range:430, dmg:11, cd:520, hp:100, mana:120, speed:380, color:"#ffd166", spirit:"Swift Hunt: +chain range", ascendancy:"Deadeye" },
  sorceress:{ name:"Sorceress", base:"Fireball", secondary:"Ice Nova", secCd:2800, secMana:22, secDmg:15, secRadius:150, range:320, dmg:14, cd:680, hp:100, mana:140, speed:360, color:"#ff6ab8", spirit:"Storm Mantle: mana regen on kill", ascendancy:"Stormweaver" },
  mercenary:{ name:"Mercenary", base:"Explosive Shot", secondary:"Shield Wall Slam", secCd:3200, secMana:24, secDmg:20, secRadius:120, range:360, dmg:12, cd:600, hp:120, mana:110, speed:370, color:"#7ac74f", spirit:"Tactician's Wall: +armour, dodge grants charge", ascendancy:"Tactician" },
  witch:    { name:"Witch", base:"Chaos Bolt", secondary:"Hex Nova", secCd:2900, secMana:22, secDmg:18, secRadius:140, range:340, dmg:12, cd:620, hp:95, mana:150, speed:360, color:"#c26bff", spirit:"Hexweaver: cursed enemies take +15% damage", ascendancy:"Infernalist" },
  huntress: { name:"Huntress", base:"Wyvern Rend", secondary:"Frost Wolf", secCd:3100, secMana:23, secDmg:19, secRadius:130, range:350, dmg:12, cd:600, hp:110, mana:120, speed:380, color:"#9fd6ff", spirit:"Predator: crits grant charge, +10% move", ascendancy:"Amazon" },
  shadow:   { name:"Shadow", base:"Flash Step Strike", secondary:"Shadow Nova", secCd:2900, secMana:22, secDmg:18, secRadius:140, range:330, dmg:13, cd:580, hp:95, mana:130, speed:400, color:"#b388ff", spirit:"Shadow Veil: dodge grants stealth burst", ascendancy:"Assassin" },
  druid:    { name:"Druid", base:"Lunar Assault", secondary:"Wild Pack", secCd:3000, secMana:23, secDmg:17, secRadius:130, range:330, dmg:12, cd:600, hp:110, mana:130, speed:370, color:"#5fd68a", spirit:"Nature's Wrath: shapeshift, +10% cold damage", ascendancy:"Oracle" },
  monk:     { name:"Monk", base:"Flurry Strike", secondary:"Fists of Heaven", secCd:2900, secMana:22, secDmg:18, secRadius:130, range:330, dmg:13, cd:560, hp:105, mana:120, speed:390, color:"#ffb84d", spirit:"Martial Flow: melee hits grant charge", ascendancy:"Martial Artist" },
  templar:  { name:"Templar", base:"Holy Bolt", secondary:"Radiant Nova", secCd:2900, secMana:22, secDmg:18, secRadius:140, range:340, dmg:12, cd:600, hp:115, mana:125, speed:370, color:"#ffd166", spirit:"Holy Wrath: +15% light damage", ascendancy:"Invoker" },
  duelist:  { name:"Duelist", base:"Sword Slash", secondary:"Shield Slam", secCd:2900, secMana:22, secDmg:20, secRadius:120, range:320, dmg:13, cd:580, hp:120, mana:110, speed:380, color:"#ff8c42", spirit:"Weapon Mastery: +10% block, +5% dmg", ascendancy:"Master at Arms" },
  marauder: { name:"Marauder", base:"Heavy Slam", secondary:"Seismic Slam", secCd:3000, secMana:25, secDmg:24, secRadius:130, range:150, dmg:20, cd:900, hp:170, mana:80, speed:330, color:"#e74c3c", spirit:"Blood Pact: hits leech life, +15% dmg below half HP", ascendancy:"Berserker" },
};
const ASCENDANCY = {
  warrior: [
    {id:"earthbreaker", name:"Earthbreaker", desc:"35% chance a slam used yourself causes an Aftershock (extra shockwave)."},
    {id:"ancestral", name:"Ancestral Empowerment", desc:"Every 2nd cast is boosted ×1.5."},
    {id:"mountain", name:"Mountain Splitter", desc:"Every 3rd cast fires 3 extra aftershocks ahead and to each side."},
    {id:"imploding", name:"Imploding Impacts (Warbringer)", desc:"Broken armour increases all damage taken."},
    {id:"jade", name:"Jade Heritage (Warbringer)", desc:"Gain Jade stacks: +physical reduction."},
    {id:"anvil", name:"Anvil's Weight (Warbringer)", desc:"Break armour equal to 10% of hit damage."},
  ],
  ranger: [
    {id:"munitions", name:"Endless Munitions", desc:"Skills fire an additional projectile."},
    {id:"proximity", name:"Projectile Proximity", desc:"Projectile damage grows 0%→20% with travel distance."},
    {id:"gathering", name:"Gathering Wind", desc:"Each chain jump grants a Power charge."},
    {id:"relentless", name:"Relentless Pursuit (Pathfinder)", desc:"Speed unaffected by slows."},
    {id:"toxicity", name:"Overwhelming Toxicity (Pathfinder)", desc:"Targets can be poisoned twice."},
    {id:"sustainable", name:"Sustainable Practices (Pathfinder)", desc:"60% of evasion grants elemental damage."},
  ],
  sorceress: [
    {id:"gale", name:"Constant Gale", desc:"Hits build Arcane Surge stacks (+damage, decays slowly)."},
    {id:"force", name:"Force of Will", desc:"20% of damage taken from Mana before Life."},
    {id:"tempest", name:"Tempest Caller", desc:"Elemental Storm triggers on critical hits with spells."},
    {id:"phased", name:"Phased Form (Chronomancer)", desc:"Take 30% less damage after being hit."},
    {id:"nowagain", name:"Now and Again (Chronomancer)", desc:"Hits repeat once at 30%."},
    {id:"timefreeze", name:"Time Freeze (Chronomancer)", desc:"Freeze nearby enemies on BURST."},
  ],
  mercenary: [
    {id:"tactician", name:"Tactician", desc:"Shield Wall blocks 20% damage, +1 charge on dodge."},
    {id:"galvanic", name:"Galvanic Shards", desc:"Hits shock, +10% lightning damage."},
    {id:"grenadier", name:"Grenadier", desc:"Second skill explodes twice."},
  ],
  witch: [
    {id:"infernalist", name:"Infernalist", desc:"Hits ignite, +10% fire damage."},
    {id:"bloodmage", name:"Blood Mage", desc:"Skills cost life, +15% damage."},
    {id:"lich", name:"Lich", desc:"Mana shield, +20% damage when below half mana."},
  ],
  huntress: [
    {id:"amazon", name:"Amazon", desc:"Excess hit chance becomes crit chance."},
    {id:"penetrate", name:"Penetrate", desc:"Added physical damage from accuracy."},
    {id:"kill", name:"In for the Kill", desc:"+25% damage vs enemies with an open weakness."},
  ],
  shadow: [
    {id:"assassin", name:"Assassin", desc:"Crits grant Power charges."},
    {id:"infiltrator", name:"Infiltrator", desc:"Dodge grants stealth: next hit crits."},
    {id:"monk", name:"Martial Artist", desc:"Melee hits +15% damage."},
  ],
  druid: [
    {id:"oracle", name:"Oracle", desc:"Reveal weaknesses: +25% dmg vs full-HP enemies."},
    {id:"shaman", name:"Shaman", desc:"Totems grant +1 charge on kill."},
    {id:"wolf", name:"Lunar Wolf", desc:"Wolf form: +15% speed, +10% cold."},
  ],
  monk: [
    {id:"martial", name:"Martial Artist", desc:"Melee hits +15% damage, +1 charge."},
    {id:"invoker", name:"Invoker", desc:"Skills cost less mana, +10% cast speed."},
    {id:"acolyte", name:"Acolyte of Chayula", desc:"Chaos damage, +15% chaos."},
  ],
  templar: [
    {id:"invoker", name:"Invoker", desc:"Skills cost less mana, +10% cast speed."},
    {id:"acolyte", name:"Acolyte of Chayula", desc:"Chaos damage, +15% chaos."},
    {id:"marauder", name:"Marauder", desc:"+20 HP, +10% physical damage."},
  ],
  duelist: [
    {id:"master", name:"Master at Arms", desc:"+15% block chance, 10% increased Spirit."},
    {id:"knight", name:"Knight", desc:"+20 HP, +10% armour."},
    {id:"sword", name:"Sword Mastery", desc:"+10% crit, +10% dmg."},
  ],
  marauder: [
    {id:"berserker", name:"Berserker", desc:"+30% damage, -20 max HP, hits leech life."},
    {id:"juggernaut", name:"Juggernaut", desc:"+40 HP, +10% armour, -10% damage taken."},
    {id:"warchief", name:"Warchief", desc:"+20% slam damage, allies gain +1 charge on kill."},
  ],
};
const TREES = {
  warrior: [
    {id:"vit", name:"Vitality", desc:"+20 max HP"}, {id:"pow", name:"Power", desc:"+10% damage"},
    {id:"slam", name:"Slam Radius", desc:"+15% range"}, {id:"end", name:"Endurance", desc:"+2 charges on kill"},
    {id:"arm", name:"Armour", desc:"-10% damage taken"}, {id:"str", name:"Strength", desc:"+10 Str (reqs)"},
    {id:"rage", name:"Rage", desc:"BURST lasts +2s"}, {id:"guard", name:"Guard", desc:"Dodge cooldown -20%"},
    {id:"shock", name:"Shockwave", desc:"Aftershocks +20% dmg"}, {id:"blood", name:"Blood Pact", desc:"Kills heal 1 HP"},
    {id:"forged", name:"Forged", desc:"+15% damage when below half HP"}, {id:"titan", name:"Titan Heart", desc:"+40 HP, +5% dmg"},
  ],
  ranger: [
    {id:"vit", name:"Vitality", desc:"+15 max HP"}, {id:"pow", name:"Power", desc:"+10% damage"},
    {id:"chain", name:"Chain Range", desc:"+15% range"}, {id:"crit", name:"Deadeye Crit", desc:"+10% crit chance"},
    {id:"dex", name:"Dexterity", desc:"+10 Dex (reqs)"}, {id:"swift", name:"Swift", desc:"Cast speed +10%"},
    {id:"pierce", name:"Pierce", desc:"Projectiles pierce +1"}, {id:"mark", name:"Mark", desc:"Chain hits crit +10%"},
    {id:"wind", name:"Wind", desc:"Dodge cooldown -20%"}, {id:"hunt", name:"Hunt", desc:"+15% dmg vs full-HP enemies"},
    {id:"focus", name:"Focus", desc:"+20% dmg to nearest enemy"}, {id:"eye", name:"Sharp Eye", desc:"+25% crit, +5% dmg"},
  ],
  sorceress: [
    {id:"vit", name:"Vitality", desc:"+15 max HP"}, {id:"pow", name:"Power", desc:"+10% damage"},
    {id:"mana", name:"Mana Flow", desc:"+20% mana regen"}, {id:"ignite", name:"Ignite", desc:"Fire applies stronger DoT"},
    {id:"int", name:"Intelligence", desc:"+10 Int (reqs)"}, {id:"storm", name:"Storm", desc:"+15% lightning damage"},
    {id:"surge", name:"Arcane Surge", desc:"Surge stacks +1"}, {id:"guard", name:"Mana Shield", desc:"Damage from Mana first"},
    {id:"tempest", name:"Tempest", desc:"Children +15% chance to fire twice"}, {id:"frost", name:"Frost", desc:"Ice slows 20% more"},
    {id:"comet", name:"Comet", desc:"+20% splash damage"}, {id:"oracle", name:"Oracle", desc:"+10% dmg, +10% crit"},
  ],
  mercenary: [
    {id:"vit", name:"Vitality", desc:"+15 max HP"}, {id:"pow", name:"Power", desc:"+10% damage"},
    {id:"tac", name:"Tactician", desc:"+15% range"}, {id:"wall", name:"Wall", desc:"Dodge cooldown -20%"},
    {id:"dex", name:"Dexterity", desc:"+10 Dex (reqs)"}, {id:"galvanic", name:"Galvanic", desc:"+15% lightning damage"},
    {id:"grenade", name:"Grenadier", desc:"Second skill +10% dmg"}, {id:"cross", name:"Crossbow", desc:"Cast speed +10%"},
    {id:"ammo", name:"Ammo", desc:"Projectiles +1 pierce"}, {id:"guard", name:"Guard", desc:"-10% damage taken"},
    {id:"fire", name:"Fire", desc:"Explosions +20% dmg"}, {id:"tac2", name:"Master Tactician", desc:"+10% dmg, +10% range"},
  ],
  witch: [
    {id:"vit", name:"Vitality", desc:"+15 max HP"}, {id:"pow", name:"Power", desc:"+10% damage"},
    {id:"int", name:"Intelligence", desc:"+10 Int (reqs)"}, {id:"hex", name:"Hex", desc:"+15% dmg vs cursed enemies"},
    {id:"chaos", name:"Chaos", desc:"+15% chaos damage"}, {id:"mana", name:"Mana Flow", desc:"+20% mana regen"},
    {id:"blood", name:"Blood", desc:"Kills heal 1 HP"}, {id:"fire", name:"Inferno", desc:"Ignite +20% dmg"},
    {id:"shadow", name:"Shadow", desc:"Dodge cooldown -20%"}, {id:"curse", name:"Curse", desc:"Hits curse enemies"},
    {id:"void", name:"Void", desc:"+10% dmg, +10% crit"}, {id:"witch", name:"Grand Witch", desc:"+10% dmg, +10% range"},
  ],
  huntress: [
    {id:"vit", name:"Vitality", desc:"+15 max HP"}, {id:"pow", name:"Power", desc:"+10% damage"},
    {id:"dex", name:"Dexterity", desc:"+10 Dex (reqs)"}, {id:"amazon", name:"Amazon", desc:"Excess hit becomes crit"},
    {id:"spear", name:"Spear", desc:"+15% range"}, {id:"frost", name:"Frost Wolf", desc:"Second skill +15% dmg"},
    {id:"predator", name:"Predator", desc:"Crits grant a charge"}, {id:"guard", name:"Guard", desc:"-10% damage taken"},
    {id:"wind", name:"Wind", desc:"Dodge cooldown -20%"}, {id:"wyvern", name:"Wyvern", desc:"Rend +20% dmg"},
    {id:"keen", name:"Keen", desc:"+10% crit"}, {id:"huntress", name:"Grand Huntress", desc:"+10% dmg, +10% range"},
  ],
  shadow: [
    {id:"vit", name:"Vitality", desc:"+15 max HP"}, {id:"pow", name:"Power", desc:"+10% damage"},
    {id:"dex", name:"Dexterity", desc:"+10 Dex (reqs)"}, {id:"crit", name:"Critical", desc:"+10% crit chance"},
    {id:"shadow", name:"Shadow", desc:"Dodge cooldown -20%"}, {id:"stealth", name:"Stealth", desc:"First hit +25% dmg"},
    {id:"flash", name:"Flash Step", desc:"Second skill +15% dmg"}, {id:"guard", name:"Guard", desc:"-10% damage taken"},
    {id:"poison", name:"Poison", desc:"Hits poison enemies"}, {id:"veil", name:"Veil", desc:"+10% dodge speed"},
    {id:"assassin", name:"Assassin", desc:"+10% crit, +10% dmg"}, {id:"shadow2", name:"Grand Shadow", desc:"+10% dmg, +10% range"},
  ],
  druid: [
    {id:"vit", name:"Vitality", desc:"+15 max HP"}, {id:"pow", name:"Power", desc:"+10% damage"},
    {id:"int", name:"Intelligence", desc:"+10 Int (reqs)"}, {id:"str", name:"Strength", desc:"+10 Str (reqs)"},
    {id:"nature", name:"Nature", desc:"+15% cold damage"}, {id:"shapeshift", name:"Shapeshift", desc:"Second skill +15% dmg"},
    {id:"wolf", name:"Wolf", desc:"Dodge cooldown -20%"}, {id:"guard", name:"Guard", desc:"-10% damage taken"},
    {id:"totem", name:"Totem", desc:"+1 charge on kill"}, {id:"lunar", name:"Lunar", desc:"Hits freeze enemies"},
    {id:"wild", name:"Wild", desc:"+10% crit"}, {id:"druid", name:"Grand Druid", desc:"+10% dmg, +10% range"},
  ],
  monk: [
    {id:"vit", name:"Vitality", desc:"+15 max HP"}, {id:"pow", name:"Power", desc:"+10% damage"},
    {id:"dex", name:"Dexterity", desc:"+10 Dex (reqs)"}, {id:"flurry", name:"Flurry", desc:"Cast speed +10%"},
    {id:"martial", name:"Martial", desc:"Melee hits +15% dmg"}, {id:"guard", name:"Guard", desc:"-10% damage taken"},
    {id:"wind", name:"Wind", desc:"Dodge cooldown -20%"}, {id:"invoker", name:"Invoker", desc:"Skills cost -20% mana"},
    {id:"chaos", name:"Chaos", desc:"+15% chaos damage"}, {id:"fists", name:"Fists", desc:"Second skill +15% dmg"},
    {id:"acolyte", name:"Acolyte", desc:"+10% crit"}, {id:"grand", name:"Grand Monk", desc:"+10% dmg, +10% range"},
  ],
  templar: [
    {id:"vit", name:"Vitality", desc:"+15 max HP"}, {id:"pow", name:"Power", desc:"+10% damage"},
    {id:"str", name:"Strength", desc:"+10 Str (reqs)"}, {id:"holy", name:"Holy", desc:"+15% light damage"},
    {id:"guard", name:"Guard", desc:"-10% damage taken"}, {id:"invoker", name:"Invoker", desc:"Skills cost -20% mana"},
    {id:"chaos", name:"Chaos", desc:"+15% chaos damage"}, {id:"wind", name:"Wind", desc:"Dodge cooldown -20%"},
    {id:"radiant", name:"Radiant", desc:"Second skill +15% dmg"}, {id:"marauder", name:"Marauder", desc:"+20 HP"},
    {id:"acolyte", name:"Acolyte", desc:"+10% crit"}, {id:"grand", name:"Grand Templar", desc:"+10% dmg, +10% range"},
  ],
  duelist: [
    {id:"vit", name:"Vitality", desc:"+15 max HP"}, {id:"pow", name:"Power", desc:"+10% damage"},
    {id:"str", name:"Strength", desc:"+10 Str (reqs)"}, {id:"dex", name:"Dexterity", desc:"+10 Dex (reqs)"},
    {id:"sword", name:"Sword", desc:"+15% physical damage"}, {id:"guard", name:"Guard", desc:"-10% damage taken"},
    {id:"wind", name:"Wind", desc:"Dodge cooldown -20%"}, {id:"block", name:"Block", desc:"+10% block chance"},
    {id:"shield", name:"Shield", desc:"Second skill +15% dmg"}, {id:"crit", name:"Critical", desc:"+10% crit"},
    {id:"master", name:"Master at Arms", desc:"+10% dmg, +10% block"}, {id:"grand", name:"Grand Duelist", desc:"+10% dmg, +10% range"},
  ],
  marauder: [
    {id:"vit", name:"Vitality", desc:"+20 max HP"}, {id:"pow", name:"Power", desc:"+10% damage"},
    {id:"str", name:"Strength", desc:"+10 Str (reqs)"}, {id:"blood", name:"Blood Pact", desc:"Kills heal 2 HP"},
    {id:"slam", name:"Slam", desc:"+15% slam damage"}, {id:"guard", name:"Guard", desc:"-10% damage taken"},
    {id:"wind", name:"Wind", desc:"Dodge cooldown -20%"}, {id:"berserker", name:"Berserker", desc:"+15% dmg below half HP"},
    {id:"rage", name:"Rage", desc:"BURST lasts +2s"}, {id:"seismic", name:"Seismic", desc:"Second skill +15% dmg"},
    {id:"juggernaut", name:"Juggernaut", desc:"+20 HP, +10% armour"}, {id:"grand", name:"Grand Marauder", desc:"+10% dmg, +10% range"},
  ],
};
const SPIRIT_GEMS = {
  warrior: { name:"Combat Frenzy", desc:"On kill: +1 Frenzy charge, +5% dmg while frenzy" },
  ranger: { name:"Projected Mirage", desc:"Dodge-roll triggers a Mirage that fires linked children" },
  sorceress: { name:"Arcane Parry", desc:"20% of damage taken from Mana before Life" },
  mercenary: { name:"War Banner", desc:"+10% damage, +1 charge on dodge" },
  witch: { name:"Herald of Blood", desc:"Kills explode for 10 dmg in radius" },
  huntress: { name:"Rhoa Mount", desc:"+10% speed, dodge cooldown -20%" },
  shadow: { name:"Ghost Dance", desc:"Dodge grants stealth: next hit crits" },
  druid: { name:"Trinity", desc:"+10% cold damage, +1 charge on kill" },
  monk: { name:"Martial Flow", desc:"Melee hits grant a charge" },
  templar: { name:"Holy Wrath", desc:"+15% light damage" },
  duelist: { name:"Weapon Mastery", desc:"+10% block, +5% damage" },
  marauder: { name:"Blood Rage", desc:"+15% damage below half HP, +1 charge on kill" },
};
const SKILLS = {
  lightning: { name:"Lightning Spear", kind:"skill", desc:"Child: chains lightning, shocks", dmg:10, color:"#ffd166" },
  ice:       { name:"Ice Nova", kind:"skill", desc:"Child: ring, freezes / slows", dmg:9, color:"#6ab8ff" },
  fire:      { name:"Fireball", kind:"skill", desc:"Child: splash, ignites", dmg:11, color:"#ff6a3c" },
};
const SUPPORTS = {
  chain:     { name:"Chain", kind:"support", desc:"Children chain to a second target" },
  multishot: { name:"Multishot", kind:"support", desc:"Children split into 2" },
  pierce:    { name:"Pierce", kind:"support", desc:"Children pierce 1 enemy" },
  fork:      { name:"Fork", kind:"support", desc:"Children split into 2 angled projectiles" },
  faster:    { name:"Faster Casting", kind:"support", desc:"Base cast speed +20%" },
  tectonic:  { name:"Tectonic Ground", kind:"support", desc:"Hits leave a lingering ground patch (+dmg)" },
  profusion: { name:"Charge Profusion", kind:"support", desc:"+1 charge on hit" },
  addedFire: { name:"Added Fire", kind:"support", desc:"+6 fire damage, ignites" },
  addedCold: { name:"Added Cold", kind:"support", desc:"+6 cold damage, slows" },
  addedLightning: { name:"Added Lightning", kind:"support", desc:"+6 lightning damage, shocks" },
};
const ENEMIES = {
  goblin: { name:"Goblin", hp:22, speed:95, dmg:6, xp:30, color:"#ff5c5c", r:13 },
  slime:  { name:"Slime", hp:70, speed:45, dmg:10, xp:60, color:"#7ac74f", r:18, resist:"fire" },
  bat:    { name:"Bat", hp:26, speed:140, dmg:7, xp:45, color:"#b98cff", r:11, flying:true },
  boss:   { name:"Armored Knight", hp:420, speed:38, dmg:22, xp:800, color:"#d8e6ff", r:24, boss:true },
  wraith: { name:"Wraith", hp:40, speed:160, dmg:12, xp:75, color:"#7dd6ff", r:12, flying:true, resist:"lightning" },
  golem:  { name:"Golem", hp:140, speed:35, dmg:16, xp:110, color:"#9a917f", r:20, armoured:true, resist:"ice" },
  hydra:  { name:"Hydra", hp:90, speed:60, dmg:14, xp:120, color:"#ff3860", r:17, resist:"fire" },
  spectre:{ name:"Spectre", hp:60, speed:80, dmg:13, xp:130, color:"#b388ff", r:13, flying:true, resist:"ice" },
  revenant:{ name:"Revenant", hp:70, speed:70, dmg:15, xp:150, color:"#c26bff", r:15, resist:"lightning" },
  abyssal: { name:"Abyssal", hp:120, speed:55, dmg:18, xp:180, color:"#ff3860", r:18, resist:"lightning" },
  voidlord:{ name:"Voidlord", hp:150, speed:50, dmg:20, xp:200, color:"#e8e2d0", r:19, resist:"fire" },
  titan:    { name:"Titan", hp:200, speed:40, dmg:22, xp:250, color:"#ffd166", r:22, armoured:true, resist:"lightning" },
  cosmic:   { name:"Cosmic", hp:180, speed:45, dmg:24, xp:300, color:"#c9a227", r:20, resist:"ice" },
  eternal:  { name:"Eternal", hp:220, speed:38, dmg:26, xp:350, color:"#7c5cff", r:21, flying:true, resist:"lightning" },
  godking:  { name:"Godking", hp:260, speed:35, dmg:28, xp:400, color:"#ffd700", r:23, armoured:true, resist:"fire" },
  overlord: { name:"Overlord", hp:280, speed:33, dmg:30, xp:450, color:"#8d6fff", r:24, armoured:true, resist:"ice" },
  voidemperor: { name:"Void Emperor", hp:300, speed:32, dmg:32, xp:500, color:"#a8f0ff", r:25, flying:true, resist:"lightning" },
  celestial:   { name:"Celestial", hp:320, speed:30, dmg:34, xp:550, color:"#fff3b0", r:26, armoured:true, resist:"ice" },
  omega:       { name:"Omega", hp:340, speed:30, dmg:36, xp:600, color:"#ff9ff3", r:27, flying:true, resist:"fire" },
  dreadnought: { name:"Dreadnought", hp:360, speed:28, dmg:38, xp:650, color:"#9e9e9e", r:28, armoured:true, resist:"fire" },
  destroyer:   { name:"The Destroyer", hp:380, speed:27, dmg:40, xp:700, color:"#ff1744", r:29, armoured:true, resist:"lightning" },
  supremeone:  { name:"Supreme One", hp:400, speed:26, dmg:42, xp:750, color:"#ffffff", r:30, flying:true, resist:"ice" },
  architect:   { name:"Architect", hp:420, speed:25, dmg:44, xp:800, color:"#6d4c93", r:31, armoured:true, resist:"fire" },
  ultimate:    { name:"Ultimate", hp:440, speed:24, dmg:46, xp:850, color:"#00e5ff", r:32, flying:true, resist:"lightning" },
  finalone:    { name:"The Final One", hp:460, speed:23, dmg:48, xp:900, color:"#bdbdbd", r:33, armoured:true, resist:"ice" },
  onetrue:     { name:"The One True", hp:480, speed:22, dmg:50, xp:950, color:"#ffea00", r:34, flying:true, resist:"fire" },
  absolute:    { name:"Absolute", hp:500, speed:21, dmg:52, xp:1000, color:"#eeeeee", r:35, armoured:true, resist:"ice" },
  infinity:    { name:"Infinity", hp:520, speed:20, dmg:54, xp:1050, color:"#ff6ec7", r:36, flying:true, resist:"lightning" },
  endbringer:  { name:"Endbringer", hp:540, speed:19, dmg:56, xp:1100, color:"#5d5d5d", r:37, armoured:true, resist:"lightning" },
  finale:      { name:"Finale", hp:560, speed:18, dmg:58, xp:1150, color:"#ffd740", r:38, flying:true, resist:"ice" },
  truefinal:   { name:"True Final", hp:580, speed:17, dmg:60, xp:1200, color:"#f5f5f5", r:39, armoured:true, resist:"ice" },
  prime:       { name:"Prime", hp:600, speed:16, dmg:62, xp:1300, color:"#00ff00", r:40, armoured:true, resist:"fire" },
  grandfinal:  { name:"Grand Final", hp:620, speed:15, dmg:64, xp:1350, color:"#ffd700", r:41, flying:true, resist:"fire" },
  omegaprime:  { name:"Omega Prime", hp:640, speed:14, dmg:66, xp:1400, color:"#ff1744", r:42, flying:true, resist:"fire" },
  finalboss:   { name:"Final Boss", hp:660, speed:13, dmg:68, xp:1450, color:"#ffff00", r:43, flying:true, resist:"fire" },
};
const DIFFICULTIES = {
  normal: { label: "Normal", hpMul: 1, dmgMul: 1, xpMul: 1 },
  hard: { label: "Hard", hpMul: 1.25, dmgMul: 1.15, xpMul: 1.25 },
  merciless: { label: "Merciless", hpMul: 1.6, dmgMul: 1.3, xpMul: 1.5 },
};
const ELITE_MODS = [
  { name: "Swift", hpMul: 1.8, dmgMul: 1.2, speedMul: 1.4, resist: null, armoured: false },
  { name: "Armoured", hpMul: 2.4, dmgMul: 1.1, speedMul: 0.9, resist: null, armoured: true },
  { name: "Elemental", hpMul: 2.2, dmgMul: 1.2, speedMul: 1.0, resist: "fire", armoured: false },
  { name: "Brute", hpMul: 2.6, dmgMul: 1.4, speedMul: 0.9, resist: null, armoured: false },
];
const NAMED_BOSSES = [
  { name: "Kaom, the Crimson", color: "#ff5c5c", resist: "fire", hpMul: 1.4, dmgMul: 1.4 },
  { name: "Verrika, the Storm Herald", color: "#ffd166", resist: "lightning", hpMul: 1.5, dmgMul: 1.3 },
  { name: "Rigwald, the Hollow", color: "#6ab8ff", resist: "ice", hpMul: 1.5, dmgMul: 1.3 },
  { name: "Shakari, the Cruel", color: "#c26bff", resist: "fire", hpMul: 1.6, dmgMul: 1.4 },
  { name: "Malachai, the Pure", color: "#e8e2d0", resist: "lightning", hpMul: 1.7, dmgMul: 1.5 },
  { name: "Doedson, the Ascendant", color: "#9fd6ff", resist: "ice", hpMul: 1.8, dmgMul: 1.5 },
  { name: "Dominus, the King of the Desert", color: "#ffd166", resist: "lightning", hpMul: 1.9, dmgMul: 1.6 },
  { name: "Piety, the Shaper", color: "#ff6ab8", resist: "fire", hpMul: 2.0, dmgMul: 1.6 },
];
const RARITY = { normal:{ color:"#9aa7c8", label:"Normal" }, magic:{ color:"#6ab8ff", label:"Magic" }, rare:{ color:"#ffd166", label:"Rare" }, unique:{ color:"#c26bff", label:"Unique" } };
const RARITY_RANK = { normal: 0, magic: 1, rare: 2, unique: 3 };
const SALVAGE_GOLD = { normal: 4, magic: 8, rare: 15, unique: 30 };
function passesLootFilter(ch, it, isBoss){
  if (isBoss) return true;
  const lf = (ch && ch.lootFilter) || { minRarity: "normal", minIlvl: 0 };
  if ((RARITY_RANK[it.rarity] ?? 0) < (RARITY_RANK[lf.minRarity] ?? 0)) return false;
  if ((it.ilvl || 0) < (lf.minIlvl || 0)) return false;
  return true;
}
const SLOTS = ["Weapon","Helm","Chest","Gloves","Boots","Amulet","Ring","Belt"];
function normalizeChar(ch){
  ch.inventory = ch.inventory || []; ch.equipped = ch.equipped || {};
  ch.gold = ch.gold || 0; ch.orbs = ch.orbs || { chaos:0, exalted:0, divine:0 };
  ch.lootFilter = ch.lootFilter || { minRarity: "normal", minIlvl: 0 };
  if (!ch.lootFilter.minRarity) ch.lootFilter.minRarity = "normal";
  if (ch.lootFilter.minIlvl == null) ch.lootFilter.minIlvl = 0;
  if (!DIFFICULTIES[ch.difficulty]) ch.difficulty = "normal";
  return ch;
}
function rollItem(ch){
  const slot = SLOTS[Math.floor(Math.random()*SLOTS.length)];
  const r = Math.random();
  const rarity = r < 0.55 ? "normal" : r < 0.82 ? "magic" : r < 0.96 ? "rare" : "unique";
  const ilvl = Math.max(1, Math.min(ch.level, Math.max(1, G ? Math.floor(G.wave/2) : 1) + Math.floor(Math.random()*3)));
  let bonus = {};
  if (slot === "Weapon") bonus.dmgPct = 5 + Math.floor(Math.random()*11);
  else if (slot === "Helm" || slot === "Chest") bonus.hp = 10 + Math.floor(Math.random()*21);
  else if (slot === "Amulet") bonus.mana = 10 + Math.floor(Math.random()*16);
  else bonus.dmgPct = 3 + Math.floor(Math.random()*8);
  return { id: Date.now()+"-"+Math.random().toString(36).slice(2,6), slot, rarity, ilvl,
    req: Math.max(1, ilvl - 1), bonus,
    name: `${RARITY[rarity].label} ${slot} of ${["Power","Stone","Storm","Ember","Frost","Shadow"][Math.floor(Math.random()*6)]}` };
}
function itemText(it){
  const b = it.bonus;
  return `${it.name} · ilvl ${it.ilvl} · Req ${it.req}` + (b.hp ? ` · +${b.hp} HP` : "") + (b.dmgPct ? ` · +${b.dmgPct}% dmg` : "") + (b.mana ? ` · +${b.mana} Mana` : "");
}

