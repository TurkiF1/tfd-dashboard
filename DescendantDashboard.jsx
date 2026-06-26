import React, { useState, useEffect, useMemo, useCallback, createContext, useContext } from "react";
import {
  Home, Layers, Users, Crosshair, Cpu, Skull, RefreshCw, Globe,
  Copy, Check, Zap, Flame, Snowflake, Droplet, Circle, ChevronRight,
  Activity, Shield, Heart, Swords, Sparkles, CircleDot, Hexagon,
  TrendingUp, AlertTriangle, Info, Star, Battery, Boxes,
  MemoryStick, Cpu as Chip, Upload, ImagePlus, Trash2, Save, Send,
  FolderHeart, Loader2, X, Filter, User
} from "lucide-react";

/* ============================================================
   THE FIRST DESCENDANT — META COMMAND
   Persistent uploads (window.storage) · Community Builds · Endgame upload
   ============================================================ */

/* ---------- Storage layer (window.storage) ---------- */
const HAS_STORAGE = typeof window !== "undefined" && !!window.storage;
async function sget(key, shared=false){ try{ const r=await window.storage.get(key,shared); return r?r.value:null; }catch(e){ return null; } }
async function sset(key,val,shared=false){ try{ return await window.storage.set(key,val,shared); }catch(e){ return null; } }
async function sdel(key,shared=false){ try{ return await window.storage.delete(key,shared); }catch(e){ return null; } }
async function slist(prefix,shared=false){ try{ const r=await window.storage.list(prefix,shared); return r?.keys||[]; }catch(e){ return []; } }
async function loadMap(prefix, shared=false){
  const keys = await slist(prefix, shared);
  const out = {};
  await Promise.all(keys.map(async k=>{ const v=await sget(k,shared); if(v!=null) out[k]=v; }));
  return out;
}

/* ---------- Image resize → small dataURL ---------- */
function fileToDataURL(file, max=760, quality=0.82){
  return new Promise((resolve,reject)=>{
    if(!file || !file.type?.startsWith("image/")){ reject(new Error("not an image")); return; }
    const fr=new FileReader();
    fr.onload=()=>{
      const img=new Image();
      img.onload=()=>{
        let {width,height}=img;
        const scale=Math.min(1, max/Math.max(width,height));
        const w=Math.max(1,Math.round(width*scale)), h=Math.max(1,Math.round(height*scale));
        const c=document.createElement("canvas"); c.width=w; c.height=h;
        c.getContext("2d").drawImage(img,0,0,w,h);
        try{ resolve(c.toDataURL("image/jpeg",quality)); }catch(e){ resolve(fr.result); }
      };
      img.onerror=()=>resolve(fr.result);
      img.src=fr.result;
    };
    fr.onerror=reject;
    fr.readAsDataURL(file);
  });
}

/* ---------- Elements ---------- */
const ELEMENTS = {
  fire:    { key:"fire",    icon:Flame,     color:"#ff7a3d", en:"Fire",          ar:"ناري" },
  chill:   { key:"chill",   icon:Snowflake, color:"#4fc3ff", en:"Chill",         ar:"ثلجي" },
  electric:{ key:"electric",icon:Zap,       color:"#c66bff", en:"Electric",      ar:"كهربائي" },
  toxic:   { key:"toxic",   icon:Droplet,   color:"#7CFF6B", en:"Toxic",         ar:"سام" },
  nonattr: { key:"nonattr", icon:Circle,    color:"#d8dee9", en:"Non-Attribute", ar:"بلا عنصر" },
};
const SOCKETS = {
  Cerulean:{ color:"#4fb6ff", sym:"✕" }, Almandine:{ color:"#ff5c7a", sym:"↗" },
  Malachite:{ color:"#56d364", sym:"≡" }, Rutile:{ color:"#ffd34f", sym:"◇" },
  Xantic:{ color:"#b478ff", sym:"◆" }, Colorless:{ color:"#9aa6bb", sym:"○" },
};
const SOCKET_KEYS = Object.keys(SOCKETS);

const MODULE_DB = {
  "High-Voltage":{s:"Cerulean",c:6,cat:"Skill",ef:"Skill Power +32%, transcendent"},
  "Focus on Electric":{s:"Almandine",c:8,cat:"Battle",ef:"Electric Skill Power +33.7%"},
  "MP Conversion":{s:"Malachite",c:8,cat:"Control",ef:"Max MP +24%, MP Recovery"},
  "Electric Integration":{s:"Almandine",c:8,cat:"Strike",ef:"Electric ATK +31%"},
  "Nimble Fingers":{s:"Malachite",c:6,cat:"Control",ef:"Skill Cooldown -23%"},
  "Skill Concentration":{s:"Rutile",c:8,cat:"Attack",ef:"Skill Crit Rate +24%"},
  "Mid-Air Maneuvering":{s:"Malachite",c:15,cat:"Mobility",ef:"Air control +"},
  "Runner's Resolution":{s:"Almandine",c:8,cat:"Sub",ef:"Electric transcendent core"},
  "Emergency Measures":{s:"Rutile",c:8,cat:"Luck",ef:"Skill Power +18% low MP"},
  "Amplification Control":{s:"Xantic",c:8,cat:"Range",ef:"Skill Range +30%"},
  "Skill Expansion":{s:"Xantic",c:8,cat:"Range",ef:"Skill Effect Range +28%"},
  "Focus on Singular":{s:"Xantic",c:8,cat:"Attack",ef:"Singular Skill Power +32%"},
  "Front Lines":{s:"Almandine",c:8,cat:"Battle",ef:"Firearm ATK +29%"},
  "Massive Flipped Mag":{s:"Cerulean",c:12,cat:"Sub",ef:"Mag +200%, Reload -"},
  "HP Collector":{s:"Malachite",c:8,cat:"Recovery",ef:"HP Recovery on kill +"},
  "Increased DEF":{s:"Malachite",c:7,cat:"Defense",ef:"DEF +31.2%"},
  "Skill Extension":{s:"Xantic",c:8,cat:"Range",ef:"Skill Duration +30%"},
  "Fire Master":{s:"Almandine",c:8,cat:"Strike",ef:"Fire Skill Power +33.7%"},
  "Slayer Set":{s:"Rutile",c:9,cat:"Reactor",ef:"Crit set bonus"},
  "Overwhelming HP":{s:"Malachite",c:9,cat:"Defense",ef:"Max HP +37.3%"},
  "Contagion":{s:"Almandine",c:8,cat:"Strike",ef:"Toxic DoT spread +"},
  "Toxic Master":{s:"Almandine",c:8,cat:"Strike",ef:"Toxic Skill Power +33.7%"},
  "Venom Synthesis":{s:"Xantic",c:8,cat:"Attack",ef:"Toxic status trigger +"},
  "Cold-Bloodedness":{s:"Almandine",c:8,cat:"Strike",ef:"Chill Skill Power +33.7%"},
  "Chill Master":{s:"Almandine",c:8,cat:"Strike",ef:"Chill ATK +31%"},
  "Skill Simplification":{s:"Malachite",c:8,cat:"Control",ef:"Skill Cost -28%"},
  "Supply Moisture":{s:"Malachite",c:8,cat:"Recovery",ef:"MP Recovery in Laundry +"},
  "Water Play":{s:"Almandine",c:8,cat:"Strike",ef:"Water Skill Power +30%"},
  "Hydro Pressure":{s:"Xantic",c:8,cat:"Attack",ef:"Skill Crit Damage +30%"},
  "Body Enhancement":{s:"Malachite",c:9,cat:"Defense",ef:"Max HP +37.3%"},
  "Void Walk":{s:"Cerulean",c:8,cat:"Mobility",ef:"Barrier uptime +"},
  "Increased HP":{s:"Malachite",c:7,cat:"Defense",ef:"Max HP +31.2%"},
  "Duty and Sacrifice":{s:"Almandine",c:8,cat:"Support",ef:"Heal Power +30%"},
  "First Aid Kit":{s:"Malachite",c:8,cat:"Recovery",ef:"Burst heal +"},
  "Proliferation Allergy":{s:"Xantic",c:8,cat:"Attack",ef:"Ally damage buff +"},
  "Battlesuit Melting Nightmare":{s:"Almandine",c:9,cat:"Strike",ef:"Ambush DEF shred +"},
  "Maximize Duration":{s:"Xantic",c:8,cat:"Range",ef:"Skill Duration +42%"},
  "Supply Tactical Armor":{s:"Malachite",c:8,cat:"Support",ef:"Ammo supply +"},
  "Firearm Enhanced Device":{s:"Rutile",c:8,cat:"Attack",ef:"Firearm Crit Rate +"},
  "Focus on Non-Attribute":{s:"Almandine",c:8,cat:"Battle",ef:"Non-Attr Power +33.7%"},
  "Backdraft":{s:"Almandine",c:8,cat:"Strike",ef:"Fire pit absorb +"},
  "Classic Chef":{s:"Rutile",c:8,cat:"Attack",ef:"Firearm Crit Rate +"},
  "Turret Sync":{s:"Cerulean",c:8,cat:"Sub",ef:"Turret uptime +"},
  "Immediate Purge":{s:"Almandine",c:8,cat:"Strike",ef:"Turret damage +"},
  "Skill Range Up":{s:"Xantic",c:8,cat:"Range",ef:"Skill Range +30%"},
  "Diamagnetic Bulwark":{s:"Malachite",c:9,cat:"Defense",ef:"Shield +37%"},
  "Collision Course":{s:"Almandine",c:8,cat:"Strike",ef:"Meteor impact +"},
  "Increased Shield":{s:"Malachite",c:7,cat:"Defense",ef:"Max Shield +31.2%"},
  "Cluster Bomb":{s:"Almandine",c:8,cat:"Strike",ef:"Bomb count +"},
  "Explosive Propaganda":{s:"Xantic",c:8,cat:"Attack",ef:"Detonation damage +"},
  "Nimble Steps":{s:"Malachite",c:6,cat:"Control",ef:"Rhythm window +"},
  "Singer's Stage":{s:"Xantic",c:8,cat:"Range",ef:"Buff range +"},
  "Rifling Reinforcement":{s:"Cerulean",c:14,cat:"Firearm ATK",ef:"Firearm ATK +42%"},
  "Action and Reaction":{s:"Almandine",c:8,cat:"Firearm ATK",ef:"Firearm ATK +52%"},
  "Better Insight":{s:"Almandine",c:8,cat:"Crit Rate",ef:"Crit Rate +25.9%"},
  "Better Concentration":{s:"Almandine",c:8,cat:"Crit Dmg",ef:"Crit Damage +28%"},
  "Firearm Critical Hit Rate":{s:"Rutile",c:8,cat:"Crit Rate",ef:"Crit Rate +20%"},
  "Real-life Fighter":{s:"Cerulean",c:8,cat:"Special",ef:"Fire ATK ramp on hit"},
  "Fire Conductor":{s:"Almandine",c:8,cat:"Fire ATK",ef:"Fire ATK +31%"},
  "Sharp Shot":{s:"Almandine",c:8,cat:"Weak Point",ef:"Weak Point Damage +30%"},
  "Sweep Up":{s:"Xantic",c:8,cat:"Special",ef:"Continuous fire ATK +"},
  "Concentration Priority":{s:"Almandine",c:8,cat:"Crit Dmg",ef:"Crit Damage +"},
  "Weak Point Sight":{s:"Almandine",c:8,cat:"Weak Point",ef:"Weak Point Damage +44%"},
  "Focus Fire":{s:"Xantic",c:8,cat:"Special",ef:"Sustained ATK +"},
  "Fire Rate Up":{s:"Malachite",c:6,cat:"Fire Rate",ef:"Fire Rate +20%"},
  "Shotgun Focus":{s:"Almandine",c:8,cat:"Special",ef:"Pellet damage +"},
};
function moduleInfo(name){
  if(MODULE_DB[name]) return { name, ...MODULE_DB[name] };
  let h=0; for(const ch of name) h=(h*31+ch.charCodeAt(0))&0xffff;
  return { name, s:SOCKET_KEYS[h%(SOCKET_KEYS.length-1)], c:6+(h%9), cat:"Battle", ef:"+ synergy bonus" };
}

