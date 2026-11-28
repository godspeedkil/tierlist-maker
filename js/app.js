{
const SCHEMES={
  Classic:['#ff7f7f','#ffbf7f','#ffdf7f','#ffff7f','#bfff7f','#7fff7f','#7fffff','#7fbfff','#bf7fff'],
  Pastel:['#f4a6b7','#f7c59f','#f5e6a3','#c8e6a0','#a8dcd1','#a7c7e7','#c3b1e1'],
  Heat:['#d7263d','#f46036','#f29e4c','#f1c453','#efea5a','#b9e769','#83e377'],
  Ocean:['#03045e','#023e8a','#0077b6','#0096c7','#00b4d8','#48cae4','#90e0ef'],
  Neon:['#ff00a8','#ff5e00','#ffe600','#39ff14','#00f0ff','#7a5cff','#d400ff'],
  Mono:['#f5f5f5','#d4d4d4','#a3a3a3','#737373','#525252','#3a3a3a','#262626']
};
const KEY='tierlist-maker-v1';
const uid=()=>Math.random().toString(36).slice(2,10);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);

function fresh(){
  const c=SCHEMES.Classic;
  return {title:'My Tier List',scheme:'Classic',size:'m',
    tiers:['S','A','B','C','D','F'].map((l,i)=>({id:uid(),label:l,color:c[i],items:[]})),
    pool:[],items:{}};
}
let S;
try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!S.tiers)S=fresh();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};

