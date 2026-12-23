{
const $=i=>document.getElementById(i),START=[["read","Read",0],["meditate","Meditate",1],["learning","Learning",2]];
const COL=[["#d2351c","#ff7f61","Red"],["#6a3fd0","#b89bff","Violet"],["#007c88","#45c9cb","Teal"],["#b81f74","#ff86c0","Pink"],["#1f5fd0","#83b4ff","Blue"],["#985600","#ffb84a","Amber"],["#23783a","#6fd488","Green"]];
const ICON={read:"M42 30c-5-4-12-5-18-4v28c6-1 13 0 18 4 5-4 12-5 18-4V26c-6-1-13 0-18 4zM42 30v28",meditate:"M42 21a5 5 0 1 1 0 11 5 5 0 0 1 0-11M42 36c-7 0-9 6-10 13l-6 4M42 36c7 0 9 6 10 13l6 4M35 50c-9 2-13 6-10 8 6 3 28 3 34 0 3-2-1-6-10-8",learning:"M42 26 20 36l22 10 22-10zM30 41v11c6 6 18 6 24 0V41M64 36v14",exercise:"M31 42h22M31 30v24M53 30v24M25 35v14M59 35v14",water:"M42 23c8 10 13 16 13 23a13 13 0 0 1-26 0c0-7 5-13 13-23z",sleep:"M56 48A17 17 0 1 1 38 26a14 14 0 0 0 18 22z",journal:"M27 57l3-10 21-21 7 7-21 21zM46 31l7 7",heart:"M42 57C20 42 28 27 36 28c4 0 6 4 6 6 0-2 2-6 6-6 8-1 16 14-6 29z",any:"M42 23l5 13 14 1-11 9 4 14-12-8-12 8 4-14-11-9 14-1z"};
const IDEAS=[["Exercise","exercise"],["Drink water","water"],["Sleep on time","sleep"],["Journal","journal"]];
const MILE={7:"7 days in a row",30:"30 days in a row",66:"66 days in a row",100:"100 days in a row",365:"A full year in a row"};
const LOCK=["read","meditate"];
const DOW=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],SPAN=[[4,"4 weeks"],[12,"12 weeks"],[52,"1 year"]];
const pad=n=>String(n).padStart(2,"0"),key=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()),from=k=>{const[y,m,d]=k.split("-").map(Number);return new Date(y,m-1,d)};
const plus=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n),day=()=>plus(new Date(),0),wd=d=>(d.getDay()+6)%7;
const monday=d=>plus(d,-wd(d)),fmt=(d,o)=>d.toLocaleDateString("en",o),MD={month:"short",day:"numeric"},LONG={weekday:"long",month:"long",day:"numeric"};
const calm=matchMedia("(prefers-reduced-motion:reduce)"),esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"),s_=(n,w)=>n+" "+w+(n===1?"":"s");
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
let today=day(),week=monday(today),month=new Date(today.getFullYear(),today.getMonth(),1),col=null,docs=new Map(),ready=false,undo=null,timer,sel="all",span=12,demo=false,restMode=false,sound=store("sound")==="1",audio,view="today",editing=null,timers={};
try{timers=JSON.parse(store("timers"))||{}}catch(e){}
const chain={},made=new Set(),grown={};

let logSrc=null,logDays={},logAt={};
function readDays(){
  if(logSrc===docs)return;logSrc=docs;logDays={};logAt={};
  for(const[id,d]of docs)if(id.startsWith("_reading-"))for(const[k,es]of Object.entries(d.log||{}))for(const e of Object.values(es||{}))if(e&&+e.m>0){
    logDays[k]=true;const t=new Date(+e.at||0);if(key(t)===k){const m=t.getHours()*60+t.getMinutes();logAt[k]=Math.min(logAt[k]??m,m)}
  }
}
function habits(all){
  const m=new Map(START.map(([id,name,color],i)=>[id,{id,name,color,order:i,pos:i,done:{},at:{},cue:"",icon:id,mins:0,days:null}]));
  for(const[id,d]of docs){if(id[0]==="_")continue;const b=m.get(id),order=+d.order||0;m.set(id,{id,name:String(d.name||"Habit"),order,pos:Number.isFinite(d.pos)?d.pos:order,done:d.done||{},at:d.at||{},gone:!!d.gone&&!LOCK.includes(id),cue:String(d.cue||""),icon:ICON[d.icon]?d.icon:b?id:"any",mins:+d.mins||0,days:Array.isArray(d.days)&&d.days.length?d.days:null,color:Number.isInteger(d.color)&&COL[d.color]?d.color:b?b.color:0})}
  readDays();const R=m.get("read");R.done={...R.done,...logDays};R.at={...R.at,...logAt};
  return[...m.values()].filter(h=>all||!h.gone).sort((a,b)=>a.pos-b.pos);
}
const tint=h=>{const[c,m]=COL[h.color];return`--c:${c};--m:light-dark(${c},${m})`};
const born=h=>h.order>1e12?key(new Date(h.order)):"";
// true = done, "rest" = rest day, "off" = not a planned day, undefined = open or missed
const val=(h,k,d)=>h.done[k]||(h.days&&!h.days.includes(wd(d||from(k)))?"off":undefined);
const first=h=>Object.keys(h.done).filter(k=>h.done[k]).sort()[0];
const resting=(h,d)=>[...Array(7)].filter((_,i)=>h.done[key(plus(monday(d),i))]==="rest").length;
function run(get,start,each){
  let cur=0,best=0,sum=0,score=0;const tk=key(today);
  if(start)for(let d=from(start);d<=today;d=plus(d,1)){
    const k=key(d),v=get(k,d);
    if(v===true){cur++;sum++;score=score*.948+.052}else if(!v&&k!==tk){cur=0;score*=.948}
    best=Math.max(best,cur);each?.(k,score);
  }
  return{cur,best,sum,score:Math.round(score*100)};
}
const stats=(h,each)=>run((k,d)=>val(h,k,d),first(h),each);
const together=list=>(k,d)=>{const on=list.filter(h=>k>=born(h));return on.length&&on.every(h=>val(h,k,d))?on.some(h=>h.done[k]===true)||"rest":undefined};
const start=list=>list.map(first).filter(Boolean).sort()[0];
function rate(list,a,b,test){
  let hit=0,of=0;const tk=key(today);
  for(const h of list){const f=first(h);if(!f)continue;for(let d=a;d<=b;d=plus(d,1)){const k=key(d);if(k<f||k>tk||(test&&!test(d)))continue;const v=val(h,k,d);if(v==="rest"||v==="off"||(!v&&k===tk))continue;of++;if(v===true)hit++}}
  return{hit,of,pct:of?Math.round(hit/of*100):null};
}
function write(id,patch,full){
  const go=async()=>{
    try{
      if(docs.has(id)||made.has(id))await col.doc(id).update(patch);
      else{await col.doc(id).set({...full,...patch});made.add(id)}
    }catch(e){say("That didn't save. Check your connection and try again.");draw()}
  };
  return chain[id]=(chain[id]||Promise.resolve()).then(go);
}
function save(id,patch){const h=habits(true).find(x=>x.id===id);return write(id,patch,{name:h?.name||"Habit",order:h?.order??0,color:h?.color??0,done:{}})}
const jid=k=>"_journal-"+k.slice(0,4),noteOf=k=>String(docs.get(jid(k))?.notes?.[k]||"");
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
  if(id==="read")return openLog(k);
  const on=h.done[k]!==true,patch={done:{[k]:on}},t=new Date();
  if(on&&k===key(t))patch.at={[k]:t.getHours()*60+t.getMinutes()};
  save(id,patch);if(!on)return;
  if(timers[id]&&k===key(today)){delete timers[id];store("timers",JSON.stringify(timers))}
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