/* ---------- Descendant DB ---------- */
const DESCENDANTS = [
  { id:"bunny", en:"Ultimate Bunny", ar:"بَني", el:"electric", tier:"S", cap:"84/85", lvl:40, roleEn:"Speed Farm · AoE Mobbing", roleAr:"تنظيف سريع · أضرار جماعية", skillEn:"Builds electricity through movement to discharge massive shockwaves.", skillAr:"تُراكم الكهرباء عبر الحركة لتُطلق موجات صدمية هائلة.", mods:["High-Voltage","Focus on Electric","MP Conversion","Electric Integration","Nimble Fingers","Skill Concentration","Mid-Air Maneuvering","Runner's Resolution","Emergency Measures","Amplification Control","Skill Expansion","Focus on Singular"], stats:["Skill Power","Skill Crit Rate","Max MP"] },
  { id:"gley", en:"Ultimate Gley", ar:"غلاي", el:"nonattr", tier:"S", cap:"82/85", lvl:40, roleEn:"Boss Melting · Infinite Ammo", roleAr:"إذابة الزعماء · ذخيرة لا نهائية", skillEn:"Consumes HP to enter Frenzied state, removing ammo cost and boosting ATK.", skillAr:"تستهلك الصحة لتدخل حالة الهياج، فتلغي استهلاك الذخيرة وتزيد الهجوم.", mods:["Massive Flipped Mag","HP Collector","Increased DEF","Skill Extension","Front Lines","Action and Reaction","Better Insight","Better Concentration"], stats:["Firearm ATK","Crit Damage","Max HP"] },
  { id:"lepic", en:"Ultimate Lepic", ar:"ليبيك", el:"fire", tier:"S", cap:"83/85", lvl:40, roleEn:"Solo Boss One-Shot", roleAr:"قتل الزعماء بضربة", skillEn:"Overclocks skills to fire a continuous high-damage Overkill solar cannon.", skillAr:"يرفع أداء المهارات لإطلاق مدفع شمسي متواصل عالي الضرر.", mods:["Fire Master","Slayer Set","Overwhelming HP","Emergency Measures","Focus on Singular","Amplification Control","MP Conversion","Skill Concentration"], stats:["Skill Power","Skill Crit Damage","Max MP"] },
  { id:"freyna", en:"Ultimate Freyna", ar:"فرينا", el:"toxic", tier:"A", cap:"81/85", lvl:40, roleEn:"DoT · Room Clearing", roleAr:"ضرر مستمر · تنظيف الغرف", skillEn:"Spreads Room 0 Trauma and poison across enemy chains. Ideal vs Toxic-weak bosses.", skillAr:"تنشر السموم عبر سلاسل الأعداء. مثالية ضد الزعماء الضعفاء أمام السم.", mods:["Contagion","Toxic Master","Venom Synthesis","Skill Extension","MP Conversion","Nimble Fingers","Skill Concentration","Amplification Control"], stats:["Skill Power","Toxic Status","Skill Duration"] },
  { id:"viessa", en:"Ultimate Viessa", ar:"فيسا", el:"chill", tier:"A", cap:"80/85", lvl:40, roleEn:"Crowd Control · Blizzard DPS", roleAr:"سيطرة · أضرار عاصفة ثلجية", skillEn:"Inflicts Ice Shackles to freeze and slow enemies, dropping huge Blizzards.", skillAr:"تُقيّد الأعداء بالجليد وتُبطئهم وتُسقط عواصف ثلجية ضخمة.", mods:["Cold-Bloodedness","Chill Master","Skill Simplification","Nimble Fingers","Skill Concentration","Amplification Control","MP Conversion","Skill Expansion"], stats:["Skill Power","Skill Crit Rate","Skill Cooldown"] },
  { id:"valby", en:"Ultimate Valby", ar:"فالبي", el:"nonattr", tier:"A", cap:"80/85", lvl:40, roleEn:"Run & Gun · Gold Farm", roleAr:"حركة وإطلاق · جمع الذهب", skillEn:"Creates Laundry puddles to liquefy, reduce damage, and crit constantly.", skillAr:"تُنشئ برك ماء لتُسيّل جسدها وتُقلل الضرر وتُحقق ضربات حرجة مستمرة.", mods:["Supply Moisture","Water Play","Hydro Pressure","Front Lines","MP Conversion","Skill Concentration","Amplification Control","Nimble Fingers"], stats:["Skill Power","Skill Crit Rate","Max MP"] },
  { id:"hailey", en:"Hailey", ar:"هايلي", el:"chill", tier:"S", cap:"83/85", lvl:40, roleEn:"Long-Range Sniper · Boss DPS", roleAr:"قناصة بعيدة المدى · ضرر الزعماء", skillEn:"Charges Cryo rounds for massive single-target weak-point damage that scales with charge time.", skillAr:"تشحن طلقات ثلجية لضرر هائل أحادي الهدف يتناسب مع زمن الشحن.", mods:["Cold-Bloodedness","Chill Master","Better Concentration","Sharp Shot","Weak Point Sight","Skill Concentration","MP Conversion","Amplification Control"], stats:["Weak Point Damage","Chill Skill Power","Crit Damage"] },
  { id:"yujin", en:"Yujin", ar:"يوجين", el:"nonattr", tier:"A", cap:"79/85", lvl:40, roleEn:"Pure Medic · Team Immortality", roleAr:"معالج · خلود الفريق", skillEn:"Massive burst healing, hot-heal drones, and damage buffs for healed allies.", skillAr:"شفاء انفجاري ضخم وطائرات شفاء وتعزيز ضرر للحلفاء المُعالَجين.", mods:["Duty and Sacrifice","First Aid Kit","Proliferation Allergy","MP Conversion","Skill Expansion","Nimble Fingers"], stats:["Skill Power","Max MP","Skill Duration"] },
  { id:"sharen", en:"Sharen", ar:"شارين", el:"electric", tier:"A", cap:"80/85", lvl:40, roleEn:"Infiltration · Stealth Assassin", roleAr:"تسلل · قاتلة خفية", skillEn:"Active Camouflage to go invisible, ambush, and reset cooldowns.", skillAr:"تمويه نشط للاختفاء والكمين وإعادة ضبط فترات الانتظار.", mods:["Battlesuit Melting Nightmare","Skill Extension","Maximize Duration","Skill Concentration","MP Conversion","Nimble Fingers"], stats:["Skill Power","Skill Crit Rate","Skill Duration"] },
  { id:"enzo", en:"Enzo", ar:"إنزو", el:"nonattr", tier:"A", cap:"78/85", lvl:40, roleEn:"Vault Opening · Ammo Supply", roleAr:"فتح الخزائن · إمداد ذخيرة", skillEn:"Summons supply drones to refill ammo and grant high Firearm Crit Rate.", skillAr:"يستدعي طائرات إمداد لتعبئة الذخيرة ومنح معدل ضربات حرجة عالٍ.", mods:["Supply Tactical Armor","Firearm Enhanced Device","Focus on Non-Attribute","Skill Expansion","MP Conversion","Nimble Fingers"], stats:["Firearm ATK","Crit Rate","Max MP"] },
  { id:"ajax", en:"Ultimate Ajax", ar:"أجاكس", el:"nonattr", tier:"A", cap:"81/85", lvl:40, roleEn:"Tank · Team Protection", roleAr:"دبابة · حماية الفريق", skillEn:"Deploys Orbit Barriers and Hyper Cubes scaling with DEF/HP to reflect damage.", skillAr:"ينشر حواجز ومكعبات تتناسب مع الدفاع والصحة لعكس الضرر.", mods:["Body Enhancement","Void Walk","Increased HP","Increased DEF","MP Conversion","Skill Expansion"], stats:["Max HP","DEF","Skill Power"] },
  { id:"blair", en:"Blair", ar:"بلير", el:"fire", tier:"B", cap:"77/85", lvl:40, roleEn:"Flame Zone Control", roleAr:"سيطرة بمناطق نارية", skillEn:"Spits fire pits then absorbs them to raise his Firearm Crit Rate.", skillAr:"يبصق حُفر نار ثم يمتصها لرفع معدل ضرباته الحرجة.", mods:["Backdraft","Classic Chef","Fire Master","Front Lines","MP Conversion","Skill Concentration"], stats:["Firearm ATK","Crit Rate","Skill Power"] },
  { id:"jayber", en:"Jayber", ar:"جايبر", el:"nonattr", tier:"B", cap:"76/85", lvl:40, roleEn:"Turret Engineer · Zone Defense", roleAr:"مهندس أبراج · دفاع منطقة", skillEn:"Summons Assault and Medical turrets, enhanced by a multi-purpose gun.", skillAr:"يستدعي أبراج هجوم وعلاج معززة بسلاح متعدد الأغراض.", mods:["Turret Sync","Immediate Purge","Skill Range Up","MP Conversion","Skill Expansion","Nimble Fingers"], stats:["Skill Power","Skill Range","Max MP"] },
  { id:"kyle", en:"Kyle", ar:"كايل", el:"nonattr", tier:"B", cap:"77/85", lvl:40, roleEn:"Shield Tank · Jetpack Nuke", roleAr:"دبابة دروع · ضربة نفاثة", skillEn:"Absorbs damage into Magnetic Force, then crashes down like a meteor.", skillAr:"يمتص الضرر في قوة مغناطيسية ثم يسقط كالنيزك.", mods:["Diamagnetic Bulwark","Collision Course","Increased Shield","MP Conversion","Skill Concentration","Skill Expansion"], stats:["Max Shield","Skill Power","Max MP"] },
  { id:"esiemo", en:"Esiemo", ar:"إيسيمو", el:"fire", tier:"B", cap:"76/85", lvl:40, roleEn:"Sticky Bomb Specialist", roleAr:"خبير قنابل لاصقة", skillEn:"Plants sticky bombs on enemies and detonates them simultaneously.", skillAr:"يزرع قنابل لاصقة على الأعداء ويفجرها دفعة واحدة.", mods:["Cluster Bomb","Explosive Propaganda","Fire Master","Skill Concentration","MP Conversion","Amplification Control"], stats:["Skill Power","Skill Crit Damage","Max MP"] },
  { id:"luna", en:"Luna", ar:"لونا", el:"nonattr", tier:"B", cap:"75/85", lvl:40, roleEn:"Rhythm Buffer · Power Booster", roleAr:"داعمة بالإيقاع · معززة قوة", skillEn:"Plays a rhythm minigame to buff team skill power, cooldowns and energy.", skillAr:"تلعب لعبة إيقاع لتعزيز قوة مهارات الفريق وأوقات الانتظار والطاقة.", mods:["Nimble Steps","Singer's Stage","MP Conversion","Skill Expansion","Nimble Fingers","Skill Concentration"], stats:["Skill Power","Skill Cooldown","Max MP"] },
];

function reactorFor(d){
  const R={ bunny:{name:"Tingling Singing Reactor",boostEn:"Electric · Singular",boostAr:"كهربائي · فردي"},
    gley:{name:"Materialized Reactor",boostEn:"Non-Attr · Dimension",boostAr:"بلا عنصر · بُعدي"},
    lepic:{name:"Flame Pulse Reactor",boostEn:"Fire · Fusion",boostAr:"ناري · اندماجي"},
    freyna:{name:"Toxic Synthesis Reactor",boostEn:"Toxic · Singular",boostAr:"سام · فردي"},
    viessa:{name:"Frostbite Reactor",boostEn:"Chill · Dimension",boostAr:"ثلجي · بُعدي"},
    hailey:{name:"Cryo Lance Reactor",boostEn:"Chill · Singular",boostAr:"ثلجي · فردي"},
    valby:{name:"Hydro Cycle Reactor",boostEn:"Non-Attr · Tech",boostAr:"بلا عنصر · تقني"} };
  const e=ELEMENTS[d.el];
  const r=R[d.id]||{name:`${e.en} Resonance Reactor`,boostEn:`${e.en} · Tech`,boostAr:`${e.ar} · تقني`};
  return { ...r,
    optWeapons: d.id==="bunny"?"Submachine Gun · General Rounds": d.id==="gley"?"Machine Gun · High-Power Rounds": d.id==="lepic"?"Tactical Rifle · High-Power Rounds": d.id==="hailey"?"Sniper · Impact Rounds":"Beam Rifle · Special Rounds",
    boost:"+1.6x ~ +1.72x" };
}
function externalsFor(d){
  const SETS={ bunny:"Slayer Set", gley:"Annihilation Set", lepic:"Slayer Set", freyna:"Polar Night Set", hailey:"Slayer Set" };
  const set=SETS[d.id]||"Bravery Set";
  return [
    { slot:"Auxiliary Power", icon:Battery,    set, sub:["Max HP","Skill Power Modifier"] },
    { slot:"Sensor",          icon:Activity,   set, sub:["DEF","Module Drop Rate"] },
    { slot:"Memory",          icon:MemoryStick,set, sub:["Max Shield","Gold Drop Rate"] },
    { slot:"Processor",       icon:Chip,       set, sub:["Max MP","Crit Rate"] },
  ];
}

