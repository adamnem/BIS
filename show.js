/* Full screen slides. One slide at a time, straight through every deck, with controls that stay out of the way.
   Show.open(decks, deck, slide, {load, tidy, color, done}) opens it. done(deck, slide) runs when it closes. */
const Show=(()=>{
  let D,i,s,S=[],o,box,stage,bar,idle,busy=0;const cache={},tint=document.createElement("meta");tint.name="theme-color";
  const q=x=>box.querySelector(x),esc=t=>t.replace(/&/g,"&amp;").replace(/</g,"&lt;");
  const get=n=>cache[n]||=o.load(D[n].file).then(h=>{const d=document.createElement("div");d.innerHTML=h;return[...d.children].map(x=>x.outerHTML)}).catch(e=>{delete cache[n];throw e});
  function build(){
    box=document.createElement("dialog");box.className="show";box.setAttribute("aria-label","Slides, full screen");
    box.innerHTML='<div class="deck stage" tabindex="-1"></div><div class="sbar"><div class="sg1"><button type="button" data-a="pd">Previous topic</button><button type="button" data-a="b">Back</button></div><div class="sg2"><select aria-label="Go to a topic"></select><span role="status"></span></div><div class="sg1"><button type="button" data-a="n">Next</button><button type="button" data-a="nd">Next topic</button><button type="button" data-a="x">Exit</button></div></div>';
    document.querySelector("#main").append(box);stage=q(".stage");bar=q(".sbar");
    const act={pd:()=>go(i-1,0),b:()=>step(-1),n:()=>step(1),nd:()=>go(i+1,0),x:close};
    bar.onclick=e=>{const b=e.target.closest("button");if(!b)return;act[b.dataset.a]();if(e.detail)stage.focus()};
    let byKey=false;box.addEventListener("keydown",()=>byKey=true,true);box.addEventListener("pointerdown",()=>byKey=false,true);
    q("select").onchange=e=>{go(+e.target.value,0);if(!byKey)stage.focus()};
    let sx=0,sy=0,swiped=false;stage.addEventListener("touchstart",e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY;swiped=false},{passive:true});stage.addEventListener("touchend",e=>{const t=e.changedTouches[0],dx=t.clientX-sx;if(Math.abs(dx)>50&&Math.abs(dx)>1.5*Math.abs(t.clientY-sy)){swiped=true;step(dx<0?1:-1)}},{passive:true});
    addEventListener("resize",()=>{if(box.open)fit(stage.firstElementChild)});
    stage.onclick=e=>{if(swiped){swiped=false;return}if(matchMedia("(pointer:coarse)").matches&&e.clientY>innerHeight-120)return;if(!e.target.closest("a,button,summary")&&!String(getSelection()))step(1)};
    box.onkeydown=e=>{if(e.target.matches("select")||e.altKey||e.ctrlKey||e.metaKey)return;const k=e.key,on=e.target.closest(".sbar");
      if(k==="ArrowRight"||k==="PageDown"||k===" "&&!on){e.preventDefault();e.shiftKey?go(i+1,0):step(1)}
      else if(k==="ArrowLeft"||k==="PageUp"){e.preventDefault();e.shiftKey?go(i-1,0):step(-1)}
      else if(k==="Home"){e.preventDefault();go(i,0)}else if(k==="End"){e.preventDefault();go(i,-1)}};
    box.onpointermove=e=>{if(e.pointerType==="touch")return;peek(e.clientY>innerHeight-120);wake()};
    box.onpointerleave=()=>peek(false);
    box.onpointerdown=e=>{if(e.pointerType==="touch"&&e.clientY>innerHeight-120){peek(true);clearTimeout(box._t);box._t=setTimeout(()=>peek(false),5000)}};
    box.addEventListener("close",shut);
    document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement&&box.open)box.close()})}
  const peek=v=>bar.classList.toggle("on",v);
  const wake=()=>{box.classList.remove("still");clearTimeout(idle);idle=setTimeout(()=>{if(!bar.classList.contains("on"))box.classList.add("still")},1500)};
  /* a slide with a lot on it gets slightly smaller type, so nothing is cut off */
  const fit=x=>{const n=x.querySelector(".in");if(!n||getComputedStyle(x).aspectRatio==="auto")return;let z=2.05;n.style.fontSize="";while(z>1.5&&(n.scrollHeight>x.clientHeight+1||n.scrollWidth>x.clientWidth+1)){z-=.05;n.style.fontSize=z+"cqw"}};
  function draw(){
    stage.innerHTML=S[s];stage.scrollTop=0;o.tidy(stage);fit(stage.firstElementChild);const c=o.color(D[i].file);if(c)document.documentElement.dataset.c=c;
    const bg=getComputedStyle(stage.firstElementChild).backgroundColor,r=document.documentElement;box.style.background=stage.style.background=bg;r.style.setProperty("--sbg",bg);r.style.setProperty("--sac",getComputedStyle(stage).borderLeftColor);tint.content=bg;
    q("select").value=i;q("[role=status]").textContent=`Slide ${s+1} of ${S.length}`;
    q('[data-a="b"]').disabled=i===0&&s===0;q('[data-a="n"]').disabled=i===D.length-1&&s===S.length-1;q('[data-a="pd"]').disabled=i===0;q('[data-a="nd"]').disabled=i===D.length-1}
  async function go(n,k){if(n<0||n>=D.length||busy)return;busy=1;try{const x=await get(n);i=n;S=x;s=k<0?S.length-1:Math.min(k,S.length-1);draw();if(n+1<D.length)get(n+1).catch(()=>{})}catch(e){q("[role=status]").textContent="That topic didn’t load. Try again.";peek(true)}finally{busy=0}}
  const step=d=>{const k=s+d;if(k>=0&&k<S.length){if(!busy){s=k;draw()}}else go(i+d,d<0?-1:0)};
  async function open(decks,n,k,opt){D=decks;o=opt;if(!box)build();
    q("select").innerHTML=D.map((d,j)=>`<option value="${j}">${d.no} ${esc(d.t)}</option>`).join("");
    try{await document.documentElement.requestFullscreen({navigationUI:"hide"})}catch(e){}
    if(!box.open)box.showModal();document.documentElement.classList.add("showing");document.head.prepend(tint);stage.focus();peek(false);wake();await go(n,k)}
  const close=()=>box.close();
  function shut(){document.documentElement.classList.remove("showing");tint.remove();clearTimeout(idle);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});o.done(i,s)}
  return{open,fit}})();