function drawToday(list){
  const tk=key(today),due=list.filter(h=>val(h,tk)!=="off"),n=due.filter(h=>h.done[tk]===true).length,ok=due.length>0&&due.every(h=>h.done[tk]),p=ok?1:due.length?n/due.length:0,wk=monday(today);
  $("date").textContent=fmt(today,LONG);
  const line=!ready?"":ok?(n===due.length?"All "+n+" done. Enjoy the view.":"Done for today, rest included."):n?n+" of "+due.length+" done. The sun is coming up.":due.length?"Tick a habit to raise the sun.":"";
  if($("say").textContent!==line)$("say").textContent=line;
  $("glow").style.opacity=p;$("sun").style.transform=`translateY(${(1-p)*150}%)`;$("scene").classList.toggle("full",ok);
  const T=$("trees");if(!T.children.length)T.innerHTML='<div><svg viewBox="0 0 80 124" aria-hidden="true"></svg><span></span></div>'.repeat(7);
  [...T.children].forEach((e,i)=>{
    const d=plus(wk,i),k=key(d),got=list.filter(h=>h.done[k]),later=k>tk,sig=k+got.map(h=>h.id+h.done[k]+h.color).join()+later;
    e.lastChild.className=k===tk?"now":"";e.lastChild.textContent=DOW[i];
    if(e.dataset.s===sig)return;e.dataset.s=sig;
    const prev=grown[k]||new Set(),step=Math.min(27,70/Math.max(1,got.length)),R=Math.min(21,step+3),top=94-(got.length-1)*step;
    e.firstChild.innerHTML=later?'<circle cx="40" cy="116" r="3.5" fill="#b89bff"/>':
      `<path d="M40 120V${got.length?top:100}" stroke="#e9d8ff" stroke-width="5" stroke-linecap="round"/>`+(got.length?"":'<path d="M40 106c-9 0-12-5-12-9 8 0 12 3 12 9zM40 102c0-7 4-9 11-9 0 6-4 9-11 9z" fill="#b89bff"/>')+
      got.map((h,j)=>{const c=COL[h.color][1],x=40+(got.length>1?(j%2?7:-7):0),y=94-j*step;return`<g class="${prev.has(h.id)?"":"pop"}" style="animation-delay:${i*40}ms">`+(h.done[k]==="rest"?`<circle cx="${x}" cy="${y}" r="${R-3}" fill="#35195e" stroke="${c}" stroke-width="3" stroke-dasharray="5 5"/>`:`<circle cx="${x}" cy="${y}" r="${R}" fill="${c}"/><circle cx="${x-R*.3}" cy="${y-R*.35}" r="${R*.35}" fill="#fff" opacity=".35"/>`)+"</g>"}).join("");
    grown[k]=new Set(got.map(h=>h.id));
  });
  sync($("tiles"),list,()=>el(`<div class="tile"><button class="hit"></button><svg class="ring" viewBox="0 0 84 84" aria-hidden="true"><circle class="tr" cx="42" cy="42" r="37"/><circle class="fi" cx="42" cy="42" r="37" pathLength="100" transform="rotate(-90 42 42)"/><g></g><path class="ti" d="M27 43l11 11 20-24"/></svg><div><h3></h3><p></p></div><button class="more">⋯</button><ul class="tops" hidden></ul><div class="foot"><span class="dots" role="img">${"<i></i>".repeat(7)}</span><div><button class="tm" hidden></button><button class="go"></button></div></div></div>`),(e,h)=>{
    const v=val(h,tk),s=stats(h),b=e.querySelector(".hit"),D=e.querySelector(".dots");
    e.className="tile"+(v===true?" on":v?" rest":"");
    b.disabled=!ready;if(h.id==="read"){b.setAttribute("aria-label",h.name+" today, "+(v===true?"done":"not done")+". Open the reading log");b.setAttribute("aria-haspopup","dialog")}else{b.setAttribute("aria-label",h.name+" today");b.setAttribute("aria-pressed",v===true)}
    const g=e.querySelector("g");if(g.dataset.i!==h.icon){g.dataset.i=h.icon;g.innerHTML=icon(h.icon)}
    e.querySelector("h3").textContent=h.name;
    e.querySelector("p").textContent=[v==="off"?"Not planned today":v==="rest"?"Resting today":h.cue,s.cur?s_(s.cur,"day")+" in a row":s.best?"Best streak is "+s.best:h.cue||v?"":"Start with one day"].filter(Boolean).join(" · ");
    const m=e.querySelector(".more");m.disabled=!ready;m.setAttribute("aria-label","Edit "+h.name);
    let c=0;[...D.children].forEach((x,i)=>{const w=val(h,key(plus(today,i-6)));x.className=w===true?"y":w?"z":"";if(w===true)c++});D.setAttribute("aria-label",c+" done in the last 7 days");
    const go=e.querySelector(".go");go.hidden=!timers[h.id]&&(!h.mins||(v===true&&h.id!=="read"));go.disabled=!ready;if(!timers[h.id])go.textContent="Start "+h.mins+" min";
    const U=e.querySelector(".tops"),sum={};if(h.id==="read")for(const x of entries(tk))sum[x.t]=(sum[x.t]||0)+x.m;
    U.hidden=!Object.keys(sum).length;U.replaceChildren(...Object.entries(sum).sort((a,b)=>b[1]-a[1]).map(([t,m])=>{const li=document.createElement("li"),a=document.createElement("span"),b=document.createElement("strong");a.textContent=topicName(t);b.textContent=hm(m);li.append(a,b);return li}));
    const tm=e.querySelector(".tm"),mt=h.id==="read"?total(tk):0;tm.hidden=h.id!=="read";tm.disabled=!ready;tm.textContent=mt?hm(mt)+" today":"Log time";tm.setAttribute("aria-label",mt?hm(mt)+" read today, open the log":"Log reading time");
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
      if(!ready)continue;delete timers[id];store("timers",JSON.stringify(timers));
      const h=habits().find(x=>x.id===id),k=key(new Date(t.end));
      if(h&&id==="read")logTimed(k,Math.max(1,Math.round(t.len/6e4)));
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
    e.querySelector("h3").textContent=h.name;e.querySelector("p").textContent=days.filter(d=>h.done[key(d)]===true).length+" of "+(h.days||DOW).length+" done"+(h.id==="read"&&days.some(d=>total(key(d)))?", "+hm(days.reduce((n,d)=>n+total(key(d)),0)):"");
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
    return`<button data-k="${k}" class="${key(monday(d))===wk?"wk":""}${k===tk?" now":""}" ${k>tk?"disabled":""} aria-label="${fmt(d,LONG)}: ${n} of ${of} done">${i+1}<i class="${p>=1?"all":""}" style="--p:${p*100}%"></i></button>`}).join("");
  const N=$("notes"),got=days.filter(d=>noteOf(key(d)));N.replaceChildren(...got.flatMap(d=>{const a=document.createElement("dt"),b=document.createElement("dd");a.textContent=fmt(d,LONG);b.textContent=noteOf(key(d));return[a,b]}));
  const L=days.flatMap(d=>entries(key(d)).filter(e=>e.n).map(e=>({d,e})));$("learnh").hidden=!L.length;
  $("learns").replaceChildren(...L.flatMap(({d,e})=>{const a=document.createElement("dt"),b=document.createElement("dd");a.textContent=topicName(e.t)+", "+fmt(d,{weekday:"long"});b.textContent=e.n;b.style.whiteSpace="pre-wrap";return[a,b]}));
  if(!got.length)N.append(el("<dd>Nothing written this week. The line you add on Today shows up here.</dd>"));
}