function textOn(hex){
  const n=parseInt(hex.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255;
  return (0.299*r+0.587*g+0.114*b)>150?'#111':'#fff';
}

/* ---------- rendering ---------- */
function cardHTML(id){
  const it=S.items[id];if(!it)return '';
  const img=it.cands&&it.cands[it.ci];
  const name=img&&img.label&&img.label!=='Uploaded'?img.label:it.title;
  const tip=name+(img&&img.desc?' — '+img.desc:'');
  return `<div class="card${it.status==='loading'?' loading':''}" data-id="${esc(id)}" tabindex="0" title="${esc(tip)}">
    ${img?`<img src="${esc(img.src)}" alt="${esc(name)}" loading="lazy" referrerpolicy="no-referrer">`:`<div class="ph">${esc(it.title)}${it.status==='none'?'<br><small>(no poster found)</small>':''}</div>`}
    <div class="name">${esc(name)}</div>
    ${it.flag&&it.status!=='loading'?'<button class="flag" data-act="pick" title="Several possible matches. Click to choose." aria-label="Choose match">?</button>':''}
    <div class="tools">
      <button data-act="pick" title="Choose a different match" aria-label="Choose match">⇄</button>
      <button data-act="upload" title="Upload your own image" aria-label="Upload image">⤒</button>
      <button data-act="del" title="Remove" aria-label="Remove">✕</button>
    </div></div>`;
}
let sortables=[];
function render(){
  sortables.forEach(s=>s.destroy());sortables=[];
  $('title').value=S.title;$('size').value=S.size||'m';applySize();
  $('board').innerHTML=S.tiers.map(t=>`
    <div class="tier" data-id="${esc(t.id)}">
      <div class="label" style="background:${esc(t.color)};color:${textOn(t.color)}"><span contenteditable="plaintext-only" spellcheck="false" data-label>${esc(t.label)}</span></div>
      <div class="items" data-tier="${esc(t.id)}">${t.items.map(cardHTML).join('')}</div>
      <div class="ctrl">
        <button class="handle" title="Drag to reorder tier" aria-label="Drag tier">⠿</button>
        <input type="color" value="${esc(t.color)}" data-color aria-label="Tier color">
        <button data-act="addbelow" title="Insert tier below" aria-label="Insert tier below">＋</button>
        <button data-act="deltier" title="Delete tier (posters go back to Unranked)" aria-label="Delete tier">🗑</button>
      </div>
    </div>`).join('');
  $('pool').innerHTML=S.pool.map(cardHTML).join('');
  const opts={group:'cards',animation:150,ghostClass:'ghost',chosenClass:'chosen',filter:'button',preventOnFilter:false,onEnd:syncFromDOM};
  document.querySelectorAll('.items').forEach(el=>sortables.push(Sortable.create(el,opts)));
  sortables.push(Sortable.create($('board'),{handle:'.handle',animation:150,ghostClass:'ghost',onEnd:syncFromDOM}));
  save();
}
function syncFromDOM(){
  const byId=Object.fromEntries(S.tiers.map(t=>[t.id,t]));
  S.tiers=[...$('board').children].map(el=>{const t=byId[el.dataset.id];t.items=[...el.querySelectorAll('.card')].map(c=>c.dataset.id);return t;});
  S.pool=[...$('pool').querySelectorAll('.card')].map(c=>c.dataset.id);
  save();
}
function rerenderCard(id){
  const el=document.querySelector(`.card[data-id="${CSS.escape(id)}"]`);
  if(!el)return;
  const tmp=document.createElement('div');tmp.innerHTML=cardHTML(id);
  el.replaceWith(tmp.firstElementChild);save();
}
function applySize(){
  const z={s:[60,90],m:[78,116],l:[104,154]}[S.size||'m'];
  document.documentElement.style.setProperty('--card-w',z[0]+'px');
  document.documentElement.style.setProperty('--card-h',z[1]+'px');
}

/* ---------- poster lookup ---------- */
const HINT={movie:'film',series:'television series',game:'video game'};
// strip accents, bracketed qualifiers, leading "the", punctuation
const norm=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()
  .replace(/\(.*?\)/g,' ').replace(/&/g,' and ').replace(/^\s*the\s+/,'').replace(/[^a-z0-9]+/g,' ').trim();
function kindOf(t){
  if(/\(season\b|\bseason \d|^season of|\bepisode\b|soundtrack|franchise/i.test(t))return null;
  if(/video game|\bgame\b|\bvideogame/i.test(t))return 'game';
  if(/television film|tv film|tv movie/i.test(t))return 'movie';
  if(/television|tv series|\btv\b|web series|miniseries|mini-series|anime series|sitcom|soap opera|streaming series|animated series|drama series|comedy series|reality (show|series)/i.test(t))return 'series';
  if(/\bfilm\b|\bmovie\b|\bfeature\b/i.test(t))return 'movie';
  return null;
}
const KLABEL={movie:'Movie',series:'TV series',game:'Game'};
// split "Dune (2021)", "The Office (UK)", "Shogun [series]" into parts
function parseTitle(raw){
  const year=(raw.match(/\b(18|19|20)\d{2}\b/)||[])[0]||null;
  const quals=[...raw.matchAll(/\(([^)]*)\)/g)].map(m=>m[1].replace(/\b(18|19|20)\d{2}\b/,'').trim()).filter(Boolean);
  const base=raw.replace(/\(.*?\)/g,' ').replace(/\b(18|19|20)\d{2}\b\s*$/,'').replace(/\s+/g,' ').trim()||raw;
  return {base,year,quals};
}
async function wikiQuery(q,qi){
  const p=new URLSearchParams({action:'query',format:'json',origin:'*',generator:'search',gsrsearch:q,gsrlimit:'10',
    prop:'pageimages|description',piprop:'thumbnail',pithumbsize:'500',pilicense:'any',redirects:'1'});
  const j=await (await fetch('https://en.wikipedia.org/w/api.php?'+p)).json();
  return Object.values((j.query&&j.query.pages)||{}).map(x=>({key:'w'+x.pageid,src:x.thumbnail&&x.thumbnail.source,label:x.title,
    desc:x.description||'',kind:kindOf((x.description||'')+' '+x.title),rank:x.index+qi*3,source:'Wikipedia'}));
}
async function itunes(base,kind){
  if(kind==='game')return [];
  const sets=kind==='series'?[['tvShow','tvSeason']]:kind==='movie'?[['movie','movie']]:[['movie','movie'],['tvShow','tvSeason']];
  const out=[];
  await Promise.all(sets.map(async([media,entity])=>{
    try{
      const j=await (await fetch('https://itunes.apple.com/search?'+new URLSearchParams({term:base,media,entity,limit:'4'}))).json();
      (j.results||[]).forEach((x,i)=>{if(!x.artworkUrl100)return;const k=media==='movie'?'movie':'series';
        const y=(x.releaseDate||'').slice(0,4);
        out.push({key:'i'+(x.trackId||x.collectionId),src:x.artworkUrl100.replace(/\d+x\d+bb/,'600x600bb'),
          label:(x.trackName||x.collectionName||'').replace(/,\s*Season\s*\d+.*$/i,''),desc:[KLABEL[k],y].filter(Boolean).join(' · '),
          kind:k,rank:20+i,source:'iTunes'});});
    }catch(e){}
  }));
  return out;
}
// returns {cands, flag}: flag=true when more than one plausible version exists (remakes, US/UK, film vs series) or no exact title match
async function search(raw,kind){
  const {base,year,quals}=parseTitle(raw);
  const extra=[year,...quals].filter(Boolean).join(' ');
  let qs=kind==='auto'?[base,`${base} film`,`${base} television series`]:[`${base} ${HINT[kind]}`,base];
  if(extra)qs.unshift(`${base} ${extra}${kind==='auto'?'':' '+HINT[kind]}`);
  if(kind==='auto')qs.push(`${base} video game`);
  const lists=await Promise.all([...qs.map((q,i)=>wikiQuery(q,i).catch(()=>[])),itunes(base,kind)]);
  const map=new Map();
  lists.flat().forEach(c=>{const o=map.get(c.key);if(!o||c.rank<o.rank)map.set(c.key,c);});
  const nb=norm(base);
  const hay=c=>(c.label+' '+c.desc).toLowerCase();
  const qualHit=c=>quals.length&&quals.some(q=>{const ql=q.toLowerCase();return hay(c).includes(ql)
    ||(/^(uk|british)$/.test(ql)&&/british|uk\b/.test(hay(c)))||(/^(us|usa|american)$/.test(ql)&&/american|u\.s\./.test(hay(c)));});
  const yearHit=c=>year&&hay(c).includes(year);
  const exact=c=>norm(c.label)===nb;
  const ok=c=>c.kind&&(kind==='auto'||c.kind===kind);
  const score=c=>{let s=-c.rank;
    s+=ok(c)?30:c.kind?-15:-40;
    if(exact(c))s+=25;else if(norm(c.label).startsWith(nb))s+=8;
    if(yearHit(c))s+=40; if(qualHit(c))s+=35;
    if(/\.svg/i.test(c.src))s-=25;
    if(/franchise|soundtrack|novel|book|album|song|character|episode/i.test(c.desc))s-=30;
    return s;};
  const cands=[...map.values()].filter(c=>c.src).sort((a,b)=>score(b)-score(a));
  // ambiguity: distinct Wikipedia media pages that share the exact title
  let pool=cands.filter(c=>c.source==='Wikipedia'&&ok(c)&&exact(c));
  if(year)pool=pool.filter(yearHit).length?pool.filter(yearHit):pool;
  if(quals.length)pool=pool.filter(qualHit).length?pool.filter(qualHit):pool;
  const flag=cands.length>0&&(pool.length!==1||!exact(cands[0]));
  return {cands,flag};
}
async function lookup(id){
  const it=S.items[id];
  it.status='loading';rerenderCard(id);
  let r={cands:[],flag:false};
  try{r=await search(it.title,it.kind)}catch(e){}
  it.cands=it.custom?[it.custom,...r.cands]:r.cands;it.ci=0;it.flag=!it.custom&&r.flag;
  it.status=it.cands.length?'ok':'none';
  rerenderCard(id);updateReview();
}
async function runQueue(ids){
  let done=0;const total=ids.length;
  const st=$('status');st.textContent=`Fetching 0 / ${total}…`;
  const worker=async()=>{while(ids.length){const id=ids.shift();await lookup(id);done++;st.textContent=`Fetching ${done} / ${total}…`;}};
  await Promise.all([worker(),worker(),worker()]);
  const miss=Object.values(S.items).filter(i=>i.status==='none').length;
  st.textContent=`Done. ${total} added${miss?`, ${miss} without a poster (use ⤒ to upload one)`:''}.`;
  updateReview();
}
function updateReview(){
  const n=Object.values(S.items).filter(i=>i.flag&&i.status==='ok').length;
  const b=$('review');b.style.display=n?'block':'none';b.textContent=`Review ${n} uncertain match${n>1?'es':''}`;
}

/* ---------- match picker ---------- */
let uploadFor=null;
let pick={id:null,queue:[],list:[]};
function openPicker(id,queue=[]){
  const it=S.items[id];if(!it)return;
  pick={id,queue,list:it.cands.slice()};
  $('ptitle').textContent=`Which “${it.title}”?`;
  $('pq').value=it.title;$('pkind').value=it.kind||'auto';
  $('pinfo').textContent=(queue.length?`${queue.length} more to review after this. `:'')+'Not here? Search with a year, country or alternate title.';
  drawPicker();
  if(!$('picker').open)$('picker').showModal();
}
function drawPicker(){
  const it=S.items[pick.id];const cur=it.cands[it.ci];
  $('pgrid').innerHTML=pick.list.length?pick.list.map((c,i)=>`<button type="button" class="cand${cur&&cur.src===c.src?' cur':''}" data-i="${i}">
      <img src="${esc(c.src)}" alt="" loading="lazy" referrerpolicy="no-referrer">
      <b>${esc(c.label)}</b>${c.desc?`<small>${esc(c.desc)}</small>`:''}
      <span class="k">${esc(c.kind?KLABEL[c.kind]:'Other')} · ${esc(c.source||'')}</span></button>`).join('')
    :'<p class="hint">No results with images. Try another spelling or upload your own image.</p>';
}
function nextInQueue(){
  const q=pick.queue.filter(id=>S.items[id]&&S.items[id].flag);
  if(q.length)openPicker(q[0],q.slice(1));else $('picker').close();
}
$('pgrid').onclick=e=>{
  const b=e.target.closest('.cand');if(!b)return;
  const it=S.items[pick.id],c=pick.list[+b.dataset.i];
  it.cands=[c,...pick.list.filter(x=>x!==c)];it.ci=0;it.flag=false;it.status='ok';
  if(c.kind)it.kind=c.kind;
  rerenderCard(pick.id);updateReview();nextInQueue();
};
$('pform').onsubmit=async e=>{
  e.preventDefault();
  const q=$('pq').value.trim();if(!q)return;
  $('pgrid').innerHTML='<p class="hint">Searching…</p>';
  try{pick.list=(await search(q,$('pkind').value)).cands;}catch(err){pick.list=[];}
  drawPicker();
};
$('pskip').onclick=()=>{const it=S.items[pick.id];if(it){it.flag=false;rerenderCard(pick.id);updateReview();}nextInQueue();};
$('pclose').onclick=()=>$('picker').close();
$('pupload').onclick=()=>{uploadFor=pick.id;$('picker').close();$('upload').click();};
$('review').onclick=()=>{const ids=Object.keys(S.items).filter(id=>S.items[id].flag&&S.items[id].status==='ok');if(ids.length)openPicker(ids[0],ids.slice(1));};

/* ---------- events ---------- */
$('fetch').onclick=()=>{
  const kindSel=$('kind').value;
  const lines=$('list').value.split('\n').map(s=>s.trim()).filter(Boolean);
  if(!lines.length){$('status').textContent='Type at least one title first.';return;}
  const ids=lines.map(line=>{
    let kind=kindSel;
    const m=line.match(/\[(movie|film|series|tv|show|game)\]/i);
    if(m){const k=m[1].toLowerCase();kind=k==='film'?'movie':k==='tv'||k==='show'?'series':k;line=line.replace(m[0],'').trim();}
    const id=uid();S.items[id]={title:line,kind,cands:[],ci:0,status:'loading'};S.pool.push(id);return id;
  });
  $('list').value='';render();runQueue(ids);
};
$('list').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))$('fetch').click();});

