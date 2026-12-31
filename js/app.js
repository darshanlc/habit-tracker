{
const $=i=>document.getElementById(i);
const COL=[["#5c6a12","#c2d36a","Olive"],["#3e6b23","#9fd47f","Moss"],["#1f7a3c","#6fd48c","Green"],["#0b7a5c","#5fd6a8","Jade"],["#007a85","#45c9cb","Teal"],["#0d6787","#6cc4e0","Sea"],["#2f5b4f","#8fc7b4","Pine"]];
const ICON={read:"M42 30c-5-4-12-5-18-4v28c6-1 13 0 18 4 5-4 12-5 18-4V26c-6-1-13 0-18 4zM42 30v28",meditate:"M42 21a5 5 0 1 1 0 11 5 5 0 0 1 0-11M42 36c-7 0-9 6-10 13l-6 4M42 36c7 0 9 6 10 13l6 4M35 50c-9 2-13 6-10 8 6 3 28 3 34 0 3-2-1-6-10-8",learning:"M42 26 20 36l22 10 22-10zM30 41v11c6 6 18 6 24 0V41M64 36v14",exercise:"M31 42h22M31 30v24M53 30v24M25 35v14M59 35v14",water:"M42 23c8 10 13 16 13 23a13 13 0 0 1-26 0c0-7 5-13 13-23z",sleep:"M56 48A17 17 0 1 1 38 26a14 14 0 0 0 18 22z",journal:"M27 57l3-10 21-21 7 7-21 21zM46 31l7 7",heart:"M42 57C20 42 28 27 36 28c4 0 6 4 6 6 0-2 2-6 6-6 8-1 16 14-6 29z",any:"M42 23l5 13 14 1-11 9 4 14-12-8-12 8 4-14-11-9 14-1z"};
const IDEAS=[["Exercise","exercise"],["Drink water","water"],["Sleep on time","sleep"],["Journal","journal"]];
const MILE={7:"7 days in a row",30:"30 days in a row",66:"66 days in a row",100:"100 days in a row",365:"A full year in a row"};
const DOW=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],SPAN=[[4,"4 weeks"],[12,"12 weeks"],[52,"1 year"]];
// One Intl formatter per format, reused: toLocaleDateString builds a new one on every call, which made big heat maps slow.
const FMTS=new Map(),fmt=(d,o)=>{const k=JSON.stringify(o);let f=FMTS.get(k);if(!f)FMTS.set(k,f=new Intl.DateTimeFormat("en",o));return f.format(d)},MD={month:"short",day:"numeric"},LONG={weekday:"long",month:"long",day:"numeric"};
const calm=matchMedia("(prefers-reduced-motion:reduce)"),esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"),s_=(n,w)=>n+" "+w+(n===1?"":"s");
let week=monday(today),month=new Date(today.getFullYear(),today.getMonth(),1),ready=false,undo=null,timer,sel="all",span=52,demo=false,restMode=false,sound=false,audio,view="today",editing=null,timers={},pyear=today.getFullYear(),hf="all",wtype="Walk",wlen=30;
const grown={};

// Data lives in js/state.js, rules in js/rules.js, sample data in js/sample.js, dates in js/dates.js.
const tint=h=>{const[c,m]=COL[h.color];return`--c:${c};--m:light-dark(${c},${m})`};
function say(text,back){
  (document.querySelector("dialog[open]")||document.body).append($("toast"));clearTimeout(timer);undo=back||null;$("toast").firstElementChild.textContent=text;
  $("undo").hidden=!back;$("toast").hidden=false;timer=setTimeout(()=>$("toast").hidden=true,7000);
}
function burst(x,y,cols,n,far){
  if(calm.matches)return;
  for(let i=0;i<n;i++){
    const e=document.createElement("div"),a=Math.random()*7,r=far*(.4+Math.random()*.6),X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r-far*.3;
    e.className="bit";e.style.cssText=`background:${cols[i%cols.length]};border-radius:${i%2?"50%":"2px"}`;document.body.append(e);
    e.animate([{transform:`translate(${x}px,${y}px) scale(.3)`,opacity:1},{transform:`translate(${X}px,${Y}px) rotate(${a*60}deg)`,opacity:1,offset:.45},{transform:`translate(${X}px,${Y+far*.7}px) rotate(${a*150}deg)`,opacity:0}],{duration:far>150?1400:600,easing:"cubic-bezier(.15,.7,.4,1)"}).onfinish=()=>e.remove();
  }
}
function chime(notes){
  if(!sound)return;
  try{audio??=new AudioContext();audio.resume();notes.forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.09;o.frequency.value=f;o.type="triangle";g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.36)})}catch(e){}
}
function toggle(id,k,at){
  const list=habits(),h=list.find(x=>x.id===id);if(!h||!ready||k>key(today))return;
  if(h.log){lh=id;return openLog(k)}
  const on=h.done[k]!==true,patch={done:{[k]:on}},t=new Date();
  if(on&&k===key(t))patch.at={[k]:t.getHours()*60+t.getMinutes()};
  save(id,patch);if(!on)return;
  if(timers[id]&&k===key(today)){delete timers[id];}
  const msg=cheer(list,h,k,at);if(msg)say(msg);
}
// Celebrates h becoming done on day k; list is how things stood just before
function cheer(list,h,k,at){
  const id=h.id,was=stats(h).cur,next=list.map(x=>x.id===id?{...x,done:{...x.done,[k]:true}}:x),r=at.getBoundingClientRect(),seen=r.width>0,x=seen?r.left+r.width/2:innerWidth/2,y=seen?r.top+r.height/2:innerHeight/2;
  const cur=stats(next.find(x=>x.id===id)).cur,wk=monday(from(k)),bright=list.map(x=>COL[x.color][1]);
  const full=next.every(x=>val(x,k)),perfect=full&&[...Array(7)].every((_,i)=>next.every(x=>val(x,key(plus(wk,i)))));
  const mile=cur>was&&Object.keys(MILE).map(Number).filter(m=>m>was&&m<=cur).pop();
  let msg="";if(perfect){msg="Perfect week. Every habit, every day.";burst(innerWidth/2,innerHeight/2,bright,70,380)}
  else if(mile){msg=h.name+": "+MILE[mile]+".";burst(x,y,bright,50,300)}
  else if(full&&k===key(today))burst(x,y,bright,36,240);
  else burst(x,y,[COL[h.color][1]],10,70);
  chime(full||mile?[523,659,784,1047]:[659,880]);return msg;
}
function rest(id,k){
  const h=habits().find(x=>x.id===id);if(!h||!ready)return;
  if(h.done[k]==="rest")return save(id,{done:{[k]:false}});
  if(h.done[k]===true)return say(h.name+" is already done that day, so it doesn't need a rest day.");
  if(resting(h,from(k))>=2)return say("Both rest days for "+h.name+" are used that week.");
  save(id,{done:{[k]:"rest"}});
}
// Keep one element per habit, so a focused field or button is never rebuilt.
// "Not tracking": habits set aside, as chips. Drag one into Today's panel, or tap it, to bring it back.
function drawTray(list){
  const off=list.filter(h=>h.paused);
  sync($("tray"),off,()=>el('<button type="button" class="chip"></button>'),(e,h)=>{e.textContent=h.name;e.setAttribute("aria-label","Track "+h.name+" again");e.disabled=!ready});
  $("trayhint").textContent=off.length?"Drag a habit back up into Today, or tap it.":"Drag a habit here to set it aside. Its history stays, and days set aside don't count as missed.";
}
function move(id,on){const h=habits(true).find(x=>x.id===id);setTracking(id,on);say(h.name+(on?" is back in Today":" set aside"),()=>setTracking(id,!on))}
$("tray").onclick=e=>{const b=e.target.closest(".chip");if(b&&!b.disabled)move(b.dataset.id,true)};
// Drag between Today's panel and "Not tracking", with mouse, pen or touch. Tapping does the same, so drag is never the only way.
let drag=null;
const dropZone=out=>$(out?"tray":"tiles");
addEventListener("pointerdown",e=>{const g=e.target.closest("#tiles .grip,#tray .chip");if(g&&!g.disabled&&e.button<1)drag={g,id:idOf(g),out:g.matches(".grip"),x:e.clientX,y:e.clientY,ghost:null}});
addEventListener("pointermove",e=>{
  if(!drag)return;
  if(!drag.ghost){
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;
    const src=drag.out?drag.g.closest(".tile"):drag.g,r=src.getBoundingClientRect();drag.dx=r.left-drag.x;drag.dy=r.top-drag.y;drag.ghost=src.cloneNode(true);drag.ghost.classList.add("ghost");drag.ghost.style.width=src.offsetWidth+"px";document.body.append(drag.ghost);dropZone(drag.out).classList.add("drop");
  }
  // Moved with transform only, so the browser slides one finished picture instead of laying out the page on every move.
  drag.ghost.style.transform=`translate3d(${e.clientX+drag.dx}px,${e.clientY+drag.dy}px,0) rotate(-2deg)`;
});
addEventListener("pointerup",e=>{
  const d=drag;drag=null;if(!d?.ghost)return;d.ghost.remove();const z=dropZone(d.out);z.classList.remove("drop");
  // The click that follows a drag must not also count as a tap.
  const eat=x=>{x.stopPropagation();x.preventDefault()};addEventListener("click",eat,true);setTimeout(()=>removeEventListener("click",eat,true));
  const r=z.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top-20&&e.clientY<=r.bottom+20)move(d.id,!d.out);
});
addEventListener("pointercancel",()=>{if(drag?.ghost){drag.ghost.remove();dropZone(drag.out).classList.remove("drop")}drag=null});
function sync(box,list,make,fill){
  const old=new Map([...box.children].map(e=>[e.dataset.id,e]));
  list.forEach((h,i)=>{
    let e=old.get(h.id);old.delete(h.id);
    if(!e){e=make(h);e.dataset.id=h.id}
    if(box.children[i]!==e)box.insertBefore(e,box.children[i]||null);
    e.style.cssText=tint(h);fill(e,h,i);
  });
  old.forEach(e=>e.remove());
}
function el(html){const t=document.createElement("template");t.innerHTML=html;return t.content.firstElementChild}
const icon=n=>`<path d="${ICON[n]||ICON.any}"/>`;