// Charts
function sample(){
  return habits().map((h,i)=>{const done={},at={};for(let j=363;j>=0;j--){const d=plus(today,-j),r=Math.abs(Math.sin(j*12.99+i*78.2)*43758.5)%1,p=.5+(363-j)/363*.4-(wd(d)>4?.22:0)-i*.07,k=key(d);if(r<p){done[k]=true;at[k]=Math.round(([7.5,6.8,20][i%3]+(r-.4)*4)*60)}}return{...h,order:i,days:null,done,at}});
}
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
function drawInsights(real){
  const src=demo?sample():real;if(sel!=="all"&&!src.some(h=>h.id===sel))sel="all";
  const one=src.find(h=>h.id===sel),list=one?[one]:src,wk0=monday(today),a=plus(wk0,-(span-1)*7),P=$("pick"),name=SPAN.find(x=>x[0]===span)[1];
  const opts=[{id:"all",name:"All habits"},...src],sig=opts.map(o=>o.id+o.name).join("|");
  if(P.dataset.s!==sig){P.dataset.s=sig;P.innerHTML=opts.map(o=>`<button data-id="${esc(o.id)}">${esc(o.name)}</button>`).join("")}
  for(const b of P.children)b.setAttribute("aria-pressed",b.dataset.id===sel);
  if(!$("span").children.length)$("span").innerHTML=SPAN.map(([n,t])=>`<button data-n="${n}">${t}</button>`).join("");
  for(const b of $("span").children)b.setAttribute("aria-pressed",+b.dataset.n===span);
  $("charts").style.cssText=one?tint(one):"";
  const logged=new Set(real.flatMap(h=>Object.keys(h.done).filter(k=>h.done[k]===true))).size;
  $("demo").hidden=!demo&&(logged>=14||!ready);$("demo").firstChild.textContent=demo?"Sample data. Your own check-ins are untouched.":`You have ${s_(logged,"day")} logged. These charts get useful after about two weeks.`;$("demob").textContent=demo?"Back to my data":"Preview with sample data";
  const now=rate(list,a,today),old=rate(list,plus(a,-span*7),plus(today,-span*7)),who=one?one.name:"your habits";
  $("find").textContent=now.pct===null?(one?"No ticks for "+one.name+" yet":"Your insights start with the first full day"):one?`${one.name}: ${now.pct}% of planned days done`:`You did ${now.pct}% of your habits`;
  $("charts").hidden=$("stats").hidden=now.pct===null;if(now.pct===null){$("delta").textContent="Tick a habit on Today and this page begins to fill in.";return}
  const df=old.pct===null||now.pct===null?null:now.pct-old.pct;
  $("delta").textContent=now.pct===null?"":`Over the last ${span===52?"year":name}. `+(df===null?"":df===0?"The same as the period before.":s_(Math.abs(df),"point")+(df>0?" up on":" down on")+" the period before.");
  const st=start(list),all=one?stats(one):run(together(list),st),per=run(one?(k,d)=>val(one,k,d):together(list),st&&st<key(a)?key(a):st),dow=DOW.map((x,i)=>({x,...rate(list,a,today,d=>wd(d)===i)})),rk=dow.filter(d=>d.of).sort((p,q)=>q.pct-p.pct);
  $("stats").innerHTML=[[all.cur,one?"day streak now":"full days in a row"],[per.best,"best streak in this period"],[now.hit,"ticks in this period"],[one?all.score+"%":per.sum,one?"habit strength today":"full days in this period"]].map(([p,q])=>`<div><b>${p}</b><span>${q}</span></div>`).join("");
  const weeks=[...Array(span)].map((_,i)=>{const w=plus(a,i*7),r=rate(list,w,plus(w,6));return{w,...r,v:r.pct,x:fmt(w,MD),tip:`Week of ${fmt(w,MD)}, ${r.hit} of ${r.of}`}});
  const top=weeks.filter((w,i)=>w.of&&(i<span-1||!weeks.slice(0,-1).some(x=>x.of))).sort((p,q)=>q.pct-p.pct)[0];
  $("trendt").textContent=top?`Best week began ${fmt(top.w,MD)}, at ${top.pct}%`:"Appears after your first full day";line($("trend"),weeks,240,"Completion by week for "+who);
  $("dowt").textContent="% of planned days done"+(()=>{const hi=rk.filter(d=>d.pct===rk[0].pct),lo=rk.filter(d=>d.pct===rk.at(-1).pct);if(rk.length<2||rk[0].pct===rk.at(-1).pct)return"";const t=[hi.length===1&&hi[0].x+" is strongest",lo.length===1&&lo[0].x+" is hardest"].filter(Boolean).join(", ");return t&&". "+t})();
  cols("dow",dow.map(d=>({x:d.x,v:d.pct||0,cap:d.of?d.pct:"",tip:d.of?`${d.pct}%|${d.x}, ${d.hit} of ${d.of}`:`No data|${d.x}`})),100);
  $("byt").textContent=one?one.name+" next to your other habits":"Share of planned days done";$("habs").innerHTML=src.map(h=>({h,r:rate([h],a,today)})).sort((p,q)=>(q.r.pct??-1)-(p.r.pct??-1)).map(({h,r})=>`<div class="hb${one&&one.id!==h.id?" dim":""}" style="${tint(h)}" tabindex="0" data-tip="${r.of?r.pct+"%":"No data"}|${esc(h.name)}, ${r.hit} of ${r.of}"><span>${esc(h.name)}</span><strong>${r.of?r.pct+"%":"No data yet"}</strong><u><i style="width:${r.pct||0}%"></i></u></div>`).join("");
  const bins=Array(8).fill(0);let n=0;for(const h of list)for(const[k,t]of Object.entries(h.at))if(k>=key(a)&&h.done[k]===true){bins[Math.min(7,Math.floor(t/180))]++;n++}
  const hr=i=>(i%12||12)+(i<12||i===24?"am":"pm"),mx=Math.max(...bins);
  $("todt").textContent=n?`Most often between ${hr(bins.indexOf(mx)*3)} and ${hr(bins.indexOf(mx)*3+3)}`:"Fills in as you tick habits on the day";
  cols("tod",bins.map((v,i)=>({x:hr(i*3),v,cap:v||"",tip:`${s_(v,"tick")}|${hr(i*3)} to ${hr(i*3+3)}`})),mx);
  const strong=list.filter(first);sync($("strength"),strong,()=>el('<div><h3></h3><div class="plot" tabindex="0" role="group"></div></div>'),(e,h)=>{e.firstChild.textContent=h.name});
  strong.forEach((h,i)=>{
    const e=$("strength").children[i],by={};stats(h,(k,v)=>by[k]=v);
    line(e.lastChild,weeks.map(({w,x})=>{const d=plus(w,6)<today?plus(w,6):today,v=by[key(d)];return{v:v===undefined?null:Math.round(v*100),x,tip:fmt(d,MD)}}),130,"Strength of "+h.name);
  });
  const R=src.find(h=>h.id==="read"),get=k=>demo?demoEntries(k,R):entries(k),log=logged_(get,a,today),timed=one?.id==="read"&&log.length>0;
  $("dowh").textContent="Your week by day";$("todh").textContent="When you tick";
  $("tcard").hidden=timed;$("byh").hidden=!!one;$("runc").hidden=!one||timed;$("sesc").hidden=$("topc").hidden=!timed;$("rcard").classList.toggle("lead",timed);
  year(list,one,timed?k=>get(k).reduce((n,e)=>n+e.m,0):null);drawReading(src,one,a);
  if(one&&!timed)drawRuns(one,a);
  if(timed)return drawTime(one,a,get,log,name,now,all);
  const rt=!one||one.id==="read";$("table").innerHTML=`<thead><tr><th>Week of</th>${list.map(h=>`<th>${esc(h.name)}</th>`).join("")}<th>Done</th>${rt?"<th>Reading</th>":""}</tr></thead><tbody>`+weeks.filter(w=>w.of).reverse().map(w=>`<tr><td>${fmt(w.w,{...MD,year:"numeric"})}</td>${list.map(h=>{const r=rate([h],w.w,plus(w.w,6));return`<td>${r.of?r.hit+" of "+r.of:""}</td>`}).join("")}<td>${w.pct}%</td>${rt?`<td>${hm([...Array(7)].reduce((n,_,i)=>{const k=key(plus(w.w,i));return n+(demo?demoEntries(k,src.find(h=>h.id==="read")):entries(k)).reduce((x,e)=>x+e.m,0)},0))}</td>`:""}</tr>`).join("")+"</tbody>";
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
  $("key").hidden=!!one&&!mins;$("key").innerHTML=mins?KEY("Under 15 min","15 to 29 min","30 to 59 min","1 h or more"):KEY("1 to 33%","34 to 66%","67 to 99%","100%");$("yeart").textContent=mins?"Colour and fill both show how long you read that day":one?"Filled squares are days you did it":"Colour and fill both show how much of each day's plan you did";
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
  $("meds").innerHTML=groups.map((g,gi)=>`<div class="card"><h2>${esc(g.name)}</h2><div class="meds">${g.items.map(([t,v,name,u],i)=>{
    const p=Math.min(1,v/t),ok=p>=1,c=COL[g.color],id="c"+gi+i;of++;if(ok)won++;
    return`<div><svg viewBox="0 0 100 100" aria-hidden="true"><clipPath id="${id}"><circle cx="50" cy="50" r="50"/></clipPath><g clip-path="url(#${id})"><rect width="100" height="100" fill="${ok?c[1]:"light-dark(#e6dcf8,#40304f)"}"/><circle cx="50" cy="${88-p*46}" r="21" fill="${ok?"#fff1d6":"light-dark(#fff,#8674a0)"}"/><path d="M0 74Q26 52 54 70T100 62V100H0Z" fill="${ok?c[0]:"light-dark(#b9a6dc,#5a4672)"}"/><path d="M0 88Q40 70 100 86V100H0Z" fill="${ok?"#231437":"light-dark(#9682bd,#33234a)"}"/></g></svg><b>${name}</b><span>${ok?"Earned":Math.min(v,t)+" of "+s_(t,u)}</span></div>`}).join("")}</div></div>`).join("");
  $("mhead").textContent=won?`${won} of ${of} milestones earned`:"Your first milestone is one tick away";
}
function draw(){
  const list=habits();
  drawToday(list);if($("log").open)drawLog();if(view==="calendar")drawCalendar(list);if(view==="insights")drawInsights(list);if(view==="milestones")drawMilestones(list);
}

function route(){
  const v=["calendar","insights","milestones"].find(x=>"#"+x===location.hash)||"today",go=()=>{
    const moved=v!==view;view=v;for(const x of["today","calendar","insights","milestones"])$("v-"+x).hidden=x!==v;
    for(const a of $("dock").children)a.hash==="#"+v?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current");
    $("tt").hidden=true;draw();if(moved)scrollTo(0,0);
  };
  if(v!==view&&document.startViewTransition&&!calm.matches)document.startViewTransition(go);else go();
}
addEventListener("hashchange",route);

// Reading log: many entries a day, each with a topic and minutes
const hm=m=>m<60?m+" min":Math.floor(m/60)+" h"+(m%60?" "+m%60+" min":""),yid=k=>"_reading-"+k.slice(0,7);
function topics(all){
  const m=new Map([["general",{id:"general",name:"General",pos:0}]]);
  for(const[id,t]of Object.entries(docs.get("_topics")?.list||{}))if(t)m.set(id,{id,name:String(t.name||"Topic"),pos:+t.pos||0,gone:!!t.gone});
  return[...m.values()].filter(t=>all||!t.gone).sort((a,b)=>a.pos-b.pos);
}
const topicName=id=>demo&&view==="insights"&&DEMO[id]||topics(true).find(t=>t.id===id)?.name||"Topic";
function setTopic(id,patch){const t=topics(true).find(x=>x.id===id);return write("_topics",{list:{[id]:{name:t?.name||"Topic",pos:t?.pos||0,...patch}}},{})}
function newTopic(name){
  const same=topics(true).find(t=>t.name.toLowerCase()===name.toLowerCase());
  if(same){if(same.gone)setTopic(same.id,{gone:false});return same.id}
  const t=Date.now(),id="t"+t.toString(36);setTopic(id,{name,pos:t});return id;
}
const entries=k=>Object.entries(docs.get(yid(k))?.log?.[k]||{}).filter(([,e])=>e&&+e.m>0).map(([id,e])=>({id,t:String(e.t),m:+e.m,at:+e.at||0,n:String(e.n||"")})).sort((a,b)=>a.at-b.at);
const total=k=>entries(k).reduce((n,e)=>n+e.m,0);
const setEntry=(k,id,e)=>write(yid(k),{log:{[k]:{[id]:e}}},{});
const DEMO={d1:"History",d2:"Science",d3:"Fiction"};
function demoEntries(k,h){if(h?.done[k]!==true)return[];const n=+k.slice(8)+ +k.slice(5,7)*3;const T=from(k).getTime()+(n%5?20:8)*36e5;return[{at:T,t:"d"+(n%3+1),m:15+n*7%30},...(n%2?[{at:T+36e5,t:"d"+(n%2+1+n%3%2),m:10+n%4*5}]:[])]}
// A fast second tap on Add must not press whatever sits under the closed panel
let quiet=0;addEventListener("click",e=>{if(Date.now()<quiet&&e.isTrusted){e.preventDefault();e.stopPropagation()}},true);
let lday=null,lent=null,lastT=null,lastM=30,ltops=false;
const latest=()=>{for(let i=0;i<60;i++){const e=entries(key(plus(today,-i))).at(-1);if(e)return e}return null};
function openLog(k,mins,d){
  if(lastT===null){const e=latest();if(e){lastT=e.t;lastM=e.m}}
  lday=k||key(today);lent=d?.ent||null;ltops=false;$("log").showModal();drawLog();
  $("ltopic").value=d?.topic||lastT||"general";if($("ltopic").selectedIndex<0)$("ltopic").selectedIndex=0;
  $("lmin").value=mins||lastM;$("lnew").value=d?.name||"";$("llearn").value=d?.learn||"";drawLog();$("lmain").scrollTop=0;
}
function drawAmount(){
  const m=Math.round(+$("lmin").value),ok=m>=1&&m<=1440;
  $("ladd").textContent=lent?"Save":ok?"Add "+hm(m):"Add entry";
  for(const b of $("lquick").children)b.setAttribute("aria-pressed",+b.dataset.n===m);
}
function drawLog(){
  const tk=key(today),T=$("ltopic"),h=habits(true).find(x=>x.id==="read"),live=topics(),es=entries(lday),d=from(lday);
  if(lent&&!es.some(e=>e.id===lent))lent=null;
  const was=T.value,cur=es.find(e=>e.id===lent),opts=[...live];if(cur&&!live.some(t=>t.id===cur.t))opts.push({id:cur.t,name:topicName(cur.t)});
  const sig=JSON.stringify(opts.map(t=>[t.id,t.name]));
  if(T.dataset.s!==sig){T.dataset.s=sig;T.replaceChildren(...opts.map(t=>new Option(t.name,t.id)),new Option("Add a new topic…","+"));T.value=was;if(T.selectedIndex<0)T.selectedIndex=0}
  $("lhead").textContent=ltops?"Your topics":h.name==="Read"?"Reading log":h.name+" log";
  $("lmain").hidden=ltops;$("ltop").hidden=!ltops;$("tdone").hidden=!ltops;$("ladd").hidden=ltops;$("ladd").disabled=!ready;$("lcancel").hidden=$("ldel").hidden=ltops||!lent;
  const name=lday===tk?"Today":lday===key(plus(today,-1))?"Yesterday":fmt(d,{weekday:"short",...MD}),sum=total(lday);
  $("lsum").textContent=name+(sum?", "+hm(sum):"");$("lents").textContent=es.length?"Logged "+(lday===tk?"today":"that day"):"";$("lents").hidden=!es.length;
  const mo=monday(d),last=key(mo)===key(monday(today));$("lnext").disabled=last;$("lnext").style.opacity=last?.5:1;
  if(!$("lweek").children.length)$("lweek").innerHTML='<button type="button"><small></small><span></span><i></i></button>'.repeat(7);
  [...$("lweek").children].forEach((b,i)=>{const x=plus(mo,i),k=key(x),n=total(k);b.dataset.k=k;b.disabled=k>tk;b.className=n?"has":"";b.children[0].textContent=DOW[i];b.children[1].textContent=x.getDate();b.setAttribute("aria-pressed",k===lday);b.setAttribute("aria-label",fmt(x,LONG)+(n?", "+hm(n)+" logged":""))});
  $("lbare").hidden=!!es.length||!bareTick(lday);$("lnewl").hidden=T.value!=="+";drawAmount();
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
  if(t==="+"){const n=$("lnew").value.trim();if(!n)return $("lnew").focus();t=newTopic(n);if(![...$("ltopic").options].some(o=>o.value===t))$("ltopic").add(new Option(n,t),$("ltopic").options.length-1)}
  const before=habits(),old=entries(lday).find(x=>x.id===lent),now=Date.now(),id=old?old.id:"e"+now.toString(36);
  setEntry(lday,id,{t,m,at:old?old.at:now,n:$("llearn").value.trim()});
  $("ltopic").value=lastT=t;if(!old)lastM=m;endEdit();document.activeElement?.blur();
  if(old){drawLog();return}
  const k=lday,h=before.find(x=>x.id==="read"),name=[...$("ltopic").options].find(o=>o.value===t)?.text||topicName(t);$("log").close();quiet=Date.now()+450;
  let msg="";if(h.done[k]!==true)msg=cheer(before,h,k,readRing());else chime([659,880]);
  say("Added "+hm(m)+" of "+name+(k===key(today)?"":" on "+fmt(from(k),MD))+(msg?". "+msg:""),()=>setEntry(k,id,{m:0,n:""}));
};
$("lcancel").onclick=()=>{endEdit();drawLog()};
function editEntry(id){
  const x=entries(lday).find(y=>y.id===id);if(!x)return;
  lent=id;drawLog();$("ltopic").value=x.t;$("lmin").value=x.m;$("llearn").value=x.n;drawLog();$("lmain").scrollTo({top:$("lform").offsetTop-$("lmain").offsetTop,behavior:calm.matches?"auto":"smooth"});
}
$("llist").onclick=e=>{const b=e.target.closest(".ent");if(b&&ready)e.target.closest(".ex")?removeEntry(b.dataset.id):editEntry(b.dataset.id)};
$("lbare").lastElementChild.onclick=()=>{const k=lday;save("read",{done:{[k]:false}});say("Tick removed",()=>save("read",{done:{[k]:true}}))};
const readRing=()=>[...$("tiles").children].find(x=>x.dataset.id==="read")?.querySelector(".ring")||$("dock");
const bareTick=k=>docs.get("read")?.done?.[k]===true;
// A finished timer always becomes an entry, so the minutes are never lost
function logTimed(k,m){
  const before=habits(),h=before.find(x=>x.id==="read"),live=topics(),l=lastT||latest()?.t,t=live.some(x=>x.id===l)?l:live[0]?.id||"general",now=Date.now(),id="e"+now.toString(36);
  const msg=h.done[k]!==true?cheer(before,h,k,readRing()):"";
  setEntry(k,id,{t,m,at:now,n:""}).then(()=>{
    if(!document.querySelector("dialog[open]")){openLog(k);editEntry(id)}
    say("Timer done. "+hm(m)+" of "+topicName(t)+" logged"+(msg?". "+msg:""));
  });
}
function removeEntry(id){
  const k=lday,x=entries(k).find(y=>y.id===id);if(!x||!ready)return;
  setEntry(k,id,{m:0,n:""});if(entries(k).every(e=>e.id===id)&&bareTick(k))save("read",{done:{[k]:false}});if(lent===id)endEdit();drawLog();
  say(hm(x.m)+" of "+topicName(x.t)+" deleted",()=>setEntry(k,id,{t:x.t,m:x.m,at:x.at,n:x.n}));
}
$("ldel").onclick=()=>removeEntry(lent);
const goDay=k=>{lday=k>key(today)?key(today):k;if(lent)endEdit();drawLog()};
$("lweek").onclick=e=>{const b=e.target.closest("button");if(b&&!b.disabled)goDay(b.dataset.k)};
$("lprev").onclick=()=>goDay(key(plus(from(lday),-7)));$("lnext").onclick=()=>goDay(key(plus(from(lday),7)));
$("lshut").onclick=()=>$("log").close();$("ltedit").onclick=()=>{ltops=true;drawLog();$("ltop").scrollTop=0};$("tdone").onclick=()=>{ltops=false;drawLog()};
$("log").onclick=e=>{if(e.target===$("log"))$("log").close()};
$("tlist").onchange=e=>{const v=e.target.value.trim(),id=e.target.closest("[data-id]").dataset.id;if(topics().some(t=>t.id!==id&&t.name.toLowerCase()===v.toLowerCase())){e.target.blur();drawLog();say("You already have a topic called "+v)}else if(v)setTopic(id,{name:v});else{e.target.blur();drawLog()}};
$("tlist").onclick=e=>{const b=e.target.closest("button");if(!b||!ready)return;const id=b.closest("[data-id]").dataset.id,n=topicName(id);setTopic(id,{gone:true});say(n+" removed from the list. Past entries keep it.",()=>setTopic(id,{gone:false}))};
$("tadd").onsubmit=e=>{e.preventDefault();const n=$("tnew").value.trim();if(n&&ready){newTopic(n);$("tnew").value="";$("tnew").focus()}};
for(const d of["log","sheet"])$(d).addEventListener("close",()=>document.body.append($("toast")));

const logged_=(get,a,b)=>{const o=[];for(let d=a;d<=b;d=plus(d,1)){const k=key(d);for(const e of get(k))o.push({...e,k,d})}return o};
const plain=(a,f=e=>e.m)=>a.reduce((n,e)=>n+f(e),0);
// A habit that is only ticked: how long its runs lasted
function drawRuns(h,a){
  const runs=[];let c=null;const f=first(h),tk=key(today);
  for(let d=f&&f>key(a)?from(f):a;d<=today;d=plus(d,1)){const k=key(d),v=val(h,k,d);if(v===true){if(!c)runs.push(c={from:d,n:0});c.n++;c.to=d}else if(!v&&k!==tk)c=null}
  const T=runs.sort((x,y)=>y.n-x.n||y.to-x.to).slice(0,5),mx=T[0]?.n;
  $("runt").textContent=T.length?`${s_(runs.length,"streak")} in this period`:"Your streaks show up here";
  $("runs").innerHTML=T.map(x=>{const l=x.n===1?fmt(x.from,MD):fmt(x.from,MD)+" to "+fmt(x.to,MD);return`<div class="hb" tabindex="0" data-tip="${s_(x.n,"day")}|${l}"><span>${l}${c&&x===c?" (now)":""}</span><strong>${s_(x.n,"day")}</strong><u><i style="width:${x.n/mx*100}%"></i></u></div>`}).join("");
}
// A habit that records time and topics: how much, on what, when and for how long
function drawTime(h,a,get,log,name,now,all){
  const sum=plain(log),days=new Set(log.map(e=>e.k)).size,was=plain(logged_(get,plus(a,-span*7),plus(today,-span*7))),df=sum-was,long=log.reduce((x,e)=>e.m>x.m?e:x);
  $("find").textContent=`You read for ${hm(sum)}`;
  $("delta").textContent=`Over the last ${span===52?"year":name}. `+(was?df?hm(Math.abs(df))+(df>0?" more":" less")+" than the period before.":"The same as the period before.":"");
  $("stats").innerHTML=[[hm(Math.round(sum/days)),"on each day you read"],[days,(days===1?"day":"days")+" with time logged"],[hm(long.m),"longest entry"],[all.cur,"day streak now"]].map(([p,q])=>`<div><b>${p}</b><span>${q}</span></div>`).join("");
  $("rsub").textContent=span===4?"Minutes each day, and where they went":"Time each week, and where it went";
  // weekday averages count every such day since logging began, not only the days read
  const s0=log[0].d,n7=Array(7).fill(0),m7=Array(7).fill(0);for(let d=s0;d<=today;d=plus(d,1))n7[wd(d)]++;for(const e of log)m7[wd(e.d)]+=e.m;
  const avg=m7.map((m,i)=>n7[i]?Math.round(m/n7[i]):0),mx=Math.max(...avg),best=avg.filter(x=>x===mx).length===1?`. ${DOW[avg.indexOf(mx)]} is your biggest day`:"";
  $("dowt").textContent="Average minutes"+best;cols("dow",avg.map((v,i)=>({x:DOW[i],v,cap:v||"",tip:`${hm(v)} on average|${DOW[i]}, ${hm(m7[i])} in total`})),mx);
  const B=[["<15",1,14],["15-29",15,29],["30-44",30,44],["45-59",45,59],["1 h+",60,1e9]].map(([x,lo,hi])=>({x,lo,hi,v:log.filter(e=>e.m>=lo&&e.m<=hi).length})),bm=Math.max(...B.map(b=>b.v)),bt=B.filter(b=>b.v===bm);
  $("sest").textContent=s_(log.length,"entry").replace("entrys","entries")+", in minutes"+(bt.length===1?`. Mostly ${{"<15":"under 15","1 h+":"an hour or more"}[bt[0].x]||bt[0].x.replace("-"," to ")}`:"");
  cols("ses",B.map(b=>({x:b.x,v:b.v,cap:b.v||"",tip:`${b.v} ${b.v===1?"entry":"entries"}|${b.x==="<15"?"Under 15 min":b.x==="1 h+"?"1 h or more":b.x.replace("-"," to ")+" min"}`})),bm);
  const hr=i=>(i%12||12)+(i<12||i===24?"am":"pm"),H=Array(8).fill(0);for(const e of log){const t=new Date(e.at||0);if(key(t)===e.k)H[Math.floor(t.getHours()/3)]+=e.m}
  const hx=Math.max(...H);$("todh").textContent="When you log reading";$("todt").textContent=hx?`${hx>=120?"Hours":"Minutes"} by time of day. Most between ${hr(H.indexOf(hx)*3)} and ${hr(H.indexOf(hx)*3+3)}`:"Fills in when you log on the same day";
  cols("tod",H.map((v,i)=>({x:hr(i*3),v,cap:v?hx>=120?+(v/60).toFixed(v<600?1:0)+"h":v:"",tip:`${hm(v)}|${hr(i*3)} to ${hr(i*3+3)}`})),hx);
  // one small bar row per topic, all on one scale
  const step=span===52?4:1,n=span/step,by={};for(const e of log){const b=by[e.t]??={m:0,w:Array(n).fill(0)},i=Math.floor(Math.round((e.d-a)/864e5)/7/step);b.m+=e.m;b.w[Math.min(n-1,i)]+=e.m}
  const T=Object.entries(by).sort((x,y)=>y[1].m-x[1].m),show=T.slice(0,8),tm=Math.max(...show.flatMap(([,b])=>b.w));
  $("topt").textContent=(step===4?"Every 4 weeks":"Week by week")+", all on the same scale"+(T.length>8?". Your top 8 topics":"");
  $("topw").innerHTML=show.map(([t,b])=>`<div class="tr"><span>${esc(topicName(t))}<small>${hm(b.m)}</small></span><div>${b.w.map((m,i)=>`<div tabindex="0" data-tip="${hm(m)}|${esc(topicName(t))}, from ${fmt(plus(a,i*step*7),MD)}"><i style="height:${m/tm*100}%"></i></div>`).join("")}</div></div>`).join("");
  $("topx").innerHTML=`<span>${fmt(a,MD)}</span><span>${fmt(plus(a,(n-1)*step*7),MD)}</span>`;
  const wk=[...Array(span)].map((_,i)=>{const w=plus(a,i*7),z=key(plus(w,6)),E=log.filter(e=>e.k>=key(w)&&e.k<=z),c={};for(const e of E)c[e.t]=(c[e.t]||0)+e.m;return{w,E,top:Object.entries(c).sort((x,y)=>y[1]-x[1])[0]}}).filter(x=>x.E.length).reverse();
  $("table").innerHTML="<thead><tr><th>Week of</th><th>Time</th><th>Days</th><th>Entries</th><th>Top topic</th></tr></thead><tbody>"+wk.map(x=>`<tr><td>${fmt(x.w,{...MD,year:"numeric"})}</td><td>${hm(plain(x.E))}</td><td>${new Set(x.E.map(e=>e.k)).size}</td><td>${x.E.length}</td><td>${esc(topicName(x.top[0]))}</td></tr>`).join("")+"</tbody>";
}

function drawReading(src,one,a){
  $("rcard").hidden=!!one&&one.id!=="read";if($("rcard").hidden)return;
  const h=src.find(x=>x.id==="read"),get=k=>demo?demoEntries(k,h):entries(k),daily=span===4,bars=[],by={};let sum=0,days=0;
  for(let d=a,i=0;d<=today;d=plus(d,1),i++){
    const k=key(d),es=get(k),m=es.reduce((n,e)=>n+e.m,0);sum+=m;if(m)days++;for(const e of es)by[e.t]=(by[e.t]||0)+e.m;
    if(daily||i%7===0)bars.push({d,m:0});bars.at(-1).m+=m;
  }
  $("rsub").textContent=sum?`${hm(sum)} in total, about ${hm(Math.round(sum/days))} on each day you read`:"Tap Log time on your Read tile and your minutes show up here.";$("rsplit").hidden=!sum;if(!sum)return;
  const mx=Math.max(...bars.map(b=>b.m)),top=bars.findIndex(b=>b.m===mx),gap=Math.ceil(bars.length/Math.max(3,Math.floor($("rbars").clientWidth/72)));
  $("rbars").innerHTML=bars.map((b,i)=>`<div class="${i>bars.length*.8?"r":""}" tabindex="0" data-tip="${hm(b.m)}|${daily?"":"Week of "}${fmt(b.d,MD)}">${i===top?`<b>${hm(b.m)}</b>`:""}<i style="height:${b.m/mx*82}%"></i></div>`).join("");
  $("rx").innerHTML=bars.map((b,i)=>`<span>${(bars.length-1-i)%gap?"":fmt(b.d,MD)}</span>`).join("");
  const T=Object.entries(by).sort((p,q)=>q[1]-p[1]);
  $("rtop").innerHTML=T.map(([t,m])=>`<div class="hb" tabindex="0" data-tip="${Math.round(m/sum*100)}% of your reading|${esc(topicName(t))}"><span>${esc(topicName(t))}</span><strong>${hm(m)}</strong><u><i style="width:${m/T[0][1]*100}%"></i></u></div>`).join("");
}

// Add and edit panel
const opt=(box,type,name,a)=>$(box).innerHTML=a.map(([v,html,lab,css])=>`<label style="${css||""}" title="${lab}"><input type="${type}" name="${name}" value="${v}" aria-label="${lab}">${html}</label>`).join("");
opt("fdays","checkbox","fday",["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].map((d,i)=>[i,DOW[i],d]));
opt("fico","radio","fic",Object.keys(ICON).map(k=>[k,`<svg class="ico" viewBox="16 16 52 52" aria-hidden="true">${icon(k)}</svg>`,k==="any"?"Star":k[0].toUpperCase()+k.slice(1)]));
opt("fcol","radio","fco",COL.map((c,i)=>[i,"",c[2],"--c:light-dark("+c[0]+","+c[1]+")"]));
$("ideas").innerHTML=IDEAS.map(([n,i])=>`<button type="button" data-i="${i}">${n}</button>`).join("");
const F=$("form"),read=()=>({name:$("fname").value,cue:$("fcue").value,mins:+$("fmins").value,days:[...F.querySelectorAll("[name=fday]:checked")].map(x=>+x.value),icon:F.elements.fic.value,color:+F.elements.fco.value});
function fill(v){$("fname").value=v.name;$("fcue").value=v.cue;$("fmins").value=v.mins;if(!$("fmins").value)$("fmins").value=0;F.querySelectorAll("[name=fday]").forEach(x=>x.checked=!v.days||v.days.includes(+x.value));F.elements.fic.value=v.icon;F.elements.fco.value=v.color}
function open(id,draft){
  const list=habits(),h=list.find(x=>x.id===id),used=list.map(x=>x.color),free=COL.findIndex((_,i)=>!used.includes(i));if(id&&!h)return;
  editing=id||null;$("shead").textContent=h?"Edit habit":"New habit";$("fsave").textContent=h?"Save":"Add habit";$("ideas").hidden=!!h;$("xtra").hidden=$("frest").hidden=!h;$("fmore").open=!!draft;
  fill(draft||h||{name:"",cue:"",mins:0,days:null,icon:"any",color:free<0?used.length%COL.length:free});
  if(h){const v=h.done[key(today)],left=2-resting(h,today);$("frest").textContent=v==="rest"?"Undo rest day":`Rest today (${left} left)`;$("frest").disabled=v===true||(v!=="rest"&&left<1);$("frest").hidden=$("frest").disabled;$("fup").hidden=list[0].id===id}
  const keep=LOCK.includes(id);$("fdel").hidden=keep;$("fkeep").hidden=!keep;
  $("sound").textContent=sound?"Sounds are on":"Sounds are off";$("sheet").showModal();
}
$("plus").onclick=()=>open();$("shut").onclick=()=>$("sheet").close();
$("sheet").onclick=e=>{if(e.target===$("sheet"))$("sheet").close()};
$("ideas").onclick=e=>{const b=e.target.closest("button");if(b){$("fname").value=b.textContent;F.elements.fic.value=b.dataset.i}};
F.onsubmit=e=>{
  e.preventDefault();const v=read(),t=Date.now();v.name=v.name.trim();v.cue=v.cue.trim();if(!v.name||!ready)return;
  const twin=habits(true).filter(h=>h.id!==editing&&h.name.toLowerCase()===v.name.toLowerCase()),old=!editing&&twin.find(h=>h.gone);
  if(twin.some(h=>!h.gone))return say("You already have a habit called "+v.name);
  if(!v.days.length)v.days=[0,1,2,3,4,5,6];
  if(editing)save(editing,v);else if(old){save(old.id,{...v,gone:false,pos:t});say(v.name+" is back, with its history")}
  else save("h"+t.toString(36),{...v,order:t,pos:t});
  $("sheet").close();
};
$("frest").onclick=()=>{rest(editing,key(today));$("sheet").close()};
$("fup").onclick=()=>{const l=habits(),i=l.findIndex(h=>h.id===editing);[l[i-1],l[i]]=[l[i],l[i-1]];l.forEach((h,j)=>{if(h.pos!==j)save(h.id,{pos:j})});$("sheet").close()};
$("fdel").onclick=()=>{const id=editing,h=habits().find(x=>x.id===id);if(LOCK.includes(id))return;$("sheet").close();delete timers[id];store("timers",JSON.stringify(timers));save(id,{gone:true});say(h.name+" removed",()=>save(id,{gone:false}))};
$("sound").onclick=()=>{sound=!sound;store("sound",sound?"1":"0");$("sound").textContent=sound?"Sounds are on":"Sounds are off";chime([659,880])};

const idOf=e=>e.closest("[data-id]").dataset.id;
$("tiles").onclick=e=>{
  const b=e.target.closest("button");if(!b||b.disabled)return;const id=idOf(b),T=b.closest(".tile");
  if(b.matches(".hit"))toggle(id,key(today),T.querySelector(".ring"));
  else if(b.matches(".more"))open(id);
  else if(b.matches(".tm"))openLog();
  else{if(timers[id]){const t=timers[id],spent=Math.round((t.len-(t.end-Date.now()))/6e4);if(id==="read"&&spent>0)openLog(key(today),spent);delete timers[id];T.querySelector(".fi").style.strokeDashoffset=""}else{const len=habits().find(h=>h.id===id).mins*6e4;timers[id]={end:Date.now()+len,len}}store("timers",JSON.stringify(timers));draw()}
};
$("rows").onclick=e=>{const b=e.target.closest(".day");if(b&&!b.disabled)restMode?rest(idOf(b),b.dataset.k):toggle(idOf(b),b.dataset.k,b)};
$("resting").onclick=()=>{restMode=!restMode;draw()};
$("prev").onclick=()=>{week=plus(week,-7);draw()};$("next").onclick=()=>{week=plus(week,7);draw()};
$("mprev").onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()-1,1);draw()};$("mnext").onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()+1,1);draw()};
$("month").onclick=e=>{const b=e.target.closest("button");if(b){const k=b.dataset.k;week=monday(from(k));draw();$("month").querySelector(`[data-k="${k}"]`).focus({preventScroll:true});$("wk").scrollIntoView({block:"nearest",behavior:calm.matches?"auto":"smooth"})}};
$("pick").onclick=e=>{const b=e.target.closest("button");if(b){sel=b.dataset.id;draw()}};
$("span").onclick=e=>{const b=e.target.closest("button");if(b){span=+b.dataset.n;draw()}};
$("demob").onclick=()=>{demo=!demo;draw()};
$("note").onchange=e=>{const k=key(today);if(ready)write(jid(k),{notes:{[k]:e.target.value.trim()}},{})};
$("undo").onclick=()=>{undo?.();$("toast").hidden=true};
const over=e=>{const t=e.target.closest?.("[data-tip]");if(t){const r=t.getBoundingClientRect(),[v,l]=t.dataset.tip.split("|");tip(r.left+r.width/2,r.top,v,l||"")}else if(!e.target.closest?.("#trend,#strength .plot"))$("tt").hidden=true};
addEventListener("pointerover",over);addEventListener("pointerdown",over);addEventListener("focusin",e=>{if(e.target.matches("[data-tip]"))over(e)});addEventListener("scroll",()=>$("tt").hidden=true,{passive:true});
addEventListener("keydown",e=>{
  if(document.querySelector("dialog[open]")||e.target.closest("input,select,textarea")||e.ctrlKey||e.metaKey||e.altKey||e.repeat||view!=="today"||!/^[1-9]$/.test(e.key))return;
  $("tiles").children[e.key-1]?.querySelector(".hit").click();
});
$("scene").onpointermove=e=>{if(!calm.matches&&e.pointerType==="mouse")for(const s of $("scene").querySelectorAll(":scope>svg"))s.style.transform=`translateX(${(.5-e.clientX/innerWidth)*s.dataset.m*2}px)`};
let wide=0;const ro=new ResizeObserver(()=>{const w=$("hist").clientWidth;if(w&&w!==wide){wide=w;if(view==="insights")drawInsights(habits())}});ro.observe($("hist"));
addEventListener("claude:export",e=>{const l=habits(),ks=[...new Set(l.flatMap(h=>Object.keys(h.done).filter(k=>h.done[k])))].sort();e.detail.setRows("#grid",ks.map(k=>Object.fromEntries([["Date",k],...l.map(h=>[h.name,h.done[k]===true?"Done":h.done[k]==="rest"?"Rest":""]),["Reading minutes",total(k)||""],["Reading topics",entries(k).map(e=>topicName(e.t)+" "+e.m+" min").join(", ")],["What I learned",entries(k).filter(e=>e.n).map(e=>topicName(e.t)+": "+e.n).join(" / ")],["Note",noteOf(k)]])))});
function roll(){const t=day();if(key(t)!==key(today)){const was=key(week)===key(monday(today));today=t;if(was)week=monday(t);draw()}}
setInterval(roll,30000);setInterval(ticking,500);document.addEventListener("visibilitychange",roll);