document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]');if(!b)return;
  const act=b.dataset.act;
  const card=b.closest('.card'),tier=b.closest('.tier');
  if(card){
    const id=card.dataset.id,it=S.items[id];
    if(act==='pick'){if(it.status==='loading')return;openPicker(id);}
    if(act==='upload'){uploadFor=id;$('upload').click();}
    if(act==='del'){delete S.items[id];S.pool=S.pool.filter(x=>x!==id);S.tiers.forEach(t=>t.items=t.items.filter(x=>x!==id));card.remove();save();}
    return;
  }
  if(tier){
    const i=S.tiers.findIndex(t=>t.id===tier.dataset.id);
    if(act==='deltier'){S.pool.push(...S.tiers[i].items);S.tiers.splice(i,1);render();}
    if(act==='addbelow'){S.tiers.splice(i+1,0,newTier(i+1));render();}
  }
});
$('upload').onchange=e=>{
  const f=e.target.files[0];e.target.value='';if(!f||!uploadFor)return;
  const id=uploadFor;const rd=new FileReader();
  rd.onload=()=>{const it=S.items[id];if(!it)return;it.custom={src:rd.result,label:'Uploaded'};
    it.cands=[it.custom,...it.cands.filter(c=>c.label!=='Uploaded')];it.ci=0;it.flag=false;it.status='ok';rerenderCard(id);updateReview();};
  rd.readAsDataURL(f);
};
function newTier(i){const c=SCHEMES[S.scheme]||SCHEMES.Classic;return {id:uid(),label:'New',color:c[i%c.length],items:[]};}
$('add').onclick=()=>{S.tiers.push(newTier(S.tiers.length));render();
  const spans=document.querySelectorAll('[data-label]');const s=spans[spans.length-1];s.focus();document.execCommand('selectAll');};