// The Today scene is a real looping video, a different place for each day of the week (Monday = day1).
const MEDIA="media/";
// The video plays unless the device asks for less motion or to save data; the play/pause button overrides that
// and the choice is kept on this device. If the browser blocks starting on its own, the first click or key starts it.
const MOTION_KEY="habit-tracker-scene-motion";
function dayScene(){
  const v=$("bgv"),n=(today.getDay()+6)%7+1,pref=localStorage.getItem(MOTION_KEY),still=pref==="off"||(pref!=="on"&&(calm.matches||!!navigator.connection?.saveData));
  if(v.dataset.n===String(n)+still)return;v.dataset.n=String(n)+still;
  $("scene").style.backgroundImage=`url(${MEDIA}day${n}.jpg)`;v.poster=MEDIA+"day"+n+".jpg";
  if(still){v.pause();vplayDraw(false);return}
  if(v.dataset.clip===String(n)){vgo();return}
  // shortcut: the host can't send part of a file, which iPhone Safari needs for a video URL, so download the clip whole
  // and play it from memory; upgrade to a plain src if the host ever supports range requests.
  fetch(MEDIA+"day"+n+".mp4").then(r=>r.ok?r.blob():Promise.reject()).then(b=>{if(v.src.startsWith("blob:"))URL.revokeObjectURL(v.src);v.src=URL.createObjectURL(b);v.dataset.clip=String(n);vgo()}).catch(()=>{});
}
function vgo(){const v=$("bgv");v.play().then(()=>vplayDraw(true)).catch(()=>{vplayDraw(false);const go=()=>{if(localStorage.getItem(MOTION_KEY)!=="off")v.play().then(()=>vplayDraw(true)).catch(()=>{})};addEventListener("pointerdown",go,{once:true});addEventListener("keydown",go,{once:true})})}
function vplayDraw(on){const b=$("vplay"),l=on?"Pause the background video":"Play the background video";b.setAttribute("aria-pressed",on);b.setAttribute("aria-label",l);b.title=l;b.firstChild.innerHTML=on?'<path d="M9 6v12M15 6v12"/>':'<path d="M8 5.5v13l11-6.5z"/>'}
$("vplay").onclick=()=>{const on=!$("bgv").paused;localStorage.setItem(MOTION_KEY,on?"off":"on");dayScene()};
function drawToday(list){
  const tk=key(today),due=list.filter(h=>val(h,tk)!=="off"),n=due.filter(h=>h.done[tk]===true).length,ok=due.length>0&&due.every(h=>h.done[tk]),p=ok?1:due.length?n/due.length:0,wk=monday(today);
  $("date").textContent=fmt(today,LONG);
  const nm=plannerOf().name,line=!ready?"":ok?(n===due.length?"All "+n+" done"+(nm?", "+nm:"")+". Enjoy the view.":"Done for today, rest included."):n?n+" of "+due.length+" done. The day is coming to life.":due.length?"Tick a habit to bring the day to life.":"";
  if($("say").textContent!==line)$("say").textContent=line;
  $("scene").style.setProperty("--pr",p);dayScene();$("scene").classList.toggle("full",ok);
  // The week strip: a disc per day that fills with the share done, days in a row joined by one bar, and a pip per planned habit.
  const T=$("trees");if(!T.children.length)T.innerHTML='<div role="img"><span></span><b></b><p></p></div>'.repeat(7);
  let before=false;
  [...T.children].forEach((e,i)=>{
    const d=plus(wk,i),k=key(d),later=k>tk,plan=list.filter(h=>h.done[k]||(k>=born(h)&&val(h,k,d)!=="off")),yes=plan.filter(h=>h.done[k]===true).length,kept=plan.filter(h=>h.done[k]).length;
    const full=kept>0&&kept===plan.length,sig=k+tk+before+plan.map(h=>h.id+h.done[k]+h.color).join(),join=full&&before;before=full;
    if(e.dataset.s===sig)return;e.dataset.s=sig;
    const [day,disc,pips]=e.children,was=grown[k]||new Set();
    e.className=[k===tk&&"now",later&&"later",full&&(yes?"full":"rest"),join&&"join"].filter(Boolean).join(" ");
    e.setAttribute("aria-label",fmt(d,LONG)+(k===tk?", today":"")+": "+(later?"still to come":!plan.length?"nothing planned":yes+" of "+plan.length+" done"+(kept>yes?", "+(kept-yes)+" resting":"")));
    day.textContent=DOW[i];disc.style.setProperty("--f",plan.length?yes/plan.length:0);
    disc.innerHTML=full&&yes?'<svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg>':d.getDate();
    pips.innerHTML=plan.map(h=>`<i class="${!h.done[k]?"":(h.done[k]==="rest"?"z":"y")+(was.has(h.id)?"":" pop")}" style="--m:${COL[h.color][1]};animation-delay:${i*40}ms"></i>`).join("");
    grown[k]=new Set(plan.filter(h=>h.done[k]).map(h=>h.id));
  });
  sync($("tiles"),list.filter(h=>!h.paused&&(hf==="all"||(hf==="done")===(val(h,tk)===true))),()=>el(`<div class="tile"><button class="hit"></button><svg class="ring" viewBox="0 0 84 84" aria-hidden="true"><circle class="tr" cx="42" cy="42" r="37"/><circle class="fi" cx="42" cy="42" r="37" pathLength="100" transform="rotate(-90 42 42)"/><g></g><path class="ti" d="M27 43l11 11 20-24"/></svg><div><h3></h3><p></p></div><button class="more">⋯</button><ul class="tops" hidden></ul><div class="foot"><span class="dots" role="img">${"<i></i>".repeat(7)}</span><div><button type="button" class="grip">⠿</button><button class="tm" hidden></button><button class="go"></button></div></div></div>`),(e,h)=>{
    const v=val(h,tk),s=stats(h),b=e.querySelector(".hit"),D=e.querySelector(".dots");
    e.className="tile"+(v===true?" on":v?" rest":"");
    b.disabled=!ready;if(h.log){b.setAttribute("aria-label",h.name+" today, "+(v===true?"done":"not done")+". Open the log");b.setAttribute("aria-haspopup","dialog");b.removeAttribute("aria-pressed")}else{b.setAttribute("aria-label",h.name+" today");b.setAttribute("aria-pressed",v===true);b.removeAttribute("aria-haspopup")}
    const g=e.querySelector("g");if(g.dataset.i!==h.icon){g.dataset.i=h.icon;g.innerHTML=icon(h.icon)}
    e.querySelector("h3").textContent=h.name;
    e.querySelector("p").textContent=[v==="off"?"Not planned today":v==="rest"?"Resting today":h.cue,s.cur?s_(s.cur,"day")+" in a row":s.best?"Best streak is "+s.best:h.cue||v?"":"Start with one day"].filter(Boolean).join(" · ");
    const m=e.querySelector(".more");m.disabled=!ready;m.setAttribute("aria-label","Edit "+h.name);
    const G=e.querySelector(".grip");G.disabled=!ready;G.setAttribute("aria-label","Stop tracking "+h.name);G.title="Drag to Not tracking, or tap, to set "+h.name+" aside";
    let c=0;[...D.children].forEach((x,i)=>{const w=val(h,key(plus(today,i-6)));x.className=w===true?"y":w?"z":"";if(w===true)c++});D.setAttribute("aria-label",c+" done in the last 7 days");
    const go=e.querySelector(".go");go.hidden=!timers[h.id]&&(!h.mins||(v===true&&!h.log));go.disabled=!ready;if(!timers[h.id])go.textContent="Start "+h.mins+" min";
    const U=e.querySelector(".tops"),sum={};if(h.log)for(const x of entries(tk,h.id))sum[x.t]=(sum[x.t]||0)+x.m;
    U.hidden=!Object.keys(sum).length;U.replaceChildren(...Object.entries(sum).sort((a,b)=>b[1]-a[1]).map(([t,m])=>{const li=document.createElement("li"),a=document.createElement("span"),b=document.createElement("strong");a.textContent=topicName(t);b.textContent=hm(m);li.append(a,b);return li}));
    const tm=e.querySelector(".tm"),mt=h.log?total(tk,h.id):0;tm.hidden=!h.log;tm.disabled=!ready;tm.textContent=mt?hm(mt)+" today":"Log time";tm.setAttribute("aria-label",mt?hm(mt)+" logged today for "+h.name+", open the log":"Log time for "+h.name);
  });
  $("none").hidden=list.length>0;$("plus").disabled=!ready;
  const N=$("note");N.disabled=!ready;if(N!==document.activeElement)N.value=noteOf(tk);
  ticking();
}
function ticking(){
  const tk=key(today);
  for(const[id,t]of Object.entries(timers)){
    const e=[...$("tiles").children].find(x=>x.dataset.id===id),left=t.end-Date.now();
    if(left<=0){
      if(!ready)continue;delete timers[id];
      const h=habits().find(x=>x.id===id),k=key(new Date(t.end));
      if(h&&h.log){lh=id;logTimed(k,Math.max(1,Math.round(t.len/6e4)))}
      else if(h&&h.done[k]!==true){toggle(id,k,e?.querySelector(".ring")||$("dock"));say(h.name+": "+s_(Math.round(t.len/6e4),"minute")+" done.")}
      continue;
    }
    if(!e)continue;const n=Math.ceil(left/1000);
    e.querySelector(".go").textContent="Stop "+Math.floor(n/60)+":"+pad(n%60);e.querySelector(".fi").style.strokeDashoffset=left/t.len*100;
  }
}
function drawCalendar(list){
  const days=[...Array(7)].map((_,i)=>plus(week,i)),tk=key(today),cur=key(week)===key(monday(today));
  $("wk").textContent=cur?"This week":key(week)===key(plus(monday(today),-7))?"Last week":"Earlier week";
  $("range").textContent=fmt(days[0],MD)+" to "+fmt(days[6],MD);
  $("next").disabled=cur;$("next").style.opacity=cur?.5:1;
  $("heads").innerHTML=days.map((d,i)=>`<span class="${key(d)===tk?"now":""}">${DOW[i]}<b>${d.getDate()}</b></span>`).join("");
  $("resting").setAttribute("aria-pressed",restMode);$("resting").textContent=restMode?"Finish rest days":"Mark rest days";
  sync($("rows"),list,()=>el(`<div class="row"><div><h3></h3><p></p></div><div class="days">${'<button class="day"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5 9-11"/></svg></i></button>'.repeat(7)}</div></div>`),(e,h)=>{
    e.querySelector("h3").textContent=h.name;e.querySelector("p").textContent=days.filter(d=>h.done[key(d)]===true).length+" of "+(h.days||DOW).length+" done"+(h.log&&days.some(d=>total(key(d),h.id))?", "+hm(days.reduce((n,d)=>n+total(key(d),h.id),0)):"");
    e.querySelectorAll(".day").forEach((b,i)=>{
      const k=key(days[i]),v=val(h,k),on=v===true,later=k>tk;
      b.dataset.k=k;b.disabled=later||!ready;b.setAttribute("aria-pressed",on);
      b.className="day"+(k===tk?" now":"")+(later?" later":"")+(on?" on":v==="rest"?" rest":v==="off"?" off":"")+(on&&i<6&&h.done[key(days[i+1])]===true?" join":"");
      b.setAttribute("aria-label",h.name+", "+fmt(days[i],LONG)+(v==="rest"?", rest day":v==="off"?", not planned":""));
    });
  });
  const y=month.getFullYear(),m=month.getMonth(),len=new Date(y,m+1,0).getDate(),wk=key(week),here=y===today.getFullYear()&&m===today.getMonth();
  $("mname").textContent=fmt(month,{month:"long",year:"numeric"});$("mnext").disabled=here;$("mnext").style.opacity=here?.5:1;
  $("month").innerHTML=DOW.map(d=>`<span>${d}</span>`).join("")+"<span></span>".repeat(wd(month))+[...Array(len)].map((_,i)=>{
    const d=new Date(y,m,i+1),k=key(d),n=list.filter(h=>h.done[k]===true).length,of=list.filter(h=>val(h,k)!=="off"&&val(h,k)!=="rest").length,p=of?n/of:0;
    return`<button data-k="${k}" class="${key(monday(d))===wk?"wk":""}${k===tk?" now":""}" ${k>tk?"disabled":""} aria-label="${fmt(d,LONG)}: ${n} of ${of} done"><i class="${p>=1?"all":""}" style="--p:${p*100}%">${i+1}</i></button>`}).join("");
  const N=$("notes"),got=days.filter(d=>noteOf(key(d)));N.replaceChildren(...got.flatMap(d=>{const a=document.createElement("dt"),b=document.createElement("dd");a.textContent=fmt(d,LONG);b.textContent=noteOf(key(d));return[a,b]}));
  const L=days.flatMap(d=>entries(key(d)).filter(e=>e.n).map(e=>({d,e})));$("learnh").hidden=!L.length;
  $("learns").replaceChildren(...L.flatMap(({d,e})=>{const a=document.createElement("dt"),b=document.createElement("dd");a.textContent=topicName(e.t)+", "+fmt(d,{weekday:"long"});b.textContent=e.n;b.style.whiteSpace="pre-wrap";return[a,b]}));
  if(!got.length)N.append(el("<dd>Nothing written this week. The line you add on Today shows up here.</dd>"));
}

