/* Remembers your place and your practice answers in this browser. Nothing is sent anywhere.
   live(el,page) puts answers back. home() offers the last page. panel(el) shows what's saved, and clears it. */
const Keep=(()=>{
  const KEY="bis-progress",$=s=>document.querySelector(s);let all={},ok=true,pend=null,cur="",anchor=0;
  try{all=JSON.parse(localStorage.getItem(KEY)||"{}")||{};localStorage.setItem("bis-t","1");localStorage.removeItem("bis-t")}catch(e){ok=false}
  all.tries||={};
  const put=()=>{try{localStorage.setItem(KEY,JSON.stringify(all))}catch(e){}};
  const hash=t=>{let h=5381;for(const c of t)h=(h*33^c.charCodeAt(0))>>>0;return h.toString(36)};
  /* ---- practice boxes: read the state off the page, so "Start over" clears it too ---- */
  const press=f=>[...f.querySelectorAll("button[data-j]")].findIndex(b=>b.getAttribute("aria-pressed")==="true");
  const read=(el,t,old)=>{const T=el.querySelector("textarea,input[type=text]"),R=el.querySelector("input[type=range]");
    if(t==="sql")return T.value===T.defaultValue?null:{v:T.value};
    if(t==="xl")return T.value.trim()?{v:T.value,r:el.querySelector(".msg").innerHTML?1:0}:null;
    if(t==="cipher")return T.value===T.defaultValue&&R.value===R.defaultValue?null:{v:T.value,k:R.value};
    if(t==="alert")return R.value===R.defaultValue?null:{k:R.value};
    if(t==="sort"||t==="case"){const p={};el.querySelectorAll("fieldset").forEach(f=>{const j=press(f);if(j<0)return;const o=old&&old.p&&old.p[f.dataset.i];p[f.dataset.i]=o?[o[0],j]:[j,j]});return Object.keys(p).length?{p}:null}
    return null};
  const write=(el,t,s)=>{const T=el.querySelector("textarea,input[type=text]"),R=el.querySelector("input[type=range]"),go=x=>x.dispatchEvent(new Event("input",{bubbles:true}));
    if(s.v!==undefined&&T){T.value=s.v;go(T)}if(s.k!==undefined&&R){R.value=s.k;go(R)}
    if(t==="xl"&&s.r)el.querySelector(".go").click();
    if(s.p)for(const i in s.p){const f=el.querySelector(`fieldset[data-i="${i}"]`);if(f)for(const j of new Set(s.p[i])){const b=f.querySelector(`button[data-j="${j}"]`);b&&b.click()}}};
  function live(el,page,boxes){if(!boxes.length)return;const id=x=>x.t+hash(x.k),mine=all.tries[page]||{};
    let busy=true;const quiet=[...el.querySelectorAll('.try [role=status]')];quiet.forEach(x=>x.setAttribute("aria-live","off"));
    boxes.forEach(x=>{const s=mine[id(x)];if(s)try{write(x.el,x.t,s)}catch(e){}});
    setTimeout(()=>{busy=false;quiet.forEach(x=>x.removeAttribute("aria-live"))},60);
    const save=()=>{if(busy)return;const m=all.tries[page]||{};boxes.forEach(x=>{const s=read(x.el,x.t,m[id(x)]);s?m[id(x)]=s:delete m[id(x)]});Object.keys(m).length?all.tries[page]=m:delete all.tries[page];put()};
    const soon=e=>{if(e.target.closest(".try"))setTimeout(save,e.type==="input"?300:30)};
    if(el._kp)["input","click","keyup"].forEach(t=>el.removeEventListener(t,el._kp));el._kp=soon;["input","click","keyup"].forEach(t=>el.addEventListener(t,soon))}
  /* ---- your place: the first thing you can see on the page ---- */
  const parts=()=>[...document.querySelectorAll("#body :is(h2,h3,p,li,figure,table,tr,.try)")],big=matchMedia("(min-width:901px),(min-width:640px) and (min-height:560px)"),top=()=>big.matches?60:innerHeight<481?4:96;
  const deck=()=>$("#v-topic").hidden?null:$("#deck"),slide=d=>Math.round(d.scrollLeft/d.clientWidth);
  const spot=()=>{const y=top(),P=parts();let b=-1;for(let i=0;i<P.length;i++){const r=P[i].getBoundingClientRect();if(!r.height||r.bottom<=y+4)continue;if(b<0||r.top<=y+12)b=i;if(r.top>y+12&&!P[b].contains(P[i]))break}return Math.max(b,0)};
  const to=i=>{const p=parts()[i];if(p)scrollTo({top:Math.max(0,p.getBoundingClientRect().top+scrollY-top()-10),behavior:"instant"})};
  let timer,W=innerWidth,sizing=0,sl=0;
  const note=()=>{if(sizing||!cur||cur!==location.hash.slice(1)||$("#v-topic").hidden)return;const d=deck();if(d)sl=slide(d);else anchor=scrollY<40?0:spot();all.at={h:cur,n:$("#tt").firstChild.textContent.trim(),i:anchor,s:d?sl:null};put()};
  addEventListener("scroll",()=>{clearTimeout(timer);timer=setTimeout(note,250)},{passive:true,capture:true});
  /* opening, closing, or turning a folding phone changes the width, and everything moves. Go back to the same line. */
  addEventListener("resize",()=>{if(innerWidth===W)return;W=innerWidth;clearTimeout(timer);clearTimeout(sizing);const d=deck(),back=()=>{if(d&&d.isConnected){d.scrollTo({left:sl*d.clientWidth,behavior:"instant"});[...d.children].forEach(Show.fit)}else if(anchor&&!$("#v-topic").hidden)to(anchor)};requestAnimationFrame(back);sizing=setTimeout(()=>{back();sizing=0},250)});
  /* the same thing when the contents column opens or closes */
  const move=f=>{const d=deck(),on=!$("#v-topic").hidden,i=on&&!d&&scrollY>=40?spot():0,s=d?slide(d):0;f();if(d){d.scrollTo({left:s*d.clientWidth,behavior:"instant"});[...d.children].forEach(Show.fit)}else if(i)to(i)};
  function page(h){cur=h;anchor=0;sl=0;if(pend&&pend.h===h){const p=pend;pend=null;if(p.s){const d=deck();if(d)d.scrollTo({left:p.s*d.clientWidth,behavior:"instant"})}else if(p.i)requestAnimationFrame(()=>to(p.i))}if(h!=="how-it-works")setTimeout(note,400)}
  function home(){const b=$("#cont"),s=$("#start"),a=all.at;b.hidden=!a||!a.h;s.classList.toggle("o",!b.hidden);if(b.hidden)return;b.href="#"+a.h;b.querySelector("span").textContent=a.n;b.onclick=()=>{pend=a}}
  /* ---- what's saved ---- */
  function panel(el){const c=(()=>{try{return JSON.parse(localStorage.getItem("bis-checks")||"{}")}catch(e){return{}}})(),st=Object.values(c).reduce((n,x)=>n+Object.keys(x.d||{}).length,0),tr=Object.values(all.tries).reduce((n,x)=>n+Object.keys(x).length,0);let pl=0;try{pl=Object.keys(localStorage).filter(k=>k.startsWith("bis-plan-")).reduce((n,k)=>n+(JSON.parse(localStorage.getItem(k)).p||[]).length,0)}catch(e){}
    if(!ok){el.innerHTML="<p><b>This browser isn’t letting the book save anything.</b> You can still use all of it, but your answers and checkmarks will be gone when you close the page.</p>";return}
    const n=(k,a,b)=>k+" "+(k===1?a:b),L=[all.at&&all.at.h?`Your place: ${all.at.n.replace(/</g,"&lt;")}`:"",tr?n(tr,"practice box","practice boxes")+" with your answers":"",st?n(st,"step","steps")+" checked off":"",pl?n(pl,"skill","skills")+" in your final project plan":""].filter(Boolean);
    el.innerHTML=`<h3>Saved here right now</h3>${L.length?`<ul>${L.map(x=>`<li>${x}</li>`).join("")}</ul>`:"<p>Nothing yet.</p>"}<p class="kb"><button type="button" class="kx">Clear my progress</button></p><p role="status"></p>`;
    const b=el.querySelector(".kx"),m=el.querySelector("[role=status]");b.disabled=!L.length;let sure=false;
    b.onclick=()=>{if(!sure){sure=true;b.textContent="Yes, clear it";m.textContent="This erases your place, answers, checkmarks, and plan in this browser. You can’t undo it.";const k=document.createElement("button");k.type="button";k.textContent="Keep it";k.onclick=()=>{panel(el);el.querySelector(".kx").focus()};b.after(k);return}
      try{Object.keys(localStorage).filter(k=>/^bis-(progress|checks|plan-|option-)/.test(k)).forEach(k=>localStorage.removeItem(k))}catch(e){}all={tries:{}};Steps.wipe();panel(el);el.querySelector("[role=status]").textContent="Your progress is cleared."}}
  return{live,page,home,panel,move}})();