// Local stand-in for claude.ai's database: same calls (doc().set/update, onSnapshot), kept in localStorage on this device.
// update() deep-merges plain objects, as the app expects (it writes one day or one entry at a time).
function localDb(){
  const K="habit-week-test",subs=[],load=()=>{try{return JSON.parse(localStorage.getItem(K))||{}}catch(e){return{}}};
  const obj=v=>v&&typeof v==="object"&&!Array.isArray(v),merge=(a,b)=>{for(const[k,v]of Object.entries(b))a[k]=obj(v)&&obj(a[k])?merge(a[k],v):v;return a};
  const emit=()=>{const d=load();for(const f of subs)f({docs:Object.entries(d).map(([id,v])=>({id,data:()=>v})),metadata:{fromCache:false}})};
  const put=(id,f)=>{const d=load();d[id]=f(d[id]);localStorage.setItem(K,JSON.stringify(d));setTimeout(emit)};
  return{collection:()=>({doc:id=>({set:async v=>put(id,()=>structuredClone(v)),update:async p=>put(id,o=>merge(obj(o)?o:{},structuredClone(p)))}),onSnapshot:f=>{subs.push(f);setTimeout(emit)}})};
}
function note(t){$("status").textContent=t;$("status").hidden=!t}
async function boot(){
  const slow=setTimeout(()=>note("Your check-ins can't be reached yet. Still trying…"),10000);
  const stop=t=>{clearTimeout(slow);ready=false;note(t);draw()};
  try{
    const db=localDb(),id="local";
    if(!db||!id)return stop("Check-ins can't be saved in this view. Open the page on claude.ai while signed in.");
    col=db.collection("data/users/"+id);
    col.onSnapshot(s=>{
      docs=new Map(s.docs.map(d=>[d.id,d.data()]));
      if(!s.metadata.fromCache){clearTimeout(slow);ready=true;note("")}
      draw();if(ready&&back){const b=back;back=null;if(b.sheet)open(b.sheet.id,b.sheet.v);if(b.log)openLog(b.log.k,b.log.mins,b.log);if(b.note!=null){$("note").value=b.note;$("note").focus()}}
    },()=>stop("The connection to your check-ins was lost. Reload the page to carry on."));
  }catch(e){stop("Your check-ins couldn't be loaded. Reload the page to try again.")}
}
let back=null;const hot=window.claude?.hot,begin=d=>{back=d&&(d.sheet||d.log||d.note!=null)?d:null;route();boot()};
hot?.snapshot?.(()=>({log:$("log").open?{k:lday,mins:$("lmin").value,topic:$("ltopic").value,name:$("lnew").value,learn:$("llearn").value,ent:lent}:null,sheet:$("sheet").open?{id:editing,v:read()}:null,note:$("note")===document.activeElement?$("note").value:null}));
hot?.ready?hot.ready(begin):begin(hot?.data);
}