// Charts
function tip(x,y,v,l){
  const t=$("tt"),b=document.createElement("b");b.textContent=v;t.replaceChildren(b,l);t.hidden=false;
  const w=t.offsetWidth,h=t.offsetHeight;t.style.transform=`translate(${Math.max(8,Math.min(innerWidth-w-8,x-w/2))}px,${y-h-14<8?y+20:y-h-14}px)`;
}
function line(box,pts,H,label){
  const W=box.clientWidth;if(!W)return;
  const L=38,R=46,x=i=>L+(pts.length>1?i/(pts.length-1):1)*(W-L-R),y=v=>10+(1-v/100)*(H-36),ok=pts.map((p,i)=>({...p,i})).filter(p=>p.v!==null);
  let d="",area="",seg=[];const flush=()=>{if(!seg.length)return;const q=seg.map(p=>x(p.i)+" "+y(p.v)).join("L");d+="M"+q;if(seg.length>1)area+=`M${x(seg[0].i)} ${y(0)}L${q}L${x(seg.at(-1).i)} ${y(0)}Z`;seg=[]};
  pts.forEach((p,i)=>p.v===null?flush():seg.push({...p,i}));flush();
  const e=ok.at(-1),gap=Math.ceil(pts.length/Math.max(2,Math.floor(W/90)));
  box.innerHTML=`<svg height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">`+[0,50,100].map(v=>`<path d="M${L} ${y(v)}H${W-R}" stroke="var(--hair)"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end">${v}%</text>`).join("")+
    pts.map((p,i)=>(pts.length-1-i)%gap?"":`<text x="${x(i)}" y="${H-4}" text-anchor="middle">${esc(p.x)}</text>`).join("")+
    `<path d="${area}" fill="var(--m)" opacity=".1"/><path d="${d}" fill="none" stroke="var(--m)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`+
    (e?`<circle cx="${x(e.i)}" cy="${y(e.v)}" r="5" fill="var(--m)" stroke="var(--card)" stroke-width="2"/><text class="v" x="${x(e.i)+9}" y="${y(e.v)+5}">${e.v}%</text>`:"")+
    `<g class="cx" style="display:none"><path d="M0 10V${y(0)}" stroke="var(--line)"/><circle r="5" fill="var(--m)" stroke="var(--card)" stroke-width="2"/></g></svg>`;
  box.setAttribute("aria-label",label+(e?". Latest "+e.v+"%.":". No data yet."));
  let at=e?ok.length-1:0;const g=box.querySelector(".cx");
  const show=j=>{const p=ok[j];if(!p)return;at=j;g.style.display="";g.setAttribute("transform",`translate(${x(p.i)} 0)`);g.lastChild.setAttribute("cy",y(p.v));const r=box.getBoundingClientRect();tip(r.left+x(p.i),r.top+y(p.v),p.v+"%",p.tip)};
  const hide=()=>{g.style.display="none";$("tt").hidden=true};
  box.onpointermove=box.onpointerdown=ev=>{const px=ev.clientX-box.getBoundingClientRect().left;let b=0;ok.forEach((p,j)=>{if(Math.abs(x(p.i)-px)<Math.abs(x(ok[b].i)-px))b=j});show(b)};
  box.onpointerleave=box.onblur=hide;box.onfocus=()=>{if(box.matches(":focus-visible"))show(at)};
  box.onkeydown=ev=>{const s=ev.key==="ArrowRight"?1:ev.key==="ArrowLeft"?-1:0;if(s){ev.preventDefault();show(Math.max(0,Math.min(ok.length-1,at+s)))}};
}
const cols=(id,a,max)=>{$(id).innerHTML=a.map(p=>`<div tabindex="0" data-tip="${esc(p.tip)}"><u><b>${esc(p.cap)}</b><i style="height:${max?p.v/max*84:0}%"></i></u>${esc(p.x)}</div>`).join("")};
// Small charts read at a glance. Each returns HTML; the numbers are always written next to the marks too.
// One whole split into parts [name, value, class]: a bar, and a list with every part's count and share.
const split=(P,word)=>{const all=P.reduce((n,p)=>n+p[1],0),pc=v=>Math.round(v/all*100)+"%";return all?`<div class="sp" aria-hidden="true">${P.filter(p=>p[1]).map(([n,v,c])=>`<i class="${c}" style="flex-grow:${v}" data-tip="${pc(v)}|${n}, ${s_(v,word)}"></i>`).join("")}</div><ul class="spl">${P.map(([n,v,c])=>`<li><i class="${c}"></i><span>${n}</span><b>${v}</b><small>${pc(v)}</small></li>`).join("")}</ul>`:""};
// Named bars on one scale [name, value, text shown]: this against that
const versus=(P,max=Math.max(...P.map(p=>p[1])))=>P.map(([n,v,t],i)=>`<div class="hb vs${i?" dim":""}"><span>${n}</span><strong>${t}</strong><u><i style="width:${max?v/max*100:0}%"></i></u></div>`).join("");
// The 24 hours of a day as one strip, darker where more happens
const ribbon=(H,tip)=>{const mx=Math.max(...H,1);return`<div class="rb">${H.map((v,i)=>`<i data-tip="${tip(v,i)}" style="--p:${v?20+Math.round(v/mx*80):0}%"></i>`).join("")}</div><div class="rbx" aria-hidden="true"><span>12am</span><span>6am</span><span>Noon</span><span>6pm</span><span>12am</span></div>`};
let itab="habits";
function drawInsights(real){
  const health=itab==="health",name=SPAN.find(x=>x[0]===span)[1];
  for(const b of $("itab").children)b.setAttribute("aria-pressed",b.dataset.v===itab);
  if(!$("span").children.length)$("span").innerHTML=SPAN.map(([n,t])=>`<button data-n="${n}">${t}</button>`).join("");
  for(const b of $("span").children)b.setAttribute("aria-pressed",+b.dataset.n===span);
  $("pick").hidden=health;$("hpick").hidden=$("ihealth").hidden=!health;
  if(health){$("stats").hidden=$("charts").hidden=$("demo").hidden=true;return drawHealthIns(real,plus(monday(today),-(span-1)*7),name)}
  // Insights covers the habits being tracked now; one set aside leaves every part of it and comes back with its history.
  const src=demo?sample():real.filter(h=>!h.paused);if(sel!=="all"&&!src.some(h=>h.id===sel))sel="all";
  const one=src.find(h=>h.id===sel),list=one?[one]:src,wk0=monday(today),a=plus(wk0,-(span-1)*7),P=$("pick");
  const opts=[{id:"all",name:"All habits"},...src],sig=opts.map(o=>o.id+o.name).join("|");
  if(P.dataset.s!==sig){P.dataset.s=sig;P.innerHTML=opts.map(o=>`<button data-id="${esc(o.id)}">${esc(o.name)}</button>`).join("")}
  for(const b of P.children)b.setAttribute("aria-pressed",b.dataset.id===sel);
  $("charts").style.cssText=one?tint(one):"";
  const logged=new Set(real.flatMap(h=>Object.keys(h.done).filter(k=>h.done[k]===true))).size;
  $("demo").hidden=!demo&&(logged>=14||!ready);$("demo").firstChild.textContent=demo?"Sample data. Your own check-ins are untouched.":`You have ${s_(logged,"day")} logged. These charts get useful after about two weeks.`;$("demob").textContent=demo?"Back to my data":"Preview with sample data";
  const now=rate(list,a,today),old=rate(list,plus(a,-span*7),plus(today,-span*7)),who=one?one.name:"your habits";
  $("find").textContent=now.pct===null?(one?"No ticks for "+one.name+" yet":"Your insights start with the first full day"):one?`${one.name}: ${now.pct}% of planned days done`:`You did ${now.pct}% of your habits`;
  $("charts").hidden=$("stats").hidden=now.pct===null;if(now.pct===null){$("delta").textContent="Tick a habit on Today and this page begins to fill in.";return}
  const df=old.pct===null||now.pct===null?null:now.pct-old.pct;
  $("delta").textContent=now.pct===null?"":`Over the last ${span===52?"year":name}. `+(df===null?"":df===0?"The same as the period before.":s_(Math.abs(df),"point")+(df>0?" up on":" down on")+" the period before.");
  const st=start(list),all=one?stats(one):run(together(list),st),per=run(one?(k,d)=>val(one,k,d):together(list),st&&st<key(a)?key(a):st),dow=DOW.map((x,i)=>({x,...rate(list,a,today,d=>wd(d)===i)})),rk=dow.filter(d=>d.of).sort((p,q)=>q.pct-p.pct);
  $("stats").innerHTML=[[all.cur,one?"day streak now":"full days in a row"],[per.best,"best streak in this period"],[now.hit,one?"days done in this period":"ticks in this period"],[one?all.score+"%":per.sum,one?"habit strength today":"full days in this period"]].map(([p,q])=>`<div><b>${p}</b><span>${q}</span></div>`).join("");
  $("charts").classList.toggle("one",!!one);if(one)drawOne(one,a,rk,all);
  const weeks=[...Array(span)].map((_,i)=>{const w=plus(a,i*7),r=rate(list,w,plus(w,6));return{w,...r,v:r.pct,x:fmt(w,MD),tip:`Week of ${fmt(w,MD)}, ${r.hit} of ${r.of}`}});
  const top=weeks.filter((w,i)=>w.of&&(i<span-1||!weeks.slice(0,-1).some(x=>x.of))).sort((p,q)=>q.pct-p.pct)[0];
  $("trendt").textContent=top?`Best week began ${fmt(top.w,MD)}, at ${top.pct}%`:"Appears after your first full day";line($("trend"),weeks,240,"Completion by week for "+who);
  $("dowt").textContent="% of planned days done"+(()=>{const hi=rk.filter(d=>d.pct===rk[0].pct),lo=rk.filter(d=>d.pct===rk.at(-1).pct);if(rk.length<2||rk[0].pct===rk.at(-1).pct)return"";const t=[hi.length===1&&hi[0].x+" is strongest",lo.length===1&&lo[0].x+" is hardest"].filter(Boolean).join(", ");return t&&". "+t})();
  cols("dow",dow.map(d=>({x:d.x,v:d.pct||0,cap:d.of?d.pct:"",tip:d.of?`${d.pct}%|${d.x}, ${d.hit} of ${d.of}`:`No data|${d.x}`})),100);
  $("byt").textContent=one?one.name+" next to your other habits":"Share of planned days done";$("habs").innerHTML=src.map(h=>({h,r:rate([h],a,today)})).sort((p,q)=>(q.r.pct??-1)-(p.r.pct??-1)).map(({h,r})=>`<div class="hb${one&&one.id!==h.id?" dim":""}" style="${tint(h)}" tabindex="0" data-tip="${r.of?r.pct+"%":"No data"}|${esc(h.name)}, ${r.hit} of ${r.of}"><span>${esc(h.name)}</span><strong>${r.of?r.pct+"%":"No data yet"}</strong><u><i style="width:${r.pct||0}%"></i></u></div>`).join("");
  const H=Array(24).fill(0);let n=0;for(const h of list)for(const[k,t]of Object.entries(h.at))if(k>=key(a)&&h.done[k]===true){H[Math.min(23,Math.floor(t/60))]++;n++}
  const hr=i=>(i%12||12)+(i%24<12?"am":"pm"),three=H.map((_,i)=>i>21?-1:H[i]+H[i+1]+H[i+2]),hi=three.indexOf(Math.max(...three));
  $("todt").textContent=n?`${Math.round(three[hi]/n*100)}% of ticks fall between ${hr(hi)} and ${hr(hi+3)}`:"Fills in as you tick habits on the day";
  $("tod").innerHTML=ribbon(H,(v,i)=>`${s_(v,"tick")}|${hr(i)} to ${hr(i+1)}`);
  const strong=list.filter(first);sync($("strength"),strong,()=>el('<div><h3></h3><div class="plot" tabindex="0" role="group"></div></div>'),(e,h)=>{e.firstChild.textContent=h.name});
  strong.forEach((h,i)=>{
    const e=$("strength").children[i],by={};stats(h,(k,v)=>by[k]=v);
    line(e.lastChild,weeks.map(({w,x})=>{const d=plus(w,6)<today?plus(w,6):today,v=by[key(d)];return{v:v===undefined?null:Math.round(v*100),x,tip:fmt(d,MD)}}),130,"Strength of "+h.name);
  });
  const R=one?(one.log?one:null):src.find(h=>h.id==="read"&&h.log),get=k=>!R?[]:demo&&R.id==="read"?demoEntries(k,R):entries(k,R.id),log=logged_(get,a,today),timed=!!one&&log.length>0;
  $("dowh").textContent="Your week by day";$("todh").textContent="When you tick";
  $("byh").hidden=!!one;for(const c of["saidc","backc","splitc","lastc"])$(c).hidden=!one;$("runc").hidden=!one;$("tmore").hidden=!timed;
  year(list,one,timed?k=>get(k).reduce((n,e)=>n+e.m,0):null);habitMap(one?[]:list);drawLogged(R,a,get,log);
  if(one)drawRuns(one,a);
  if(timed)drawTime(a,log);
  $("table").innerHTML=`<thead><tr><th>Week of</th>${list.map(h=>`<th>${esc(h.name)}</th>`).join("")}<th>Done</th>${R?`<th>${one?"Time":esc(R.name)+" time"}</th>`:""}</tr></thead><tbody>`+weeks.filter(w=>w.of).reverse().map(w=>`<tr><td>${fmt(w.w,{...MD,year:"numeric"})}</td>${list.map(h=>{const r=rate([h],w.w,plus(w.w,6));return`<td>${r.of?r.hit+" of "+r.of:""}</td>`}).join("")}<td>${w.pct}%</td>${R?`<td>${hm(plain(log.filter(e=>e.k>=key(w.w)&&e.k<=key(plus(w.w,6)))))}</td>`:""}</tr>`).join("")+"</tbody>";
}
// Calendar frame for a whole year (weekdays down, weeks across), shared by the habit and health heat maps.
function yearFrame(y){
  const a=monday(new Date(y,0,1)),n=Math.round((monday(new Date(y,11,31))-a)/6048e5)+1,cols=`repeat(${n},minmax(9px,13px))`;
  let months="",seen=-1;
  for(let c=0;c<n;c++){const m=plus(a,c*7+6);if(m.getMonth()!==seen){seen=m.getMonth();if(c<n-1)months+=`<span style="grid-column:${c+1}">${fmt(m,{month:"short"})}</span>`}}
  const days=`<div class="hd" aria-hidden="true">${DOW.map((x,i)=>`<span>${i%2?"":x}</span>`).join("")}</div>`;
  return{a,n,wrap:(cells,label)=>`<div class="scroll"><div class="hw">${days}<div><div class="hx" aria-hidden="true" style="grid-template-columns:${cols}">${months}</div><div class="hg" role="img" aria-label="${label}" style="grid-template-columns:${cols}">${cells}</div></div></div></div>`};
}
// ---- Health insights: each measure has its own, because a good night, a glass and a workout mean different things ----
const HMET=[["sleep","Sleep","light-dark(#8a9a1e,#b9c654)"],["water","Water","light-dark(#1f9fb4,#55c4d6)"],["steps","Steps","light-dark(#53a062,#7cc98a)"],["wo","Workouts","light-dark(#0f766e,#5fd0c0)"]];let hmet="sleep";
const r1=v=>Math.round(v*10)/10,hv=(H,m)=>m==="wo"?H.wo.length:H[m],hu=(m,v)=>m==="sleep"?r1(v)+" h":m==="water"?r1(v)+(r1(v)===1?" glass":" glasses"):m==="steps"?Math.round(v).toLocaleString()+" steps":s_(v,"workout");
// Logged days of a measure from a to b, oldest first. A 0 counts as not logged. Water and steps leave today out
// until the goal is reached, because the day isn't over.
const hlog=(m,a,b,goal)=>{const L=[],tk=key(today);for(let d=a;d<=b;d=plus(d,1)){const k=key(d),v=hv(healthOf(k),m);if(v>0&&(k!==tk||m==="sleep"||m==="wo"||v>=goal))L.push({k,d,v})}return L};
const hcard=(h,sub,html)=>`<div class="card"><h2>${h}</h2><p class="sub">${sub}</p><div class="plot">${html}</div></div>`;
const wdays=(vals,show,tip)=>{const mx=Math.max(...vals.map(v=>v||0));return`<div class="cols">${vals.map((v,i)=>`<div tabindex="0" data-tip="${v?tip(v):"Nothing logged"}|${DOW[i]}"><u><b>${v?show(v):""}</b><i style="height:${mx?(v||0)/mx*84:0}%"></i></u>${DOW[i]}</div>`).join("")}</div>`};
// The last 30 days, one mark each: bars that turn solid at the goal, or (sleep) dots against the 7 to 9 hour band
function days30(m,goal){
  const D=[...Array(30)].map((_,i)=>{const d=plus(today,i-29);return{d,v:hv(healthOf(key(d)),m)}}),dot=m==="sleep",lo=dot?Math.min(4,...D.filter(x=>x.v).map(x=>Math.floor(x.v))):0,hi=dot?Math.max(10,...D.map(x=>Math.ceil(x.v))):Math.max(goal*1.15,...D.map(x=>x.v)),y=v=>(v-lo)/(hi-lo)*100;
  return`<div class="d30${dot?" dot":""}" role="img" aria-label="Last 30 days, ${D.filter(x=>x.v>=goal).length} at your goal">${dot?`<em class="band" style="bottom:${y(7)}%;height:${y(9)-y(7)}%"></em>`:`<em class="goal" style="bottom:${y(goal)}%"></em>`}${D.map(({d,v})=>`<div data-tip="${v?hu(m,v):"Nothing logged"}|${fmt(d,MD)}">${v?`<i class="${(dot?v>=7&&v<=9:v>=goal)?"":"lo"}" style="${dot?"bottom":"height"}:${y(v)}%"></i>`:""}</div>`).join("")}</div><div class="rbx" aria-hidden="true"><span>${fmt(D[0].d,MD)}</span><span>${fmt(D[15].d,MD)}</span><span>Today</span></div>`;
}
function drawHealthIns(real,a,name){
  const G=plannerOf().goals,m=hmet,goal=G[m==="wo"?"workouts":m],[,label,col]=HMET.find(x=>x[0]===m),per=span===52?"year":name,A=hlog(m,a,today,goal),was=hlog(m,plus(a,-span*7),plus(today,-span*7),goal),R=healthSum(A,goal),W=healthSum(was,goal);
  if(!$("hpick").children.length)$("hpick").innerHTML=HMET.map(([m,t])=>`<button data-m="${m}">${t}</button>`).join("");
  for(const b of $("hpick").children)b.setAttribute("aria-pressed",b.dataset.m===m);
  $("ihealth").style.setProperty("--m",col);
  // every measure plus journal days, for the chosen period
  const ks=[];for(let d=a;d<=today;d=plus(d,1))ks.push(key(d));
  const avg=x=>healthSum(hlog(x,a,today,G[x]),1).avg||0,allw=ks.flatMap(k=>healthOf(k).wo),notes=ks.filter(k=>noteOf(k).trim()).length;
  const tiles=(id,T)=>$(id).innerHTML=T.map(([p,q])=>`<div><b>${p}</b><span>${q}</span></div>`).join("");
  tiles("hstat",[[hu("sleep",avg("sleep")),"average sleep a night"],[r1(avg("water")),"glasses of water a day"],[Math.round(avg("steps")).toLocaleString(),"steps a day on average"],[allw.length,`workouts, ${hm(plain(allw))} in all`],[notes,s_(notes,"day").replace(/^\d+ /,"")+" with a journal note"]]);
  $("hbody").hidden=!R.n;
  if(!R.n){$("find").textContent="Nothing logged for "+label.toLowerCase()+" yet";$("delta").textContent=`Log it on the Health page and this page begins to fill in. It shows the last ${per}.`;return}
  const L=[],C=[],diff=(v,o,u)=>!o?"":Math.abs(v-o)<(m==="steps"?50:.05)?" The same as the period before.":` ${u(Math.abs(v-o))} ${v>o?"more":"less"} than the period before.`;
  const by=new Map(A.map(x=>[x.k,x.v])),st=run(k=>by.get(k)>=goal||undefined,A[0].k),top=A.reduce((x,y)=>y.v>x.v?y:x),low=A.reduce((x,y)=>y.v<x.v?y:x);
  const we=R.week!==null&&R.end!==null?R.end-R.week:null,wend=(P,u)=>C.push(hcard(P[0],P[1],versus([[P[2],R.week,u(R.week)],[P[3],R.end,u(R.end)]])));
  const met=[`${R.met} of ${R.n}`,`${m==="sleep"?"nights":"days"} at your goal of ${hu(m,goal)}`];
  const recent=hlog(m,plus(today,-27),today,goal),rs=healthSum(recent,goal),bs=healthSum(hlog(m,plus(today,-55),plus(today,-28),goal),goal),late=(u,small)=>{if(rs.n>6&&bs.n>6&&span!==4)L.push(["Lately",Math.abs(rs.avg-bs.avg)<small?`${u(rs.avg)} a day in the last 4 weeks, about the same as the 4 weeks before.`:`${u(rs.avg)} a day in the last 4 weeks, ${u(Math.abs(rs.avg-bs.avg))} ${rs.avg>bs.avg?"up":"down"} on the 4 weeks before.`])};
  const count=(p,q=1e9)=>A.filter(x=>x.v>=p&&x.v<q).length;
  if(m==="sleep"){
    $("find").textContent=`You sleep ${hu(m,R.avg)} a night`;
    tiles("hnum",[met,[R.swing===null?"-":hu(m,R.swing),"usual change from one night to the next"],[hu(m,low.v),`shortest night, ${fmt(low.d,MD)}`],[hu(m,top.v),`longest night, ${fmt(top.d,MD)}`]]);
    L.push(["Enough sleep",`${R.avg<7?"Your average is under":R.avg>9?"Your average is over":"Your average is inside"} the 7 to 9 hours advised for adults. ${s_(count(0,7),"night")} of ${R.n} ${count(0,7)===1?"was":"were"} shorter.`]);
    if(R.swing!==null)L.push(["Steady sleep",R.swing<=1?`Your nights are steady, changing by about ${hu(m,R.swing)} from one to the next. Regular sleep matters as well as long sleep.`:`Your nights usually change by ${hu(m,R.swing)} from one to the next. Regular sleep matters as well as long sleep.`]);
    if(we!==null)L.push(["Weekends",we>=.75?`You sleep ${hu(m,we)} longer at weekends, often a sign that weeknights run short.`:we<=-.75?`You sleep ${hu(m,-we)} less at weekends.`:"Weeknights and weekends are about the same."]);
    // habits after a full night against a short one
    const on=real.filter(h=>!h.paused),full=rate(on,a,today,d=>by.get(key(d))>=goal),sh=rate(on,a,today,d=>by.get(key(d))<goal);
    if(R.met>4&&R.n-R.met>4&&full.of&&sh.of){L.push(["Sleep and your habits",Math.abs(full.pct-sh.pct)<5?"So far you do about as many habits after a short night as after a full one.":`You did ${full.pct}% of your habits after a night at your goal and ${sh.pct}% after a shorter one. They may go together without one causing the other.`]);C.push(hcard("Habits the day after","Share of planned habits done",versus([[`After ${hu(m,goal)} or more`,full.pct,full.pct+"%"],["After a shorter night",sh.pct,sh.pct+"%"]],100)))}
    C.unshift(hcard("Last 30 nights","Each dot is a night. The band is 7 to 9 hours",days30(m,goal)),hcard("How long your nights are","Every night you logged in this period",split([["7 to 9 hours",A.filter(x=>x.v>=7&&x.v<=9).length,"l4"],["Under 7 hours",count(0,7),"l2"],["Over 9 hours",A.filter(x=>x.v>9).length,"l1"]],"night")));
    if(we!==null)wend(["Weeknights and weekends","Average hours, by the morning you woke up","Monday to Friday","Saturday and Sunday"],v=>hu(m,v));
  }else if(m==="water"){
    const near=count(goal*.75,goal),gym=A.filter(x=>healthOf(x.k).wo.length),calmd=A.filter(x=>!healthOf(x.k).wo.length),g=healthSum(gym,goal).avg,c=healthSum(calmd,goal).avg;
    $("find").textContent=`You drink ${hu(m,R.avg)} a day`;
    tiles("hnum",[met,[st.cur,"days in a row at your goal"],[st.best,"best run at your goal"],[top.v,`glasses on your best day, ${fmt(top.d,MD)}`]]);
    if(near)L.push(["Almost there",`On ${s_(near,"day")} you got at least three quarters of the way. A little more would have reached your goal.`]);
    if(we!==null)L.push(["Weekends",Math.abs(we)<.5?"Weekdays and weekends are about the same.":`You drink ${hu(m,Math.abs(we))} ${we>0?"more":"less"} at weekends.`]);
    late(v=>hu(m,v),.3);
    L.push(["Good to know","Needs differ from person to person, and rise with heat and exercise. Food and other drinks count too."]);
    C.push(hcard("An average day",`${hu(m,R.avg).replace(/ .*/,"")} of ${goal} glasses`,`<div class="cups" role="img" aria-label="${r1(R.avg)} of ${goal} glasses">${[...Array(goal)].map((_,i)=>`<i style="--f:${Math.round(Math.max(0,Math.min(1,R.avg-i))*100)}%"></i>`).join("")}</div>`),
      hcard("How close you get","Every day you logged in this period",split([["Goal reached",R.met,"l4"],["Almost, three quarters or more",near,"l3"],["Halfway or more",count(goal*.5,goal*.75),"l2"],["Less than half",count(0,goal*.5),"l1"]],"day")),
      hcard("Your week by day","Average glasses",wdays(R.days,r1,v=>hu(m,v))));
    if(gym.length>2&&calmd.length>2)C.push(hcard("Workout days","Average glasses on days with and without a workout",versus([["With a workout",g,hu(m,g)],["Without one",c,hu(m,c)]])));
    else if(we!==null)wend(["Weekdays and weekends","Average glasses","Monday to Friday","Saturday and Sunday"],v=>hu(m,v));
  }else if(m==="steps"){
    const ds=R.days.map((v,i)=>({v,x:DOW[i]})).filter(d=>d.v!==null).sort((p,q)=>q.v-p.v);
    $("find").textContent=`You walk ${hu(m,R.avg)} a day`;
    tiles("hnum",[met,[st.cur,"days in a row at your goal"],[top.v.toLocaleString(),`steps on your best day, ${fmt(top.d,MD)}`],[plain(A,x=>x.v).toLocaleString(),"steps in all"]]);
    L.push(["The 7,000 mark",`You passed 7,000 steps on ${count(7000)} of ${s_(R.n,"day")}. Studies see much of the health benefit by about there.`]);
    if(ds.length>1&&ds[0].v-ds.at(-1).v>500)L.push(["Across the week",`${ds[0].x} is your busiest day (${Math.round(ds[0].v).toLocaleString()}), ${ds.at(-1).x} the quietest (${Math.round(ds.at(-1).v).toLocaleString()}). A short walk on ${ds.at(-1).x} would even it out.`]);
    if(we!==null)L.push(["Weekends",Math.abs(we)<500?"Weekdays and weekends are about the same.":`You walk ${hu(m,Math.abs(we))} ${we>0?"more":"less"} at weekends.`]);
    late(v=>hu(m,v),300);
    C.push(hcard("Last 30 days",`The line is your goal of ${goal.toLocaleString()}. Solid bars reached it`,days30(m,goal)),
      hcard("How active your days are","Every day you logged in this period",split([["7,000 steps or more",count(7000),"l4"],["5,000 to 6,999",count(5000,7000),"l3"],["Under 5,000",count(0,5000),"l1"]],"day")),
      hcard("Your week by day","Average steps, in thousands",wdays(R.days,v=>r1(v/1000),v=>hu(m,v))));
    if(we!==null)wend(["Weekdays and weekends","Average steps","Monday to Friday","Saturday and Sunday"],v=>Math.round(v).toLocaleString());
  }else{
    const wo=A.flatMap(({k,d})=>healthOf(k).wo.map(w=>({...w,k,d}))),sum=plain(wo),wk=[...Array(span)].map((_,i)=>{const w=plus(a,i*7),E=wo.filter(x=>x.d>=w&&x.d<=plus(w,6));return{w,n:E.length,m:plain(E)}}).filter(x=>x.w>=monday(A[0].d)),hit=wk.filter(x=>x.n>=goal).length;
    const T={};for(const w of wo){const t=T[w.t]??={n:0,m:0};t.n++;t.m+=w.m}
    const types=Object.entries(T).sort((x,y)=>y[1].m-x[1].m),dn=Array(7).fill(0);for(const w of wo)dn[wd(w.d)]++;
    const since=Math.round((today-A.at(-1).d)/864e5),gap=Math.max(0,since-1,...A.slice(1).map((x,i)=>Math.round((x.d-A[i].d)/864e5)-1)),m4=plain(wo.filter(x=>x.d>plus(today,-28)))/Math.max(1,Math.min(4,Math.ceil((today-A[0].d)/6048e5))),last=wk.slice(-12),mx=Math.max(180,...last.map(x=>x.m));
    $("find").textContent=`${s_(wo.length,"workout")}, ${hm(sum)}`;
    tiles("hnum",[[`${hit} of ${wk.length}`,`weeks at your goal of ${goal}`],[hm(Math.round(sum/wo.length)),"in an average workout"],[since,since===1?"day since the last one":"days since the last one"],[gap,"days in your longest break"]]);
    L.push(["Active minutes",`About ${Math.round(m4)} minutes a week over the last 4 weeks. The WHO suggests at least 150 of moderate activity.`]);
    L.push(["What you do most",types.length>1?`${types[0][0]}, with ${hm(types[0][1].m)} over ${s_(types[0][1].n,"workout")}. Then ${types[1][0]}, with ${hm(types[1][1].m)}.`:`Only ${types[0][0]} so far. The WHO also suggests strength work on 2 days a week.`]);
    const b=Math.max(...dn),bd=DOW.filter((_,i)=>dn[i]===b);if(wo.length>4&&bd.length<3)L.push(["Your workout days",`${bd.join(" and ")} most often. ${dn.includes(0)?"Nothing yet on "+DOW.filter((_,i)=>!dn[i]).join(", ")+".":"Every weekday has had one."}`]);
    L.push(["Keeping it up",since>7?`The last one was ${since} days ago. A short one starts the week again.`:`Your longest break was ${s_(gap,"day")}.`]);
    C.push(hcard("Minutes each week",`Last ${last.length===1?"week":last.length+" weeks"}. The line is 150 minutes, solid bars reached it`,`<div class="d30 wk" role="img" aria-label="Minutes each week, ${last.filter(x=>x.m>=150).length} of ${last.length} reached 150"><em class="goal" style="bottom:${150/mx*100}%"></em>${last.map(x=>`<div data-tip="${hm(x.m)}|Week of ${fmt(x.w,MD)}, ${s_(x.n,"workout")}">${x.m?`<i class="${x.m>=150?"":"lo"}" style="height:${x.m/mx*100}%"></i>`:""}</div>`).join("")}</div><div class="rbx" aria-hidden="true"><span>${fmt(last[0].w,MD)}</span><span>This week</span></div>`),
      hcard("What you do","Time on each kind of workout",types.map(([t,x])=>`<div class="hb" data-tip="${hm(x.m)}|${esc(t)}, ${s_(x.n,"workout")}"><span>${esc(t)}</span><strong>${hm(x.m)}</strong><u><i style="width:${x.m/types[0][1].m*100}%"></i></u></div>`).join("")),
      hcard("Your workout days","Workouts on each weekday",wdays(dn,v=>v,v=>s_(v,"workout"))),
      hcard("Weeks at your goal",`${goal} or more workouts. ${hit} of ${s_(wk.length,"week")}`,`<div class="wks" role="img" aria-label="${hit} of ${s_(wk.length,"week")} at your goal">${wk.map(x=>`<i class="${x.n>=goal?"y":x.n?"p":""}" data-tip="${s_(x.n,"workout")}|Week of ${fmt(x.w,MD)}">${x.n||""}</i>`).join("")}</div>`));
  }
  $("delta").textContent=`Over the last ${per}.`+(m==="wo"?(was.length?diff(plain(A.flatMap(x=>healthOf(x.k).wo)),plain(was.flatMap(x=>healthOf(x.k).wo)),hm):""):diff(R.avg,W.avg,v=>hu(m,v)));
  said("hsaid",L);$("hcards").innerHTML=C.join("");
  const weeks=[...Array(span)].map((_,i)=>{const w=plus(a,i*7),x=fmt(w,MD),r=healthSum(A.filter(e=>e.d>=w&&e.d<=plus(w,6)),goal);return{w,x,r,v:r.n?Math.min(100,Math.round(100*r.avg/goal)):null,tip:`Week of ${x}, average ${hu(m,r.avg||0)} on ${s_(r.n,"day")}`}});
  $("htrendc").hidden=m==="wo";line($("htrend"),weeks,200,label+" as a share of the goal, by week");
  const wt=x=>A.filter(e=>e.d>=x.w&&e.d<=plus(x.w,6)).flatMap(e=>healthOf(e.k).wo);
  $("htable").innerHTML=`<thead><tr><th>Week of</th>${m==="wo"?"<th>Workouts</th><th>Time</th>":"<th>Average</th><th>Days at your goal</th>"}</tr></thead><tbody>`+weeks.filter(x=>x.r.n).reverse().map(x=>`<tr><td>${fmt(x.w,{...MD,year:"numeric"})}</td>${m==="wo"?`<td>${wt(x).length}</td><td>${hm(plain(wt(x)))}</td>`:`<td>${hu(m,x.r.avg)}</td><td>${x.r.met} of ${x.r.n}</td>`}</tr>`).join("")+"</tbody>";
  const y=pyear,tk=key(today),{a:y0,n,wrap}=yearFrame(y),dg=m==="wo"?1:goal;let cells="",hits=0;
  for(let i=0;i<n*7;i++){
    const d=plus(y0,i),k=key(d);if(d.getFullYear()!==y){cells+='<i class="f"></i>';continue}
    if(k>tk){cells+=`<i class="n" data-tip="Not yet|${fmt(d,MD)}"></i>`;continue}
    const v=hv(healthOf(k),m),q=v?Math.min(4,Math.ceil(4*v/dg)):0;if(v>=dg)hits++;
    cells+=`<i class="${q?"l"+q:""}${k===tk?" t":""}" data-tip="${v?hu(m,v):"Nothing logged"}|${fmt(d,MD)}"></i>`;
  }
  const yt=`${label} in ${y}: `+(m==="wo"?"a workout on ":"goal reached on ")+s_(hits,"day");$("hyt").textContent=yt;$("hys").textContent=m==="wo"?"Filled days had a workout":"The stronger the colour, the closer to your goal";$("hyear").innerHTML=wrap(cells,yt);
  const sc=$("hyear").querySelector(".scroll");sc.scrollLeft=sc.scrollWidth;sc.tabIndex=sc.scrollWidth>sc.clientWidth+1?0:-1;
}
// Heat map for every habit: a normal calendar heat map per habit (weekdays down, weeks across) for the
// whole of this year, Jan to Dec. Hidden when one habit is picked.
function habitMap(list){
  const card=$("mapc");card.hidden=!list.length;if(card.hidden)return;
  const y=pyear,tk=key(today),{a,n,wrap}=yearFrame(y);
  card.querySelector("h2").textContent="Every habit in "+y;
  $("hmap").innerHTML=list.map(h=>{
    let cells="",done=0;
    for(let i=0;i<n*7;i++){
      const d=plus(a,i),k=key(d),v=val(h,k,d),before=k<born(h);
      if(d.getFullYear()!==y){cells+='<i class="f"></i>';continue}
      if(v===true)done++;
      const [cls,tip]=k>tk?["n","Not yet"]:before?["b","Before you started"]:v===true?["y","Done"]:v==="rest"?["r","Rest day"]:v==="off"?["o","Not planned"]:["","Not done"];
      cells+=`<i class="${cls}${k===tk?" t":""}" data-tip="${tip}|${fmt(d,MD)}"></i>`;
    }
    return `<div class="hm" style="${tint(h)}"><h3>${esc(h.name)} <small>${s_(done,"day")} done</small></h3>${wrap(cells,`${esc(h.name)}: done on ${s_(done,"day")} in ${y}`)}</div>`;
  }).join("");
  for(const s of $("hmap").querySelectorAll(".scroll")){s.scrollLeft=s.scrollWidth;s.tabIndex=s.scrollWidth>s.clientWidth+1?0:-1}
}
const KEY=(...a)=>["<span><u></u>None</span>",...a.map((t,i)=>`<span><u><i class="q${i+1}" style="height:${[33,66,85,100][i]}%"></i></u>${t}</span>`)].join("");
function year(list,one,mins){
  const w=$("hist").clientWidth;if(!w)return;
  const n=span,cal=n===4,cw=Math.max(15,(w+3)/n-3),a=plus(monday(today),-(n-1)*7),tk=key(today);
  let cells="",months="",last=-9,seen=-1,total=0;
  for(let c=0;c<n;c++){
    const m=plus(a,c*7);
    if(!cal&&m.getMonth()!==seen&&(c-last)*(cw+3)>=36&&c<n-1){months+=`<span style="left:${c/n*100}%">${fmt(m,{month:"short"})}</span>`;last=c}seen=m.getMonth();
    for(let i=0;i<7;i++){
      const d=plus(m,i),k=key(d),x=list.filter(h=>h.done[k]===true).length,r=!x&&list.some(h=>h.done[k]==="rest"),of=list.filter(h=>h.done[k]===true||(k>=born(h)&&!val(h,k,d))).length,pc=of?Math.round(x/of*100):0,M=mins&&k<=tk?mins(k):0,band=M>59?4:M>29?3:M>14?2:1,q=mins?"q"+band:one?"":pc>99?"q4":pc>66?"q3":pc>33?"q2":"q1";total+=x;
      cells+=`<div class="${k>tk?"f":r?"r":""}${k===tk?" t":""}" data-tip="${mins&&M?hm(M):one?(x?(mins?"Done, no time logged":"Done"):r?"Rest day":"Not done"):r?"Rest day":pc+"%"}|${fmt(d,MD)}${one||r?"":", "+x+" of "+of+" done"}">${mins?(M?`<i class="${q}" style="height:${[33,66,85,100][band-1]}%"></i>`:""):x?`<i class="${q}" style="height:${pc}%"></i>`:""}</div>`;
    }
  }
  $("key").hidden=!!one&&!mins;$("key").innerHTML=mins?KEY("Under 15 min","15 to 29 min","30 to 59 min","1 h or more"):KEY("1 to 33%","34 to 66%","67 to 99%","100%");$("yeart").textContent=mins?"Colour and fill both show how much time you logged that day":one?"Filled squares are days you did it":"Colour and fill both show how much of each day's plan you did";
  if(cal)months=DOW.map((x,i)=>`<span style="left:${i/7*100}%">${x}</span>`).join("");
  const G=$("grid"),S=$("gs");G.className=cal?"cal":"";G.style.gridTemplateColumns=`repeat(${cal?7:n},minmax(0,1fr))`;G.style.setProperty("--h",(cal?44:Math.min(cw,30))+"px");$("gw").style.width=cal?"100%":n*(cw+3)-3+"px";G.innerHTML=cells;$("months").innerHTML=months;S.scrollLeft=S.scrollWidth;S.tabIndex=S.scrollWidth>S.clientWidth+1?0:-1;
  $("yearh").textContent=n===52?"Your year":"Your last "+n+" weeks";
  $("grid").setAttribute("aria-label",`Last ${n} weeks: ${total} check-ins. Weekly numbers are in the table below.`);
}
function drawMilestones(list){
  const st=start(list),all=run(together(list),st),ticks=list.reduce((n,h)=>n+stats(h).sum,0);let pw=0;
  if(st)for(let w=monday(from(st));plus(w,6)<=today;w=plus(w,7)){const g=together(list),v=[...Array(7)].map((_,i)=>g(key(plus(w,i))));if(v.every(Boolean)&&v.includes(true))pw++}
  const groups=[{name:"All together",color:0,items:[[1,ticks,"First tick","tick"],[100,ticks,"100 ticks","tick"],[500,ticks,"500 ticks","tick"],[10,all.sum,"10 full days","day"],[1,pw,"Perfect week","week"],[4,pw,"4 perfect weeks","week"]]},...list.map(h=>({name:h.name,color:h.color,items:Object.keys(MILE).map(m=>[+m,stats(h).best,m==="365"?"A full year":m+" days in a row","day"])}))];
  let won=0,of=0;
  $("meds").innerHTML=groups.map(g=>`<div class="card" style="${tint(g)}"><h2>${esc(g.name)}</h2><div class="meds">${g.items.map(([t,v,name,u])=>{
    const p=Math.min(1,v/t),ok=p>=1;of++;if(ok)won++;
    return`<div class="${ok?"won":""}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/>${ok||!v?"":`<circle class="fi" cx="50" cy="50" r="45" pathLength="100" stroke-dasharray="${p*100} 100" transform="rotate(-90 50 50)"/>`}<text x="50" y="51">${t}</text></svg><b>${name}</b><span>${ok?"Earned":Math.min(v,t)+" of "+s_(t,u)}</span></div>`}).join("")}</div></div>`).join("");
  $("mhead").textContent=won?`${won} of ${of} milestones earned`:"Your first milestone is one tick away";
}
function draw(){
  const list=habits();
  drawToday(list);drawHero(list);aiTick(list);drawTray(list);if(view==="health")drawHealth();if(view==="vision")drawVision();if($("log").open)drawLog();if(view==="calendar")drawCalendar(list);if(view==="insights")drawInsights(list);if(view==="milestones")drawMilestones(list);
}

function route(){
  const v=["health","vision","calendar","insights","milestones","settings"].find(x=>"#"+x===location.hash)||"today",go=()=>{
    const moved=v!==view;view=v;for(const x of["today","health","vision","calendar","insights","milestones","settings"])$("v-"+x).hidden=x!==v;
    for(const a of $("dock").querySelectorAll("a"))a.hash==="#"+v?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current");
    $("tt").hidden=true;draw();if(moved)scrollTo(0,0);
  };
  if(v!==view&&document.startViewTransition&&!calm.matches)document.startViewTransition(go);else go();
}
addEventListener("hashchange",route);

// Reading log: many entries a day, each with a topic and minutes
const hm=m=>m<60?m+" min":Math.floor(m/60)+" h"+(m%60?" "+m%60+" min":"");
// On Insights, sample data shows sample topic names
const topicName=id=>demo&&view==="insights"&&DEMO[id]||getTopicName(id);
// A fast second tap on Add must not press whatever sits under the closed panel
let quiet=0;addEventListener("click",e=>{if(Date.now()<quiet&&e.isTrusted){e.preventDefault();e.stopPropagation()}},true);
// lh: the habit whose log is open
let lday=null,lent=null,lastT=null,lastM=30,ltops=false,lh="read",lastH=null;
const latest=()=>{for(let i=0;i<60;i++){const e=entries(key(plus(today,-i)),lh).at(-1);if(e)return e}return null};
function openLog(k,mins,d){
  if(lastH!==lh){lastH=lh;lastT=null;lastM=30}
  if(lastT===null){const e=latest();if(e){lastT=e.t;lastM=e.m}}
  lday=k||key(today);lent=d?.ent||null;ltops=false;$("log").showModal();drawLog();
  $("ltopic").value=d?.topic||lastT||generalId(lh);if($("ltopic").selectedIndex<0)$("ltopic").selectedIndex=0;
  $("lmin").value=mins||lastM;$("lnew").value=d?.name||"";$("llearn").value=d?.learn||"";drawLog();$("lmain").scrollTop=0;
}
function drawAmount(){
  const m=Math.round(+$("lmin").value),ok=m>=1&&m<=1440;
  $("ladd").textContent=lent?"Save":ok?"Add "+hm(m):"Add entry";
  for(const b of $("lquick").children)b.setAttribute("aria-pressed",+b.dataset.n===m);
}
function drawLog(){
  const tk=key(today),T=$("ltopic"),h=habits(true).find(x=>x.id===lh),live=topics(false,lh),es=entries(lday,lh),d=from(lday);
  if(lent&&!es.some(e=>e.id===lent))lent=null;
  const was=T.value,cur=es.find(e=>e.id===lent),opts=[...live];if(cur&&!live.some(t=>t.id===cur.t))opts.push({id:cur.t,name:topicName(cur.t)});
  const sig=JSON.stringify(opts.map(t=>[t.id,t.name]));
  if(T.dataset.s!==sig){T.dataset.s=sig;T.replaceChildren(...opts.map(t=>new Option(t.name,t.id)),new Option("Add a new topic…","+"));T.value=was;if(T.selectedIndex<0)T.selectedIndex=0}
  $("lhead").textContent=ltops?"Your choices":h.id==="read"&&h.name==="Read"?"Reading log":h.name+" log";$("lhow").textContent=h.id==="read"?"How long did you read?":"How long?";
  $("lmain").hidden=ltops;$("ltop").hidden=!ltops;$("tdone").hidden=!ltops;$("ladd").hidden=ltops;$("ladd").disabled=!ready;$("lcancel").hidden=$("ldel").hidden=ltops||!lent;
  const name=lday===tk?"Today":lday===key(plus(today,-1))?"Yesterday":fmt(d,{weekday:"short",...MD}),sum=total(lday,lh);
  $("lsum").textContent=name+(sum?", "+hm(sum):"");$("lents").textContent=es.length?"Logged "+(lday===tk?"today":"that day"):"";$("lents").hidden=!es.length;
  const mo=monday(d),last=key(mo)===key(monday(today));$("lnext").disabled=last;$("lnext").style.opacity=last?.5:1;
  if(!$("lweek").children.length)$("lweek").innerHTML='<button type="button"><small></small><span></span><i></i></button>'.repeat(7);
  [...$("lweek").children].forEach((b,i)=>{const x=plus(mo,i),k=key(x),n=total(k,lh);b.dataset.k=k;b.disabled=k>tk;b.className=n?"has":"";b.children[0].textContent=DOW[i];b.children[1].textContent=x.getDate();b.setAttribute("aria-pressed",k===lday);b.setAttribute("aria-label",fmt(x,LONG)+(n?", "+hm(n)+" logged":""))});
  $("lbare").hidden=!!es.length||!bareTick(lday,lh);$("lnewl").hidden=T.value!=="+";drawAmount();
  sync($("llist"),es.map(e=>({...e,color:0})),()=>el('<div class="ent"><button type="button" class="eb"><strong></strong><span></span><em></em></button><button type="button" class="ex">Delete</button></div>'),(w,x)=>{
    const e=w.firstChild;w.classList.toggle("cur",x.id===lent);
    const n=topicName(x.t);w.lastChild.setAttribute("aria-label","Delete "+hm(x.m)+" of "+n);e.children[0].textContent=n;e.children[1].textContent=hm(x.m);e.children[2].textContent=x.n;e.children[2].hidden=!x.n;
    e.setAttribute("aria-label","Edit "+hm(x.m)+" of "+n+(x.n?": "+x.n:""));e.title="Tap to edit";
  });
  sync($("tlist"),live.map(t=>({...t,color:0})),()=>el('<div class="tp"><input maxlength="40" autocomplete="off"><button type="button">Remove</button></div>'),(e,t)=>{
    const f=e.firstChild;if(f!==document.activeElement)f.value=t.name;f.setAttribute("aria-label","Rename topic "+t.name);e.lastChild.setAttribute("aria-label","Remove topic "+t.name);
  });
}
$("lquick").innerHTML=[15,30,45,60].map(n=>`<button type="button" data-n="${n}">${n===60?"1 h":n+" min"}</button>`).join("");
$("lquick").onclick=e=>{const b=e.target.closest("button");if(b){$("lmin").value=b.dataset.n;drawAmount()}};
const step=n=>{const m=+$("lmin").value||0;$("lmin").value=Math.max(n<0&&m<=5?1:5,Math.min(1440,n>0?Math.floor(m/5)*5+5:Math.ceil(m/5)*5-5));drawAmount()};
$("lless").onclick=()=>step(-5);$("lplus").onclick=()=>step(5);$("lmin").oninput=drawAmount;$("lmin").onfocus=()=>$("lmin").select();
$("ltopic").onchange=()=>{drawLog();if($("ltopic").value==="+")$("lnew").focus()};
const endEdit=()=>{lent=null;$("lmin").value=lastM;$("lnew").value=$("llearn").value=""};
$("lform").onsubmit=e=>{
  e.preventDefault();if(!$("log").open)return;const m=Math.round(+$("lmin").value);if(!ready||!(m>=1&&m<=1440))return;
  let t=$("ltopic").value;
  if(t==="+"){const n=$("lnew").value.trim();if(!n)return $("lnew").focus();t=newTopic(n,lh);if(![...$("ltopic").options].some(o=>o.value===t))$("ltopic").add(new Option(n,t),$("ltopic").options.length-1)}
  const before=habits(),old=entries(lday,lh).find(x=>x.id===lent),now=Date.now(),id=old?old.id:"e"+now.toString(36);
  setEntry(lday,id,{t,m,at:old?old.at:now,n:$("llearn").value.trim()},lh);
  $("ltopic").value=lastT=t;if(!old)lastM=m;endEdit();document.activeElement?.blur();
  if(old){drawLog();return}
  const k=lday,h=before.find(x=>x.id===lh),name=[...$("ltopic").options].find(o=>o.value===t)?.text||topicName(t);$("log").close();quiet=Date.now()+450;
  let msg="";if(h.done[k]!==true)msg=cheer(before,h,k,readRing());else chime([659,880]);
  say("Added "+hm(m)+" of "+name+(k===key(today)?"":" on "+fmt(from(k),MD))+(msg?". "+msg:""),()=>setEntry(k,id,{m:0,n:""},h.id));
};
$("lcancel").onclick=()=>{endEdit();drawLog()};
function editEntry(id){
  const x=entries(lday,lh).find(y=>y.id===id);if(!x)return;
  lent=id;drawLog();$("ltopic").value=x.t;$("lmin").value=x.m;$("llearn").value=x.n;drawLog();$("lmain").scrollTo({top:$("lform").offsetTop-$("lmain").offsetTop,behavior:calm.matches?"auto":"smooth"});
}
$("llist").onclick=e=>{const b=e.target.closest(".ent");if(b&&ready)e.target.closest(".ex")?removeEntry(b.dataset.id):editEntry(b.dataset.id)};
$("lbare").lastElementChild.onclick=()=>{const k=lday,hid=lh;save(hid,{done:{[k]:false}});say("Tick removed",()=>save(hid,{done:{[k]:true}}))};
const readRing=()=>[...$("tiles").children].find(x=>x.dataset.id===lh)?.querySelector(".ring")||$("dock");
// A finished timer always becomes an entry, so the minutes are never lost
function logTimed(k,m){
  const before=habits(),h=before.find(x=>x.id===lh),live=topics(false,lh),l=lastT||latest()?.t,t=live.some(x=>x.id===l)?l:live[0]?.id||"general",now=Date.now(),id="e"+now.toString(36);
  const msg=h.done[k]!==true?cheer(before,h,k,readRing()):"";
  setEntry(k,id,{t,m,at:now,n:""},lh).then(()=>{
    if(!document.querySelector("dialog[open]")){openLog(k);editEntry(id)}
    say("Timer done. "+hm(m)+" of "+topicName(t)+" logged"+(msg?". "+msg:""));
  });
}
function removeEntry(id){
  const k=lday,hid=lh,x=entries(k,hid).find(y=>y.id===id);if(!x||!ready)return;
  setEntry(k,id,{m:0,n:""},hid);if(entries(k,hid).every(e=>e.id===id)&&bareTick(k,hid))save(hid,{done:{[k]:false}});if(lent===id)endEdit();drawLog();
  say(hm(x.m)+" of "+topicName(x.t)+" deleted",()=>setEntry(k,id,{t:x.t,m:x.m,at:x.at,n:x.n},hid));
}
$("ldel").onclick=()=>removeEntry(lent);
const goDay=k=>{lday=k>key(today)?key(today):k;if(lent)endEdit();drawLog()};
$("lweek").onclick=e=>{const b=e.target.closest("button");if(b&&!b.disabled)goDay(b.dataset.k)};
$("lprev").onclick=()=>goDay(key(plus(from(lday),-7)));$("lnext").onclick=()=>goDay(key(plus(from(lday),7)));
$("lshut").onclick=()=>$("log").close();$("ltedit").onclick=()=>{ltops=true;drawLog();$("ltop").scrollTop=0};$("tdone").onclick=()=>{ltops=false;drawLog()};
$("log").onclick=e=>{if(e.target===$("log"))$("log").close()};
$("tlist").onchange=e=>{const v=e.target.value.trim(),id=e.target.closest("[data-id]").dataset.id;if(topics(false,lh).some(t=>t.id!==id&&t.name.toLowerCase()===v.toLowerCase())){e.target.blur();drawLog();say("You already have a choice called "+v)}else if(v)setTopic(id,{name:v});else{e.target.blur();drawLog()}};
$("tlist").onclick=e=>{const b=e.target.closest("button");if(!b||!ready)return;const id=b.closest("[data-id]").dataset.id,n=topicName(id);setTopic(id,{gone:true});say(n+" removed from the list. Past entries keep it.",()=>setTopic(id,{gone:false}))};
$("tadd").onsubmit=e=>{e.preventDefault();const n=$("tnew").value.trim();if(n&&ready){newTopic(n,lh);$("tnew").value="";$("tnew").focus()}};
for(const d of["log","sheet"])$(d).addEventListener("close",()=>document.body.append($("toast")));

const logged_=(get,a,b)=>{const o=[];for(let d=a;d<=b;d=plus(d,1)){const k=key(d);for(const e of get(k))o.push({...e,k,d})}return o};
const plain=(a,f=e=>e.m)=>a.reduce((n,e)=>n+f(e),0);
// A habit that is only ticked: how long its runs lasted
function drawRuns(h,a){
  const runs=[];let c=null;const f=first(h),tk=key(today);
  for(let d=f&&f>key(a)?from(f):a;d<=today;d=plus(d,1)){const k=key(d),v=val(h,k,d);if(v===true){if(!c)runs.push(c={from:d,n:0});c.n++;c.to=d}else if(!v&&k!==tk)c=null}
  const T=runs.sort((x,y)=>y.n-x.n||y.to-x.to).slice(0,3),mx=T[0]?.n;
  $("runt").textContent=T.length?`${s_(runs.length,"streak")} in this period`:"Your streaks show up here";
  $("runs").innerHTML=T.map(x=>{const l=x.n===1?fmt(x.from,MD):fmt(x.from,MD)+" to "+fmt(x.to,MD);return`<div class="hb" tabindex="0" data-tip="${s_(x.n,"day")}|${l}"><span>${l}${c&&x===c?" (now)":""}</span><strong>${s_(x.n,"day")}</strong><u><i style="width:${x.n/mx*100}%"></i></u></div>`}).join("");
}
// Plain sentences above the charts: [heading, sentence]
const said=(id,a)=>$(id).replaceChildren(...a.map(([h,t])=>{const e=el("<div><h3></h3><p></p></div>");e.firstChild.textContent=h;e.lastChild.textContent=t;return e}));
// One habit, whatever it is: how it is going lately, after a miss, across the week, and against its best streak.
// rk: its weekdays, best first. all: its stats since the start.
function drawOne(h,a,rk,all){
  const L=[],pts=n=>n===1?"1 point":n+" points",days=(p,W)=>W.filter(d=>d.pct===p).map(d=>d.x).join(" and ");
  if(span!==4){
    const n=rate([h],plus(today,-27),today),o=rate([h],plus(today,-55),plus(today,-28)),df=n.pct-o.pct;
    if(n.of)L.push(["Lately",`${n.pct}% of planned days in the last 4 weeks`+(o.of<4?".":df?`, ${pts(Math.abs(df))} ${df>0?"up":"down"} on the 4 weeks before.`:", the same as the 4 weeks before.")]);
  }
  const {back,open}=misses(h,a),quick=back.filter(n=>n===1).length;
  L.push(["After a miss",open>1?`The last ${open} planned days were missed. One tick picks it up again.`:back.length?`Back at the very next chance ${quick} of ${back.length} ${back.length===1?"time":"times"}. One missed day hardly slows a habit, many of them do.`:open?"One planned day was missed. Tick the next one and it hardly matters.":"No planned day missed in this period."]);
  const W=rk.filter(d=>d.of>2),hi=W[0]?.pct,lo=W.at(-1)?.pct;
  if(W.length>1)L.push(["Across the week",hi-lo<15?"Every weekday goes about equally well.":`Easiest on ${days(hi,W)} (${hi}%), hardest on ${days(lo,W)} (${lo}%). A smaller version on a hard day still counts.`]);
  const left=all.best+1-all.cur;
  if(all.best)L.push(["Your streak",!all.cur?`Your best is ${s_(all.best,"day")} in a row. The next tick starts a new run.`:left===1?`${s_(all.cur,"day")} in a row, your longest yet.`:`${s_(all.cur,"day")} in a row. ${left} more ${left===1?"day":"days"} beats your best of ${all.best}.`]);
  said("said",L);
  $("backt").textContent=back.length?`${s_(back.length,"time")} you missed and came back. The stronger the colour, the faster`:"Fills in when you pick it up again after a miss";
  $("back").innerHTML=split([["Missed 1 day",1,1,"l4"],["Missed 2 days",2,2,"l3"],["Missed 3 to 6 days",3,6,"l2"],["Missed 7 or more",7,1e9,"l1"]].map(([x,p,q,c])=>[x,back.filter(n=>n>=p&&n<=q).length,c]),"time");
  // every planned day of the period: done, rested or missed
  const N={y:0,r:0,x:0},f=first(h),tk=key(today);for(let d=f>key(a)?from(f):a;d<=today;d=plus(d,1)){const k=key(d),v=val(h,k,d);if(v==="off"||(!v&&k===tk))continue;N[v===true?"y":v?"r":"x"]++}
  $("splitt").textContent="Every planned day in this period";$("split").innerHTML=split([["Done",N.y,"y"],["Rest day",N.r,"r"],["Missed",N.x,"x"]],"day");
  const m0=plus(monday(today),-21),now4=rate([h],m0,today);
  $("lastt").textContent=now4.of?`${now4.hit} of ${now4.of} planned days done`:"No planned days yet";
  $("last").innerHTML=`<div class="lw4" role="img" aria-label="Last 4 weeks: ${now4.hit} of ${now4.of} planned days done">${DOW.map(x=>`<span>${x}</span>`).join("")}${[...Array(28)].map((_,i)=>{const d=plus(m0,i),k=key(d),v=k<f?"off":val(h,k,d),[c,t]=k>tk?["n","Not yet"]:v===true?["y","Done"]:v==="rest"?["r","Rest day"]:v==="off"?["n",k<f?"Before you started":"Not planned"]:k===tk?["","Still open"]:["","Not done"];return`<i class="${c}${k===tk?" t":""}" data-tip="${t}|${fmt(d,MD)}">${d.getDate()}</i>`}).join("")}</div>`;
}
// Extra charts for any habit that logs time: how long at once, and which choices over the weeks
function drawTime(a,log){
  const B=[["<15",1,14],["15-29",15,29],["30-44",30,44],["45-59",45,59],["1 h+",60,1e9]].map(([x,lo,hi])=>({x,lo,hi,v:log.filter(e=>e.m>=lo&&e.m<=hi).length})),bm=Math.max(...B.map(b=>b.v)),bt=B.filter(b=>b.v===bm);
  $("sest").textContent=s_(log.length,"entry").replace("entrys","entries")+", in minutes"+(bt.length===1?`. Mostly ${{"<15":"under 15","1 h+":"an hour or more"}[bt[0].x]||bt[0].x.replace("-"," to ")}`:"");
  cols("ses",B.map(b=>({x:b.x,v:b.v,cap:b.v||"",tip:`${b.v} ${b.v===1?"entry":"entries"}|${b.x==="<15"?"Under 15 min":b.x==="1 h+"?"1 h or more":b.x.replace("-"," to ")+" min"}`})),bm);
  // one small bar row per choice, all on one scale
  const step=span===52?4:1,n=span/step,by={};for(const e of log){const b=by[e.t]??={m:0,w:Array(n).fill(0)},i=Math.floor(Math.round((e.d-a)/864e5)/7/step);b.m+=e.m;b.w[Math.min(n-1,i)]+=e.m}
  const T=Object.entries(by).sort((x,y)=>y[1].m-x[1].m),show=T.slice(0,8),tm=Math.max(...show.flatMap(([,b])=>b.w));
  $("topt").textContent=(step===4?"Every 4 weeks":"Week by week")+", all on the same scale"+(T.length>8?". Your top 8":"");
  $("topw").innerHTML=show.map(([t,b])=>`<div class="tr"><span>${esc(topicName(t))}<small>${hm(b.m)}</small></span><div>${b.w.map((m,i)=>`<div tabindex="0" data-tip="${hm(m)}|${esc(topicName(t))}, from ${fmt(plus(a,i*step*7),MD)}"><i style="height:${m/tm*100}%"></i></div>`).join("")}</div></div>`).join("");
  $("topx").innerHTML=`<span>${fmt(a,MD)}</span><span>${fmt(plus(a,(n-1)*step*7),MD)}</span>`;
}

// Time logged on habit h: the total against the period before, a bar per day or week, and where it went
function drawLogged(h,a,get,log){
  $("rcard").hidden=!h;if(!h)return;
  const daily=span===4,bars=[],by={},sum=plain(log),days=new Set(log.map(e=>e.k)).size,df=sum-plain(logged_(get,plus(a,-span*7),plus(today,-span*7)));
  for(let d=a,i=0;d<=today;d=plus(d,1),i++)if(daily||i%7===0)bars.push({d,m:0});
  for(const e of log){by[e.t]=(by[e.t]||0)+e.m;const i=Math.round((e.d-a)/864e5);bars[daily?i:Math.floor(i/7)].m+=e.m}
  $("rh").textContent=h.name+": time logged";
  $("rsub").textContent=sum?`${hm(sum)} in total, about ${hm(Math.round(sum/days))} on each day you logged time.`+(df&&df!==sum?` ${hm(Math.abs(df))} ${df>0?"more":"less"} than the period before.`:""):`Tap Log time on your ${h.name} tile and your minutes show up here.`;$("rsplit").hidden=!sum;if(!sum)return;
  const mx=Math.max(...bars.map(b=>b.m)),top=bars.findIndex(b=>b.m===mx),gap=Math.ceil(bars.length/Math.max(3,Math.floor($("rbars").clientWidth/72)));
  $("rbars").innerHTML=bars.map((b,i)=>`<div class="${i>bars.length*.8?"r":""}" tabindex="0" data-tip="${hm(b.m)}|${daily?"":"Week of "}${fmt(b.d,MD)}">${i===top?`<b>${hm(b.m)}</b>`:""}<i style="height:${b.m/mx*82}%"></i></div>`).join("");
  $("rx").innerHTML=bars.map((b,i)=>`<span>${(bars.length-1-i)%gap?"":fmt(b.d,MD)}</span>`).join("");
  const T=Object.entries(by).sort((p,q)=>q[1]-p[1]);
  $("rtop").innerHTML=T.map(([t,m])=>`<div class="hb" tabindex="0" data-tip="${Math.round(m/sum*100)}% of the time|${esc(topicName(t))}"><span>${esc(topicName(t))}</span><strong>${hm(m)}</strong><u><i style="width:${m/T[0][1]*100}%"></i></u></div>`).join("");
}

// Add and edit panel
const opt=(box,type,name,a)=>$(box).innerHTML=a.map(([v,html,lab,css])=>`<label style="${css||""}" title="${lab}"><input type="${type}" name="${name}" value="${v}" aria-label="${lab}">${html}</label>`).join("");
opt("fdays","checkbox","fday",["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].map((d,i)=>[i,DOW[i],d]));
opt("fico","radio","fic",Object.keys(ICON).map(k=>[k,`<svg class="ico" viewBox="16 16 52 52" aria-hidden="true">${icon(k)}</svg>`,k==="any"?"Star":k[0].toUpperCase()+k.slice(1)]));
opt("fcol","radio","fco",COL.map((c,i)=>[i,"",c[2],"--c:light-dark("+c[0]+","+c[1]+")"]));
$("ideas").innerHTML=IDEAS.map(([n,i])=>`<button type="button" data-i="${i}">${n}</button>`).join("");
const F=$("form"),read=()=>({name:$("fname").value,cue:$("fcue").value,mins:+$("fmins").value,days:[...F.querySelectorAll("[name=fday]:checked")].map(x=>+x.value),icon:F.elements.fic.value,color:+F.elements.fco.value,log:$("flog").checked});
function fill(v){$("fname").value=v.name;$("fcue").value=v.cue;$("fmins").value=v.mins;if(!$("fmins").value)$("fmins").value=0;F.querySelectorAll("[name=fday]").forEach(x=>x.checked=!v.days||v.days.includes(+x.value));F.elements.fic.value=v.icon;F.elements.fco.value=v.color;$("flog").checked=!!v.log;$("fopts").value=v.id?topics(false,v.id).filter(t=>t.id!==generalId(v.id)).map(t=>t.name).join(", "):"";$("foptsw").hidden=!v.log}
function open(id,draft){
  const list=habits(),h=list.find(x=>x.id===id),used=list.map(x=>x.color),free=COL.findIndex((_,i)=>!used.includes(i));if(id&&!h)return;
  editing=id||null;pick="";$("taken").hidden=true;$("shead").textContent=h?"Edit habit":"New habit";$("fsave").textContent=h?"Save":"Add habit";$("ideas").hidden=!!h;$("xtra").hidden=$("frest").hidden=!h;$("fmore").open=!!draft||!h;
  fill(draft||h||{name:"",cue:"",mins:0,days:null,icon:"any",color:free<0?used.length%COL.length:free});
  if(h){const v=h.done[key(today)],left=2-resting(h,today);$("frest").textContent=v==="rest"?"Undo rest day":`Rest today (${left} left)`;$("frest").disabled=v===true||(v!=="rest"&&left<1);$("frest").hidden=$("frest").disabled;$("fup").hidden=list[0].id===id}
  $("sound").textContent=sound?"Sounds are on":"Sounds are off";$("sheet").showModal();
}
$("plus").onclick=()=>open();$("shut").onclick=()=>$("sheet").close();
$("sheet").onclick=e=>{if(e.target===$("sheet"))$("sheet").close()};
$("ideas").onclick=e=>{const b=e.target.closest("button");if(b){$("fname").value=b.textContent;F.elements.fic.value=b.dataset.i}};
// Adding a name that was used before: say so, and let the user choose between the old habit and an empty new one.
let pick="";
function taken(name,old){
  $("taken").hidden=false;$("takent").textContent=`"${name}" is already taken. `+(old?`You removed that habit, and its history (${s_(stats(old).sum,"day")} done) is still saved.`:"You're using it now, so pick another name.");
  $("takenb").hidden=!old;$(old?"tback":"fname").focus();
}
for(const[b,v]of[["tback","back"],["tfresh","new"]])$(b).onclick=()=>{pick=v;F.requestSubmit()};
$("fname").oninput=()=>{pick="";$("taken").hidden=true};
F.onsubmit=e=>{
  e.preventDefault();const v=read(),t=Date.now();v.name=v.name.trim();v.cue=v.cue.trim();if(!v.name||!ready)return;
  const twin=habits(true).filter(h=>h.id!==editing&&h.name.toLowerCase()===v.name.toLowerCase()),used=twin.some(h=>!h.gone),old=!editing&&twin.filter(h=>h.gone).sort((a,b)=>a.order-b.order).at(-1);
  if(used||(old&&!pick))return taken(v.name,used?null:old);
  if(old&&pick==="back"){bringBack(old.id,{pos:t});say(old.name+" is back, with its history");return $("sheet").close()}
  if(!v.days.length)v.days=[0,1,2,3,4,5,6];
  const id=editing||"h"+t.toString(36);
  if(editing)save(id,v);else save(id,{...v,order:t,pos:t});
  if(v.log)setTopicNames(id,$("fopts").value.split(",").map(s=>s.trim()).filter(Boolean));
  $("sheet").close();
};
$("frest").onclick=()=>{rest(editing,key(today));$("sheet").close()};
$("fup").onclick=()=>{const l=habits(),i=l.findIndex(h=>h.id===editing);[l[i-1],l[i]]=[l[i],l[i-1]];l.forEach((h,j)=>{if(h.pos!==j)save(h.id,{pos:j})});$("sheet").close()};
$("fdel").onclick=()=>{const id=editing,h=habits().find(x=>x.id===id);$("sheet").close();delete timers[id];removeHabit(id);say(h.name+" removed",()=>bringBack(id))};
$("flog").onchange=()=>{$("foptsw").hidden=!$("flog").checked};
$("sound").onclick=()=>{sound=!sound;$("sound").textContent=sound?"Sounds are on":"Sounds are off";chime([659,880])};

const idOf=e=>e.closest("[data-id]").dataset.id;
$("tiles").onclick=e=>{
  const b=e.target.closest("button");if(!b||b.disabled)return;const id=idOf(b),T=b.closest(".tile");
  if(b.matches(".hit"))toggle(id,key(today),T.querySelector(".ring"));
  else if(b.matches(".more"))open(id);
  else if(b.matches(".grip"))move(id,false);
  else if(b.matches(".tm")){lh=id;openLog()}
  else{if(timers[id]){const t=timers[id],spent=Math.round((t.len-(t.end-Date.now()))/6e4);if(habits().find(h=>h.id===id)?.log&&spent>0){lh=id;openLog(key(today),spent)}delete timers[id];T.querySelector(".fi").style.strokeDashoffset=""}else{const len=habits().find(h=>h.id===id).mins*6e4;timers[id]={end:Date.now()+len,len}}draw()}
};
$("rows").onclick=e=>{const b=e.target.closest(".day");if(b&&!b.disabled)restMode?rest(idOf(b),b.dataset.k):toggle(idOf(b),b.dataset.k,b)};
$("resting").onclick=()=>{restMode=!restMode;draw()};
$("prev").onclick=()=>{week=plus(week,-7);draw()};$("next").onclick=()=>{week=plus(week,7);draw()};
$("mprev").onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()-1,1);draw()};$("mnext").onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()+1,1);draw()};
$("month").onclick=e=>{const b=e.target.closest("button");if(b){const k=b.dataset.k;week=monday(from(k));draw();$("month").querySelector(`[data-k="${k}"]`).focus({preventScroll:true});$("wk").scrollIntoView({block:"nearest",behavior:calm.matches?"auto":"smooth"})}};
$("pick").onclick=e=>{const b=e.target.closest("button");if(b){sel=b.dataset.id;draw()}};
$("span").onclick=e=>{const b=e.target.closest("button");if(b){span=+b.dataset.n;draw()}};
$("itab").onclick=e=>{const b=e.target.closest("button");if(b){itab=b.dataset.v;$("tt").hidden=true;draw()}};
$("hpick").onclick=e=>{const b=e.target.closest("button");if(b){hmet=b.dataset.m;draw()}};
$("demob").onclick=()=>{demo=!demo;draw()};
// Save while typing (after a pause) as well as on leaving the box, so a note is never lost unsaved.
let noteT;$("note").oninput=$("note").onchange=e=>{clearTimeout(noteT);const k=key(today),v=e.target.value.trim();noteT=setTimeout(()=>{if(ready&&v!==noteOf(k))saveNote(k,v)},e.type==="change"?0:800)};
$("undo").onclick=()=>{undo?.();$("toast").hidden=true};
const over=e=>{const t=e.target.closest?.("[data-tip]");if(t){const r=t.getBoundingClientRect(),[v,l]=t.dataset.tip.split("|");tip(r.left+r.width/2,r.top,v,l||"")}else if(!e.target.closest?.("#trend,#strength .plot"))$("tt").hidden=true};
addEventListener("pointerover",over);addEventListener("pointerdown",over);addEventListener("focusin",e=>{if(e.target.matches("[data-tip]"))over(e)});addEventListener("scroll",()=>$("tt").hidden=true,{passive:true});
addEventListener("keydown",e=>{
  if(document.querySelector("dialog[open]")||e.target.closest("input,select,textarea")||e.ctrlKey||e.metaKey||e.altKey||e.repeat||view!=="today"||!/^[1-9]$/.test(e.key))return;
  $("tiles").children[e.key-1]?.querySelector(".hit").click();
});
$("scene").onpointermove=e=>{if(!calm.matches&&e.pointerType==="mouse")for(const s of $("scene").querySelectorAll(":scope>svg"))s.style.transform=`translateX(${(.5-e.clientX/innerWidth)*s.dataset.m*2}px)`};
let wide=0;const ro=new ResizeObserver(()=>{const w=$("v-insights").clientWidth;if(w&&w!==wide){wide=w;if(view==="insights")drawInsights(habits())}});ro.observe($("v-insights"));
function roll(){const t=day();if(key(t)!==key(today)){const was=key(week)===key(monday(today));today=t;if(was)week=monday(t);draw()}}
setInterval(roll,30000);setInterval(ticking,500);document.addEventListener("visibilitychange",roll);

