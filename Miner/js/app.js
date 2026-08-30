import { WORDS } from "./data.js";

const BUFFS = [
  {id:"atk", icon:"⚔️", name:"+25% АТАКА", desc:"Швидше руйнуєш тверді блоки.", multAtk:1.25},
  {id:"hp", icon:"❤️", name:"+40% HP", desc:"Більше здоров'я — глибше занурення.", multHp:1.4},
  {id:"coins", icon:"🪙", name:"+50% МОНЕТИ", desc:"Більше монет за кожну руду.", multCoins:1.5},
  {id:"xp", icon:"💠", name:"+50% ДОСВІД", desc:"Швидший прокач рівня слова.", multXp:1.5},
  {id:"titan", icon:"👹", name:"ТИТАН", desc:"+80% HP та Атака.", multHp:1.8, multAtk:1.8, titan:true}
];

const UPGRADES = [
  {id:"hp", icon:"❤️", title:"Базове HP", desc:"+10 стартового здоров'я", base:240, step:120, apply:w=>w.baseHp+=10},
  {id:"atk", icon:"⚔️", title:"Базова атака", desc:"+5 атаки", base:200, step:100, apply:w=>w.baseAtk+=5},
  {id:"crit", icon:"💥", title:"Шанс криту", desc:"+2% шанс подвійної руди", base:160, step:80, apply:null}
];

const state = {
  selectedId: localStorage.getItem("wm_selected") || WORDS[0].id,
  coins: Number(localStorage.getItem("wm_coins") || 1250),
  upgrades: JSON.parse(localStorage.getItem("wm_upgrades") || "{}"),
  progress: JSON.parse(localStorage.getItem("wm_progress") || "{}"),
  bestDepth: Number(localStorage.getItem("wm_depth") || 0),
  activeBuff: null,
  running:false, paused:false, hp:0, maxHp:0, depth:0, runCoins:0, combo:0, lastHit:0,
  resources:{stone:0,coal:0,iron:0,gold:0,lapis:0,diamond:0}
};

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

function save(){
  localStorage.setItem("wm_selected",state.selectedId);
  localStorage.setItem("wm_coins",String(state.coins));
  localStorage.setItem("wm_upgrades",JSON.stringify(state.upgrades));
  localStorage.setItem("wm_progress",JSON.stringify(state.progress));
  localStorage.setItem("wm_depth",String(state.bestDepth));
}
function selected(){ return WORDS.find(w=>w.id===state.selectedId) || WORDS[0]; }
function progressFor(w){
  if(!state.progress[w.id]) state.progress[w.id]={xp:w.xp, level:w.level, runs:0};
  return state.progress[w.id];
}
function toast(msg){
  const el=$("#toast"); el.textContent=msg; el.classList.add("show");
  clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove("show"),1700);
}
function showScreen(name){
  $$(".screen").forEach(s=>s.classList.toggle("active",s.id==="screen-"+name));
  $$(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.screen===name));
  if(name==="home") renderHome();
  if(name==="shop") renderShop();
  if(name==="roulette") renderRoulette();
  if(name==="mine") startMineIfNeeded();
}
$$("[data-screen]").forEach(b=>b.addEventListener("click",()=>showScreen(b.dataset.screen)));

function speak(text){
  if(!("speechSynthesis" in window)) return toast("Синтез мови недоступний");
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text); u.lang="de-DE"; u.rate=.78; speechSynthesis.speak(u);
}

