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
  const url=n=>VIDEOS[n]?"https://www.youtube.com/watch?v="+VIDEOS[n][0]:"";
  const spoken=t=>{const[m,s]=t.split(":").map(Number);return`${m} minute${m===1?"":"s"} ${s} second${s===1?"":"s"}`};
  const TRI='<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
  /* the Videos page is built from the list above, so a new video shows up there too */
  const GROUPS=[["Getting started",k=>k==="how-it-works"],...[1,2,3].map(n=>["Excel "+n,k=>k.startsWith(n+"-")||k.startsWith("excel"+n)||k.startsWith("s-"+n+"-")]),["Databases 4",k=>/^(m4|db1|s-4)-/.test(k)],["Databases 5",k=>/^(m5|db2|s-5)-/.test(k)],["Internet and Cybersecurity 6",k=>/^(m6|s-6)-/.test(k)],["AI 7",k=>/^(m7|s-7)-/.test(k)]];
  const page=k=>/^\d-\d-/.test(k)?"t-"+k:k;
  /* #videos-excel-1 (or -databases-4, -ai-7 and so on) shows that module's videos alone */
  const slug=t=>t.toLowerCase().replace(/ /g,"-");
  const index=box=>{const want=location.hash.slice(8),one=GROUPS.filter(([t])=>slug(t)===want);box.innerHTML=(one.length?one:GROUPS).map(([t,has])=>{const L=Object.keys(VIDEOS).filter(has);return L.length?`<h2>${t}</h2><ul>${L.map(k=>{const[,title,len]=VIDEOS[k];return`<li><a href="${url(k)}" target="_blank" rel="noopener">${title}</a>, ${len}. <a href="#${page(k)}" aria-label="Go to the page for ${title}">Go to the page</a></li>`}).join("")}</ul>`:one.length?`<h2>${t}</h2><p>No videos for this module yet.</p>`:""}).join("")+(one.length?`<p><a href="#videos">See all the videos</a></p>`:"")};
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