/* ---------- Weapon DB ---------- */
const WEAPONS = [
  { id:"thunder", en:"Thunder Cage", ar:"قفص الرعد", type:"SMG", el:"electric", tier:"S", dps:"1,204,330", round:"General Rounds", cap:"80/80", abEn:"Overcharge — electric shockwave on enemy defeat, massive AoE.", abAr:"شحنة فائقة — موجة كهربائية عند هزيمة العدو بأضرار جماعية.", stats:["Firearm ATK","Crit Rate","Crit Damage"], mods:["Rifling Reinforcement","Action and Reaction","Better Insight","Better Concentration","Firearm Critical Hit Rate","Fire Rate Up","Sharp Shot","Weak Point Sight"] },
  { id:"el", en:"Enduring Legacy", ar:"الإرث الخالد", type:"MG", el:"fire", tier:"S", dps:"2,980,140", round:"High-Power Rounds", cap:"80/80", abEn:"Quenching — lowers Fire Resistance and raises Firearm ATK vs target.", abAr:"إخماد — يقلل المقاومة النارية ويرفع هجوم السلاح ضد الهدف.", stats:["Fire ATK","Crit Rate","Firearm ATK","Crit Damage"], mods:["Real-life Fighter","Fire Conductor","Rifling Reinforcement","Sharp Shot","Sweep Up","Action and Reaction","Better Insight","Better Concentration"] },
  { id:"greg", en:"Greg's Reversed Fate", ar:"قدر غريغ المعكوس", type:"Tactical Rifle", el:"nonattr", tier:"S", dps:"3,420,880", round:"High-Power Rounds", cap:"80/80", abEn:"Shaping Destiny — full-HP hits rain continuous orbital strikes.", abAr:"تشكيل القدر — الإصابات على كامل الصحة تُمطر ضربات مدارية.", stats:["Firearm ATK","Crit Rate","Crit Damage","Weak Point Damage"], mods:["Rifling Reinforcement","Action and Reaction","Concentration Priority","Weak Point Sight","Better Insight","Better Concentration","Sharp Shot","Fire Rate Up"] },
  { id:"afterglow", en:"Afterglow Sword", ar:"سيف التوهج", type:"Sniper", el:"nonattr", tier:"S", dps:"5,118,657", round:"Impact Rounds", cap:"80/80", abEn:"Nightmare Reaper — boss/weak-point hits stack Crit & Reload, debuff boss.", abAr:"حاصد الكوابيس — إصابات الزعماء تُكدّس الضربات الحرجة وتُضعف الزعيم.", stats:["Weak Point Damage","Firearm ATK","Crit Rate","Crit Damage"], mods:["Rifling Reinforcement","Action and Reaction","Better Insight","Better Concentration","Weak Point Sight","Sharp Shot","Concentration Priority","Fire Rate Up"] },
  { id:"python", en:"Python", ar:"بايثون", type:"SMG", el:"toxic", tier:"A", dps:"1,090,500", round:"Special Rounds", cap:"78/80", abEn:"Python's Fang — weak-point hits cut Non-Attr & Toxic Resistance.", abAr:"ناب بايثون — إصابات النقطة الضعيفة تخفض مقاومة السم.", stats:["Weak Point Damage","Firearm ATK","Fire Rate"], mods:["Rifling Reinforcement","Action and Reaction","Weak Point Sight","Focus Fire","Fire Rate Up","Sharp Shot","Better Insight","Better Concentration"] },
  { id:"nazeistra", en:"Nazeistra's Devotion", ar:"إخلاص نازيسترا", type:"Handcannon", el:"nonattr", tier:"A", dps:"1,330,200", round:"High-Power Rounds", cap:"79/80", abEn:"Fanaticism — weak-point hits cut DEF 30%; ally hits restore Shield.", abAr:"تعصّب — إصابات النقطة الضعيفة تخفض الدفاع؛ وإصابة الحليف تعيد الدرع.", stats:["Firearm ATK","Weak Point Damage","Crit Rate"], mods:["Rifling Reinforcement","Action and Reaction","Better Insight","Weak Point Sight","Sharp Shot","Better Concentration"] },
  { id:"perforator", en:"Perforator", ar:"المثقاب", type:"Handcannon", el:"nonattr", tier:"A", dps:"1,210,000", round:"High-Power Rounds", cap:"77/80", abEn:"Detector — Crit hits deal damage proportional to enemy Shield.", abAr:"كاشف — الضربات الحرجة تُلحق ضرراً يتناسب مع درع العدو.", stats:["Crit Rate","Crit Damage","Firearm ATK"], mods:["Rifling Reinforcement","Better Insight","Better Concentration","Sharp Shot","Action and Reaction","Weak Point Sight"] },
  { id:"piercing", en:"Piercing Light", ar:"الضوء الثاقب", type:"Sniper", el:"nonattr", tier:"A", dps:"4,210,300", round:"Impact Rounds", cap:"78/80", abEn:"Preparation — dispels enemy buffs on weak-point hit, big burst.", abAr:"تحضير — يبدد تعزيزات العدو عند إصابة النقطة الضعيفة.", stats:["Firearm ATK","Crit Rate","Weak Point Damage"], mods:["Rifling Reinforcement","Action and Reaction","Weak Point Sight","Better Insight","Sharp Shot","Better Concentration"] },
  { id:"secret", en:"Secret Garden", ar:"الحديقة السرية", type:"Tactical Rifle", el:"nonattr", tier:"A", dps:"1,640,155", round:"General Rounds", cap:"77/80", abEn:"Gardener — Tech/Dimension skills grant Skill Power buffs.", abAr:"البستاني — مهارات معينة تمنح تعزيز قوة المهارة.", stats:["Firearm ATK","Crit Rate","Crit Damage"], mods:["Rifling Reinforcement","Better Insight","Better Concentration","Action and Reaction","Sharp Shot","Fire Rate Up"] },
  { id:"clairvoyance", en:"Clairvoyance", ar:"البصيرة", type:"Beam Rifle", el:"electric", tier:"A", dps:"637,155", round:"Special Rounds", cap:"74/80", abEn:"Superconductivity — sustained beam ramps charge for rising DPS.", abAr:"فائق التوصيل — شعاع متواصل يرفع الشحن لزيادة الأضرار.", stats:["Firearm ATK","Fire Rate","Crit Rate"], mods:["Action and Reaction","Better Insight","Fire Rate Up","Rifling Reinforcement","Better Concentration","Sharp Shot"] },
  { id:"hypernova", en:"Hypernova", ar:"المستعر الأعظم", type:"Balanced Melee", el:"chill", tier:"S", dps:"15,418,657", round:"Impact Rounds", cap:"80/80", abEn:"Veil Analyzer — chill melee combos scale crit and range sharply.", abAr:"محلّل الحجاب — ضربات ثلجية متلاحقة ترفع الضربات الحرجة والمدى.", stats:["Chill ATK","Crit Rate","Firearm ATK"], mods:["Better Insight","Better Concentration","Action and Reaction","Sharp Shot","Fire Rate Up","Rifling Reinforcement"] },
  { id:"smithereens", en:"Smithereens", ar:"الشظايا", type:"Shotgun", el:"nonattr", tier:"B", dps:"2,140,900", round:"Impact Rounds", cap:"76/80", abEn:"Fearless — all pellets landing = guaranteed Crit + Crit Damage boost.", abAr:"بلا خوف — إصابة كل الطلقات تضمن ضربة حرجة وتزيد ضررها.", stats:["Crit Damage","Firearm ATK","Reload Speed"], mods:["Rifling Reinforcement","Action and Reaction","Shotgun Focus","Better Concentration"] },
  { id:"kingsguard", en:"King's Guard Lance", ar:"رمح الحرس الملكي", type:"Beam Rifle", el:"fire", tier:"B", dps:"710,300", round:"Special Rounds", cap:"74/80", abEn:"Guardian — aiming deploys a drone that auto-attacks targets in radius.", abAr:"حارس — التصويب ينشر طائرة تهاجم الأهداف تلقائياً.", stats:["Firearm ATK","Charge Speed","Status Trigger"], mods:["Rifling Reinforcement","Action and Reaction","Fire Rate Up","Better Insight"] },
];

const ELEMENT_COUNTERS = {
  fire:{dps:"lepic",alt:"blair",weapon:"el",mod:"Fire Enhancement"},
  chill:{dps:"hailey",alt:"viessa",weapon:"afterglow",mod:"Chill Enhancement"},
  electric:{dps:"bunny",alt:"sharen",weapon:"thunder",mod:"Electric Enhancement"},
  toxic:{dps:"freyna",alt:"gley",weapon:"python",mod:"Toxic Enhancement"},
  nonattr:{dps:"gley",alt:"valby",weapon:"greg",mod:"Non-Attribute Boost"},
};