$('board').addEventListener('input',e=>{
  const tier=e.target.closest('.tier');if(!tier)return;
  const t=S.tiers.find(x=>x.id===tier.dataset.id);
  if(e.target.matches('[data-label]')){t.label=e.target.textContent;save();}
  if(e.target.matches('[data-color]')){t.color=e.target.value;const l=tier.querySelector('.label');l.style.background=t.color;l.style.color=textOn(t.color);save();}
});
$('board').addEventListener('keydown',e=>{if(e.target.matches('[data-label]')&&e.key==='Enter'){e.preventDefault();e.target.blur();}});

$('schemes').innerHTML=Object.entries(SCHEMES).map(([n,c])=>`<button data-scheme="${n}"><i>${c.slice(0,7).map(x=>`<b style="background:${x}"></b>`).join('')}</i>${n}</button>`).join('');
$('schemes').onclick=e=>{const b=e.target.closest('[data-scheme]');if(!b)return;S.scheme=b.dataset.scheme;const c=SCHEMES[S.scheme];
  S.tiers.forEach((t,i)=>t.color=c[Math.round(i*(c.length-1)/Math.max(1,S.tiers.length-1))]);render();};

$('title').oninput=e=>{S.title=e.target.value;save();};
$('size').onchange=e=>{S.size=e.target.value;applySize();save();};
$('reset').onclick=()=>{if($('reset').dataset.armed){S=fresh();render();$('reset').textContent='Reset';delete $('reset').dataset.armed;}
  else{$('reset').dataset.armed=1;$('reset').textContent='Click again to clear everything';setTimeout(()=>{delete $('reset').dataset.armed;$('reset').textContent='Reset';},3000);}};
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));
  a.download=(S.title||'tierlist').replace(/[^\w-]+/g,'_')+'.json';a.click();};