function renderHome(){
  $("#coins").textContent=state.coins.toLocaleString("uk-UA");
  $("#word-list").innerHTML=WORDS.map(w=>{
    const p=progressFor(w);
    return `<button class="word-card ${w.id===state.selectedId?"selected":""}" data-word="${w.id}">
      <span class="word-emoji">${w.emoji}</span><span><b>${w.word}</b><small>рівень ${p.level} • ${w.translation}</small></span>
    </button>`;
  }).join("");
  $$(".word-card").forEach(b=>b.onclick=()=>{state.selectedId=b.dataset.word;save();renderHome();speak(selected().word)});
  const w=selected(),p=progressFor(w), atk=w.baseAtk+(state.upgrades.atk||0)*5, hp=w.baseHp+(state.upgrades.hp||0)*10;
  const pct=Math.min(100,p.xp/w.xpMax*100);
  $("#selected-word").innerHTML=`<div class="selected-main"><div><span class="eyebrow">ОБРАНИЙ ГЕРОЙ</span><h3>${w.emoji} ${w.word}</h3><p>Переклад: <b>${w.translation}</b> • Артикль: ${w.article}</p></div><button class="icon-btn" id="card-speak">🔊</button></div>
    <div class="xpbar"><i style="width:${pct}%"></i></div><div class="stat-row">
      <div class="stat">❤️ HP <b>${hp}</b></div><div class="stat">⚔️ ATK <b>${atk}</b></div><div class="stat">⭐ LVL <b>${p.level}</b></div>
    </div>`;
  $("#card-speak").onclick=()=>speak(w.word);
}
$("#speak-selected").onclick=()=>speak(selected().word);
$("#go-roulette").onclick=()=>showScreen("roulette");

function renderBuffs(){
  $("#buff-preview").innerHTML=BUFFS.map(b=>`<div class="buff ${b.titan?"titan":""}"><b>${b.icon} ${b.name}</b><small>${b.desc}</small></div>`).join("");
}
function renderRoulette(){
  renderBuffs();
  $("#roulette-result").innerHTML=state.activeBuff?`<span>${state.activeBuff.icon} ${state.activeBuff.name}</span><small>Готово! Забирай слово в шахту.</small>`:`<span>Крути рулетку</span><small>Один випадковий баф на цей забіг</small>`;
  $("#spin").disabled=state.running;
}
$("#spin").onclick=()=>{
  if(state.running)return;
  const wheel=$("#roulette"); const idx=Math.floor(Math.random()*BUFFS.length);
  const buff=BUFFS[idx]; state.activeBuff=buff;
  const sectorCenter=idx*72+36; const turns=5+Math.floor(Math.random()*2);
  wheel.style.transform=`rotate(${turns*360 + (360-sectorCenter)}deg)`;
  $("#spin").disabled=true;
  setTimeout(()=>{ $("#roulette-result").innerHTML=`<span>${buff.icon} ${buff.name}</span><small>${buff.desc}</small>`; $("#spin").disabled=false; toast(`Випав баф: ${buff.name}`); },3050);
};
$("#roulette").addEventListener("transitionend",()=>{});
$("#roulette").addEventListener("click",()=>{});
$("#spin").insertAdjacentHTML("afterend",`<button id="enter-mine" class="primary-btn" style="margin-top:8px">⛏️ СТРИБНУТИ В ШАХТУ</button>`);
$("#enter-mine").onclick=()=>{if(!state.activeBuff)return toast("Спочатку крути рулетку!");showScreen("mine")};

