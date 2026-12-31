/* A signed copy of a Word template or an Excel workbook, made in the student's browser. Nothing is sent anywhere.
   It fills in the name, section, and copy number, and stores them in the file's properties too.
   Copy number: term, project, four random characters, and four that come from the name. So a changed name no longer fits its number. */
const Sign=(()=>{const TERM="S27",SET="23456789ABCDEFGHJKLMNPQRSTUVWXYZ",W="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const plain=n=>n.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
const check=async(name,pre)=>{const h=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(pre+"|"+plain(name))));return[...h.slice(0,4)].map(x=>SET[x%32]).join("")};
const number=async(name,proj)=>{const r=[...crypto.getRandomValues(new Uint8Array(4))].map(x=>SET[x%32]).join(""),pre=`${TERM}-${proj}-${r}`;return pre+"-"+await check(name,pre)};
/* zip: read the file's own list, swap a few uncompressed parts, and write it back */
const T=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^c>>>1:c>>>1;t[n]=c>>>0}return t})(),crc=b=>{let c=~0;for(const x of b)c=T[(c^x)&255]^c>>>8;return~c>>>0};
const read=buf=>{const v=new DataView(buf),u=new Uint8Array(buf);let e=u.length-22;while(e>=0&&v.getUint32(e,1)!==0x06054b50)e--;if(e<0)throw Error("zip");const n=v.getUint16(e+10,1);let p=v.getUint32(e+16,1);const L=[];
 for(let i=0;i<n;i++){const m=v.getUint16(p+10,1),cs=v.getUint32(p+20,1),us=v.getUint32(p+24,1),nl=v.getUint16(p+28,1),xl=v.getUint16(p+30,1),cl=v.getUint16(p+32,1),o=v.getUint32(p+42,1),s=o+30+v.getUint16(o+26,1)+v.getUint16(o+28,1);L.push({name:new TextDecoder().decode(u.subarray(p+46,p+46+nl)),m,crc:v.getUint32(p+16,1),us,data:u.subarray(s,s+cs)});p+=46+nl+xl+cl}return L};
const write=(L,kind)=>{const out=[],cen=[];let at=0;for(const f of L){const n=new TextEncoder().encode(f.name),h=(sig,c)=>{const b=new Uint8Array((c?46:30)+n.length),v=new DataView(b.buffer);let o=c?6:4;v.setUint32(0,sig,1);if(c)v.setUint16(4,20,1);v.setUint16(o,20,1);v.setUint16(o+2,2048,1);v.setUint16(o+4,f.m,1);v.setUint16(o+6,0,1);v.setUint16(o+8,0x5C21,1);v.setUint32(o+10,f.crc,1);v.setUint32(o+14,f.data.length,1);v.setUint32(o+18,f.us,1);v.setUint16(o+22,n.length,1);if(c)v.setUint32(42,at,1);b.set(n,c?46:30);return b};
 const a=h(0x04034b50,0);cen.push(h(0x02014b50,1));out.push(a,f.data);at+=a.length+f.data.length}
 const s=cen.reduce((a,b)=>a+b.length,0),e=new Uint8Array(22),v=new DataView(e.buffer);v.setUint32(0,0x06054b50,1);v.setUint16(8,L.length,1);v.setUint16(10,L.length,1);v.setUint32(12,s,1);v.setUint32(16,at,1);return new Blob([...out,...cen,e],{type:"application/vnd.openxmlformats-officedocument."+kind})};
const fill=(xml,vals)=>{const d=new DOMParser().parseFromString(xml,"application/xml");let hit=0;for(const s of[...d.getElementsByTagNameNS(W,"sdt")]){const p=s.getElementsByTagNameNS(W,"sdtPr")[0],g=p.getElementsByTagNameNS(W,"tag")[0],k=g&&g.getAttributeNS(W,"val");if(!(k in vals))continue;hit++;
  [...p.getElementsByTagNameNS(W,"showingPlcHdr")].forEach(x=>x.remove());if(!p.getElementsByTagNameNS(W,"lock").length){const l=d.createElementNS(W,"w:lock");l.setAttributeNS(W,"w:val","sdtContentLocked");p.getElementsByTagNameNS(W,"id")[0].after(l)}
  const c=s.getElementsByTagNameNS(W,"sdtContent")[0];if(k!=="bis-foot")[...c.getElementsByTagNameNS(W,"color")].forEach(x=>x.remove());const t=c.getElementsByTagNameNS(W,"t")[0];t.textContent=vals[k];t.setAttributeNS("http://www.w3.org/XML/1998/namespace","xml:space","preserve")}
 return[new XMLSerializer().serializeToString(d).replace(/^<\?xml[^>]*\?>/,""),hit]};
/* Excel: three cells on the first tab, and the footer that prints on every tab */
const S="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const cells=(xml,first,vals,foot)=>{const d=new DOMParser().parseFromString(xml,"application/xml");let hit=0;
 if(first)for(const c of d.getElementsByTagNameNS(S,"c")){const k=c.getAttribute("r");if(!(k in vals))continue;const t=c.getElementsByTagNameNS(S,"t")[0];if(!t)continue;t.textContent=vals[k];t.setAttributeNS("http://www.w3.org/XML/1998/namespace","xml:space","preserve");hit++}
 const f=d.getElementsByTagNameNS(S,"oddFooter")[0];if(f&&f.textContent.includes("Plain copy")){f.textContent=f.textContent.replace("Plain copy",()=>foot.replace(/&/g,"&&"));hit++}
 return[new XMLSerializer().serializeToString(d).replace(/^<\?xml[^>]*\?>/,""),hit]};
const esc=s=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
async function make(buf,proj,name,section){const no=await number(name,proj),L=read(buf),dec=new TextDecoder(),enc=new TextEncoder();let hits=0;
 const put=(f,s)=>{f.data=enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s);f.m=0;f.us=f.data.length;f.crc=crc(f.data)};
 const xl=L.some(f=>f.name==="xl/workbook.xml"),tabs=L.filter(f=>/^xl\/worksheets\/sheet\d+\.xml$/.test(f.name));
 for(const f of tabs){if(f.m)throw Error("packed");const[s,h]=cells(dec.decode(f.data),f.name.endsWith("/sheet1.xml"),{C5:name,C6:section||"Not given",C7:no},`${name}  ·  Copy ${no}`);hits+=h;put(f,s)}
 for(const f of L){const body=f.name==="word/document.xml",foot=/^word\/footer\d+\.xml$/.test(f.name);if(body||foot){if(f.m)throw Error("packed");const[s,h]=fill(dec.decode(f.data),{"bis-name":name,"bis-section":section||"Not given","bis-copy":no,"bis-foot":`${name}  ·  Copy ${no}`});hits+=h;put(f,s)}
  if(f.name==="docProps/custom.xml"){const P={"BIS Copy":no,"BIS Name":name,"BIS Section":section,"BIS Project":proj,"BIS Made":new Date().toISOString()};put(f,'<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">'+Object.entries(P).map(([k,v],i)=>`<property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="${i+2}" name="${k}"><vt:lpwstr>${esc(v||"")}</vt:lpwstr></property>`).join("")+"</Properties>");hits++}}
 if(hits!==(xl?4+tabs.length:5))throw Error("template");return{no,blob:write(L,xl?"spreadsheetml.sheet":"wordprocessingml.document")}}
return{make,check,read}})();