function note(t){$("status").textContent=t;$("status").hidden=!t}
// First visit: ask for a name. Waits for the first sync, so a new device that already has one in the synced data isn't asked again.
const keepYear=()=>{const y=plannerOf().year;if(y&&y!==pyear){pyear=y;draw()}};
function welcome(){keepYear();const P=plannerOf();if(P.name||P.welcomed||$("welcome").open)return;$("wwordl").textContent="Word for "+pyear;$("welcome").showModal();$("wname").focus()}
$("wform").onsubmit=e=>{e.preventDefault();const w=$("wword").value.trim(),patch={name:$("wname").value.trim(),welcomed:true};if(w)patch.words={[pyear]:w};savePlanner(patch);$("welcome").close();say("Welcome, "+patch.name+".")};
$("wskip").onclick=()=>{savePlanner({welcomed:true});$("welcome").close()};
$("welcome").oncancel=()=>savePlanner({welcomed:true});
async function boot(){onChange(draw);let msg="";try{await load()}catch{msg="Couldn't open the data saved on this device."}ready=true;note(msg);keepYear();draw();Promise.resolve(syncData()).finally(welcome)}

// ---- Planner: greeting, word of the year, streak, points, scene and year ----
// Auto follows the real sunrise and sunset when the weather is on, the clock otherwise.
const sceneNow=s=>{if(s!=="auto")return s;const W=wxGet().data,now=new Date();
  if(W?.rise&&W.set&&W.day===key(now)){const m=now.getHours()*60+now.getMinutes(),r=W.rise,z=W.set;return m<r-30||m>z+40?"night":m<r+120?"dawn":m<z-90?"day":"evening"}
  const h=now.getHours();return h<5||h>=20?"night":h<10?"dawn":h<17?"day":"evening"};