let canvas,ctx,raf,rocks=[];
const resourceDefs=[
  {key:"stone",emoji:"🪨",value:1,hp:1},{key:"coal",emoji:"⬛",value:3,hp:1.3},
  {key:"iron",emoji:"🔩",value:7,hp:1.7},{key:"gold",emoji:"🟨",value:15,hp:2.2},
  {key:"lapis",emoji:"🔷",value:30,hp:2.8},{key:"diamond",emoji:"💎",value:80,hp:4}
];
function setupCanvas(){
  canvas=$("#mine-canvas");ctx=canvas.getContext("2d");
  const dpr=Math.min(devicePixelRatio||1,2); canvas.width=canvas.clientWidth*dpr;canvas.height=canvas.clientHeight*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
}
function makeRock(y){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const size=34+Math.random()*18; const x=Math.random()*(w-size);
  const depth=state.depth+y/18;
  let r=Math.random(); let type=resourceDefs[0];
  if(depth>80&&r>.70)type=resourceDefs[1]; if(depth>180&&r>.78)type=resourceDefs[2]; if(depth>320&&r>.84)type=resourceDefs[3]; if(depth>520&&r>.91)type=resourceDefs[4]; if(depth>720&&r>.96)type=resourceDefs[5];
  return {x,y,size,type,hp:type.hp,shake:0};
}
function initRocks(){
  rocks=[];for(let y=-40;y<canvas.clientHeight+80;y+=48)for(let i=0;i<3;i++)rocks.push(makeRock(y+Math.random()*35));
}
function drawRock(r){
  const s=r.size, x=r.x,y=r.y;
  ctx.fillStyle="#27343a";ctx.strokeStyle="#4b5b61";ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(x+4,y+s*.2);ctx.lineTo(x+s*.25,y+2);ctx.lineTo(x+s*.9,y+5);ctx.lineTo(x+s,y+s*.42);ctx.lineTo(x+s*.8,y+s);ctx.lineTo(x+s*.12,y+s*.9);ctx.closePath();ctx.fill();ctx.stroke();
  if(r.type!==resourceDefs[0]){ctx.font=`${Math.floor(s*.55)}px sans-serif`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(r.type.emoji,x+s/2,y+s/2)}
}
function draw(){
  if(!ctx)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,"#17232a");g.addColorStop(.55,"#101820");g.addColorStop(1,"#24150d");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  // depth bands
  ctx.fillStyle="rgba(74,132,180,.09)"; if(state.depth>280)ctx.fillRect(0,0,w,h*.55);
  if(state.depth>650){ctx.fillStyle="rgba(255,77,25,.12)";ctx.fillRect(0,h*.6,w,h*.4)}
  rocks.forEach(drawRock);
  // miner
  const mx=w/2+Math.sin(performance.now()/350)*18, my=h*.42;
  ctx.font="42px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(selected().emoji,mx,my);
  ctx.font="18px sans-serif";ctx.fillText("⛏️",mx+25,my+17);
  if(state.paused){ctx.fillStyle="rgba(0,0,0,.62)";ctx.fillRect(0,0,w,h);ctx.fillStyle="#fff";ctx.font="700 22px Oxanium";ctx.fillText("ПАУЗА",w/2,h/2)}
}
function mineLoop(){
  if(!state.running){draw();return}
  if(!state.paused){
    rocks.forEach(r=>r.y+=.65+state.depth/1600);
    state.depth+=.08;
    if(state.depth>state.bestDepth)state.bestDepth=state.depth;
    if(Math.random()<.018) state.combo=Math.max(0,state.combo-1);
    rocks=rocks.filter(r=>r.y<canvas.clientHeight+60);
    while(rocks.length<42)rocks.push(makeRock(-30-Math.random()*80));
    $("#depth").textContent=Math.floor(state.depth)+" m"; $("#combo").textContent=`COMBO x${state.combo}`;
    $("#hp").textContent=`${Math.max(0,Math.ceil(state.hp))}/${state.maxHp}`;
    $("#run-coins").textContent=state.runCoins;
    if(state.hp<=0){finishRun(true);return}
  }
  draw();raf=requestAnimationFrame(mineLoop);
}
function startMineIfNeeded(){
  if(state.running)return;
  canvas=$("#mine-canvas"); setupCanvas();
  const w=selected(),b=state.activeBuff||{};
  const bonusHp=(b.multHp||1), bonusAtk=(b.multAtk||1);
  state.maxHp=Math.round((w.baseHp+(state.upgrades.hp||0)*10)*bonusHp);
  state.hp=state.maxHp;state.depth=0;state.runCoins=0;state.combo=0;state.resources={stone:0,coal:0,iron:0,gold:0,lapis:0,diamond:0};state.running=true;state.paused=false;
  $("#mine-word").textContent=w.word;$("#active-buff").textContent=`${b.icon||"✨"} ${b.name||"—"}`;initRocks();cancelAnimationFrame(raf);mineLoop();
}
function hitAt(x,y){
  if(!state.running||state.paused)return;
  let hit=rocks.find(r=>x>=r.x&&x<=r.x+r.size&&y>=r.y&&y<=r.y+r.size);
  if(!hit){
    state.hp=Math.max(0,state.hp-1.5);state.combo=0;return;
  }
  const atk=selected().baseAtk*(state.activeBuff?.multAtk||1);
  hit.hp-=Math.max(.5,atk/20);
  state.hp=Math.max(0,state.hp-.8);
  if(hit.hp<=0){
    const crit=Math.random()<((state.upgrades.crit||0)*.02);
    const gain=Math.round(hit.type.value*(state.activeBuff?.multCoins||1)*(crit?2:1));
    state.runCoins+=gain;state.resources[hit.type.key]++;state.combo++;hit.y=-100;
    const p=progressFor(selected()); p.xp+=Math.round(4*(state.activeBuff?.multXp||1)); if(p.xp>=selected().xpMax){p.xp-=selected().xpMax;p.level++;toast(`⭐ ${selected().word} піднявся до рівня ${p.level}!`)}
  }
}
$("#mine-canvas").addEventListener("pointerdown",e=>{const r=canvas.getBoundingClientRect();hitAt(e.clientX-r.left,e.clientY-r.top)});
$("#boost").onclick=()=>{if(!state.running)return;state.hp=Math.max(0,state.hp-5);rocks.forEach(r=>r.y+=20);state.combo++;toast("⚡ Ривок! Ти пробив шлях.")};
$("#pause").onclick=()=>{state.paused=!state.paused;$("#pause").textContent=state.paused?"▶":"Ⅱ"};
$("#finish-run").onclick=()=>finishRun(false);