/* ---------- i18n ---------- */
const T = {
  en:{ title:"First Descendant", subtitle:"Meta Command",
    nav:{ home:"Home / Guide", meta:"Meta Tier List", desc:"Descendant Builds", weap:"Weapon Builds", end:"End-Game Progression", boss:"Boss Analyzer", builds:"Community Builds" },
    sync:"Live Sync", syncing:"Syncing meta…", updated:"Last updated", justNow:"Just now", lang:"العربية",
    guideTitle:"Operator Field Guide", guideLead:"Everything you need to run the late-game loop efficiently.",
    copy:"Copy Build", copied:"Copied!",
    tierDesc:"Descendants", tierWeap:"Weapons",
    role:"Role", priority:"Priority Stats", modules:"Module Configuration",
    reactorTitle:"Reactor & External Components", reactor:"Reactor", optCond:"Optimization Condition", boostRatio:"Skill Power Boost",
    externals:"External Components", setBonus:"Set Bonus",
    capacity:"Module Capacity", maxUp:"Max Capacity UP", roundType:"Round Type", baseDps:"Base DPS", proficiency:"Proficiency",
    endTitle:"End-Game Progression", endLead:"Upload your own Inversion Reinforcement and Arche Tuning screenshots, save them, and publish to the community.",
    inversion:"Inversion Reinforcement", arche:"Arche Tuning Matrix",
    bossTitle:"Void Intercept Analyzer", bossLead:"Enter the boss stat sheet. The engine finds the weakest resistance and builds your counter plan.",
    mode:"Battle Mode", analyze:"Analyze Boss", loadTormentor:"Load Tormentor preset",
    maxhp:"Max HP", maxshield:"Max Shield", def:"DEF", atk:"ATK", resist:"Skill Resistances",
    verdict:"Tactical Verdict", weakest:"Weakest resistance", counterDps:"Recommended DPS", counterWeapon:"Recommended Weapon",
    strategy:"Fight Strategy", noData:"Enter stats and run the analysis to generate a counter plan.",
    // uploads + community
    uploadImg:"Upload image", replaceImg:"Replace", removeImg:"Remove", dragHint:"PNG / JPG · stored on your device profile",
    saving:"Saving…", saved:"Saved", save:"Save", publish:"Publish to community", publishing:"Publishing…", published:"Published!",
    communityTitle:"Community Builds", communityLead:"Browse builds shared by players, or submit your own. Submitted builds are visible to everyone.",
    submit:"Submit a build", category:"Category", buildTitle:"Build title", author:"Your name", notes:"Notes / strategy", modulesText:"Modules (comma separated)",
    element:"Element", tier:"Tier", none:"—", filterAll:"All", search:"Search builds…", noBuilds:"No builds yet. Be the first to share one.",
    loading:"Loading builds…", required:"Add a title and an image to submit.", delete:"Delete", deleteConfirm:"Delete this build?",
    catDesc:"Descendant", catWeap:"Weapon", catInv:"Inversion", catArche:"Arche Tuning", by:"by", localOnly:"Storage unavailable in this preview — uploads won't persist.",
  },
  ar:{ title:"الوريث الأول", subtitle:"مركز القيادة",
    nav:{ home:"الرئيسية / الدليل", meta:"قائمة الميتا", desc:"تجهيزات الورثة", weap:"تجهيزات الأسلحة", end:"تطوير نهاية اللعبة", boss:"محلل الزعماء", builds:"تجهيزات اللاعبين" },
    sync:"مزامنة حية", syncing:"جارٍ تحديث الميتا…", updated:"آخر تحديث", justNow:"الآن", lang:"English",
    guideTitle:"دليل المُشغّل الميداني", guideLead:"كل ما تحتاجه لتشغيل حلقة نهاية اللعبة بكفاءة.",
    copy:"نسخ التجهيز", copied:"تم النسخ!",
    tierDesc:"الورثة", tierWeap:"الأسلحة",
    role:"الدور", priority:"الإحصاءات ذات الأولوية", modules:"إعداد الوحدات",
    reactorTitle:"المفاعل والمكوّنات الخارجية", reactor:"المفاعل", optCond:"شرط التحسين", boostRatio:"تعزيز قوة المهارة",
    externals:"المكوّنات الخارجية", setBonus:"مكافأة الطقم",
    capacity:"سعة الوحدات", maxUp:"زيادة السعة القصوى", roundType:"نوع الذخيرة", baseDps:"الضرر الأساسي", proficiency:"الإتقان",
    endTitle:"تطوير نهاية اللعبة", endLead:"ارفع صور تعزيز الانعكاس وضبط الآرتشي الخاصة بك، احفظها، وانشرها للمجتمع.",
    inversion:"تعزيز الانعكاس", arche:"مصفوفة ضبط الآرتشي",
    bossTitle:"محلل اعتراض الفراغ", bossLead:"أدخل إحصاءات الزعيم. سيجد المحرك أضعف مقاومة ويبني خطة المواجهة.",
    mode:"وضع المعركة", analyze:"تحليل الزعيم", loadTormentor:"تحميل إعداد المُعذِّب",
    maxhp:"الصحة القصوى", maxshield:"الدرع الأقصى", def:"الدفاع", atk:"الهجوم", resist:"مقاومات المهارات",
    verdict:"الحكم التكتيكي", weakest:"أضعف مقاومة", counterDps:"المهاجم الموصى به", counterWeapon:"السلاح الموصى به",
    strategy:"خطة المعركة", noData:"أدخل الإحصاءات وشغّل التحليل لإنشاء خطة المواجهة.",
    uploadImg:"رفع صورة", replaceImg:"استبدال", removeImg:"حذف", dragHint:"PNG / JPG · تُحفظ في ملفك على هذا الجهاز",
    saving:"جارٍ الحفظ…", saved:"تم الحفظ", save:"حفظ", publish:"نشر للمجتمع", publishing:"جارٍ النشر…", published:"تم النشر!",
    communityTitle:"تجهيزات اللاعبين", communityLead:"تصفّح تجهيزات اللاعبين أو شارك تجهيزك. التجهيزات المنشورة مرئية للجميع.",
    submit:"إرسال تجهيز", category:"الفئة", buildTitle:"عنوان التجهيز", author:"اسمك", notes:"ملاحظات / استراتيجية", modulesText:"الوحدات (مفصولة بفواصل)",
    element:"العنصر", tier:"المستوى", none:"—", filterAll:"الكل", search:"ابحث في التجهيزات…", noBuilds:"لا توجد تجهيزات بعد. كن أول من يشارك.",
    loading:"جارٍ التحميل…", required:"أضف عنواناً وصورة للإرسال.", delete:"حذف", deleteConfirm:"حذف هذا التجهيز؟",
    catDesc:"وريث", catWeap:"سلاح", catInv:"انعكاس", catArche:"ضبط آرتشي", by:"بواسطة", localOnly:"التخزين غير متاح في هذه المعاينة — لن تُحفظ الصور.",
  }
};

const GUIDE = {
  en:[ { icon:Sparkles, h:"Ultimate Farming Loop", p:"Run 400% Defense Outposts with Bunny, then rotate Void Outposts every 5 minutes for Ultimate Descendant materials." },
       { icon:TrendingUp, h:"Leveling Loop", p:"Use Kingston defense for fast XP. Slot a matching reactor so unleveled descendants gain capacity quickly. Aim Mastery Rank 14+." },
       { icon:Cpu, h:"Reactors & Components", p:"Match the reactor skill-type and element to your main descendant for the highest Skill Power multiplier." },
       { icon:Skull, h:"Void Intercept Rotation", p:"Each Colossus has one dominant elemental weakness. Read its stat sheet and bring the matching element DPS." } ],
  ar:[ { icon:Sparkles, h:"حلقة جمع المواد", p:"شغّل معسكرات الدفاع 400% ببَني، ثم دوّر معسكرات الفراغ كل 5 دقائق لمواد الورثة المطورة." },
       { icon:TrendingUp, h:"حلقة رفع المستوى", p:"استخدم مهام الدفاع في كينغستون لرفع الخبرة. ركّب مفاعلاً مطابقاً. استهدف رتبة إتقان 14+." },
       { icon:Cpu, h:"المفاعلات والمكوّنات", p:"طابق نوع وعنصر المفاعل مع وريثك لأعلى مضاعف قوة مهارة." },
       { icon:Skull, h:"دورة اعتراض الفراغ", p:"لكل زعيم نقطة ضعف عنصرية مهيمنة. اقرأ إحصاءاته وأحضر مهاجماً بنفس العنصر." } ]
};

const TIER = { S:{c:"#ff7a3d",bg:"rgba(255,122,61,.10)",b:"rgba(255,122,61,.45)"},
  A:{c:"#36e0ff",bg:"rgba(54,224,255,.08)",b:"rgba(54,224,255,.40)"},
  B:{c:"#8f9bb3",bg:"rgba(143,155,179,.07)",b:"rgba(143,155,179,.30)"} };

/* ============================================================
   Store context (uploads + community + endgame)
   ============================================================ */
const Store = createContext(null);
const useStore = ()=>useContext(Store);

function StoreProvider({ children }) {
  const [renders, setRenders] = useState({}); // id -> dataURL  (key form "render:desc:bunny")
  const [endgame, setEndgameState] = useState({}); // "inversion"|"arche" -> {img,note}
  const [builds, setBuilds] = useState([]);
  const [loadingBuilds, setLoadingBuilds] = useState(true);

  const refreshBuilds = useCallback(async ()=>{
    setLoadingBuilds(true);
    if(!HAS_STORAGE){ setBuilds([]); setLoadingBuilds(false); return; }
    const map = await loadMap("build:", true);
    const arr = Object.entries(map).map(([k,v])=>{ try{ return { _key:k, ...JSON.parse(v) }; }catch(e){ return null; } }).filter(Boolean);
    arr.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
    setBuilds(arr);
    setLoadingBuilds(false);
  },[]);

  useEffect(()=>{ (async()=>{
    if(HAS_STORAGE){
      const rmap = await loadMap("render:", false);
      setRenders(rmap);
      const inv = await sget("setup:inversion", false);
      const arc = await sget("setup:arche", false);
      setEndgameState({ inversion: inv?JSON.parse(inv):null, arche: arc?JSON.parse(arc):null });
    }
    await refreshBuilds();
  })(); },[refreshBuilds]);

  const setRender = useCallback(async (kind,id,dataURL)=>{
    const key=`render:${kind}:${id}`;
    setRenders(p=>({ ...p, [key]: dataURL }));
    if(HAS_STORAGE){ dataURL ? await sset(key,dataURL,false) : await sdel(key,false); }
  },[]);

  const setEndgame = useCallback(async (kind,value)=>{
    setEndgameState(p=>({ ...p, [kind]: value }));
    if(HAS_STORAGE){ value ? await sset(`setup:${kind}`,JSON.stringify(value),false) : await sdel(`setup:${kind}`,false); }
  },[]);

  const addBuild = useCallback(async (build)=>{
    const key=`build:${Date.now()}:${Math.random().toString(36).slice(2,7)}`;
    const rec={ ...build, createdAt:Date.now() };
    if(HAS_STORAGE) await sset(key, JSON.stringify(rec), true);
    setBuilds(p=>[{ _key:key, ...rec }, ...p]);
  },[]);

  const deleteBuild = useCallback(async (key)=>{
    if(HAS_STORAGE) await sdel(key, true);
    setBuilds(p=>p.filter(b=>b._key!==key));
  },[]);

  const getRender = useCallback((kind,id)=> renders[`render:${kind}:${id}`]||null, [renders]);

  return <Store.Provider value={{ getRender, setRender, endgame, setEndgame, builds, loadingBuilds, refreshBuilds, addBuild, deleteBuild }}>{children}</Store.Provider>;
}

/* ============================================================
   Holographic fallback renders
   ============================================================ */