// ---- Weather: used only when this browser already allows location for the site; the app never asks for it.
// The location is rounded to about 1 km and sent only to Open-Meteo (free, no key).
// Kept in this browser's storage, never synced. Refreshed every 30 minutes while the page is open.
const WX_KEY="habit-tracker-weather";
const wxGet=()=>{try{return JSON.parse(localStorage.getItem(WX_KEY))||{}}catch{return{}}};
const wxSet=o=>{localStorage.setItem(WX_KEY,JSON.stringify({...wxGet(),...o}))};
// WMO weather codes -> words and the effect shown in the scene
const wxKind=c=>c===0?["Clear","clear"]:c<=2?["Partly cloudy","clear"]:c===3?["Cloudy","cloud"]:c<=48?["Foggy","fog"]:c<=57?["Drizzle","drizzle"]:c<=67?["Rain","rain"]:c<=77?["Snow","snow"]:c<=82?["Showers","rain"]:c<=86?["Snow showers","snow"]:["Thunderstorm","storm"];
const minOf=s=>{const d=new Date(s);return d.getHours()*60+d.getMinutes()};
async function wxFetch(force){
  const W=wxGet();if(!W.on||!W.lat)return;
  if(!force&&W.data&&Date.now()-W.data.at<30*60e3)return;
  const u=W.unit==="f"?"fahrenheit":"celsius";
  try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${W.lat}&longitude=${W.lon}&current=temperature_2m,weather_code,wind_speed_10m&daily=sunrise,sunset&timezone=auto&forecast_days=1&temperature_unit=${u}`);
    if(!r.ok)throw new Error("HTTP "+r.status);const j=await r.json();
    wxSet({data:{at:Date.now(),t:Math.round(j.current.temperature_2m),code:j.current.weather_code,wind:j.current.wind_speed_10m,rise:minOf(j.daily.sunrise[0]),set:minOf(j.daily.sunset[0]),day:j.daily.sunrise[0].slice(0,10),unit:W.unit||"c"}});
  }catch(e){$("wxmsg").textContent="Couldn't get the weather just now ("+e.message+"). It will try again later."}
  drawWeather();if(ready)draw();
}
function drawWeather(){
  const W=wxGet(),D=W.on?W.data:null,F=$("fx");
  for(const b of $("wxunit").children)b.setAttribute("aria-pressed",(W.unit||"c")===b.dataset.u);
  if(W.on&&D)$("wxmsg").textContent=`Updated ${new Date(D.at).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})}. Sunrise ${String(Math.floor(D.rise/60)).padStart(2,"0")}:${String(D.rise%60).padStart(2,"0")}, sunset ${String(Math.floor(D.set/60)).padStart(2,"0")}:${String(D.set%60).padStart(2,"0")}.`;
  else if(!W.on)$("wxmsg").textContent="Location isn't allowed for this site, so the scene follows the clock. The app never asks; to turn the weather on, allow location for this site in your browser's settings.";
  $("wxs").hidden=!D;
  const k=D?wxKind(D.code):null;
  if(D){$("wxt").textContent=D.t+"°";$("wxd").textContent=k[0];$("wxs").setAttribute("aria-label",`Weather: ${D.t} degrees, ${k[0]}`)}
  const fx=k?k[1]:"";if(F.dataset.k!==fx){F.dataset.k=fx;F.innerHTML=fx==="rain"||fx==="drizzle"||fx==="storm"?"<i></i><i></i>":fx==="snow"?"<i></i><i></i><i></i>":fx==="fog"?"<i></i><i></i>":""}
  $("scene").dataset.wx=fx;$("scene").style.setProperty("--wind",Math.min(25,(D?.wind||0))+"deg");
}
// Never prompts: reads the permission, and only if it is already "granted" asks for the position (which then shows no prompt).
async function wxLocate(){
  const st=await navigator.permissions?.query({name:"geolocation"}).catch(()=>null);
  if(!st)return;st.onchange=wxLocate;
  if(st.state!=="granted"){if(wxGet().on){wxSet({on:false,data:null,lat:null,lon:null});drawWeather();if(ready)draw()}return}
  navigator.geolocation.getCurrentPosition(p=>{wxSet({on:true,lat:+p.coords.latitude.toFixed(2),lon:+p.coords.longitude.toFixed(2)});wxFetch()},()=>{},{maximumAge:30*60e3,timeout:15e3});
}
$("wxunit").onclick=e=>{const u=e.target.closest("button")?.dataset.u;if(!u)return;wxSet({unit:u});drawWeather();wxFetch(true)};
drawWeather();wxLocate();setInterval(()=>{if(!document.hidden)wxFetch()},5*60e3);

// ---- AI suggestions: a few tips from Claude each morning, afternoon and evening, through the sync Worker ----
// The page sends a short summary of the trackers (never the journal, name or location); the Worker holds the Claude key.
const AI_KEY="habit-tracker-ai",AI_ON="habit-tracker-ai-on",AI_URL=WORKER_URL.replace(/\/sync$/,"/suggest");let aiBusy=false;
const aiPart=(h=new Date().getHours())=>h<12?"morning":h<17?"afternoon":"evening";
function aiSummary(list){
  const tk=key(today),H=healthOf(tk),G=plannerOf().goals,wk=monday(today),last7=[...Array(7)].map((_,i)=>key(plus(today,-i)));
  const wo=[...Array(7)].reduce((n,_,i)=>{const d=plus(wk,i);return d>today?n:n+healthOf(key(d)).wo.length},0);
  return [...list.filter(h=>!h.paused).map(h=>`${h.name}: ${val(h,tk)==="off"?"not planned today":h.done[tk]===true?"done today":"not done yet"}, streak ${stats(h).cur} days, done ${last7.filter(k=>h.done[k]===true).length} of the last 7 days`),
    `Water: ${H.water} of ${G.water} glasses`,`Sleep last night: ${H.sleep?H.sleep+" hours":"not logged"} (goal ${G.sleep})`,`Steps: ${H.steps} of ${G.steps}`,`Workouts this week: ${wo} of ${G.workouts}`].join("\n");
}
function aiDraw(){
  const S=JSON.parse(localStorage.getItem(AI_KEY)||"null"),ok=S&&S.day===key(today)&&S.part===aiPart()&&localStorage.getItem(AI_ON)!=="off";
  $("ai").hidden=!ok;if(!ok)return;$("aih").textContent="For this "+S.part;
  $("tips").innerHTML=S.tips.map(t=>`<li>${esc(t)}</li>`).join("");
}
async function aiTick(list){
  aiDraw();const day=key(today),part=aiPart(),S=JSON.parse(localStorage.getItem(AI_KEY)||"null"),appKey=localStorage.getItem(KEY_NAME);
  for(const b of $("aion").children)b.setAttribute("aria-pressed",b.dataset.v===(localStorage.getItem(AI_ON)||"on"));
  // shortcut: one try per part of the day per page load; a failure shows nothing and tries again on the next load.
  if(aiBusy||!ready||!AI_URL||!appKey||!navigator.onLine||localStorage.getItem(AI_ON)==="off"||(S&&S.day===day&&S.part===part)||!list.some(h=>!h.paused))return;
  aiBusy=true;
  try{
    const res=await fetch(AI_URL,{method:"POST",headers:{"Content-Type":"application/json","X-App-Key":appKey},body:JSON.stringify({part,summary:aiSummary(list)}),signal:AbortSignal.timeout(15000)});
    const j=await res.json();if(res.ok&&Array.isArray(j.tips)&&j.tips.length){localStorage.setItem(AI_KEY,JSON.stringify({day,part,tips:j.tips.slice(0,3).map(String)}));aiDraw()}
  }catch{}finally{aiBusy=false}
}
$("aion").onclick=e=>{const v=e.target.closest("button")?.dataset.v;if(!v)return;localStorage.setItem(AI_ON,v);aiTick(habits())};
function drawHero(list){
  const P=plannerOf(),hr=new Date().getHours(),tk=key(today),w=P.words[pyear]||"";
  $("hi").innerHTML=(hr<12?"Good morning":hr<17?"Good afternoon":"Good evening")+(P.name?",<br>"+esc(P.name):"");
  $("word").textContent=w?`Your word for ${pyear} is ${w}.`:`Pick a word for ${pyear}.`;
  $("syear").textContent=$("yr").textContent=pyear;document.title=P.name?P.name+"'s planner":"My planner";$("sword").textContent=w;
  const st=dayStreak(list),r=points(list,healthDays(),P.goals);
  $("streak").textContent=st;$("lvl").textContent="Level "+r.level;$("lvlt").textContent=(1000-r.into).toLocaleString()+" points to level "+(r.level+1);
  $("lvlb").style.width=r.into/10+"%";$("lvlw").title=r.points.toLocaleString()+" points in all";
  const due=list.filter(h=>!h.paused&&val(h,tk)!=="off"),n=due.filter(h=>h.done[tk]===true).length;
  $("doneof").firstChild.textContent=n+"/"+due.length;$("doneof").setAttribute("aria-label",n+" of "+due.length+" done today");$("hsub").textContent=n+" of "+due.length+" done today. Every tick brings the day to life.";
  $("scene").dataset.s=sceneNow(P.scene);for(const b of $("scenes").children)b.setAttribute("aria-pressed",b.dataset.s===P.scene);
  for(const b of document.querySelectorAll("#topr button,#pedit"))b.disabled=!ready;
}
$("scenes").onclick=e=>{const b=e.target.closest("button");if(b&&ready)savePlanner({scene:b.dataset.s})};
// The year shown is saved and synced, so a phone opens on the same year as the laptop.
const setYear=y=>{if(y<2000||y>2100)return;pyear=y;draw();savePlanner({year:y})};
$("yprev").onclick=()=>setYear(pyear-1);$("ynext").onclick=()=>setYear(pyear+1);
$("hfilter").onclick=e=>{const b=e.target.closest("button");if(!b)return;hf=b.dataset.f;for(const x of $("hfilter").children)x.setAttribute("aria-pressed",x===b);draw()};
$("pedit").onclick=()=>{const P=plannerOf();$("pname").value=P.name;$("pword").value=P.words[pyear]||"";$("pwordl").textContent="Word for "+pyear;for(const g of ["water","sleep","steps","workouts"])$("g"+g).value=P.goals[g];$("psheet").showModal()};
$("pedit2").onclick=()=>$("pedit").click();$("pshut").onclick=()=>$("psheet").close();$("psheet").onclick=e=>{if(e.target===$("psheet"))$("psheet").close()};
$("pform").onsubmit=e=>{e.preventDefault();const goals={};for(const g of ["water","sleep","steps","workouts"])goals[g]=+$("g"+g).value;savePlanner({name:$("pname").value.trim(),words:{[pyear]:$("pword").value.trim()},goals});$("psheet").close();say("Planner saved.")};

// ---- Health: water, sleep, steps and workouts for today ----
const TYPES=["Walk","Run","Gym","Yoga","Pilates","Dance","Cycle","Swim","Other"],LENS=[15,30,45,60,90];
$("wtype").innerHTML=TYPES.map(t=>`<button type="button" data-v="${t}">${t}</button>`).join("");
$("wlen").innerHTML=LENS.map(m=>`<button type="button" data-v="${m}">${m} min</button>`).join("");
const pct=(a,b)=>Math.max(0,Math.min(1,b?a/b:0));
// Hidden at 0, where the round end would still leave a dot.
const ringAt=(id,p)=>{const s=$(id).style;s.strokeDashoffset=100-100*p;s.visibility=p?"":"hidden"};
// Pressing play on the Today video turns motion on for this device, so it counts for him too.
const stepTo=walker($("walker"),()=>calm.matches&&localStorage.getItem(MOTION_KEY)!=="on");
let dialing=false;
function dialAt(v){const p=pct(v,12),t=Math.PI*(1-p);ringAt("sarc",p);$("sknob").setAttribute("cx",60+50*Math.cos(t));$("sknob").setAttribute("cy",62-50*Math.sin(t));$("snum").textContent=v;$("sof").textContent=(v===1?"hour":"hours")+" · goal "+plannerOf().goals.sleep}
function drawHealth(){
  const k=key(today),H=healthOf(k),G=plannerOf().goals,wk=monday(today);
  $("hdate").textContent=fmt(today,LONG);
  $("wnum").textContent=H.water;$("wof").textContent=" of "+s_(G.water,"glass").replace("glasss","glasses");
  $("wlevel").style.transform=`translateY(${H.water?82-72*pct(H.water,G.water):100}px)`;
  $("glass").setAttribute("aria-label","Add a glass of water. "+H.water+" of "+G.water+" so far");
  $("wpips").innerHTML="<i></i>".repeat(G.water);$("wpips").style.gap=G.water>16?"2px":"";[...$("wpips").children].forEach((x,i)=>x.className=i<H.water?"y":"");
  $("wundo").disabled=!ready||!H.water;$("glass").disabled=!ready;
  if(!dialing){$("sleep").value=H.sleep;dialAt(H.sleep)}$("sleep").disabled=!ready;
  const days=[...Array(7)].map((_,i)=>{const d=plus(wk,i);return[d,healthOf(key(d))]});
  $("hweek").innerHTML=days.map(([d,x])=>`<div><div class="b">${d>today?"":`<i class="s" style="height:${100*pct(x.sleep,12)}%"></i><i class="w" style="height:${100*pct(x.water,G.water)}%"></i>`}</div><span${key(d)===k?' class="now"':""}>${DOW[wd(d)][0]}</span></div>`).join("");
  $("hweek").setAttribute("aria-label","This week: "+days.filter(([d])=>d<=today).map(([d,x])=>DOW[wd(d)]+" "+x.sleep+" hours sleep, "+x.water+" glasses").join("; "));
  $("stept").textContent=H.steps.toLocaleString();$("stept").style.fontSize=H.steps>99999?"12px":"";$("stepo").textContent="of "+G.steps.toLocaleString();ringAt("stepr",pct(H.steps,G.steps));
  stepTo(pct(H.steps,G.steps));$("step1").disabled=$("step0").disabled=!ready;
  const wos=days.flatMap(([d,x])=>x.wo.map(w=>({...w,d})));
  $("wohead").textContent=wos.length+"/"+G.workouts+" workouts";$("wogoal").textContent="goal "+G.workouts+" a week";
  $("wot").textContent=wos.length;ringAt("wor",pct(wos.length,G.workouts));
  for(const b of $("wtype").children){b.setAttribute("aria-pressed",b.dataset.v===wtype);b.disabled=!ready}
  for(const b of $("wlen").children){b.setAttribute("aria-pressed",+b.dataset.v===wlen);b.disabled=!ready}
  $("wlog").disabled=!ready;
  $("wlist").replaceChildren(...wos.map(w=>{const b=el('<button type="button" class="pill"></button>');const t=DOW[wd(w.d)]+" · "+w.t+" "+w.m+" min";b.textContent=t+"  ×";b.dataset.id=w.id;b.dataset.k=key(w.d);b.setAttribute("aria-label","Remove "+t);b.disabled=!ready;return b}));
}
const hk=()=>key(today);
$("glass").onclick=e=>{const g=$("glass");g.classList.remove("pour");void g.offsetWidth;g.classList.add("pour");const H=healthOf(hk());setHealth(hk(),{water:Math.min(40,H.water+1)});const r=$("glass").getBoundingClientRect();burst(r.left+r.width/2,r.top+r.height/3,["#7ad0af","#72c996","#b6e9d4"],10,60)};
$("wundo").onclick=()=>{const H=healthOf(hk());if(H.water)setHealth(hk(),{water:H.water-1})};
$("sleep").oninput=e=>dialAt(+e.target.value);$("sleep").onchange=e=>setHealth(hk(),{sleep:+e.target.value});
// Dragging the dial reads the angle around its centre (60,62 in the drawing), so the knob stays under the finger.
const dialMove=e=>{const r=$("sarc").ownerSVGElement.getBoundingClientRect(),k=120/r.width,a=Math.atan2(Math.max(0,62-(e.clientY-r.top)*k),(e.clientX-r.left)*k-60);$("sleep").value=12*(1-a/Math.PI);dialAt(+$("sleep").value)};
$("sgrab").onpointerdown=e=>{if(!ready||e.button>0)return;dialing=true;$("sgrab").setPointerCapture(e.pointerId);dialMove(e)};
$("sgrab").onpointermove=e=>{if(dialing)dialMove(e)};
$("sgrab").onpointerup=()=>{if(dialing){dialing=false;setHealth(hk(),{sleep:+$("sleep").value})}};
$("sgrab").onpointercancel=()=>{dialing=false;drawHealth()};
// Some iPhones ignore touch-action on a drawing, so the page is also told not to scroll here.
$("sgrab").addEventListener("touchstart",e=>e.preventDefault(),{passive:false});
$("step1").onclick=()=>setHealth(hk(),{steps:Math.min(200000,healthOf(hk()).steps+1000)});
$("step0").onclick=()=>{const was=healthOf(hk()).steps,k=hk();if(!was)return;setHealth(k,{steps:0});say("Steps reset.",()=>setHealth(k,{steps:was}))};
$("wtype").onclick=e=>{const b=e.target.closest("button");if(b){wtype=b.dataset.v;drawHealth()}};
$("wlen").onclick=e=>{const b=e.target.closest("button");if(b){wlen=+b.dataset.v;drawHealth()}};
$("wlog").onclick=()=>{addWorkout(hk(),wtype,wlen);say(wtype+", "+wlen+" min logged. +20 points")};
$("wlist").onclick=e=>{const b=e.target.closest("button");if(!b||b.disabled)return;const k=b.dataset.k,w=healthOf(k).wo.find(x=>x.id===b.dataset.id);if(!w)return;removeWorkout(k,w.id);say("Workout removed.",()=>setHealth(k,{wo:{[w.id]:{t:w.t,m:w.m}}}))};

// ---- Vision board: cards of words or pictures, one board per year ----
const VCOL=[["#e3ebcf","#c9d9a3","Sage"],["#cdeee0","#94d9bb","Mint"],["#eef2c9","#d9e48f","Pistachio"],["#cdeeee","#8fd6d6","Aqua"],["#d6efd9","#a3d9ab","Leaf"],["#f3f3dc","#e0e0aa","Cream"],["#e1e6dc","#c5cdb9","Stone"],["#1d3530","#3b5a52","Pine"]];
let vedit=null,vdraft=null,vdrag=null,vjust=null;
$("vcol").innerHTML=VCOL.map((c,i)=>`<button type="button" data-v="${i}" class="vsw" style="background:linear-gradient(135deg,${c[0]},${c[1]})" aria-label="${c[2]}"></button>`).join("");
function drawVision(){
  const list=visionOf(pyear);$("vhead").textContent="Vision board "+pyear;
  $("vnone").hidden=$("vstart").hidden=list.length>0;$("vnone").textContent="Your "+pyear+" board is empty. Tap an idea to start it, or add your own words or a picture.";
  $("vaddt").disabled=$("vaddi").disabled=!ready;
  sync($("vboard"),list,()=>el('<figure class="vcard" draggable="true"><div class="vin"><img alt=""><figcaption></figcaption><button type="button" class="vmore">⋯</button></div></figure>'),(e,v)=>{
    const c=VCOL[v.color]||VCOL[0],cls="vcard "+v.size+(v.img?" pic":" note")+(v.color===7?" dark":"")+(v.id===vjust?" drop":"");if(e.className!==cls)e.className=cls;
    e.style.setProperty("--r",tilt(v.id)+"deg");e.style.setProperty("--tape",TAPE[[...v.id].reduce((n,ch)=>n+ch.charCodeAt(0),0)%TAPE.length]);
    e.querySelector(".vin").style.background=v.img?"":c[0];
    const im=e.querySelector("img");if(v.img){if(im.getAttribute("src")!==v.img)im.src=v.img;im.hidden=false;im.alt=v.text||"A picture on your vision board"}else{im.hidden=true;im.removeAttribute("src")}
    e.querySelector("figcaption").textContent=v.text;e.querySelector("figcaption").hidden=!v.text;
    const b=e.querySelector(".vmore");b.disabled=!ready;b.setAttribute("aria-label","Change "+(v.text||"picture"));
    if(v.img)im.onload=layoutBoard;
  });
  vjust=null;layoutBoard();
}
// A slight, steady tilt for each card (from its id), like things pinned by hand.
const tilt=id=>{let h=0;for(const ch of id)h=(h*31+ch.charCodeAt(0))%997;return(h%7-3)*.9};
const TAPE=["#e6efc4c0","#c9ece0c0","#d4eef0c0","#eef3d4c0","#bfe3c8c0"];
// Collage layout: every card keeps its own height (pictures are never cropped). Cards sit on a grid of 6px rows
// and each spans as many rows as it is tall; small, medium and large span 1, 2 or 3 columns.
function layoutBoard(){
  const B=$("vboard"),cs=getComputedStyle(B),cols=cs.gridTemplateColumns.split(" ").filter(Boolean).length||1,row=parseFloat(cs.gridAutoRows)||6;
  for(const e of B.children){const span={s:1,m:2,l:3}[e.classList.contains("l")?"l":e.classList.contains("m")?"m":"s"];e.style.gridColumn="span "+Math.min(span,cols);
    const h=e.firstChild.offsetHeight;if(h)e.style.gridRowEnd="span "+Math.ceil((h+30)/row)}
}
new ResizeObserver(()=>{if(view==="vision")layoutBoard()}).observe($("vboard"));
// Shrink a picture so the board stays small enough to save and sync.
async function shrink(file){
  const bm=await createImageBitmap(file),r=Math.min(1,900/Math.max(bm.width,bm.height)),c=document.createElement("canvas");
  c.width=Math.round(bm.width*r);c.height=Math.round(bm.height*r);c.getContext("2d").drawImage(bm,0,0,c.width,c.height);
  for(let q=.82;q>.3;q-=.12){const u=c.toDataURL("image/jpeg",q);if(u.length<=400000)return u}
  throw new Error("This picture is too big");
}
function openCard(v){
  vedit=v?.id||null;vdraft={text:"",img:"",color:visionOf(pyear).length%7,size:"m",...(v||{})};
  $("vshead").textContent=v?"Change card":vdraft.img?"New picture":"New words";$("vdel").hidden=$("vmove").hidden=!v;if(v)placeCard();fillCard();$("vsheet").showModal();
}
// Moving with buttons, for phones, where dragging a card isn't dependable
async function placeCard(by=0){
  const id=vedit,at=()=>visionOf(pyear).findIndex(v=>v.id===id);if(by)await moveCard(id,at()+by);if(vedit!==id)return;
  const list=visionOf(pyear),i=at();vdraft.pos=list[i].pos;$("vplace").textContent=`Place on the board: ${i+1} of ${list.length}`;$("vback").disabled=!i;$("vnext").disabled=i===list.length-1;
}
$("vback").onclick=()=>placeCard(-1);$("vnext").onclick=()=>placeCard(1);
function fillCard(){
  $("vpic").hidden=!vdraft.img;if(vdraft.img)$("vimg").src=vdraft.img;$("vtext").value=vdraft.text;
  $("vtextl").textContent=vdraft.img?"Caption (optional)":"Words";$("vtext").required=!vdraft.img;$("vcolw").hidden=!!vdraft.img;
  for(const b of $("vsize").children)b.setAttribute("aria-pressed",b.dataset.v===vdraft.size);
  for(const b of $("vcol").children)b.setAttribute("aria-pressed",+b.dataset.v===vdraft.color);
}
// Ideas shown on an empty board; tapping one starts a card with it.
const VIDEAS=[["A place to visit","Visit Japan"],["A skill to learn","Learn to swim"],["A health goal","Run a 10k"],["Something to create","Write a short story"],["A money goal","Save for a trip"],["How I want to feel","Calm and strong"]];
$("vstart").innerHTML=VIDEAS.map(([t,e],i)=>`<button type="button" class="videa" data-i="${i}" style="--g1:${VCOL[i][0]};--g2:${VCOL[i][1]}"><b>${t}</b><span>e.g. ${e}</span></button>`).join("");
$("vstart").onclick=e=>{const b=e.target.closest(".videa");if(!b||!ready)return;const i=+b.dataset.i;openCard(null);vdraft.color=i;fillCard();$("vtext").placeholder="Such as: "+VIDEAS[i][1];$("vtext").focus()};
const pickPic=()=>{$("vfile").value="";$("vfile").click()};
$("vaddt").onclick=()=>openCard(null);$("vaddi").onclick=()=>{vedit=null;vdraft=null;pickPic()};$("vrepl").onclick=pickPic;
$("vfile").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const img=await shrink(f);if(!$("vsheet").open)openCard(null);vdraft.img=img;fillCard();if(!vedit)$("vshead").textContent="New picture"}catch(err){say("Couldn't use that picture: "+err.message)}};
// Keep typed words in the draft, so changing size or colour (which redraws the form) never wipes them.
$("vtext").oninput=e=>{vdraft.text=e.target.value};
$("vsize").onclick=e=>{const b=e.target.closest("button");if(b){vdraft.size=b.dataset.v;fillCard()}};
$("vcol").onclick=e=>{const b=e.target.closest("button");if(b){vdraft.color=+b.dataset.v;fillCard()}};
$("vshut").onclick=()=>$("vsheet").close();$("vsheet").onclick=e=>{if(e.target===$("vsheet"))$("vsheet").close()};
$("vform").onsubmit=e=>{e.preventDefault();const list=visionOf(pyear),id=vedit||"v"+Date.now().toString(36);if(!vedit)vjust=id;const pos=vedit?vdraft.pos:(list.at(-1)?.pos||0)+1;
  const card={text:$("vtext").value.trim(),color:vdraft.color,size:vdraft.size,pos};if(vdraft.img)card.img=vdraft.img;
  setVision(pyear,{[id]:card});$("vsheet").close();say(vedit?"Card saved.":"Added to your board.")};
$("vdel").onclick=()=>{const id=vedit,y=pyear;setVision(y,{[id]:{gone:true}});$("vsheet").close();say("Card removed.",()=>setVision(y,{[id]:{gone:false}}))};
$("vboard").onclick=e=>{const b=e.target.closest(".vmore");if(b&&!b.disabled)openCard(visionOf(pyear).find(v=>v.id===idOf(b)))};
// Drag a card onto another to move it there (mouse). Keyboard: the arrow keys on a focused ⋯ button. Touch: Earlier and Later in the ⋯ dialog.
$("vboard").ondragstart=e=>{vdrag=e.target.closest(".vcard")?.dataset.id;e.dataTransfer.effectAllowed="move";e.target.classList.add("lift")};
$("vboard").ondragend=e=>{e.target.classList?.remove("lift");vdrag=null};
$("vboard").ondragover=e=>{if(vdrag)e.preventDefault()};
$("vboard").ondrop=e=>{e.preventDefault();const t=e.target.closest(".vcard");if(vdrag&&t&&t.dataset.id!==vdrag)moveCard(vdrag,visionOf(pyear).findIndex(v=>v.id===t.dataset.id))};
$("vboard").onkeydown=e=>{const b=e.target.closest(".vmore");if(!b||!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;e.preventDefault();const id=idOf(b),list=visionOf(pyear),i=list.findIndex(v=>v.id===id);moveCard(id,i+(/Left|Up/.test(e.key)?-1:1));requestAnimationFrame(()=>[...$("vboard").children].find(x=>x.dataset.id===id)?.querySelector(".vmore").focus())};
function moveCard(id,to){
  const list=visionOf(pyear),from=list.findIndex(v=>v.id===id);if(from<0||to<0||to>=list.length||to===from)return;
  const [v]=list.splice(from,1);list.splice(to,0,v);return setVision(pyear,Object.fromEntries(list.map((x,i)=>[x.id,{pos:i+1}])));
}

route();boot();
}