function finishRun(dead){
  if(!state.running)return;
  state.running=false;cancelAnimationFrame(raf);
  const p=progressFor(selected());p.runs++;
  state.coins+=state.runCoins;save();renderHome();
  $("#modal-icon").textContent=dead?"💀":"🏆";$("#modal-title").textContent=dead?"Шахта перемогла":"Забіг завершено";
  const res=Object.entries(state.resources).filter(([,v])=>v).map(([k,v])=>`${k}: ${v}`).join(" • ")||"каміння майже не залишилось";
  $("#modal-body").innerHTML=`<div class="reward-line"><span>Глибина</span><b>${Math.floor(state.depth)} m</b></div><div class="reward-line"><span>Монети</span><b>+${state.runCoins} 🪙</b></div><div class="reward-line"><span>Руда</span><b>${res}</b></div><div class="reward-line"><span>Рекорд</span><b>${Math.floor(state.bestDepth)} m</b></div>`;
  $("#modal").classList.remove("hidden");
}
$("#modal-close").onclick=()=>{$("#modal").classList.add("hidden");state.activeBuff=null;showScreen("home")};

function renderShop(){
  $("#shop-coins").textContent=state.coins.toLocaleString("uk-UA");$("#coins").textContent=state.coins.toLocaleString("uk-UA");
  $("#shop-list").innerHTML=UPGRADES.map(u=>{
    const level=state.upgrades[u.id]||0,cost=u.base+level*u.step;
    return `<div class="shop-item"><div style="font-size:25px">${u.icon}</div><div class="grow"><b>${u.title}</b><small>${u.desc} • рівень ${level}</small></div><button class="buy-btn" data-buy="${u.id}" ${state.coins<cost?"disabled":""}>🪙 ${cost}</button></div>`;
  }).join("");
  $$(".buy-btn").forEach(b=>b.onclick=()=>{
    const u=UPGRADES.find(x=>x.id===b.dataset.buy),level=state.upgrades[u.id]||0,cost=u.base+level*u.step;
    if(state.coins<cost)return;state.coins-=cost;state.upgrades[u.id]=level+1;
    if(u.apply)u.apply(selected());save();renderShop();toast(`${u.title} покращено!`);
  });
  $("#progress-list").innerHTML=WORDS.map(w=>{const p=progressFor(w),pct=Math.min(100,p.xp/w.xpMax*100);return `<div class="progress-item"><div class="progress-top"><span>${w.emoji} ${w.word}</span><b>LVL ${p.level}</b></div><div class="xpbar"><i style="width:${pct}%"></i></div><small class="muted">${p.xp}/${w.xpMax} XP • ${p.runs} забігів</small></div>`}).join("");
}
function telegramInit(){
  const tg=window.Telegram?.WebApp;if(!tg)return;
  tg.ready();tg.expand();document.documentElement.style.setProperty("--tg-bg",tg.backgroundColor||"#070b10");
}
telegramInit();renderHome();renderBuffs();renderShop();
window.addEventListener("resize",()=>{if(state.running){setupCanvas();initRocks()}});