function CharacterSVG({ el }) {
  const c=ELEMENTS[el].color;
  return (
    <svg viewBox="0 0 120 230" className="h-[230px] w-auto" style={{ filter:`drop-shadow(0 0 12px ${c}88)` }}>
      <defs><linearGradient id={`g-${el}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} stopOpacity="0.95"/><stop offset="1" stopColor={c} stopOpacity="0.3"/></linearGradient></defs>
      <g fill="none" stroke={`url(#g-${el})`} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
        <circle cx="60" cy="26" r="15"/><path d="M48 40 C44 60 42 74 44 96 L40 150 M76 96 C78 74 76 60 72 40"/>
        <path d="M44 56 L24 92 L18 132 M76 56 L96 92 L102 132"/><path d="M44 96 Q60 104 76 96"/>
        <path d="M50 150 L46 206 L40 222 M70 150 L74 206 L80 222"/><path d="M44 150 Q60 158 76 150"/>
      </g>
    </svg>
  );
}
const WEAPON_PATHS={ "SMG":"M8 34 H70 L78 30 H98 V40 H80 L74 44 H20 L16 52 H10 L12 44 H8 Z","MG":"M6 32 H72 L86 28 H110 V42 H88 L80 46 H22 L16 56 H8 Z","Tactical Rifle":"M6 34 H84 L100 30 H120 V40 H102 L92 44 H24 L18 54 H10 Z","Sniper":"M4 36 H110 L124 34 V40 H112 L102 44 H22 L16 54 H8 Z","Handcannon":"M20 30 H60 L66 26 H78 V38 H66 L60 42 H34 L30 54 H22 Z","Beam Rifle":"M6 34 H80 L96 28 H118 V40 H98 L86 46 H22 L16 54 H8 Z","Shotgun":"M6 32 H78 L92 30 V44 H80 L72 48 H22 L16 56 H8 Z","Balanced Melee":"M58 8 L66 8 L64 96 L60 110 L56 96 Z M48 96 H76 V104 H48 Z","Scout Rifle":"M6 34 H84 L100 30 H118 V40 H100 L90 44 H22 L16 54 H8 Z","Launcher":"M10 30 H70 L84 24 H104 V44 H86 L74 50 H24 Z" };
function WeaponSVG({ type, el }) {
  const c=ELEMENTS[el].color; const d=WEAPON_PATHS[type]||WEAPON_PATHS["Tactical Rifle"];
  return (
    <svg viewBox="0 0 128 120" className="h-24 w-full px-3" style={{ filter:`drop-shadow(0 0 10px ${c}88)` }}>
      <g transform="translate(0,30)"><path d={d} fill={`${c}33`} stroke={c} strokeWidth="2" strokeLinejoin="round"/></g>
    </svg>
  );
}

/* ---------- Reusable image frame with upload ---------- */
function RenderFrame({ kind, id, el, fallback, t, lang, aspect="portrait" }) {
  const { getRender, setRender } = useStore();
  const img = getRender(kind, id);
  const [busy,setBusy] = useState(false);
  const e = ELEMENTS[el];
  const onFile = async (file)=>{
    if(!file) return;
    setBusy(true);
    try{ const url=await fileToDataURL(file, 760, 0.82); await setRender(kind,id,url); }catch(e){}
    setBusy(false);
  };
  const inputId = `up-${kind}-${id}`;
  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl"
      style={{ border:`1px solid ${e.color}33`, background:`radial-gradient(70% 80% at 50% 30%, ${e.color}1a, rgba(6,9,15,.85))`, minHeight: aspect==="portrait"?250:128 }}>
      {img
        ? <img src={img} alt="" className="h-full w-full object-cover" style={{ objectPosition:"top center" }} />
        : <div className="grid h-full w-full place-items-center">{fallback}</div>}
      {/* element tag */}
      <div className="absolute left-2 top-2 grid place-items-center rounded-lg" style={{ width:28, height:28, background:`${e.color}22`, border:`1px solid ${e.color}66` }}>
        {React.createElement(e.icon,{ size:15, style:{ color:e.color } })}
      </div>
      {/* controls */}
      <div className="absolute inset-x-2 bottom-2 flex items-center justify-end gap-1.5">
        <input id={inputId} type="file" accept="image/*" className="hidden" onChange={ev=>onFile(ev.target.files?.[0])}/>
        <label htmlFor={inputId}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold backdrop-blur transition-all active:scale-95"
          style={{ color:"#0a0e16", background: e.color }}>
          {busy ? <Loader2 size={13} className="animate-spin"/> : (img ? <ImagePlus size={13}/> : <Upload size={13}/>)}
          {img ? t.replaceImg : t.uploadImg}
        </label>
        {img && (
          <button onClick={()=>setRender(kind,id,null)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold backdrop-blur transition-all active:scale-95"
            style={{ color:"#ff9c9c", background:"rgba(0,0,0,.55)", border:"1px solid rgba(255,90,90,.4)" }}>
            <Trash2 size={13}/>
          </button>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   Atoms
   ============================================================ */
function ElBadge({ el, lang, size=13 }) { const e=ELEMENTS[el]; const Icon=e.icon;
  return <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ color:e.color, background:`${e.color}1a`, border:`1px solid ${e.color}44` }}><Icon size={size}/> {e[lang]}</span>; }
function TierChip({ t, size=30 }) { const k=TIER[t]||TIER.B;
  return <span className="grid place-items-center rounded-md font-black" style={{ width:size, height:size, fontSize:size*0.45, color:k.c, background:k.bg, border:`1px solid ${k.b}`, boxShadow:`0 0 14px ${k.b}` }}>{t}</span>; }
function CopyBtn({ text, lang }) { const [done,setDone]=useState(false);
  const onCopy=useCallback(()=>{ const fb=()=>{ const ta=document.createElement("textarea"); ta.value=text; ta.style.position="fixed"; ta.style.opacity="0"; document.body.appendChild(ta); ta.select(); try{document.execCommand("copy");}catch(e){} document.body.removeChild(ta); };
    if(navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(fb); else fb(); setDone(true); setTimeout(()=>setDone(false),1600); },[text]);
  return <button onClick={onCopy} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all active:scale-95" style={ done?{color:"#7CFF6B",background:"rgba(124,255,107,.12)",border:"1px solid rgba(124,255,107,.5)"}:{color:"#36e0ff",background:"rgba(54,224,255,.08)",border:"1px solid rgba(54,224,255,.35)"}}>{done?<Check size={14}/>:<Copy size={14}/>}{done?T[lang].copied:T[lang].copy}</button>; }

function ModuleCard({ name, accent }) { const m=moduleInfo(name); const sock=SOCKETS[m.s]||SOCKETS.Colorless;
  return (
    <div className="relative flex flex-col rounded-lg p-2 pt-3" style={{ background:"linear-gradient(160deg, rgba(22,28,40,.96), rgba(12,16,24,.96))", border:`1px solid ${accent}2e`, minHeight:108 }}>
      <div className="absolute -top-2 left-2 flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-black" style={{ background:"#0a0e16", border:`1px solid ${sock.color}66`, color:sock.color }}><span style={{ fontSize:11 }}>{sock.sym}</span>{m.c}</div>
      <div className="absolute -top-2 right-2 grid place-items-center rounded" style={{ width:16, height:16, background:"#0a0e16", border:`1px solid ${sock.color}88` }}><span style={{ color:sock.color, fontSize:9 }}>{sock.sym}</span></div>
      <div className="mx-auto mt-1 grid place-items-center rounded-md" style={{ width:38, height:38, background:`linear-gradient(135deg, ${sock.color}22, transparent)`, border:`1px solid ${sock.color}44` }}><Hexagon size={20} style={{ color:sock.color }}/></div>
      <div className="mt-1.5 text-center text-[11px] font-bold leading-tight text-white">{name}</div>
      <div className="mt-auto pt-1 text-center text-[9.5px] font-semibold leading-tight" style={{ color:accent }}>{m.ef}</div>
      <div className="mt-0.5 text-center text-[8.5px] font-semibold uppercase tracking-wide text-slate-500">{m.cat}</div>
    </div>
  );
}
function Row({ label, value, accent }) {
  return <div className="flex items-center justify-between gap-3 rounded-lg px-3 py-2" style={{ background:"rgba(255,255,255,.03)" }}><span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</span><span className="text-end text-[12px] font-bold" style={{ color:accent||"#e6edf6" }}>{value}</span></div>;
}

/* ============================================================
   Root
   ============================================================ */
export default function DescendantDashboard() {
  return <StoreProvider><Shell/></StoreProvider>;
}

function Shell() {
  const [lang,setLang]=useState("en");
  const [tab,setTab]=useState("home");
  const [syncing,setSyncing]=useState(false);
  const [stamp,setStamp]=useState(T.en.justNow);
  const [syncTick,setSyncTick]=useState(0);
  const t=T[lang]; const rtl=lang==="ar";
  const runSync=useCallback(()=>{ if(syncing) return; setSyncing(true); setTimeout(()=>{ setSyncing(false); setStamp(T[lang].justNow); setSyncTick(x=>x+1); },1700); },[syncing,lang]);
  return (
    <div dir={rtl?"rtl":"ltr"} className="min-h-screen w-full text-slate-200"
      style={{ fontFamily: rtl?"'Segoe UI', Tahoma, system-ui, sans-serif":"'Inter', system-ui, sans-serif",
        background:"radial-gradient(1200px 600px at 80% -10%, rgba(54,224,255,.10), transparent 55%),radial-gradient(900px 500px at 10% 110%, rgba(255,122,61,.10), transparent 55%),#070a10" }}>
      <style>{`
        @keyframes pulseGlow{0%,100%{opacity:.5}50%{opacity:1}}
        @keyframes spin360{to{transform:rotate(360deg)}}
        @keyframes scanline{0%{transform:translateY(-100%)}100%{transform:translateY(420%)}}
        .grid-scan::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent,rgba(54,224,255,.05),transparent);height:28%;animation:scanline 5s linear infinite;pointer-events:none}
        .hovlift{transition:transform .25s ease,border-color .25s ease}.hovlift:hover{transform:translateY(-2px)}
        .animate-spin{animation:spin360 .9s linear infinite}
        ::-webkit-scrollbar{width:9px;height:9px}::-webkit-scrollbar-thumb{background:rgba(54,224,255,.25);border-radius:9px}::-webkit-scrollbar-track{background:transparent}
      `}</style>
      <div className="mx-auto flex max-w-[1560px] flex-col lg:flex-row">
        <Sidebar tab={tab} setTab={setTab} lang={lang} t={t}/>
        <div className="min-w-0 flex-1">
          <TopBar lang={lang} setLang={setLang} syncing={syncing} runSync={runSync} stamp={stamp} t={t}/>
          <main className="px-4 pb-16 pt-4 sm:px-6 lg:px-8">
            {tab==="home" && <HomeGuide lang={lang} t={t}/>}
            {tab==="meta" && <MetaTier lang={lang} t={t} syncTick={syncTick} syncing={syncing}/>}
            {tab==="desc" && <DescBuilds lang={lang} t={t}/>}
            {tab==="weap" && <WeapBuilds lang={lang} t={t}/>}
            {tab==="end"  && <EndGame lang={lang} t={t}/>}
            {tab==="boss" && <BossAnalyzer lang={lang} t={t}/>}
            {tab==="builds" && <Community lang={lang} t={t}/>}
          </main>
        </div>
      </div>
    </div>
  );
}

function Sidebar({ tab, setTab, lang, t }) {
  const items=[ {id:"home",icon:Home,label:t.nav.home},{id:"meta",icon:Layers,label:t.nav.meta},{id:"desc",icon:Users,label:t.nav.desc},{id:"weap",icon:Crosshair,label:t.nav.weap},{id:"end",icon:Cpu,label:t.nav.end},{id:"boss",icon:Skull,label:t.nav.boss},{id:"builds",icon:FolderHeart,label:t.nav.builds} ];
  return (
    <aside className="shrink-0 border-b border-cyan-500/10 lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-e" style={{ background:"linear-gradient(180deg, rgba(10,14,22,.9), rgba(7,10,16,.6))" }}>
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="grid place-items-center rounded-xl" style={{ width:42, height:42, background:"linear-gradient(135deg,#36e0ff,#ff7a3d)", boxShadow:"0 0 22px rgba(54,224,255,.45)" }}><Hexagon size={22} className="text-slate-900" strokeWidth={2.4}/></div>
        <div className="leading-tight"><div className="text-[15px] font-black tracking-wide text-white">{T[lang].title}</div><div className="text-[11px] font-semibold uppercase tracking-[.2em] text-cyan-400/80">{T[lang].subtitle}</div></div>
      </div>
      <nav className="flex gap-1.5 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible">
        {items.map(it=>{ const Icon=it.icon; const on=tab===it.id; return (
          <button key={it.id} onClick={()=>setTab(it.id)} className="group flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all" style={ on?{color:"#0a0e16",background:"linear-gradient(100deg,#36e0ff,#5fe9ff)",boxShadow:"0 0 20px rgba(54,224,255,.4)"}:{color:"#9fb0c8"}}>
            <Icon size={18} style={{ color:on?"#0a0e16":"#36e0ff" }}/><span className="whitespace-nowrap">{it.label}</span>{on && <ChevronRight size={15} className="ms-auto hidden lg:block"/>}
          </button>
        );})}
      </nav>
    </aside>
  );
}

function TopBar({ lang, setLang, syncing, runSync, stamp, t }) {
  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-b border-cyan-500/10 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8" style={{ background:"rgba(7,10,16,.72)" }}>
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-slate-500"><Activity size={14} className="text-cyan-400"/><span>{t.updated}: <span className="text-cyan-300">{stamp}</span></span></div>
      <div className="ms-auto flex items-center gap-2.5">
        <button onClick={runSync} disabled={syncing} className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all active:scale-95 disabled:opacity-80" style={{ color:"#0a0e16", background:"linear-gradient(100deg,#ff7a3d,#ffb072)", boxShadow:"0 0 22px rgba(255,122,61,.4)" }}><RefreshCw size={16} className={syncing?"animate-spin":""}/>{syncing?t.syncing:t.sync}</button>
        <button onClick={()=>setLang(lang==="en"?"ar":"en")} className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-bold text-cyan-300 transition-all active:scale-95" style={{ background:"rgba(54,224,255,.08)", border:"1px solid rgba(54,224,255,.35)" }}><Globe size={16}/> {t.lang}</button>
      </div>
    </header>
  );
}

function SectionHead({ title, lead, icon:Icon }) {
  return <div className="mb-6"><div className="flex items-center gap-2.5">{Icon && <Icon size={22} className="text-cyan-400"/>}<h2 className="text-2xl font-black tracking-tight text-white">{title}</h2></div>{lead && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-400">{lead}</p>}</div>;
}

function HomeGuide({ lang, t }) {
  return (
    <div>
      <div className="relative mb-8 overflow-hidden rounded-2xl border border-cyan-500/20 p-7 grid-scan" style={{ background:"linear-gradient(120deg, rgba(54,224,255,.10), rgba(255,122,61,.06) 60%, transparent)" }}>
        <div className="relative z-10"><div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-cyan-300" style={{ background:"rgba(54,224,255,.1)", border:"1px solid rgba(54,224,255,.3)" }}><Star size={12}/> {t.subtitle}</div>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">{t.guideTitle}</h1><p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">{t.guideLead}</p></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{GUIDE[lang].map((c,i)=>{ const Icon=c.icon; return (
        <div key={i} className="hovlift rounded-2xl border border-cyan-500/12 p-5 hover:border-cyan-400/40" style={{ background:"linear-gradient(160deg, rgba(15,20,30,.8), rgba(10,14,22,.6))" }}>
          <div className="mb-3 grid place-items-center rounded-xl" style={{ width:40, height:40, background:"rgba(54,224,255,.1)", border:"1px solid rgba(54,224,255,.3)" }}><Icon size={20} className="text-cyan-300"/></div>
          <h3 className="text-base font-bold text-white">{c.h}</h3><p className="mt-1.5 text-sm leading-relaxed text-slate-400">{c.p}</p>
        </div>
      );})}</div>
    </div>
  );
}

function MetaTier({ lang, t, syncTick, syncing }) {
  const [view,setView]=useState("desc"); const list=view==="desc"?DESCENDANTS:WEAPONS;
  return (
    <div>
      <SectionHead icon={Layers} title={t.nav.meta} lead={lang==="ar"?"تتحدث الترتيبات فوراً عند المزامنة الحية.":"Rankings respond instantly to a live sync."}/>
      <div className="mb-6 inline-flex rounded-xl p-1" style={{ background:"rgba(15,20,30,.8)", border:"1px solid rgba(54,224,255,.18)" }}>
        {[["desc",t.tierDesc],["weap",t.tierWeap]].map(([k,lab])=>(<button key={k} onClick={()=>setView(k)} className="rounded-lg px-5 py-2 text-sm font-bold transition-all" style={ view===k?{color:"#0a0e16",background:"linear-gradient(100deg,#36e0ff,#5fe9ff)"}:{color:"#9fb0c8"}}>{lab}</button>))}
      </div>
      <div className="space-y-4">{["S","A","B"].map(tier=>{ const k=TIER[tier]; const rows=list.filter(x=>x.tier===tier); return (
        <div key={tier} className="flex gap-4 rounded-2xl p-4" style={{ background:k.bg, border:`1px solid ${k.b}` }}>
          <div className="grid shrink-0 place-items-center rounded-xl text-2xl font-black" style={{ width:64, color:k.c, background:"rgba(0,0,0,.25)", border:`1px solid ${k.b}`, boxShadow:`0 0 18px ${k.b}` }}>{tier}</div>
          <div key={syncTick} className={`flex flex-wrap gap-2.5 transition-opacity duration-500 ${syncing?"opacity-40":"opacity-100"}`}>{rows.map(x=>{ const e=ELEMENTS[x.el]; const Icon=e.icon; return (
            <div key={x.id} className="flex items-center gap-2 rounded-xl px-3 py-2 transition-all hover:scale-[1.03]" style={{ background:"rgba(8,11,18,.7)", border:`1px solid ${e.color}33` }}>
              <span className="grid place-items-center rounded-lg" style={{ width:30, height:30, background:`${e.color}1a` }}><Icon size={16} style={{ color:e.color }}/></span><span className="whitespace-nowrap text-sm font-bold text-white">{x[lang]}</span>
            </div>);})}</div>
        </div>);})}</div>
    </div>
  );
}

/* ---------- Descendant builds ---------- */
function DescBuilds({ lang, t }) {
  return (
    <div>
      <SectionHead icon={Users} title={t.nav.desc} lead={lang==="ar"?"ارفع صورة كل وريث، واطّلع على لوحة الوحدات والمفاعل والمكوّنات.":"Upload each descendant's portrait, with module board, reactor and components."}/>
      <div className="space-y-6">{DESCENDANTS.map(d=> <DescCard key={d.id} d={d} lang={lang} t={t}/>)}</div>
    </div>
  );
}
function DescCard({ d, lang, t }) {
  const e=ELEMENTS[d.el]; const reactor=reactorFor(d); const externals=externalsFor(d);
  const copyText=`[The First Descendant] Character: ${d.en} | Element: ${e.en} | Tier: ${d.tier} | Modules: [${d.mods.join(", ")}] | Reactor: ${reactor.name} | Set: ${externals[0].set} | Priority: ${d.stats.join(", ")}`;
  return (
    <article className="hovlift overflow-hidden rounded-2xl border" style={{ borderColor:`${e.color}33`, background:"linear-gradient(165deg, rgba(15,20,30,.9), rgba(9,12,20,.85))", boxShadow:`inset 0 0 40px ${e.color}0d` }}>
      <div className="flex flex-col gap-4 p-5 md:flex-row">
        <div className="w-full shrink-0 md:w-44"><RenderFrame kind="desc" id={d.id} el={d.el} t={t} lang={lang} fallback={<CharacterSVG el={d.el}/>}/></div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <TierChip t={d.tier}/>
            <div><h3 className="text-xl font-black leading-tight text-white">{d[lang]}</h3><div className="mt-1 flex items-center gap-2"><ElBadge el={d.el} lang={lang}/><span className="text-[11px] font-bold text-slate-500">Lv.{d.lvl}</span></div></div>
            <div className="ms-auto flex items-center gap-3"><div className="text-end"><div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{t.capacity}</div><div className="text-sm font-black text-cyan-300">{d.cap}</div></div><CopyBtn text={copyText} lang={lang}/></div>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-300">{lang==="ar"?d.skillAr:d.skillEn}</p>
          <div className="mt-3 flex flex-wrap gap-1.5"><span className="rounded-md px-2 py-0.5 text-[11px] font-bold" style={{ color:e.color, background:`${e.color}14` }}>{lang==="ar"?d.roleAr:d.roleEn}</span>{d.stats.map(s=>(<span key={s} className="rounded-md px-2 py-0.5 text-[11px] font-semibold text-cyan-200" style={{ background:"rgba(54,224,255,.08)", border:"1px solid rgba(54,224,255,.25)" }}>{s}</span>))}</div>
          <div className="mt-4 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500"><Boxes size={13} className="text-cyan-400"/> {t.modules}</div>
          <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">{d.mods.map(m=> <ModuleCard key={m} name={m} accent={e.color}/>)}</div>
        </div>
      </div>
      <div className="border-t px-5 py-5" style={{ borderColor:`${e.color}22`, background:"rgba(6,9,15,.45)" }}>
        <div className="flex items-center gap-2 text-[12px] font-black uppercase tracking-wider" style={{ color:e.color }}><Cpu size={15}/> {t.reactorTitle}</div>
        <div className="mt-3 grid gap-4 lg:grid-cols-[1fr_1.4fr]">
          <div className="rounded-xl border p-4" style={{ borderColor:`${e.color}33`, background:"rgba(10,14,22,.7)" }}>
            <div className="flex items-center gap-2"><span className="grid place-items-center rounded-lg" style={{ width:34, height:34, background:`${e.color}1a`, border:`1px solid ${e.color}55` }}><Cpu size={17} style={{ color:e.color }}/></span><div><div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{t.reactor}</div><div className="text-sm font-black text-white">{reactor.name}</div></div></div>
            <div className="mt-3 space-y-2"><Row label={t.optCond} value={reactor.optWeapons}/><Row label={t.boostRatio} value={reactor.boost} accent={e.color}/><Row label={lang==="ar"?"تعزيز العنصر":"Element Boost"} value={lang==="ar"?reactor.boostAr:reactor.boostEn}/></div>
          </div>
          <div>
            <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">{t.externals} · {t.setBonus}: <span style={{ color:e.color }}>{externals[0].set}</span></div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{externals.map((x,i)=>{ const Icon=x.icon; return (
              <div key={i} className="rounded-xl border p-3" style={{ borderColor:`${e.color}26`, background:"rgba(10,14,22,.7)" }}>
                <div className="flex items-center gap-1.5"><span className="grid place-items-center rounded-md" style={{ width:26, height:26, background:`${e.color}16`, border:`1px solid ${e.color}40` }}><Icon size={14} style={{ color:e.color }}/></span><span className="text-[11px] font-bold text-white">{x.slot}</span></div>
                <div className="mt-2 space-y-1">{x.sub.map(s=>(<div key={s} className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-slate-300" style={{ background:"rgba(255,255,255,.04)" }}>{s}</div>))}</div>
              </div>);})}</div>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ---------- Weapon builds ---------- */
function WeapBuilds({ lang, t }) {
  return (
    <div>
      <SectionHead icon={Crosshair} title={t.nav.weap} lead={lang==="ar"?"ارفع صورة كل سلاح مع لوحة الوحدات وDPS ونوع الذخيرة.":"Upload each weapon's image with module board, DPS and round type."}/>
      <div className="space-y-6">{WEAPONS.map(w=> <WeapCard key={w.id} w={w} lang={lang} t={t}/>)}</div>
    </div>
  );
}
function WeapCard({ w, lang, t }) {
  const e=ELEMENTS[w.el];
  const copyText=`[The First Descendant] Weapon: ${w.en} (${w.type}) | Element: ${e.en} | Tier: ${w.tier} | Round: ${w.round} | Modules: [${w.mods.join(", ")}] | Priority: ${w.stats.join(", ")}`;
  return (
    <article className="hovlift overflow-hidden rounded-2xl border" style={{ borderColor:`${e.color}33`, background:"linear-gradient(135deg, rgba(15,20,30,.92), rgba(9,12,20,.9))", boxShadow:`inset 0 0 40px ${e.color}0d` }}>
      <div className="grid gap-4 p-5 lg:grid-cols-[260px_1fr_180px]">
        <div className="rounded-xl border p-3" style={{ borderColor:`${e.color}33`, background:"rgba(6,9,15,.7)" }}>
          <div className="flex items-start gap-2"><TierChip t={w.tier} size={26}/><div className="min-w-0"><h3 className="text-base font-black leading-tight text-white">{w[lang]}</h3><div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{w.type} · Ultimate</div></div></div>
          <div className="mt-2 h-32"><RenderFrame kind="weap" id={w.id} el={w.el} t={t} lang={lang} aspect="land" fallback={<WeaponSVG type={w.type} el={w.el}/>}/></div>
          <div className="mt-2 rounded-lg p-2" style={{ background:"rgba(255,122,61,.08)", border:"1px solid rgba(255,122,61,.25)" }}><div className="text-[9px] font-bold uppercase tracking-wider text-slate-500">{t.baseDps}</div><div className="text-lg font-black" style={{ color:"#ff9c66" }}>{w.dps}</div></div>
          <div className="mt-2 flex items-center justify-between gap-2"><ElBadge el={w.el} lang={lang} size={12}/><span className="rounded px-2 py-0.5 text-[10px] font-bold text-cyan-200" style={{ background:"rgba(54,224,255,.1)", border:"1px solid rgba(54,224,255,.3)" }}>{w.round}</span></div>
        </div>
        <div className="min-w-0">
          <p className="text-[13px] leading-relaxed text-slate-300">{lang==="ar"?w.abAr:w.abEn}</p>
          <div className="mt-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500"><Boxes size={13} className="text-cyan-400"/> {t.modules}</div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{w.mods.map(m=> <ModuleCard key={m} name={m} accent={e.color}/>)}</div>
        </div>
        <div className="rounded-xl border p-4" style={{ borderColor:`${e.color}33`, background:"rgba(6,9,15,.7)" }}>
          <Row label={t.capacity} value={w.cap} accent="#36e0ff"/><div className="mt-2"><Row label={t.maxUp} value="+30" accent="#7CFF6B"/></div><div className="mt-2"><Row label={t.roundType} value={w.round}/></div><div className="mt-2"><Row label={t.proficiency} value="Lv.40"/></div>
          <div className="mt-3 flex flex-wrap gap-1.5">{w.stats.map(s=>(<span key={s} className="rounded-md px-2 py-0.5 text-[10px] font-semibold text-cyan-200" style={{ background:"rgba(54,224,255,.08)", border:"1px solid rgba(54,224,255,.25)" }}>{s}</span>))}</div>
          <div className="mt-3 flex justify-end"><CopyBtn text={copyText} lang={lang}/></div>
        </div>
      </div>
    </article>
  );
}

/* ============================================================
   End-game: upload-based Inversion + Arche
   ============================================================ */
function EndGame({ lang, t }) {
  return (
    <div>
      <SectionHead icon={Cpu} title={t.endTitle} lead={t.endLead}/>
      {!HAS_STORAGE && <div className="mb-4 flex items-center gap-2 rounded-xl px-4 py-2.5 text-[12px] font-semibold text-amber-300" style={{ background:"rgba(255,180,60,.08)", border:"1px solid rgba(255,180,60,.3)" }}><Info size={15}/> {t.localOnly}</div>}
      <div className="grid gap-6 lg:grid-cols-2">
        <UploadSetup kind="inversion" lang={lang} t={t} title={t.inversion} accent="#c66bff"/>
        <UploadSetup kind="arche" lang={lang} t={t} title={t.arche} accent="#36e0ff"/>
      </div>
    </div>
  );
}
function UploadSetup({ kind, lang, t, title, accent }) {
  const { endgame, setEndgame, addBuild } = useStore();
  const cur = endgame?.[kind] || null;
  const [busy,setBusy]=useState(false);
  const [note,setNote]=useState(cur?.note||"");
  const [pub,setPub]=useState("idle");
  useEffect(()=>{ setNote(cur?.note||""); },[cur?.img]); // eslint-disable-line
  const onFile=async(file)=>{ if(!file) return; setBusy(true); try{ const url=await fileToDataURL(file, 1000, 0.85); await setEndgame(kind,{ img:url, note }); }catch(e){} setBusy(false); };
  const saveNote=async()=>{ if(cur?.img){ await setEndgame(kind,{ img:cur.img, note }); } };
  const remove=async()=>{ await setEndgame(kind,null); setNote(""); };
  const publish=async()=>{ if(!cur?.img) return; setPub("busy"); await addBuild({ category:kind, title: (note||title).slice(0,60), author:"Me", element:null, tier:null, notes:note, modules:[], img:cur.img }); setPub("done"); setTimeout(()=>setPub("idle"),1800); };
  const inputId=`endup-${kind}`;
  return (
    <div className="rounded-2xl border p-5" style={{ borderColor:`${accent}33`, background:"linear-gradient(160deg, rgba(18,16,30,.7), rgba(10,10,18,.85))" }}>
      <div className="flex items-center gap-2"><span className="grid place-items-center rounded-lg" style={{ width:32, height:32, background:`${accent}1a`, border:`1px solid ${accent}55` }}><CircleDot size={16} style={{ color:accent }}/></span><h3 className="text-base font-black text-white">{title}</h3></div>

      <div className="relative mt-4 overflow-hidden rounded-xl" style={{ border:`1px dashed ${accent}55`, background:"rgba(6,9,15,.7)", minHeight:200 }}>
        {cur?.img
          ? <img src={cur.img} alt="" className="w-full object-contain" style={{ maxHeight:360 }}/>
          : <label htmlFor={inputId} className="grid h-[200px] w-full cursor-pointer place-items-center text-center">
              <div>{busy?<Loader2 size={26} className="mx-auto animate-spin" style={{ color:accent }}/>:<Upload size={26} className="mx-auto" style={{ color:accent }}/>}
                <div className="mt-2 text-sm font-bold text-white">{t.uploadImg}</div>
                <div className="mt-1 text-[11px] text-slate-500">{t.dragHint}</div></div>
            </label>}
      </div>
      <input id={inputId} type="file" accept="image/*" className="hidden" onChange={ev=>onFile(ev.target.files?.[0])}/>

      <textarea value={note} onChange={ev=>setNote(ev.target.value)} placeholder={t.notes} rows={2}
        className="mt-3 w-full rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-cyan-400" style={{ background:"rgba(10,14,22,.9)", border:"1px solid rgba(120,130,150,.2)" }}/>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label htmlFor={inputId} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold" style={{ color:"#0a0e16", background:accent }}>{cur?.img?<ImagePlus size={14}/>:<Upload size={14}/>}{cur?.img?t.replaceImg:t.uploadImg}</label>
        {cur?.img && <button onClick={saveNote} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-cyan-300" style={{ background:"rgba(54,224,255,.08)", border:"1px solid rgba(54,224,255,.35)" }}><Save size={14}/> {t.save}</button>}
        {cur?.img && <button onClick={publish} disabled={pub==="busy"} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold" style={ pub==="done"?{color:"#7CFF6B",background:"rgba(124,255,107,.12)",border:"1px solid rgba(124,255,107,.5)"}:{color:"#ffb072",background:"rgba(255,122,61,.1)",border:"1px solid rgba(255,122,61,.4)"}}>{pub==="busy"?<Loader2 size={14} className="animate-spin"/>:pub==="done"?<Check size={14}/>:<Send size={14}/>}{pub==="done"?t.published:t.publish}</button>}
        {cur?.img && <button onClick={remove} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-rose-300" style={{ background:"rgba(255,90,90,.08)", border:"1px solid rgba(255,90,90,.35)" }}><Trash2 size={14}/> {t.removeImg}</button>}
      </div>
    </div>
  );
}

/* ============================================================
   Community Builds page
   ============================================================ */
const CATS = [
  { key:"desc",  enLabel:"Descendant", tk:"catDesc",  icon:Users },
  { key:"weap",  enLabel:"Weapon",     tk:"catWeap",  icon:Crosshair },
  { key:"inversion", enLabel:"Inversion", tk:"catInv", icon:CircleDot },
  { key:"arche", enLabel:"Arche Tuning", tk:"catArche", icon:Cpu },
];
function catLabel(key, t){ const c=CATS.find(x=>x.key===key); return c?t[c.tk]:key; }

function Community({ lang, t }) {
  const { builds, loadingBuilds, addBuild, deleteBuild, refreshBuilds } = useStore();
  const [showForm,setShowForm]=useState(false);
  const [fCat,setFCat]=useState("all");
  const [fEl,setFEl]=useState("all");
  const [q,setQ]=useState("");

  const filtered = useMemo(()=> builds.filter(b=>{
    if(fCat!=="all" && b.category!==fCat) return false;
    if(fEl!=="all" && b.element!==fEl) return false;
    if(q.trim()){ const s=(b.title+" "+(b.author||"")+" "+(b.notes||"")).toLowerCase(); if(!s.includes(q.toLowerCase().trim())) return false; }
    return true;
  }), [builds,fCat,fEl,q]);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div><div className="flex items-center gap-2.5"><FolderHeart size={22} className="text-cyan-400"/><h2 className="text-2xl font-black tracking-tight text-white">{t.communityTitle}</h2></div><p className="mt-1.5 max-w-2xl text-sm text-slate-400">{t.communityLead}</p></div>
        <button onClick={()=>setShowForm(s=>!s)} className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold" style={{ color:"#0a0e16", background:"linear-gradient(100deg,#36e0ff,#5fe9ff)", boxShadow:"0 0 18px rgba(54,224,255,.35)" }}>{showForm?<X size={16}/>:<ImagePlus size={16}/>}{showForm?t.none:t.submit}</button>
      </div>

      {!HAS_STORAGE && <div className="mb-4 flex items-center gap-2 rounded-xl px-4 py-2.5 text-[12px] font-semibold text-amber-300" style={{ background:"rgba(255,180,60,.08)", border:"1px solid rgba(255,180,60,.3)" }}><Info size={15}/> {t.localOnly}</div>}

      {showForm && <SubmitForm lang={lang} t={t} onDone={()=>setShowForm(false)} addBuild={addBuild}/>}

      {/* filters */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500"><Filter size={13}/></div>
        {[["all",t.filterAll],...CATS.map(c=>[c.key,t[c.tk]])].map(([k,lab])=>(<button key={k} onClick={()=>setFCat(k)} className="rounded-lg px-3 py-1.5 text-xs font-bold transition-all" style={ fCat===k?{color:"#0a0e16",background:"#36e0ff"}:{color:"#9fb0c8",background:"rgba(15,20,30,.7)",border:"1px solid rgba(120,130,150,.18)"}}>{lab}</button>))}
        <span className="mx-1 h-5 w-px bg-white/10"/>
        {[["all",t.filterAll],...Object.keys(ELEMENTS).map(k=>[k,ELEMENTS[k][lang]])].map(([k,lab])=>(<button key={k} onClick={()=>setFEl(k)} className="rounded-lg px-3 py-1.5 text-xs font-bold transition-all" style={ fEl===k?{color:"#0a0e16",background:"#7CFF6B"}:{color:"#9fb0c8",background:"rgba(15,20,30,.7)",border:"1px solid rgba(120,130,150,.18)"}}>{lab}</button>))}
        <div className="relative ms-auto"><input value={q} onChange={ev=>setQ(ev.target.value)} placeholder={t.search} className="w-44 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-cyan-400 sm:w-56" style={{ background:"rgba(10,14,22,.9)", border:"1px solid rgba(120,130,150,.2)" }}/></div>
      </div>

      {loadingBuilds ? (
        <div className="grid place-items-center rounded-2xl border border-cyan-500/15 py-16 text-slate-500"><Loader2 size={28} className="mb-2 animate-spin text-cyan-400"/><span className="text-sm">{t.loading}</span></div>
      ) : filtered.length===0 ? (
        <div className="grid place-items-center rounded-2xl border border-dashed border-cyan-500/20 py-16 text-center text-slate-500"><FolderHeart size={34} className="mb-3 text-slate-700"/><p className="text-sm">{t.noBuilds}</p></div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{filtered.map(b=> <BuildCard key={b._key} b={b} lang={lang} t={t} onDelete={()=>deleteBuild(b._key)}/>)}</div>
      )}
    </div>
  );
}

function SubmitForm({ lang, t, onDone, addBuild }) {
  const [cat,setCat]=useState("desc");
  const [title,setTitle]=useState("");
  const [author,setAuthor]=useState("");
  const [el,setEl]=useState("");
  const [tier,setTier]=useState("");
  const [notes,setNotes]=useState("");
  const [mods,setMods]=useState("");
  const [img,setImg]=useState(null);
  const [busy,setBusy]=useState(false);
  const [state,setState]=useState("idle");
  const onFile=async(file)=>{ if(!file) return; setBusy(true); try{ setImg(await fileToDataURL(file, 900, 0.82)); }catch(e){} setBusy(false); };
  const submit=async()=>{
    if(!title.trim() || !img){ setState("err"); setTimeout(()=>setState("idle"),2000); return; }
    setState("busy");
    await addBuild({ category:cat, title:title.trim().slice(0,80), author:author.trim().slice(0,40)||"Anonymous", element:el||null, tier:tier||null, notes:notes.trim().slice(0,400), modules:mods.split(",").map(m=>m.trim()).filter(Boolean).slice(0,12), img });
    setState("done"); setTimeout(()=>{ onDone(); },700);
  };
  const field="w-full rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-cyan-400";
  const fieldBg={ background:"rgba(10,14,22,.9)", border:"1px solid rgba(120,130,150,.2)" };
  return (
    <div className="mb-6 rounded-2xl border border-cyan-500/25 p-5" style={{ background:"linear-gradient(160deg, rgba(14,20,30,.85), rgba(9,12,20,.9))" }}>
      <div className="grid gap-4 md:grid-cols-[200px_1fr]">
        <div>
          <label htmlFor="bform-img" className="relative grid h-44 cursor-pointer place-items-center overflow-hidden rounded-xl text-center" style={{ border:"1px dashed rgba(54,224,255,.4)", background:"rgba(6,9,15,.7)" }}>
            {img ? <img src={img} alt="" className="h-full w-full object-cover"/> : <div>{busy?<Loader2 size={24} className="mx-auto animate-spin text-cyan-400"/>:<ImagePlus size={24} className="mx-auto text-cyan-400"/>}<div className="mt-2 text-xs font-bold text-white">{t.uploadImg}</div><div className="mt-1 px-3 text-[10px] text-slate-500">{t.dragHint}</div></div>}
          </label>
          <input id="bform-img" type="file" accept="image/*" className="hidden" onChange={ev=>onFile(ev.target.files?.[0])}/>
        </div>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">{CATS.map(c=>{ const Icon=c.icon; const on=cat===c.key; return (<button key={c.key} onClick={()=>setCat(c.key)} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all" style={ on?{color:"#0a0e16",background:"#36e0ff"}:{color:"#9fb0c8",background:"rgba(15,20,30,.7)",border:"1px solid rgba(120,130,150,.18)"}}><Icon size={13}/> {t[c.tk]}</button>);})}</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={title} onChange={ev=>setTitle(ev.target.value)} placeholder={t.buildTitle} className={field} style={fieldBg}/>
            <input value={author} onChange={ev=>setAuthor(ev.target.value)} placeholder={t.author} className={field} style={fieldBg}/>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <select value={el} onChange={ev=>setEl(ev.target.value)} className={field} style={fieldBg}><option value="">{t.element}: {t.none}</option>{Object.keys(ELEMENTS).map(k=>(<option key={k} value={k}>{ELEMENTS[k][lang]}</option>))}</select>
            <select value={tier} onChange={ev=>setTier(ev.target.value)} className={field} style={fieldBg}><option value="">{t.tier}: {t.none}</option>{["S","A","B"].map(k=>(<option key={k} value={k}>{k}</option>))}</select>
          </div>
          <input value={mods} onChange={ev=>setMods(ev.target.value)} placeholder={t.modulesText} className={field} style={fieldBg}/>
          <textarea value={notes} onChange={ev=>setNotes(ev.target.value)} placeholder={t.notes} rows={2} className={field} style={fieldBg}/>
          <div className="flex items-center gap-2">
            <button onClick={submit} disabled={state==="busy"} className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold" style={ state==="done"?{color:"#7CFF6B",background:"rgba(124,255,107,.12)",border:"1px solid rgba(124,255,107,.5)"}:{color:"#0a0e16",background:"linear-gradient(100deg,#36e0ff,#7CFF6B)"}}>{state==="busy"?<Loader2 size={15} className="animate-spin"/>:state==="done"?<Check size={15}/>:<Send size={15}/>}{state==="done"?t.published:t.submit}</button>
            {state==="err" && <span className="text-[12px] font-semibold text-rose-300">{t.required}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

function BuildCard({ b, lang, t, onDelete }) {
  const e = b.element ? ELEMENTS[b.element] : null;
  const [confirm,setConfirm]=useState(false);
  return (
    <article className="hovlift overflow-hidden rounded-2xl border border-cyan-500/15" style={{ background:"linear-gradient(165deg, rgba(15,20,30,.9), rgba(9,12,20,.85))" }}>
      <div className="relative">
        {b.img ? <img src={b.img} alt="" className="h-44 w-full object-cover"/> : <div className="grid h-44 w-full place-items-center text-slate-600"><ImagePlus size={28}/></div>}
        <div className="absolute left-2 top-2 flex items-center gap-1.5">
          <span className="rounded-md px-2 py-0.5 text-[10px] font-black backdrop-blur" style={{ color:"#0a0e16", background:"#36e0ff" }}>{catLabel(b.category,t)}</span>
          {b.tier && <TierChip t={b.tier} size={22}/>}
          {e && <span className="grid place-items-center rounded-md backdrop-blur" style={{ width:22, height:22, background:`${e.color}33` }}>{React.createElement(e.icon,{ size:13, style:{ color:e.color } })}</span>}
        </div>
      </div>
      <div className="p-4">
        <h3 className="text-sm font-black leading-tight text-white">{b.title}</h3>
        <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-500"><User size={11}/> {t.by} {b.author||"Anonymous"}</div>
        {b.notes && <p className="mt-2 line-clamp-3 text-[12px] leading-relaxed text-slate-400">{b.notes}</p>}
        {Array.isArray(b.modules) && b.modules.length>0 && <div className="mt-2 flex flex-wrap gap-1">{b.modules.slice(0,6).map((m,i)=>(<span key={i} className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-cyan-200" style={{ background:"rgba(54,224,255,.08)", border:"1px solid rgba(54,224,255,.2)" }}>{m}</span>))}</div>}
        <div className="mt-3 flex items-center justify-between">
          <CopyBtn text={`[TFD Build] ${b.title} | ${catLabel(b.category,t)} | by ${b.author||"Anonymous"}${b.modules?.length?` | Modules: ${b.modules.join(", ")}`:""}${b.notes?` | ${b.notes}`:""}`} lang={lang}/>
          {confirm
            ? <span className="flex items-center gap-1"><button onClick={onDelete} className="rounded-lg px-2 py-1 text-[11px] font-bold text-rose-200" style={{ background:"rgba(255,70,70,.18)", border:"1px solid rgba(255,90,90,.5)" }}>{t.delete}</button><button onClick={()=>setConfirm(false)} className="rounded-lg px-2 py-1 text-[11px] font-bold text-slate-400" style={{ background:"rgba(255,255,255,.05)" }}><X size={12}/></button></span>
            : <button onClick={()=>setConfirm(true)} title={t.delete} className="grid place-items-center rounded-lg p-1.5 text-slate-500 transition-colors hover:text-rose-300" style={{ background:"rgba(255,255,255,.04)" }}><Trash2 size={14}/></button>}
        </div>
      </div>
    </article>
  );
}

/* ============================================================
   Boss analyzer
   ============================================================ */
const TORMENTOR_PRESET = { hp:"45,000,000", shield:"0", def:"180,000", atk:"95,420", res:{ fire:"12,480,200", chill:"9,330,140", electric:"33,958,768", toxic:"333,594", nonattr:"7,210,500" } };
function BossAnalyzer({ lang, t }) {
  const [mode,setMode]=useState("abyss");
  const [form,setForm]=useState({ hp:"", shield:"", def:"", atk:"", res:{ fire:"", chill:"", electric:"", toxic:"", nonattr:"" } });
  const [result,setResult]=useState(null);
  const setRes=(k,v)=>setForm(f=>({ ...f, res:{ ...f.res, [k]:v } }));
  const loadTormentor=()=>{ setForm(TORMENTOR_PRESET); setResult(null); };
  const parse=s=>{ const n=Number(String(s).replace(/[, ]/g,"")); return isNaN(n)?Infinity:n; };
  const analyze=()=>{ const entries=Object.entries(form.res).map(([k,v])=>({k,v:parse(v)})).filter(x=>x.v!==Infinity); if(!entries.length){ setResult({empty:true}); return; } entries.sort((a,b)=>a.v-b.v); const weak=entries[0].k; const c=ELEMENT_COUNTERS[weak]; setResult({ weak, c, dps:DESCENDANTS.find(d=>d.id===c.dps), alt:DESCENDANTS.find(d=>d.id===c.alt), weapon:WEAPONS.find(w=>w.id===c.weapon), sorted:entries }); };
  const strategy=(lang,el,dps,weapon)=>{ const e=ELEMENTS[el]; if(lang==="ar") return [ `جهّز ${dps.ar} كمصدر ضرر رئيسي مع تركيز عنصر ${e.ar}.`, `احمل ${weapon.ar} وركّب وحدة ${ELEMENT_COUNTERS[el].mod} لاستغلال أضعف مقاومة.`, "ابدأ بكسر الدرع ثم ركّز على النقاط الضعيفة المضيئة.", `حافظ على تطبيق حالة ${e.ar} المستمرة لمضاعفة الضرر.`, "تجنّب الهجمات المنطقية بالتحرك الجانبي وأعد التموضع قبل الغضب." ]; return [ `Bring ${dps.en} as primary DPS with ${e.en} skill focus.`, `Equip ${weapon.en} and slot the ${ELEMENT_COUNTERS[el].mod} module to exploit the weakest resistance.`, "Break the shield first, then lock onto the highlighted weak points.", `Keep the ${e.en} status applied continuously to compound damage.`, "Strafe through AoE and reposition before the enrage phase." ]; };
  return (
    <div>
      <SectionHead icon={Skull} title={t.bossTitle} lead={t.bossLead}/>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{t.mode}:</span>
        {[["abyss",lang==="ar"?"الهاوية":"Abyss"],["challenge",lang==="ar"?"التحدي":"Challenge"]].map(([k,lab])=>(<button key={k} onClick={()=>setMode(k)} className="rounded-xl px-4 py-1.5 text-sm font-bold transition-all" style={ mode===k?{color:"#0a0e16",background:"linear-gradient(100deg,#ff7a3d,#ffb072)",boxShadow:"0 0 16px rgba(255,122,61,.4)"}:{color:"#9fb0c8",background:"rgba(15,20,30,.7)",border:"1px solid rgba(120,130,150,.18)"}}>{lab}</button>))}
        <button onClick={loadTormentor} className="ms-auto inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-sm font-bold text-cyan-300" style={{ background:"rgba(54,224,255,.08)", border:"1px solid rgba(54,224,255,.3)" }}><Info size={14}/> {t.loadTormentor}</button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-orange-500/20 p-5" style={{ background:"linear-gradient(160deg, rgba(28,18,14,.6), rgba(12,10,14,.8))" }}>
          <div className="mb-4 grid grid-cols-2 gap-3">{[["hp",t.maxhp,Heart],["shield",t.maxshield,Shield],["def",t.def,Shield],["atk",t.atk,Swords]].map(([k,lab,Icon])=>(
            <label key={k} className="block"><span className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500"><Icon size={13} className="text-orange-400"/> {lab}</span><input value={form[k]} onChange={ev=>setForm(f=>({...f,[k]:ev.target.value}))} inputMode="numeric" placeholder="0" className="w-full rounded-lg px-3 py-2 text-sm font-semibold text-white outline-none focus:border-cyan-400" style={{ background:"rgba(10,14,22,.9)", border:"1px solid rgba(120,130,150,.2)" }}/></label>))}</div>
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">{t.resist}</div>
          <div className="space-y-2">{Object.keys(ELEMENTS).map(k=>{ const el=ELEMENTS[k]; const Icon=el.icon; return (
            <div key={k} className="flex items-center gap-2"><span className="flex w-32 shrink-0 items-center gap-1.5 text-[12px] font-semibold" style={{ color:el.color }}><Icon size={14}/> {el[lang]}</span><input value={form.res[k]} onChange={ev=>setRes(k,ev.target.value)} inputMode="numeric" placeholder="0" className="w-full rounded-lg px-3 py-1.5 text-sm font-semibold text-white outline-none focus:border-cyan-400" style={{ background:"rgba(10,14,22,.9)", border:`1px solid ${el.color}33` }}/></div>);})}</div>
          <button onClick={analyze} className="mt-5 w-full rounded-xl py-3 text-sm font-black transition-all active:scale-[.98]" style={{ color:"#0a0e16", background:"linear-gradient(100deg,#36e0ff,#7CFF6B)", boxShadow:"0 0 22px rgba(54,224,255,.4)" }}>{t.analyze}</button>
        </div>
        <div className="rounded-2xl border border-cyan-500/20 p-5" style={{ background:"linear-gradient(160deg, rgba(14,20,30,.8), rgba(9,12,20,.85))" }}>
          {!result && <div className="grid h-full place-items-center text-center text-slate-500"><div><Skull size={40} className="mx-auto mb-3 text-slate-700"/><p className="text-sm">{t.noData}</p></div></div>}
          {result?.empty && <div className="grid h-full place-items-center text-center text-sm text-slate-500">{t.noData}</div>}
          {result && !result.empty && <Verdict result={result} lang={lang} t={t} strategy={strategy}/>}
        </div>
      </div>
    </div>
  );
}
function Verdict({ result, lang, t, strategy }) {
  const { weak, dps, alt, weapon, sorted }=result; const e=ELEMENTS[weak]; const steps=strategy(lang,weak,dps,weapon);
  return (
    <div>
      <div className="flex items-center gap-2"><AlertTriangle size={18} className="text-orange-400"/><h3 className="text-lg font-black text-white">{t.verdict}</h3></div>
      <div className="mt-3 rounded-xl p-3" style={{ background:`${e.color}12`, border:`1px solid ${e.color}55` }}><div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{t.weakest}</div><div className="mt-1 flex items-center gap-2 text-base font-black" style={{ color:e.color }}>{React.createElement(e.icon,{ size:18 })} {e[lang]}<span className="ms-auto text-sm text-slate-300">{Number(sorted[0].v).toLocaleString()}</span></div></div>
      <div className="mt-3 space-y-1.5">{sorted.map(({k,v},i)=>{ const el=ELEMENTS[k]; const max=sorted[sorted.length-1].v||1; const pct=Math.max(4,(v/max)*100); return (
        <div key={k} className="flex items-center gap-2"><span className="w-24 shrink-0 text-[11px] font-semibold" style={{ color:el.color }}>{el[lang]}</span><div className="h-2.5 flex-1 overflow-hidden rounded-full" style={{ background:"rgba(255,255,255,.05)" }}><div className="h-full rounded-full" style={{ width:`${pct}%`, background:el.color, opacity:i===0?1:.45 }}/></div></div>);})}</div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl p-3" style={{ background:"rgba(54,224,255,.06)", border:"1px solid rgba(54,224,255,.25)" }}><div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{t.counterDps}</div><div className="mt-1 text-sm font-black text-white">{dps[lang]}</div><div className="mt-1 text-[11px] text-slate-400">/ {alt[lang]}</div></div>
        <div className="rounded-xl p-3" style={{ background:"rgba(255,122,61,.06)", border:"1px solid rgba(255,122,61,.25)" }}><div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{t.counterWeapon}</div><div className="mt-1 text-sm font-black text-white">{weapon[lang]}</div><div className="mt-1 text-[11px] text-orange-300">{ELEMENT_COUNTERS[weak].mod}</div></div>
      </div>
      <div className="mt-4 text-[11px] font-bold uppercase tracking-wider text-slate-500">{t.strategy}</div>
      <ol className="mt-2 space-y-2">{steps.map((s,i)=>(<li key={i} className="flex gap-3 rounded-lg p-2.5" style={{ background:"rgba(18,23,34,.6)" }}><span className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-[12px] font-black" style={{ color:"#0a0e16", background:e.color }}>{i+1}</span><span className="text-[13px] leading-relaxed text-slate-300">{s}</span></li>))}</ol>
    </div>
  );
}
