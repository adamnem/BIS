/* Steps students can check off, and a checklist view that leaves out the rest of the page.
   mark(el,file) finds the steps. live(el,file) adds the checkboxes to the page. short(el) trims a copy for the PDF. */
const Steps=(()=>{
  const KEY="bis-checks",has=f=>/^(excel[123]-starter|excel[23]-(guided|independent)|db\d-(guided|independent)|m[67]-(guided|independent))$/.test(f);
  let all={};try{all=JSON.parse(localStorage.getItem(KEY)||"{}")}catch(e){}
  const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(all))}catch(e){}},mine=f=>all[f]||={d:{},v:0,o:""};
  const hash=t=>{let h=5381;for(const c of t.replace(/\s+/g," ").trim().slice(0,200))h=(h*33^c.charCodeAt(0))>>>0;return h.toString(36)};
  const opt=t=>{const m=/^(?:Base skills, )?option ([A-C1-3])\b/i.exec(t.trim());return m?m[1].toUpperCase():""};
  const tick=t=>{const u=document.createElement("ul"),l=document.createElement("li");l.textContent=t;u.append(l);return u};
  function mark(el,f){if(!has(f))return 0;const fin=/^final/.test(f),pad=/starter$/.test(f),off=x=>x.setAttribute("data-full","");let n=0;
    const good=pad?/^Practice steps/:fin?/^(Plan it first|Base skills|Additional skills|Show the conversation|Check it yourself|Your 10 skills|Assignment Memo|What you.ll turn in)/:/^Q\d+:/;
    const secs=[...el.querySelectorAll(":scope>section")].map(s=>{const h=s.querySelector(":scope>h2");return[s,h?h.textContent.trim():""]});
    if(!secs.some(([s,t])=>good.test(t)&&s.querySelector("ol,ul")))return 0;
    for(const[s,t]of secs){
      if(s.classList.contains("gb")){if(/Ready to turn it in/.test(t||s.textContent)){[...s.querySelectorAll("p")].slice(1).forEach(off);const u=tick("Submit it on HuskyCT, and open it there once to check");off(u);u.dataset.only="1";u.removeAttribute("data-full");s.append(u);u.className="ckl";u.firstChild.classList.add("ck");n++}continue}
      if(!good.test(t)){if(pad&&s.querySelector(".get"))[...s.children].forEach(x=>x.matches("h2,.get")||off(x));else off(s);continue}
      if(/Assignment Memo/.test(t)){[...s.children].forEach(x=>x.tagName==="H2"||off(x));const u=tick("Answer every question in the memo");u.className="ckl";u.firstChild.classList.add("ck");s.append(u);n++;continue}
      const so=opt(t);let cur="",group=[];if(so)s.dataset.opt=so;
      s.querySelectorAll(".shot").forEach(b=>{if(!b.querySelector("ul,ol")){const u=document.createElement("ul");b.querySelectorAll(":scope>p").forEach(p=>{const l=document.createElement("li");l.innerHTML=p.innerHTML;u.append(l);p.remove()});b.insertBefore(u,b.querySelector("figure"))}});
      s.querySelectorAll(".shot figure").forEach(off);
      const flush=()=>{if(!group.some(x=>x.matches("ol,ul")))group.forEach(x=>x.tagName==="P"&&x.removeAttribute("data-full"));group=[]};
      for(const c of[...s.children]){if(c.tagName==="H2")continue;if(c.tagName==="H3"){flush();cur=opt(c.textContent)}
        if(c.classList.contains("shot")){flush();cur=""}else group.push(c);
        if(cur)c.dataset.opt=cur;
        if(c.matches("ol:not(.how),ul:not(.how),.shot"))(c.matches(".shot")?[...c.querySelectorAll(":scope>ul,:scope>ol")]:[c]).forEach(l=>{l.classList.add("ckl");[...l.children].forEach(i=>{i.classList.add("ck");const o=opt(i.textContent);if(o)i.dataset.opt=o;n++})});
        else if(c.matches(".later,figure,details,.try,blockquote")||c.matches(".card")&&!/^What you should see/.test(c.textContent.trim()))off(c);
        else if(c.tagName==="P"&&!fin&&!pad&&!/^What you should see/.test(c.textContent.trim())&&!/\bAI\b/.test(c.textContent))off(c)}
      if(cur||/<h3/.test(s.innerHTML))flush()}
    return n}
  function short(el,o){el.querySelectorAll("[data-full]").forEach(x=>x.remove());if(o)el.querySelectorAll("[data-opt]").forEach(x=>x.dataset.opt===o||x.remove());el.querySelectorAll("details").forEach(x=>x.open=true)}
  /* one numbered list: one box for each step, and a count */
  function list(el,f){const S=[...el.querySelectorAll(":scope>.step")],m=mine(f),p=document.createElement("div");p.className="cnt";p.innerHTML='<h2>Steps</h2><p><progress aria-label="Steps done"></progress> <span role="status"></span></p>';S[0].before(p);
    const count=()=>{const d=S.filter(s=>s.querySelector(".cb").checked).length;p.querySelector("progress").max=S.length;p.querySelector("progress").value=d;p.querySelector("span").textContent=d===S.length?`All ${d} steps done`:`${d} of ${S.length} steps done`};
    S.forEach((s,i)=>{const h=s.querySelector("h2"),b=document.createElement("input"),k="s"+(i+1);b.type="checkbox";b.className="cb";b.checked=!!m.d[k];b.setAttribute("aria-label","Done: step "+h.textContent.trim());s.classList.toggle("done",b.checked);h.after(b);b.onchange=()=>{b.checked?m.d[k]=1:delete m.d[k];s.classList.toggle("done",b.checked);keep();count()}});count()}
  function live(el,f){if(el.querySelector(":scope>.step"))return list(el,f);if(!mark(el,f))return;const m=mine(f),seen={},items=[...el.querySelectorAll(".ck")],opts_=[...new Set([...el.querySelectorAll("[data-opt]")].map(x=>x.dataset.opt))].sort();
    for(const i of items){let k=hash(i.textContent);seen[k]=(seen[k]||0)+1;if(seen[k]>1)k+="-"+seen[k];const b=document.createElement("input");b.type="checkbox";b.className="cb";b.setAttribute("aria-label","Done: "+i.textContent.replace(/\s+/g," ").trim().slice(0,90));b.checked=!!m.d[k];i.classList.toggle("done",b.checked);b.dataset.k=k;i.prepend(b)}
    const bar=document.createElement("section");bar.className="ckb";bar.setAttribute("aria-label","Checklist");
    bar.innerHTML='<div class="r"><div class="sw" role="group" aria-label="View"><button type="button" data-v="0">Full page</button><button type="button" data-v="1">Checklist</button></div>'+(opts_.length?`<div class="sw" role="group" aria-label="Option"><button type="button" data-op="">All options</button>${opts_.map(o=>`<button type="button" data-op="${o}">Option ${o}</button>`).join("")}</div>`:"")+'</div><p class="pr"><progress max="1" value="0" aria-label="Steps done"></progress><span role="status"></span></p><p class="why"></p><p class="ac"><button type="button" class="cl">Clear my checks</button><button type="button" class="dn" data-save>Download this checklist</button><span class="dm" role="status"></span></p>';
    const heads=[...el.querySelectorAll(":scope>section>h2")].filter(h=>/^Q\d+:/.test(h.textContent));
    if(heads.length){const nv=document.createElement("nav");nv.className="jmp";nv.setAttribute("aria-label","Jump to a question");nv.innerHTML="<b>Jump to the steps</b>"+heads.map((h,i)=>{const[,n,x]=/^(Q\d+): (.*?)(?: \([\d.]+ pts?\.\))?$/.exec(h.textContent.trim());return`<button type="button" data-j="${i}"><span>${n}</span> ${x.replace(/</g,"&lt;")}</button>`}).join("");bar.prepend(nv);
      nv.onclick=e=>{const b=e.target.closest("[data-j]");if(!b)return;const h=heads[b.dataset.j];h.tabIndex=-1;h.focus({preventScroll:true});h.scrollIntoView({block:"start"})}}
    const first=el.querySelector(":scope>.gb");first?first.after(bar):el.prepend(bar);const q=s=>bar.querySelector(s);let old=null;
    const inO=i=>{if(!m.o)return true;const p=i.closest("[data-opt]");return!p||p.dataset.opt===m.o};
    const count=()=>{const L=items.filter(inO),d=L.filter(i=>i.firstChild.checked).length,open=opts_.length&&!m.o;q("progress").hidden=!!open;q("progress").max=L.length;q("progress").value=d;q(".pr span").textContent=open?`${d} ${d===1?"step":"steps"} done. Choose your option to see how many are left.`:d===L.length?`All ${d} steps done`:`${d} of ${L.length} steps done`;q(".cl").disabled=!old&&!items.some(i=>i.firstChild.checked)};
    const show=()=>{el.classList.toggle("clv",!!m.v);bar.querySelectorAll("[data-v]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.v===m.v)));bar.querySelectorAll("[data-op]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.op===m.o)));el.querySelectorAll("[data-full],[data-opt]").forEach(x=>x.hidden=!!m.v&&(x.hasAttribute("data-full")||!!m.o&&x.dataset.opt!==m.o));q(".why").textContent=m.v?(/starter$/.test(f)?"Just the steps, in order. Each one hides its answer until you’re ready to check.":"Just the steps. The scenario, directions, and AI Signals are on the full page, so read that first."):"Check off steps as you go. Your checks stay in this browser, and only you can see them.";q(".dn").textContent=m.v?"Download this checklist":"Download as a checklist";count()};
    bar.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.v){m.v=+b.dataset.v;show();keep()}else if("op"in b.dataset){m.o=b.dataset.op;show();keep()}
      else if(b.matches(".cl")){if(old){m.d=old;old=null}else{old=m.d;m.d={}}items.forEach(i=>{const c=i.firstChild;c.checked=!!m.d[c.dataset.k];i.classList.toggle("done",c.checked)});b.textContent=old?"Undo":"Clear my checks";keep();count()}
      else if(b.matches(".dn"))live.save&&live.save(q(".dm"),m.o)});
    el.addEventListener("change",el._ck=e=>{const b=e.target;if(!b.matches(".cb"))return;if(b.checked)m.d[b.dataset.k]=1;else delete m.d[b.dataset.k];b.parentNode.classList.toggle("done",b.checked);if(old){old=null;q(".cl").textContent="Clear my checks"}keep();count()});
    show()}
  const start=(el,f)=>{if(el._ck)el.removeEventListener("change",el._ck),el._ck=null;el.classList.remove("clv");live(el,f)};
  return{mark,short,live:start,onSave:fn=>live.save=fn,openList:f=>{mine(f).v=1;keep()},wipe:()=>{all={}}}})();
