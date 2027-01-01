/* Optional videos. To add one, put its page (the file name in pages/, without .html), YouTube id, title, and length in VIDEOS.
   Nothing loads from YouTube until someone chooses Play. Where a player can't run (the Claude copy), the button is a link. */
const Video=(()=>{
  const VIDEOS={
    "how-it-works":["WuCu7ew6_50","Getting started","18:19","An introduction to the course and this book."],
    "1-0-reading":["hAVP48Cnjec","Introduction to Excel 1","1:08","A quick look at what this module covers."],
    "1-1-reading":["wdi-TVlc3i4","Getting around Excel","6:18"],
    "1-2-reading":["wKvQhFbj3w8","Formulas and functions","5:10"],
    "1-3-reading":["Yik36E2A7nA","Cell references","4:50"],
    "1-4-reading":["IdWLOsWOOCc","SUMIF, SUMPRODUCT, IF, and PMT","5:26"],
    "1-5-reading":["9krXXLk1z3o","XLOOKUP and error checking","4:05"],
    "excel1-guided":["dUvOVncrmsE","Guided project walkthrough","15:33","See the project done from start to finish."]
  };
  /* videos with their own cover picture in art/video/ */
  const COVERS=["1-0-reading","1-1-reading","1-2-reading","1-3-reading","1-4-reading","1-5-reading","excel1-guided"];
  const url=n=>VIDEOS[n]?"https://www.youtube.com/watch?v="+VIDEOS[n][0]:"";
  const spoken=t=>{const[m,s]=t.split(":").map(Number);return`${m} minute${m===1?"":"s"} ${s} second${s===1?"":"s"}`};
  const TRI='<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
  /* the Videos page is built from the list above, so a new video shows up there too */
  const GROUPS=[["Getting started",k=>k==="how-it-works"],...[1,2,3].map(n=>["Excel "+n,k=>k.startsWith(n+"-")||k.startsWith("excel"+n)||k.startsWith("s-"+n+"-")]),["Databases 4",k=>/^(m4|db1|s-4)-/.test(k)],["Databases 5",k=>/^(m5|db2|s-5)-/.test(k)],["Internet and Cybersecurity 6",k=>/^(m6|s-6)-/.test(k)],["AI 7",k=>/^(m7|s-7)-/.test(k)]];
  const page=k=>/^\d-\d-/.test(k)?"t-"+k:k;
  /* #videos-excel-1 (or -databases-4, -ai-7 and so on) shows that module's videos alone */
  const slug=t=>t.toLowerCase().replace(/ /g,"-");
  const CSS=`.vx-stage{margin:0 0 8px}.vx-screen{position:relative;width:100%;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#14213D}.vx-screen iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.vx-art{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;padding:6%;color:#fff;background:linear-gradient(90deg,#14213D 25%,rgba(20,33,61,.15)),var(--art,none) right center/cover,var(--vx)}.vx-art b{font:800 clamp(30px,7cqw,64px)/1 Montserrat,Arial,sans-serif}.vx-art span{font:700 clamp(14px,2.6cqw,22px)/1.3 Montserrat,Arial,sans-serif;margin-top:8px}
.vx-screen,.vx-thumb{container-type:inline-size}button.vx-screen{display:block;border:0;padding:0;cursor:pointer;text-align:left}.vx-play{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);width:64px;height:64px;border-radius:50%;background:#fff;color:#14213D;display:grid;place-items:center}.vx-play svg{width:30px;height:30px}
.vx-screen img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.vx-screen img~.vx-play{top:50%;left:50%;background:rgba(255,255,255,.94);box-shadow:0 2px 14px rgba(0,0,0,.35)}
.vx-mods{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px;padding:0;list-style:none}.vx-mods li{margin:0}.vx-mods a{display:block;border:2px solid #8FA6DC;border-radius:999px;padding:4px 14px;text-decoration:none;font-weight:700;font-size:15px}.vx-mods a[aria-current=true]{background:#14213D;border-color:#14213D;color:#fff}
.vx-now{display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin:10px 0 14px}.vx-now p{margin:0}.vx-next{border:0;border-radius:8px;background:#14213D;color:#fff;font:700 15px/1 Montserrat,Arial,sans-serif;padding:11px 16px;cursor:pointer}
.vx-list{list-style:none;margin:0 0 22px;padding:0;display:grid;gap:6px}.vx-list li{margin:0}
.vx-card{display:grid;grid-template-columns:26px 128px 1fr auto;gap:12px;align-items:center;width:100%;background:none;border:2px solid transparent;border-radius:12px;padding:6px 10px 6px 6px;text-align:left;cursor:pointer;color:inherit;font:inherit}.vx-card:hover{border-color:#8FA6DC}.vx-card[aria-current=true]{border-color:currentColor}
.vx-num{text-align:center;font-weight:700}.vx-thumb{display:block;position:relative;aspect-ratio:16/9;border-radius:8px;overflow:hidden}.vx-thumb img{display:block;width:100%;height:100%;object-fit:cover}.vx-thumb .vx-art{padding:8%}.vx-thumb .vx-art b{font-size:17cqw}.vx-name{font-weight:700;line-height:1.3}.vx-len{font-size:14px}
.dark .vx-mods a[aria-current=true],.dark .vx-next{background:#E6EAF2;border-color:#E6EAF2;color:#14213D}
@media (max-width:600px){.vx-card{grid-template-columns:96px 1fr;gap:10px}.vx-num,.vx-card>.vx-len{display:none}}`;
  const tag=k=>/^\d-\d-/.test(k)?k.slice(0,3).replace("-","."):/guided$/.test(k)?"Project":"Start";
  const hue=t=>/^Excel/.test(t)?"#17653A":/^Data/.test(t)?"#1F4E9E":/^Internet/.test(t)?"#8A2E5C":/^AI/.test(t)?"#5B3F9E":"#31497E";
  const cover=t=>{const n=GROUPS.findIndex(g=>g[0]===t);return n>0?`url(art/${n}.svg)`:"none"};
  /* one player for each module: its videos in order, with a Next button */
  const index=box=>{
    const all=GROUPS.map(([t,has])=>[t,Object.keys(VIDEOS).filter(has)]).filter(([,L])=>L.length),want=location.hash.slice(8);
    if(want&&!all.some(([t])=>slug(t)===want)){box.innerHTML='<p>No videos for this module yet.</p><p><a href="#videos">See the other modules</a></p>';return}
    const[mod,L]=all.find(([t])=>slug(t)===want)||all.find(([t])=>t!=="Getting started")||all[0];
    const cover1=k=>COVERS.includes(k)?`<img src="art/video/${k}.jpg" alt="">`:`<span class="vx-art" style="--vx:${hue(mod)};--art:${cover(mod)}" aria-hidden="true"><b>${tag(k)}</b></span>`;
    box.innerHTML=`<style>${CSS}</style><nav aria-label="Videos by module"><ul class="vx-mods">${all.map(([t])=>`<li><a href="#videos-${slug(t)}"${t===mod?' aria-current="true"':""}>${t}</a></li>`).join("")}</ul></nav><h2>${mod}</h2><div class="vx-stage"></div><div class="vx-now"></div><ol class="vx-list">${L.map((k,i)=>{const[,title,len]=VIDEOS[k];return`<li><button type="button" class="vx-card" data-k="${k}" aria-label="Video ${i+1} of ${L.length}: ${title}, ${spoken(len)}"><span class="vx-num">${i+1}</span><span class="vx-thumb">${cover1(k)}</span><span class="vx-name">${title}</span><span class="vx-len">${len}</span></button></li>`}).join("")}</ol>`;
    const stage=box.querySelector(".vx-stage"),now=box.querySelector(".vx-now"),inClaude=!!window.claude;
    const play=k=>{const[id,title]=VIDEOS[k],sc=stage.querySelector(".vx-screen");if(inClaude){window.open(url(k),"_blank","noopener");return}
      const st=document.getElementById("stop");if(st&&!st.hidden)st.click();
      const d=document.createElement("div");d.className="vx-screen";const f=document.createElement("iframe");f.title="Video: "+title;f.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";f.allowFullscreen=true;f.referrerPolicy="strict-origin-when-cross-origin";f.src=`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&cc_load_policy=1`;d.append(f);sc.replaceWith(d);f.focus()};
    const show=k=>{const[,title,len]=VIDEOS[k],i=L.indexOf(k),next=L[i+1];
      stage.innerHTML=`<button type="button" class="vx-screen" aria-label="Play video: ${title}, ${spoken(len)}">${COVERS.includes(k)?cover1(k):`<span class="vx-art" style="--vx:${hue(mod)};--art:${cover(mod)}"><b>${tag(k)}</b><span>${title}</span></span>`}<span class="vx-play">${TRI}</span></button>`;
      now.innerHTML=`<p><strong>${title}</strong> (${i+1} of ${L.length}, ${len}). <a href="#${page(k)}">Read the page</a> · <a href="${url(k)}" target="_blank" rel="noopener">Watch on YouTube</a></p>${next?`<button type="button" class="vx-next">Next video</button>`:""}`;
      stage.querySelector(".vx-screen").onclick=()=>play(k);if(next)now.querySelector(".vx-next").onclick=()=>{show(next);play(next)};
      box.querySelectorAll(".vx-card").forEach(c=>c.dataset.k===k?c.setAttribute("aria-current","true"):c.removeAttribute("aria-current"))};
    box.querySelectorAll(".vx-card").forEach(c=>c.onclick=()=>{show(c.dataset.k);play(c.dataset.k);stage.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})});
    show(L[0]);
  };
  const live=(el,n)=>{
    if(n==="videos"){const b=el.querySelector("#vidx");if(b)index(b);return}
    const v=VIDEOS[n];if(!v)return;const[id,title,len,about]=v,inClaude=!!window.claude;
    const box=document.createElement("aside");box.className="vid";box.setAttribute("aria-label","Optional video");
    const name=`${title}, ${spoken(len)}`;
    box.innerHTML=`<div class="vr">${inClaude?`<a class="vp" href="${url(n)}" target="_blank" rel="noopener" aria-label="Watch on YouTube: ${name}">${TRI}</a>`:`<button type="button" class="vp" aria-label="Play video: ${name}">${TRI}</button>`}<div><p class="vt">${title} <span>${len}</span></p><p class="vs">Optional video. ${about||"A short walk through this topic."} <a href="${url(n)}" target="_blank" rel="noopener">Watch on YouTube</a></p></div></div>`;
    const b=box.querySelector("button");
    if(b)b.onclick=()=>{
      const st=document.getElementById("stop");if(st&&!st.hidden)st.click();/* stop Listen first */
      const f=document.createElement("iframe");
      f.title="Video: "+title;f.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";f.allowFullscreen=true;
      f.referrerPolicy="strict-origin-when-cross-origin";/* YouTube shows error 153 without a referrer */
      f.src=`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&cc_load_policy=1`;
      b.remove();box.prepend(f);f.focus();
    };
    el.prepend(box);
  };
  return{live,url};
})();