$('import').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;f.text().then(t=>{try{const d=JSON.parse(t);if(d.tiers&&d.items){S=d;render();}}catch(err){$('status').textContent='That file is not a tier list export.';}});};

/* ---------- export image ---------- */
// Images load with CORS so the canvas stays exportable; a host that refuses CORS gets a text tile instead.
function loadImg(src,retry=true){
  return new Promise(res=>{
    if(!src)return res(null);
    const im=new Image();
    if(!src.startsWith('data:'))im.crossOrigin='anonymous';
    im.referrerPolicy='no-referrer';
    im.onload=()=>res(im);
    // retry once with a cache-busting param, in case the browser cached a non-CORS copy of the poster
    im.onerror=()=>retry&&!src.startsWith('data:')?loadImg(src+(src.includes('?')?'&':'?')+'cors=1',false).then(res):res(null);
    im.src=src;
  });
}
function wrapLines(ctx,text,maxW,maxLines){
  const words=String(text).split(/\s+/).filter(Boolean),lines=[];let cur='';
  for(const w of words){const t=cur?cur+' '+w:w;if(ctx.measureText(t).width<=maxW||!cur)cur=t;else{lines.push(cur);cur=w;}}
  if(cur)lines.push(cur);
  if(lines.length>maxLines){lines.length=maxLines;lines[maxLines-1]=lines[maxLines-1].replace(/.?$/,'…');}
  return lines;
}
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
async function drawExport(opt){
  const W=1200,M=24,LBL=150,CW=96,CH=142,GAP=6,PAD=6,SC=2;
  const rows=S.tiers.map(t=>({label:t.label,color:t.color,items:t.items}));
  if(opt.pool&&S.pool.length)rows.push({label:'Unranked',color:'#3a3d48',items:S.pool});
  const per=Math.max(1,Math.floor((W-2*M-LBL-2*PAD+GAP)/(CW+GAP)));
  const hs=rows.map(r=>Math.max(1,Math.ceil(r.items.length/per))*(CH+GAP)-GAP+2*PAD);
  const showTitle=opt.title&&S.title.trim();
  const titleH=showTitle?70:0;
  const SEP=2; // dark line between tiers, as on the board
  const H=M*2+titleH+hs.reduce((a,b)=>a+b,0)+(rows.length-1)*SEP;
  const ids=[...new Set(rows.flatMap(r=>r.items))];
  try{await Promise.all([document.fonts.load('40px "Archivo Black"'),document.fonts.load('600 13px Inter')]);}catch(e){}
  const imgs=Object.fromEntries(await Promise.all(ids.map(async id=>{const it=S.items[id];const c=it&&it.cands[it.ci];return [id,await loadImg(c&&c.src)];})));
  const cv=document.createElement('canvas');cv.width=W*SC;cv.height=H*SC;
  const ctx=cv.getContext('2d');ctx.scale(SC,SC);
  ctx.fillStyle='#14151a';ctx.fillRect(0,0,W,H);
  let y=M;
  if(showTitle){ctx.fillStyle='#eceef3';ctx.font='40px "Archivo Black", Impact, sans-serif';ctx.textBaseline='middle';
    ctx.fillText(wrapLines(ctx,S.title.trim(),W-2*M,1)[0],M,y+24);y+=titleH;}
  let missing=0;
  // board frame: rounded corners clip every tier, like #board's border-radius + overflow:hidden
  const boardH=hs.reduce((a,b)=>a+b,0)+(rows.length-1)*SEP;
  ctx.save();roundRect(ctx,M,y,W-2*M,boardH,10);ctx.fillStyle='#0f1014';ctx.fill();ctx.clip();
  rows.forEach((r,ri)=>{
    const h=hs[ri],x0=M;
    ctx.fillStyle=r.color;ctx.fillRect(x0,y,LBL,h);
    ctx.fillStyle='#1d1f26';ctx.fillRect(x0+LBL,y,W-2*M-LBL,h);
    // tier label: shrink to fit, up to 3 lines
    ctx.fillStyle=textOn(r.color);ctx.textAlign='center';ctx.textBaseline='middle';
    let fs=28,lines;
    // shrink until the whole label fits (max 6 lines), only truncate at the smallest size
    for(;;){ctx.font=`${fs}px "Archivo Black", Impact, sans-serif`;lines=wrapLines(ctx,r.label||' ',LBL-16,99);
      const fits=lines.length<=6&&!lines.some(l=>ctx.measureText(l).width>LBL-16)&&lines.length*(fs+2)*1.15<=h-12;
      if(fits||fs<=12){if(!fits)lines=wrapLines(ctx,r.label||' ',LBL-16,Math.max(1,Math.min(6,Math.floor((h-12)/((fs+2)*1.15)))));break;}
      fs-=2;}
    const lh=(fs+2)*1.15;// fs is the size actually used
    lines.forEach((l,i)=>ctx.fillText(l,x0+LBL/2,y+h/2+(i-(lines.length-1)/2)*lh));
    // posters
    r.items.forEach((id,i)=>{
      const cx=x0+LBL+PAD+(i%per)*(CW+GAP),cy=y+PAD+Math.floor(i/per)*(CH+GAP);
      const im=imgs[id],it=S.items[id];
      ctx.save();ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=4;ctx.shadowOffsetY=1;
      roundRect(ctx,cx,cy,CW,CH,5);ctx.fillStyle='#262932';ctx.fill();ctx.restore();
      ctx.save();roundRect(ctx,cx,cy,CW,CH,5);ctx.clip();
      if(im){const s=Math.max(CW/im.width,CH/im.height),sw=CW/s,sh=CH/s;
        ctx.drawImage(im,(im.width-sw)/2,(im.height-sh)/2,sw,sh,cx,cy,CW,CH);}
      else{missing++;ctx.fillStyle='#2b2e38';ctx.fillRect(cx,cy,CW,CH);ctx.fillStyle='#c4c8d2';ctx.font='600 13px Inter, sans-serif';
        const c=it&&it.cands[it.ci];const tl=wrapLines(ctx,(c&&c.label!=='Uploaded'&&c.label)||(it&&it.title)||'',CW-12,6);
        tl.forEach((l,j)=>ctx.fillText(l,cx+CW/2,cy+CH/2+(j-(tl.length-1)/2)*16));}
      ctx.restore();
    });
    ctx.textAlign='start';
    y+=h+SEP;
  });
  ctx.restore();
  // hairline border around the board, matching the page
  roundRect(ctx,M+.5,M+titleH+.5,W-2*M-1,boardH-1,10);ctx.strokeStyle='#343846';ctx.lineWidth=1;ctx.stroke();
  return {cv,missing};
}
let lastExport=null;
async function refreshExport(){
  $('eprev').innerHTML='<p class="hint">Drawing…</p>';$('enote').textContent='';
  const r=await drawExport({title:$('etitle').checked,pool:$('epool').checked});
  lastExport=r.cv;$('eprev').replaceChildren(r.cv);fitPreview();
  if(r.missing)$('enote').textContent=`${r.missing} poster${r.missing>1?'s':''} couldn't be loaded for export and show as a title card instead.`;
}
// size the preview explicitly so no browser can stretch it: scale to fit the box, keep the aspect ratio
function fitPreview(){
  const cv=lastExport;if(!cv||!cv.isConnected)return;
  const box=$('eprev'),cs=getComputedStyle(box);
  const maxW=box.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
  const maxH=Math.max(200,window.innerHeight*0.55);
  const k=Math.min(maxW/cv.width,maxH/cv.height,0.5); // canvas is drawn at 2x, so 0.5 = actual size
  cv.style.width=Math.floor(cv.width*k)+'px';cv.style.height=Math.floor(cv.height*k)+'px';
}
window.addEventListener('resize',fitPreview);
const exportName=()=>((S.title||'').trim()||'tierlist').replace(/[^\w-]+/g,'_')+'.png';
$('share').onclick=()=>{$('exporter').showModal();refreshExport();};
$('eclose').onclick=()=>$('exporter').close();
$('etitle').onchange=$('epool').onchange=refreshExport;
$('ecopy').onclick=async()=>{
  if(!lastExport)return;
  try{
    if(!window.ClipboardItem||!navigator.clipboard||!navigator.clipboard.write)throw new Error('unsupported');
    // pass the blob as a promise so Safari keeps the click's permission
    await navigator.clipboard.write([new ClipboardItem({'image/png':new Promise((ok,no)=>lastExport.toBlob(b=>b?ok(b):no(new Error('blob')),'image/png'))})]);
    $('enote').textContent='Copied. Paste it into Discord, a chat or a doc.';
  }catch(e){$('enote').textContent='This browser blocked copying images. Use Download PNG instead (copying needs the https site, not a file opened from disk).';}
};
$('edl').onclick=()=>{
  if(!lastExport)return;
  try{lastExport.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=exportName();a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);},'image/png');}
  catch(e){$('enote').textContent='Export failed: an image blocked it.';}
};

render();updateReview();
// resume any lookups interrupted by a page reload
const pending=Object.keys(S.items).filter(id=>S.items[id].status==='loading');
if(pending.length)runQueue(pending);
}
