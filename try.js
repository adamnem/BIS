{
/* ---------- small Excel formula evaluator ---------- */
class XErr extends Error{}            // could not read the formula
const isE=v=>v&&v.e, E=e=>({e});
const colN=c=>[...c].reduce((n,x)=>n*26+x.charCodeAt(0)-64,0), colL=n=>{let s="";while(n){s=String.fromCharCode(65+(n-1)%26)+s;n=(n-1)/26|0}return s};
function tok(src){
  let s=src.trim().replace(/[“”„]/g,'"').replace(/[‘’]/g,"'").replace(/×/g,"*").replace(/÷/g,"/").replace(/[–−]/g,"-");
  if(s[0]!=="=")throw new XErr("eq"); s=s.slice(1);
  const out=[],re=/\s*(?:("(?:[^"]|"")*")|(\$?[A-Za-z]{1,2}\$?\d+)(?![A-Za-z0-9(])|(\d+\.?\d*|\.\d+)|([A-Za-z_][A-Za-z0-9_.]*)|(<=|>=|<>|[-+*\/^&=<>(),:%]))/y;
  let i=0;while(i<s.length){if(/^\s*$/.test(s.slice(i)))break;re.lastIndex=i;const m=re.exec(s);if(!m)throw new XErr("char");
    i=re.lastIndex;
    if(m[1]!==undefined)out.push({t:"s",v:m[1].slice(1,-1).replace(/""/g,'"')});
    else if(m[2]){const r=/(\$?)([A-Z]+)(\$?)(\d+)/.exec(m[2].toUpperCase());out.push({t:"r",c:colN(r[2]),r:+r[4],ca:!!r[1],ra:!!r[3]})}
    else if(m[3])out.push({t:"n",v:+m[3]});
    else if(m[4])out.push({t:"id",v:m[4].toUpperCase()});
    else out.push({t:"o",v:m[5]})}
  if(!out.length)throw new XErr("empty");return out}
const num=v=>{if(isE(v))return v;if(v==null)return 0;if(typeof v==="boolean")return v?1:0;if(typeof v==="number")return v;const n=v.trim()===""?NaN:Number(v);return isNaN(n)?E("#VALUE!"):n};
const FN=new Set(["SUM","AVERAGE","MAX","MIN","COUNT","COUNTA","SUMIF","SUMPRODUCT","IF","PMT","XLOOKUP","VLOOKUP","IFERROR","IFNA","ROUND","ROUNDUP","ROUNDDOWN","ABS"].concat("SUMIFS AVERAGEIFS COUNTIFS AND OR NOT IFS XMATCH MATCH INDEX PV FV NPV TEXTJOIN CONCAT".split(" ")));
function evalF(src,cells,off=0){
  const T=tok(src);let p=0;const pk=v=>T[p]&&T[p].t==="o"&&T[p].v===v,eat=v=>{if(!pk(v))throw new XErr(v===")"?(T[p]&&(T[p].t==="id"||T[p].t==="r")?"quote":pk(":")?"whole":"paren"):"syntax");p++};
  const cell=(c,r)=>{const v=cells[colL(c)+r];return v===undefined?null:v};
  const sc=v=>v&&v.g?(v.g.length===1&&v.g[0].length===1?v.g[0][0]:E("#VALUE!")):v;
  function cmp(){let a=cat();while(T[p]&&T[p].t==="o"&&/^(=|<|>|<=|>=|<>)$/.test(T[p].v)){const o=T[p++].v,b=sc(cat());a=sc(a);if(isE(a)||isE(b)){a=isE(a)?a:b;continue}
    const rk=x=>typeof x==="boolean"?2:typeof x==="string"?1:0;let x=a??(typeof b==="string"?"":0),y=b??(typeof a==="string"?"":0);if(typeof x==="string")x=x.toLowerCase();if(typeof y==="string")y=y.toLowerCase();
    const d=rk(x)!==rk(y)?rk(x)-rk(y):x<y?-1:x>y?1:0;a={"=":d===0,"<>":d!==0,"<":d<0,">":d>0,"<=":d<=0,">=":d>=0}[o]}return a}
  function cat(){let a=add();while(pk("&")){p++;const b=sc(add());a=sc(a);a=isE(a)?a:isE(b)?b:String(a??"")+String(b??"")}return a}
  const bin=(next,ops)=>()=>{let a=next();while(T[p]&&T[p].t==="o"&&ops.includes(T[p].v)){const o=T[p++].v,b=num(sc(next()));a=num(sc(a));if(isE(a))continue;if(isE(b)){a=b;continue}
    a=o==="+"?a+b:o==="-"?a-b:o==="*"?a*b:o==="/"?(b===0?E("#DIV/0!"):a/b):Math.pow(a,b)}return a};
  const un=()=>{if(pk("-")){p++;const v=num(sc(un()));return isE(v)?v:-v}if(pk("+")){p++;return un()}let v=atom();while(pk("%")){p++;v=num(sc(v));v=isE(v)?v:v/100}return v};
  const pow=bin(un,["^"]),mul=bin(pow,["*","/"]),add=bin(mul,["+","-"]);
  const ref=t=>[t.c,t.ra?t.r:t.r+off];
  function atom(){const t=T[p++];if(!t)throw new XErr("end");
    if(t.t==="n"||t.t==="s")return t.v;
    if(t.t==="r"){if(pk(":")){p++;const u=T[p++];if(!u||u.t!=="r")throw new XErr("syntax");let[c1,r1]=ref(t),[c2,r2]=ref(u);if(c1>c2)[c1,c2]=[c2,c1];if(r1>r2)[r1,r2]=[r2,r1];const g=[];for(let r=r1;r<=r2;r++){const w=[];for(let c=c1;c<=c2;c++)w.push(cell(c,r));g.push(w)}return{g}}return cell(...ref(t))===null?null:cell(...ref(t))}
    if(t.t==="id"){if(t.v==="TRUE"&&!pk("("))return true;if(t.v==="FALSE"&&!pk("("))return false;
      if(!pk("("))return E("#NAME?");p++;const a=[];if(!pk(")")){for(;;){a.push(pk(",")||pk(")")?null:cmp());if(pk(",")){p++;continue}break}}eat(")");
      if(!FN.has(t.v)){const x=new XErr("fn");x.fn=t.v;throw x}return call(t.v,a)}
    if(t.v==="("){const v=cmp();eat(")");return v}throw new XErr("syntax")}
  const flat=v=>v&&v.g?v.g.flat():[v];
  function call(f,a){const n=a.length,need=(lo,hi)=>{if(n<lo||n>hi){const x=new XErr("args");x.fn=f;throw x}};
    if(["SUM","AVERAGE","MAX","MIN"].includes(f)){need(1,99);const v=[];for(const x of a){if(x&&x.g){for(const y of x.g.flat()){if(isE(y))return y;if(typeof y==="number")v.push(y)}}else if(x!==null||f==="SUM"){const y=num(x);if(isE(y))return y;v.push(y)}}
      if(f==="SUM")return v.reduce((s,x)=>s+x,0);if(f==="AVERAGE")return v.length?v.reduce((s,x)=>s+x,0)/v.length:E("#DIV/0!");return v.length?Math[f.toLowerCase()](...v):0}
    if(f==="COUNT"){need(1,99);return a.flatMap(flat).filter(x=>typeof x==="number").length}
    if(f==="COUNTA"){need(1,99);return a.flatMap(flat).filter(x=>x!==null).length}
    if(f==="SUMIF"){need(2,3);if(!(a[0]&&a[0].g))return E("#VALUE!");const r=flat(a[0]),s=flat(a[2]??a[0]);let k=sc(a[1]);if(isE(k))return 0;let op="=",m;if(typeof k==="string"&&(m=/^(<=|>=|<>|=|<|>)(.*)$/.exec(k))){op=m[1];k=m[2]}
      if(typeof k==="string"&&k.trim()!==""&&!isNaN(k))k=+k;const lo=x=>typeof x==="string"?x.toLowerCase():x;let t=0;r.forEach((x,i)=>{const X=lo(x),K=lo(k),same=typeof X===typeof K;if(op==="="?X===K:op==="<>"?X!==K:same&&(op==="<"?X<K:op===">"?X>K:op==="<="?X<=K:X>=K))if(typeof s[i]==="number")t+=s[i]});return t}
    if(f==="SUMPRODUCT"){need(1,9);const L=a.map(flat);if(L.some(x=>x.length!==L[0].length))return E("#VALUE!");return L[0].reduce((s,_,i)=>s+L.reduce((q,l)=>q*(typeof l[i]==="number"?l[i]:0),1),0)}
    if(f==="IF"){need(2,3);const k=sc(a[0]);if(isE(k))return k;const q=typeof k==="string"?E("#VALUE!"):!!k;return isE(q)?q:sc(q?a[1]:n>2?a[2]:false)}
    if(f==="PMT"){need(3,5);const v=a.map(x=>num(sc(x)));const b=v.find(isE);if(b)return b;const[r,N,P,F=0,ty=0]=v;if(N===0)return E("#NUM!");if(r===0)return-(P+F)/N;const q=Math.pow(1+r,N);return-(r*(P*q+F))/((1+r*ty)*(q-1))}
    const eq=(x,y)=>x!==null&&(typeof x==="string"&&typeof y==="string"?x.toLowerCase()===y.toLowerCase():x===y);
    if(f==="XLOOKUP"){need(3,6);const k=sc(a[0]);if(isE(k))return k;const L=flat(a[1]),R=flat(a[2]);if(L.length!==R.length)return E("#VALUE!");const i=L.findIndex(x=>eq(x,k));return i>=0?R[i]:n>3&&a[3]!==null?sc(a[3]):E("#N/A")}
    if(f==="VLOOKUP"){need(3,4);const k=sc(a[0]),c=num(sc(a[2]));if(isE(k))return k;if(!(a[1]&&a[1].g))return E("#N/A");if(isE(c))return c;if(c>a[1].g[0].length)return E("#REF!");const w=a[1].g.find(x=>eq(x[0],k));return w?w[c-1]:E("#N/A")}
    const hit=(k,x)=>{k=sc(k);let op="=",m;if(typeof k==="string"&&(m=/^(<=|>=|<>|=|<|>)(.*)$/.exec(k))){op=m[1];k=m[2]}if(typeof k==="string"&&k.trim()!==""&&!isNaN(k))k=+k;const lo=v=>typeof v==="string"?v.toLowerCase():v,X=lo(x),K=lo(k),s=typeof X===typeof K;return op==="="?X===K:op==="<>"?X!==K:s&&(op==="<"?X<K:op===">"?X>K:op==="<="?X<=K:X>=K)};
    if(["SUMIFS","AVERAGEIFS","COUNTIFS"].includes(f)){const o=f==="COUNTIFS"?0:1;need(2+o,20);if((n-o)%2){const x=new XErr("args");x.fn=f;throw x}const C=[];for(let i=o;i<n;i+=2){if(!(a[i]&&a[i].g))return E("#VALUE!");C.push([flat(a[i]),a[i+1]])}const base=o?flat(a[0]):C[0][0];if(C.some(c=>c[0].length!==base.length))return E("#VALUE!");const ok=base.filter((_,i)=>C.every(c=>hit(c[1],c[0][i])));if(!o)return ok.length;const v=ok.filter(x=>typeof x==="number"),t=v.reduce((s,x)=>s+x,0);return f==="SUMIFS"?t:v.length?t/v.length:E("#DIV/0!")}
    if(f==="AND"||f==="OR"){need(1,20);const v=a.flatMap(flat);const b=v.find(isE);if(b)return b;return f==="AND"?v.every(Boolean):v.some(Boolean)}
    if(f==="NOT"){need(1,1);const v=sc(a[0]);return isE(v)?v:!v}
    if(f==="IFS"){need(2,20);for(let i=0;i<n;i+=2){const k=sc(a[i]);if(isE(k))return k;if(k)return sc(a[i+1])}return E("#N/A")}
    if(f==="XMATCH"||f==="MATCH"){need(2,4);const k=sc(a[0]);if(isE(k))return k;const i=flat(a[1]).findIndex(x=>eq(x,k));return i<0?E("#N/A"):i+1}
    if(f==="INDEX"){need(2,3);if(!(a[0]&&a[0].g))return E("#VALUE!");let r=num(sc(a[1])),c=n>2?num(sc(a[2])):1;if(isE(r))return r;if(isE(c))return c;const g=a[0].g;if(n<3&&g.length===1)[r,c]=[1,r];return g[r-1]&&g[r-1][c-1]!==undefined?g[r-1][c-1]:E("#REF!")}
    if(f==="PV"||f==="FV"){need(3,5);const v=a.map(x=>num(sc(x))),b=v.find(isE);if(b)return b;const[r,N,P,Z=0,ty=0]=v,q=Math.pow(1+r,N);if(r===0)return-(P*N+Z);return f==="FV"?-(Z*q+P*(1+r*ty)*(q-1)/r):-(Z+P*(1+r*ty)*(q-1)/r)/q}
    if(f==="NPV"){need(2,20);const r=num(sc(a[0]));if(isE(r))return r;return a.slice(1).flatMap(flat).filter(x=>typeof x==="number").reduce((s,x,i)=>s+x/Math.pow(1+r,i+1),0)}
    if(f==="TEXTJOIN"){need(3,20);const d=String(sc(a[0])??""),sk=sc(a[1]);return a.slice(2).flatMap(flat).filter(x=>!sk||(x!==null&&x!=="")).map(x=>x===null?"":String(x)).join(d)}
    if(f==="CONCAT"){need(1,20);return a.flatMap(flat).map(x=>x===null?"":String(x)).join("")}
    if(f==="IFERROR"||f==="IFNA"){need(2,2);const v=sc(a[0]);return isE(v)&&(f==="IFERROR"||v.e==="#N/A")?sc(a[1]):v}
    if(["ROUND","ROUNDUP","ROUNDDOWN"].includes(f)){need(2,2);const x=num(sc(a[0])),d=num(sc(a[1]));if(isE(x))return x;if(isE(d))return d;const q=+(Math.abs(x)*10**d).toPrecision(14),z=f==="ROUND"?Math.round(q):f==="ROUNDUP"?Math.ceil(q):Math.floor(q);return Math.sign(x)*z/10**d}
    if(f==="ABS"){need(1,1);const x=num(sc(a[0]));return isE(x)?x:Math.abs(x)}}
  const v=cmp();if(p<T.length)throw new XErr(pk(")")?"paren":"syntax");const r=sc(v);return r===null?0:r}
/* ---------- checking ---------- */
const parseV=v=>typeof v==="string"&&/^\$[\d,.]+$/.test(v)?+v.slice(1).replace(/,/g,""):typeof v==="string"&&/^[\d.]+%$/.test(v)?parseFloat(v)/100:typeof v==="string"&&/^-?\d+(\.\d+)?$/.test(v)?+v:v===""?null:v;
const cellsOf=q=>{const m={};q.grid.rows.forEach((r,i)=>r.forEach((v,j)=>m[q.grid.cols[j]+(i+1)]=parseV(v)));return m};
const same=(a,b,ab)=>{if(isE(a)||isE(b))return isE(a)&&isE(b)&&a.e===b.e;if(typeof a==="number"&&typeof b==="number")return Math.abs((ab?Math.abs(a):a)-(ab?Math.abs(b):b))<.005;if(typeof a==="string"&&typeof b==="string")return a.trim().replace(/[.!]$/,"").toLowerCase()===b.toLowerCase();return a===b};
const MSG={eq:"Every formula starts with an equals sign. Add one at the beginning.",empty:"Type the rest of your formula after the equals sign.",paren:"Check your parentheses. Every opening one needs a closing one.",quote:"Something’s missing between two parts of your formula. Text needs quotation marks around it, and commas go between the pieces.",whole:"This practice sheet can’t read a whole column. Use a range with row numbers, such as C2:C5.",end:"Your formula looks unfinished. Is something missing at the end?",syntax:"Excel couldn’t read that. Check your commas, parentheses, and symbols.",char:"Excel couldn’t read one of those characters. Check for a missing quotation mark.",};
function checkF(q,src){
  const m=cellsOf(q),row=+q.target.match(/\d+/)[0];let v;
  try{if(tok(src).some(t=>t.t==="r"&&colL(t.c)+t.r===q.target))return{ok:false,count:false,msg:`Your formula points at ${q.target}, the cell it’s in. Point at the cells with the data instead.`};v=evalF(src,m)}
  catch(x){if(!(x instanceof XErr))throw x;return{ok:false,count:false,msg:x.message==="fn"?`This practice sheet doesn’t have ${x.fn}. Check the spelling, or try a function from this unit.`:x.message==="args"?`${x.fn} has too many or too few arguments. Check the commas.`:MSG[x.message]||MSG.syntax}}
  const show={[q.target]:v},col=q.target.match(/[A-Z]+/)[0];(q.copy||[]).forEach(r=>show[col+r]=evalF(src,m,r-row));
  const want=evalF(q.ref,m),no=msg=>({ok:false,count:true,msg,show});
  const nz=x=>x.replace(/\s/g,"").replace(/[“”]/g,'"').toUpperCase();
  if(!same(v,want,q.abs)){for(const[f,t]of q.traps||[])if(nz(f)===nz(src))return no(t);
    const T=tok(src);if(T.some((t,i)=>t.t==="id"&&!/^(TRUE|FALSE)$/.test(t.v)&&!(T[i+1]&&T[i+1].v==="(")))return no("Excel doesn’t recognize a word in your formula. Text needs quotation marks around it.");
    for(const[f,t]of q.traps||[])if(same(v,evalF(f,m),q.abs))return no(t);
    if(v&&v.e==="#NAME?")return no("Excel doesn’t recognize a word in your formula. Text needs quotation marks around it.");
    if(typeof want==="string"&&typeof v==="string")return no(want==="Not found"?`Your formula shows “${v}.” Use the message Not found.`:`Your formula shows “${v},” and that isn’t the right one here. ${q.hint}`);
    return no("Not quite. "+q.hint)}
  for(const a of q.alts){const M={...m,...a};if(!same(evalF(src,M),evalF(q.ref,M),q.abs))return no(/[A-Z]\$?\d/i.test(src)?(q.altMsg||(!/^=\s*[A-Z]+\(/i.test(src)&&!/["“”]|[^A-Z$\d.]\d/i.test(src)||/LOOKUP|INDEX|SUMIF/i.test(src)&&!tok(src).some(t=>t.t==="s")?"That gives the right answer today, but it could be wrong if the numbers change. "+q.hint:"")||"That’s right for now, but part of it won’t update if the numbers change. Point at cells for every value on the sheet."):"That’s the right result, but it won’t update if the sheet changes. Point at the cells instead of typing the answer.")}
  for(const r of q.copy||[])if(!same(show[col+r],evalF(q.ref,m,r-row)))return no(q.copyMsg);
  return{ok:true,count:true,show}}

const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
/* key words stand out inside code: function names, SQL words, and text in quotation marks */
const KW="SELECT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|INSERT INTO|VALUES|INNER JOIN|LEFT JOIN|JOIN|ON|AND|OR|AS|DESC|ASC|IS NULL|IS NOT NULL|LIMIT|CASE|WHEN|THEN|ELSE|END";
const hl=s=>s.replace(new RegExp(`(&quot;.*?&quot;|'[^']*')|\\b([A-Z]{2,})(?=\\()|\\b(${KW})\\b`,"g"),(m,q,f)=>q?`<i class="tx">${m}</i>`:`<b class="${f?"fn":"kw"}">${m}</b>`);
const code=s=>esc(s).replace(/`([^`]+)`/g,(_,c)=>`<code>${hl(c)}</code>`);
/* what goes in each spot: [Excel's name, in plain words]. A trailing * means the spots after it can repeat. */
const SIG={SUM:[["number1","cells to add"]],AVERAGE:[["number1","cells to average"]],MAX:[["number1","cells to check"]],MIN:[["number1","cells to check"]],COUNT:[["value1","cells with numbers"]],COUNTA:[["value1","cells to count"]],
 SUMIF:[["range","where to look"],["criteria","what to match"],["sum_range","what to add"]],SUMIFS:[["sum_range","what to add"],["criteria_range","where to look"],["criteria","what to match"]],AVERAGEIFS:[["average_range","what to average"],["criteria_range","where to look"],["criteria","what to match"]],COUNTIFS:[["criteria_range","where to look"],["criteria","what to match"]],
 IF:[["logical_test","the yes-or-no test"],["value_if_true","show this if yes"],["value_if_false","show this if no"]],IFS:[["logical_test","a test"],["value_if_true","show this if yes"]],AND:[["logical","a test"],["logical","another test"]],OR:[["logical","a test"],["logical","another test"]],NOT:[["logical","a test"]],
 XLOOKUP:[["lookup_value","what to find"],["lookup_array","where to look"],["return_array","what to bring back"],["if_not_found","what to show if it’s missing",1]],VLOOKUP:[["lookup_value","what to find"],["table_array","the whole table"],["col_index_num","which column number"],["range_lookup","FALSE for an exact match"]],XMATCH:[["lookup_value","what to find"],["lookup_array","where to look"]],MATCH:[["lookup_value","what to find"],["lookup_array","where to look"],["match_type","0 for an exact match"]],INDEX:[["array","where the answers are"],["row_num","which row"],["column_num","which column",1]],
 PMT:[["rate","rate for each period"],["nper","number of payments"],["pv","amount borrowed"]],PV:[["rate","rate for each period"],["nper","number of periods"],["pmt","regular payment, or 0"],["fv","future amount"]],FV:[["rate","rate for each period"],["nper","number of periods"],["pmt","regular payment"],["pv","amount you start with",1]],NPV:[["rate","rate for each period"],["value1","future amounts, in order"]],
 IFERROR:[["value","the formula to try"],["value_if_error","show this if it fails"]],IFNA:[["value","the formula to try"],["value_if_na","show this if it’s not found"]],ROUND:[["number","what to round"],["num_digits","decimal places"]],ROUNDUP:[["number","what to round"],["num_digits","decimal places"]],ROUNDDOWN:[["number","what to round"],["num_digits","decimal places"]],ABS:[["number","a number"]],SUMPRODUCT:[["array1","first set of cells"],["array2","cells to multiply by"]],TEXTJOIN:[["delimiter","what goes between"],["ignore_empty","TRUE to skip blanks"],["text1","the cells to join"]],CONCAT:[["text1","the cells to join"]]};
const PAIRS={SUMIFS:1,AVERAGEIFS:1,COUNTIFS:0,IFS:0};
/* which function, and which spot in it, is the cursor in? */
const spot=s=>{const st=[];let q=false;for(let i=0;i<s.length;i++){const c=s[i];if(/["“”]/.test(c)){q=!q;continue}if(q)continue;if(c==="("){const m=/([A-Za-z]+)$/.exec(s.slice(0,i));st.push([m?m[1].toUpperCase():"",0])}else if(c===")")st.pop();else if(c===","&&st.length)st[st.length-1][1]++}while(st.length&&!SIG[st[st.length-1][0]])st.pop();return st.pop()};
const sigRow=(f,at)=>{const S=SIG[f];let k=at;if(at!=null&&at>=S.length)k=f in PAIRS?PAIRS[f]+(at-PAIRS[f])%2:S.length-1;return`<div class="sig"><b class="fn">${f}</b>${S.map(([n,p,o],i)=>`<span class="arg${i===k?" at":""}"><b>${n}</b><small>${p}${o?" (optional)":""}</small></span>`).join("")}</div>`};
const CL=[["INSERT INTO","which table"],["VALUES","the new row"],["SELECT","which columns"],["FROM","which table"],["JOIN","which other table"],["ON","which IDs match"],["WHERE","which rows to keep"],["GROUP BY","one row for each"],["HAVING","which groups to keep"],["ORDER BY","what order"]];
let tipN=0;
const say=(b,ok,h)=>{b.innerHTML=h?`<div class="say ${ok===true?"yes":ok===false?"no":""}">${h}</div>`:""};
/* ---- SQL: a real SQLite database that runs in the page and starts fresh on every run ---- */
let eng=null;
const engine=()=>eng||=new Promise((ok,no)=>{const s=document.createElement("script");s.src="sql-asm.js";s.onload=()=>window.initSqlJs().then(ok,no);s.onerror=no;document.head.append(s)}).catch(e=>{eng=null;throw e});
const seeds={};const seed=async n=>seeds[n]||=await fetch("data/"+n+".txt?v=41ef264a").then(r=>{if(!r.ok)throw 0;return r.text()});
let tabN=0;const tab=r=>`<div class="scroll" tabindex="0" role="region" aria-label="Query results ${++tabN}"><table class="res"><tr>${r.columns.map(c=>`<th>${esc(c)}</th>`).join("")}</tr>${r.values.slice(0,100).map(v=>`<tr>${v.map(x=>`<td class="${typeof x==="number"?"n":""}">${x===null?"<i>NULL</i>":esc(x)}</td>`).join("")}</tr>`).join("")}</table></div><p class="cap">${r.values.length} row${r.values.length===1?"":"s"}</p>`;
const key=(r,ord)=>{if(!r)return"";const v=r.values.map(x=>JSON.stringify(x.map(y=>typeof y==="number"?Math.round(y*100)/100:y)));return(ord?v:v.sort()).join("|")};
const sqlMsg=m=>/no such table: (.+)/.test(m)?`There’s no table called <code>${esc(RegExp.$1)}</code>. Check the spelling against the table list.`:/no such column: (.+)/.test(m)?`There’s no column called <code>${esc(RegExp.$1)}</code>. Check the spelling, and put single quotes around text.`:/syntax error/.test(m)?`${esc(m)}. Look just before that spot for a missing comma, quote, or keyword.`:/UNIQUE|PRIMARY/.test(m)?"That ID is already taken. A primary key can’t repeat, so choose a new number.":esc(m);
function sqlBox(el,x){el.innerHTML=el.querySelector("h3").outerHTML+`<p>${code(x.ask)}</p><details class="tb"><summary>Tables you can use</summary><p class="sch">Loading…</p></details><label class="lab">SQL<textarea spellcheck="false" autocapitalize="off" rows="${Math.max(3,x.start.split("\n").length+1)}">${esc(x.start)}</textarea></label><div class="tip" id="tip${++tipN}"></div><div class="bt"><button type="button" class="go">Run</button><button type="button" class="alt rs">Start over</button>${x.want?'<button type="button" class="alt an">Show an answer</button>':""}</div><div class="msg" role="status"></div><div class="out"></div>`;
 const q=s=>el.querySelector(s),ta=q("textarea");
 const need=CL.filter(([k])=>new RegExp("\\b"+k+"\\b","i").test((x.want||"")+" "+x.start)),tip=()=>{const b=ta.value.slice(0,ta.selectionStart).toUpperCase(),all=ta.value.toUpperCase();let at=-1,k0=-1;need.forEach(([k],i)=>{const p=b.search(new RegExp("\\b"+k+"\\b(?![\\s\\S]*\\b"+k+"\\b)"));if(p>at){at=p;k0=i}});q(".tip").innerHTML=`<div class="sig">${need.map(([k,p],i)=>`<span class="arg${document.activeElement===ta&&i===k0?" at":""}${new RegExp("\\b"+k+"\\b").test(all)?" in":""}"><b>${k}</b><small>${p}</small></span>`).join("")}</div>`};
 ta.setAttribute("aria-describedby",q(".tip").id);["input","keyup","click","focus","blur"].forEach(e=>ta.addEventListener(e,tip));tip();
 const open=async()=>{const[S,t]=await Promise.all([engine(),seed(x.db)]),d=new S.Database();d.run(t);return d};
 q(".tb").addEventListener("toggle",async()=>{if(!q(".tb").open||q(".tb").dataset.k)return;try{const d=await open();q(".sch").innerHTML=d.exec("select name from sqlite_master where type='table'")[0].values.map(([n])=>`<b>${n}</b>: ${d.exec(`pragma table_info(${n})`)[0].values.map(c=>`<code>${c[1]}</code>`).join(" ")}`).join("<br>");d.close();q(".tb").dataset.k=1}catch(e){q(".sch").textContent="The tables didn’t load. Refresh the page to try again."}});
 const run=async()=>{const b=q(".go");b.disabled=true;q(".out").innerHTML="";say(q(".msg"),null,"<p>Running…</p>");let d;try{d=await open()}catch(e){say(q(".msg"),false,"<p>The practice database didn’t load. Refresh the page to try again.</p>");b.disabled=false;return}
  try{const src=ta.value.trim();if(!src)throw Error("Type a query first");let r=d.exec(src).pop();const made=d.getRowsModified();if(x.show)r=d.exec(x.show)[0];
   let ok=null,h="";if(x.want){const w=await open();let g=w.exec(x.want).pop();if(x.show)g=w.exec(x.show)[0];ok=x.loose?!!r&&r.values.length>=g.values.length:key(r,x.ord)===key(g,x.ord);w.close();const st=ta.value.trim()===x.start.trim();h=ok?`<p><b>${x.loose?"It worked.":"You got it."}</b> ${code(x.why||"")}</p>`:st?`<p>${code("Your query ran. "+(x.next||"Now change it to answer the question."))}</p>`:`<p>${code("Your query ran, but it doesn’t answer the question yet. "+(x.hint||""))}</p>`;if(!ok&&st)ok=null}
   else h=`<p>${code(x.why||"Your query ran.")}</p>`;
   say(q(".msg"),ok,h);q(".out").innerHTML=r?tab(r):`<p class="cap">Done. ${made} row${made===1?"":"s"} changed.</p>`}catch(e){say(q(".msg"),false,`<p>${sqlMsg(e.message||String(e))}</p>`)}
  d.close();b.disabled=false};
 q(".go").onclick=run;ta.onkeydown=e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();run()}};
 q(".rs").onclick=()=>{ta.value=x.start;say(q(".msg"));q(".out").innerHTML="";ta.focus()};if(x.want)q(".an").onclick=()=>{ta.value=x.want;run()}}
/* ---- Excel: type a formula into a small sheet ---- */
const money=v=>v.toLocaleString("en-US",{style:"currency",currency:"USD"}),show=(v,f)=>v==null?"":isE(v)?v.e:typeof v==="boolean"?String(v).toUpperCase():typeof v==="number"?f==="$"?money(v):f==="%"?v*100+"%":String(Math.round(v*1e4)/1e4):v;
function xlBox(el,x){const g=x.grid,t=x.target,draw=(vals={},ok)=>`<div class="xl"><div class="scroll"><table><tr><th></th>${g.cols.map(c=>`<th>${c}</th>`).join("")}</tr>${g.rows.map((r,i)=>`<tr class="${i?"":"h"}"><th>${i+1}</th>${r.map((v,j)=>{const a=g.cols[j]+(i+1);return`<td class="${a===t?"act ":""}${ok&&a in vals?"good ":""}${a in vals&&isE(vals[a])?"bad ":""}${/^[$\d]/.test(v)||typeof vals[a]==="number"?"n":""}">${esc(a in vals?show(vals[a],x.fmt):v)}</td>`}).join("")}</tr>`).join("")}</table></div></div>`;
 el.innerHTML=el.querySelector("h3").outerHTML+`<p>${code(x.ask)}</p><div class="sh">${draw()}</div><label class="lab">Formula for ${t}<input type="text" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="="></label><div class="tip" id="tip${++tipN}"></div><div class="bt"><button type="button" class="go">Enter</button><button type="button" class="alt an">Show an answer</button></div><div class="msg" role="status"></div>`;
 const q=s=>el.querySelector(s),inp=q("input"),run=()=>{const s=inp.value.trim();if(!s)return say(q(".msg"),null,`<p>Type a formula first. It starts with an equals sign.</p>`);const r=checkF({alts:[],...x},s);q(".sh").innerHTML=draw(r.show||{},r.ok);say(q(".msg"),r.ok,`<p>${r.ok?`<b>You got it.</b> ${code(x.why)}`:code(r.msg)}</p>`)};
 const F=[...new Set((x.ref.match(/[A-Z]+(?=\()/g)||[]).filter(f=>SIG[f]))],tip=()=>{const s=document.activeElement===inp?spot(inp.value.slice(0,inp.selectionStart)):null,L=s&&!F.includes(s[0])?[s[0],...F]:F;q(".tip").innerHTML=L.map(f=>sigRow(f,s&&s[0]===f?s[1]:null)).join("")};inp.setAttribute("aria-describedby",q(".tip").id);["input","keyup","click","focus","blur"].forEach(e=>inp.addEventListener(e,tip));tip();
 q(".go").onclick=run;inp.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();run()}};q(".an").onclick=()=>{inp.value=x.ref;run();tip()}}
/* ---- Sort: choose a category for each item ---- */
function sortBox(el,x){el.innerHTML=el.querySelector("h3").outerHTML+`<p>${code(x.ask)}</p><div class="so">${x.items.map(([t],i)=>`<fieldset data-i="${i}"><legend>${code(t)}</legend><div class="bt">${x.opts.map((o,j)=>`<button type="button" class="alt" data-j="${j}" aria-pressed="false">${esc(o)}</button>`).join("")}</div><div class="msg" role="status"></div></fieldset>`).join("")}</div>`;
 el.querySelector(".so").onclick=e=>{const b=e.target.closest("button");if(!b)return;const f=b.closest("fieldset"),[,a,why]=x.items[+f.dataset.i],j=+b.dataset.j,ok=a===-1?null:[].concat(a).includes(j);f.querySelectorAll("button").forEach(k=>{k.setAttribute("aria-pressed",k===b);k.classList.toggle("yes",k===b&&ok===true);k.classList.toggle("no",k===b&&ok===false)});say(f.querySelector(".msg"),ok,`<p>${ok===false?"<b>Not the best fit.</b> ":ok?"<b>Yes, that fits.</b> ":""}${code(ok===false&&x.quiet?"Try another one.":why)}</p>`)}}
/* ---- Alert: where should the warning go off? ---- */
function alertBox(el,x){const row=(n,a,t,p)=>`<div class="ar"><b>${n}</b><div>${a.map(c=>`<span class="${c>=t?(p?"hit":"fa"):p?"miss":"quiet"}">${c}%${c>=t?(p?"":" false alarm"):p?" missed":""}</span>`).join("")}</div></div>`;
 el.innerHTML=el.querySelector("h3").outerHTML+`<p>${code(x.ask)}</p><label class="lab">Warn the driver when the software is at least <output>50%</output> sure<input type="range" min="10" max="95" step="5" value="50"></label><div class="ab"></div><div class="msg" role="status"></div>`;
 const r=el.querySelector("input"),d=()=>{const t=+r.value,m=x.pot.filter(c=>c<t).length,f=x.clear.filter(c=>c>=t).length;el.querySelector("output").textContent=t+"%";el.querySelector(".ab").innerHTML=row("Photos with a pothole",x.pot,t,true)+row("Photos of clear road",x.clear,t,false);say(el.querySelector(".msg"),null,`<p><b>${m} of ${x.pot.length}</b> potholes missed, and <b>${f} of ${x.clear.length}</b> false alarms.</p>`)};r.oninput=d;d()}
/* ---- Cipher: shift letters, then try every key ---- */
function cipherBox(el,x){const sh=(s,k)=>s.replace(/[a-z]/gi,c=>{const b=c<="Z"?65:97;return String.fromCharCode((c.charCodeAt(0)-b+k+26)%26+b)});
 el.innerHTML=el.querySelector("h3").outerHTML+`<p>${code(x.ask)}</p><label class="lab">Your message<input type="text" maxlength="60" autocomplete="off" value="${esc(x.msg)}"></label><label class="lab">Key: move each letter <output>3</output> places<input type="range" min="1" max="25" value="3"></label><p class="lab">What Rafael gets</p><div class="ci" role="status"></div><div class="bt"><button type="button" class="go">Try every key</button></div><div class="out"></div>`;
 const q=s=>el.querySelector(s),t=q("input[type=text]"),r=q("input[type=range]"),enc=()=>sh(t.value,+r.value),d=()=>{q("output").textContent=r.value;q(".ci").textContent=enc();q(".out").innerHTML=""};t.oninput=r.oninput=d;
 q(".go").onclick=()=>{const c=enc();q(".out").innerHTML=`<ol class="ks">${[...Array(25).keys()].map(i=>`<li class="${i+1===+r.value?"hit":""}">${esc(sh(c,-(i+1)))}</li>`).join("")}</ol><div class="say"><p><b>All 25 keys, tried at once.</b> Only one line makes sense, and it’s key ${r.value}. A code is only as strong as the number of keys someone has to try.</p></div>`};d()}
/* ---- Case: read a part, answer a few questions, see why ---- */
function caseBox(el,x){el.innerHTML=el.querySelector("h3").outerHTML+`<p class="ask"><b>Select the best answer for each question.</b></p><div class="so caseq">${x.q.map(([t,o],i)=>`<fieldset data-i="${i}"><legend>${x.from_+i}. ${t}</legend><div class="bt">${o.map(([a],j)=>`<button type="button" class="alt" data-j="${j}" aria-pressed="false">${a}</button>`).join("")}</div><div class="msg" role="status"></div></fieldset>`).join("")}</div>`;
 el.querySelector(".so").onclick=e=>{const b=e.target.closest("button");if(!b)return;const f=b.closest("fieldset"),q=x.q[+f.dataset.i],o=q[1][+b.dataset.j],ok=o[1];f.querySelectorAll("button").forEach(k=>{k.setAttribute("aria-pressed",k===b);k.classList.toggle("yes",k===b&&ok);k.classList.toggle("no",k===b&&!ok)});
  if(!f.dataset.first){f.dataset.first=ok?"1":"0";f.dataset.topic=q[2]}if(ok)f.dataset.done=1;
  say(f.querySelector(".msg"),ok,`<p>${ok?"":"<b>Not the best answer.</b> "}${ok?o[2].replace(/^Yes\./,"<b>Yes.</b>"):o[2]}</p>`);const s=document.querySelector(".try.cscore");if(s)s.draw()}}
function scoreBox(el,x){el.classList.add("cscore");const h=el.querySelector("h3").outerHTML;el.innerHTML=h+'<div role="status"></div><div class="bt"><button type="button" class="alt go">Start over</button></div>';
 const F=()=>[...document.querySelectorAll(".caseq fieldset")],link=t=>`<a href="#s-${t.replace(".","-")}">topic ${t}</a>`;
 el.draw=()=>{const a=F().filter(f=>f.dataset.first),r=a.filter(f=>f.dataset.first==="1").length,m=[...new Set(a.filter(f=>f.dataset.first==="0").map(f=>f.dataset.topic))].sort();el.querySelector(".go").hidden=!a.length;
  el.querySelector("div").innerHTML=!a.length?`<p>Answer the ${x.n} questions, and your results will show up here.</p>`:a.length<x.n?`<p><b>${a.length} of ${x.n}</b> answered so far.</p>`:`<p>You got <b>${r} of ${x.n}</b> on the first try.${m.length?` To go back over what you missed, try ${m.map(link).join(m.length>2?", ":" and ")}.`:" You’re ready for the mastery check."}</p>`};
 el.querySelector(".go").onclick=()=>{F().forEach(f=>{delete f.dataset.first;delete f.dataset.done;f.querySelector(".msg").innerHTML="";f.querySelector(".msg").className="msg";f.querySelectorAll("button").forEach(b=>{b.setAttribute("aria-pressed","false");b.classList.remove("yes","no")})});el.draw();const q=document.querySelector(".caseq button");q.scrollIntoView({block:"center"});q.focus({preventScroll:true})};el.draw()}
const kinds={case:caseBox,score:scoreBox,cipher:cipherBox,sql:sqlBox,xl:xlBox,sort:sortBox,alert:alertBox};
/* ---- Option tabs: one option at a time ---- */
const mem={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
function optTabs(w){const P=[...w.querySelectorAll(":scope>[data-tab]")],L=document.createElement("div"),ok="bis-option-"+location.hash.slice(1);L.className="tl";L.setAttribute("role","tablist");L.setAttribute("aria-label","Options");
 P.forEach((p,i)=>{p.id="op"+i;p.setAttribute("role","tabpanel");p.setAttribute("aria-labelledby","ot"+i);L.insertAdjacentHTML("beforeend",`<button type="button" role="tab" id="ot${i}" aria-controls="op${i}"><small>Option ${i+1}</small>${esc(p.dataset.tab)}</button>`)});w.prepend(L);
 const B=[...L.children],pick=(i,f)=>{B.forEach((b,j)=>{b.setAttribute("aria-selected",String(i===j));b.tabIndex=i===j?0:-1;P[j].hidden=i!==j});if(f)B[i].focus();mem.set(ok,i)};
 L.onclick=e=>{const b=e.target.closest("button");if(b)pick(B.indexOf(b))};
 L.onkeydown=e=>{const i=B.indexOf(document.activeElement),n={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:B.length-1}[e.key];if(n===undefined)return;e.preventDefault();pick((n+B.length)%B.length,true)};
 const s=mem.get(ok);pick(Number.isInteger(s)&&B[s]?s:0)}
/* ---- Planner: choose 10 skills, at least two from each group ---- */
function planner(el,root){const n=+el.dataset.n,min=+el.dataset.min,key="bis-plan-"+(location.hash.slice(1)||"x"),sv=mem.get(key)||{},G=[...el.querySelectorAll(".pg")],name=g=>g.querySelector("h3").firstChild.textContent;let old=null;
 const row=(ul,id,html,on,own)=>{const li=document.createElement("li");li.innerHTML=`<label><input type="checkbox" value="${id}"><span>${html}</span></label>`+(own?'<button type="button" class="rm">Remove</button>':"");li.querySelector("input").checked=on;if(own){li.dataset.own=own;li.querySelector(".rm").setAttribute("aria-label","Remove "+own)}ul.append(li);return li};
 G.forEach((g,i)=>{const ul=g.querySelector("ul");ul.className="pl";g.querySelector("h3").insertAdjacentHTML("beforeend",'<span class="pc"></span>');[...ul.children].forEach(li=>{const s=li.querySelector("span"),l=document.createElement("label"),b=document.createElement("input");b.type="checkbox";b.value=li.dataset.id;b.checked=(sv.p||[]).includes(b.value);l.append(b,s);li.prepend(l)});
  (sv.o||[]).filter(o=>o[0]===i).forEach(o=>row(ul,"own",esc(o[1]),!!o[2],o[1]));
  g.insertAdjacentHTML("beforeend",`<form class="own"><label for="own${i}">Add your own</label><input type="text" id="own${i}" maxlength="90" autocomplete="off"><button type="submit">Add</button></form>`);
  g.querySelector("form").onsubmit=e=>{e.preventDefault();const t=e.target.querySelector("input"),v=t.value.trim();if(!v)return t.focus();row(ul,"own",esc(v),true,v);t.value="";old=null;draw()}});
 el.insertAdjacentHTML("beforeend",`<div class="myp"><h3>My plan</h3><p class="ps" role="status"></p><ol></ol><div class="bt"><button type="button" class="cp">Copy my plan</button><button type="button" class="cx">Clear</button></div><p class="pm" role="status"></p><p class="cap">Your plan stays in this browser, and only you can see it. In your template, choose each of these from the list, and then say what you did and why.</p></div>`);
 const q=s=>el.querySelector(s),box=()=>[...el.querySelectorAll(".pl input")],on=()=>box().filter(b=>b.checked),by=i=>box().find(b=>b.value===i);
 const draw=()=>{const C=on(),need=[];mem.set(key,{p:C.filter(b=>b.value!=="own").map(b=>b.value),o:G.flatMap((g,i)=>[...g.querySelectorAll("[data-own]")].map(l=>[i,l.dataset.own,l.querySelector("input").checked?1:0]))});
  G.forEach(g=>{const c=g.querySelectorAll(".pl input:checked").length;g.querySelector(".pc").textContent=c+" chosen";g.classList.toggle("ok",c>=min);if(c<min)need.push(`${min-c} more from ${name(g)}`)});
  const left=n-C.length,a=need.length?` You still need ${need.join(", ").replace(/, ([^,]*)$/,need.length>2?", and $1":" and $1")}.`:"";
  q(".ps").innerHTML=!C.length?`Nothing yet. Check off ${n} skills, and your list will show up here.`:`<b>${C.length} of ${n}</b> chosen.`+(left>0?a||` ${left} more to go, from any group.`:need.length?a:left<0?" That’s more than you need, so you can drop the weakest ones.":" Your plan is ready.");
  q(".myp ol").innerHTML=C.map(b=>`<li>${b.parentNode.querySelector("span").innerHTML}</li>`).join("");q(".cp").disabled=!C.length;q(".cx").disabled=!C.length&&!old;q(".cx").textContent=old?"Undo":"Clear";
  root.querySelectorAll(".pst button").forEach(b=>{const all=b.closest(".pst").dataset.start.split(" ").every(i=>by(i).checked);b.disabled=all;b.textContent=all?"Added to your plan":"Add these to my plan"})};
 el.addEventListener("change",e=>{if(e.target.matches(".pl input")){old=null;q(".pm").textContent="";draw()}});
 el.addEventListener("click",e=>{const b=e.target.closest(".rm");if(b){const g=b.closest(".pg");b.closest("li").remove();old=null;draw();g.querySelector(".own input").focus()}});
 q(".cx").onclick=()=>{if(old){old.forEach(b=>b.checked=true);old=null}else{old=on();old.forEach(b=>b.checked=false)}q(".pm").textContent="";draw()};
 q(".cp").onclick=async()=>{const nl=String.fromCharCode(10);let i=0;const s=G.map(g=>[name(g),[...g.querySelectorAll(".pl input:checked")].map(b=>b.parentNode.textContent.trim())]).filter(x=>x[1].length).map(([t,L])=>t+nl+L.map(x=>`${++i}. ${x}`).join(nl)).join(nl+nl);try{await navigator.clipboard.writeText(s);q(".pm").textContent="Copied."}catch(e){q(".pm").textContent="Copying isn’t available here. Select the list, and copy it from there."}};
 root.querySelectorAll(".pst").forEach(c=>{c.insertAdjacentHTML("beforeend",'<div class="bt"><button type="button"></button></div>');c.querySelector("button").onclick=()=>{c.dataset.start.split(" ").forEach(i=>by(i).checked=true);old=null;draw()}});draw()}
window.enhanceTries=root=>{root.querySelectorAll(".otabs").forEach(optTabs);root.querySelectorAll(".planner").forEach(p=>planner(p,root));return tries(root)};
const tries=root=>[...root.querySelectorAll(".try[data-x]")].map(el=>{const raw=el.dataset.x,x=JSON.parse(raw);el.removeAttribute("data-x");el.classList.add("live");kinds[el.dataset.t](el,x);return{el,t:el.dataset.t,k:raw}});
}
