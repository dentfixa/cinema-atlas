/* ---------- filters ---------- */
const SC=FX.SCENES;const BASE={};// scene -> {small:ImageData, full:ImageData, meta, src}
function loadImg(src){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=src;});}
function imgData(im,w){const h=Math.round(w*im.naturalHeight/im.naturalWidth);const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,w,h);return x.getImageData(0,0,w,h);}
async function getBase(key){if(BASE[key])return BASE[key];const s=SC[key];const [a,b]=await Promise.all([loadImg(`assets/thumb-${s.file.replace('scene-','')}.jpg`),loadImg(`assets/${s.file}.jpg`)]);
  BASE[key]={small:imgData(a,640),fullImg:b,meta:s,src:`assets/${s.file}.jpg`};return BASE[key];}
function fullData(B){if(!B.full)B.full=imgData(B.fullImg,Math.min(1280,B.fullImg.naturalWidth));return B.full;}
const fCache=new Map();let fQueue=[],fBusy=false,gridStr=1;
function pump(){if(fBusy)return;fQueue=fQueue.filter(j=>j.card.isConnected);if(!fQueue.length)return;fQueue.sort((a,b)=>(b.vis?1:0)-(a.vis?1:0));const j=fQueue.shift();fBusy=true;
  setTimeout(()=>{try{const key=`${j.scene}|${j.f.id}|${gridStr}`;let out=fCache.get(key);if(!out){out=FX.run(j.f,j.B.small,gridStr,j.B.meta);fCache.set(key,out);}if(j.card.dataset.key===key){const cv=j.card.querySelector('canvas');cv.width=out.width;cv.height=out.height;cv.getContext('2d').putImageData(out,0,0);const sp=j.card.querySelector('.spin');if(sp)sp.remove();}}catch(e){console.warn(e);}fBusy=false;pump();},16);}
const fIO=('IntersectionObserver' in window)?new IntersectionObserver(es=>es.forEach(en=>{const j=fQueue.find(q=>q.card===en.target);if(j)j.vis=en.isIntersecting;if(en.isIntersecting)pump();}),{rootMargin:'300px'}):null;
function renderScenes(){const el=$('#scenes');el.innerHTML=Object.entries(SC).map(([k,s])=>`<div class="scene ${S.scene===k?'on':''}" data-s="${k}"><img src="assets/thumb-${s.file.replace('scene-','')}.jpg" alt="${esc(s.ko)}"><span>${esc(s.ko)}</span></div>`).join('')+
  `<label class="scene up ${S.scene==='user'?'on':''}" title="내 사진으로 테스트">${S.scene==='user'?'<span style="position:static;text-shadow:none">✓ 내 사진 사용 중<br><small style="color:var(--tx3)">다른 사진으로 바꾸기</small></span>':'＋ 내 사진 올리기<br><small style="color:var(--tx3)">브라우저에서만 처리</small>'}<input type="file" accept="image/*" hidden id="upl"></label>`;
  el.querySelectorAll('.scene[data-s]').forEach(d=>d.onclick=()=>{S.scene=d.dataset.s;renderFilters();});
  el.querySelector('#upl').onchange=async e=>{const f=e.target.files[0];if(!f)return;const url=URL.createObjectURL(f);try{const im=await loadImg(url);SC.user={ko:'내 사진',file:'',focus:[0.5,0.5,0.25,0.3],horizon:0.45,split:0.5};BASE.user={small:imgData(im,640),fullImg:im,meta:SC.user,src:url};[...fCache.keys()].forEach(k=>{if(k.startsWith('user|'))fCache.delete(k);});S.scene='user';renderFilters();toast('내 사진을 불러왔습니다');}catch(err){toast('이미지를 읽을 수 없습니다');}};}
function chipsF(){const c={'':FX.FILTERS.length};FX.FILTERS.forEach(f=>c[f.cat]=(c[f.cat]||0)+1);$('#fChips').innerHTML=[['','전체']].concat(Object.entries(FX.CATS)).map(([k,l])=>`<button class="chip ${S.fcat===k?'on':''}" data-c="${k}">${l} <span class="c">${c[k]}</span></button>`).join('');}
$('#fChips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;S.fcat=b.dataset.c;renderFilters();});
$('#gridStr').addEventListener('input',e=>{$('#gridStrV').textContent=e.target.value+'%';});
$('#gridStr').addEventListener('change',e=>{gridStr=+e.target.value/100;renderFilters();});
async function renderFilters(){renderScenes();chipsF();const B=await getBase(S.scene);const list=FX.FILTERS.filter(f=>(!S.fcat||f.cat===S.fcat)&&matches(f.hay,S.q));
  $('#fCount').textContent=`정상 사진 + 필터 ${list.length}종 · ${SC[S.scene].ko}`;const g=$('#fGrid');g.textContent='';fQueue=[];
  const oc=document.createElement('div');oc.className='fcard orig';oc.innerHTML=`<div class="ph"><canvas></canvas><span class="lab">정상 사진 · ORIGINAL</span></div><div class="fb"><h3>정상 사진 (필터 없음)</h3><div class="en">No filter · Reference</div><div class="cat">비교 기준 원본</div></div>`;
  const ocv=oc.querySelector('canvas');ocv.width=B.small.width;ocv.height=B.small.height;ocv.getContext('2d').putImageData(B.small,0,0);g.appendChild(oc);
  list.forEach((f,i)=>{const c=document.createElement('div');c.className='fcard';const key=`${S.scene}|${f.id}|${gridStr}`;c.dataset.key=key;
    c.innerHTML=`<div class="ph"><canvas width="640" height="360"></canvas><span class="lab">필터 ${i+1}</span><div class="spin">렌더링…</div></div><div class="fb"><h3>${esc(f.ko)}</h3><div class="en">${esc(f.en)}</div><div class="cat">${esc(FX.CATS[f.cat])}${f.ref?' <span class="tag add2">NEW</span>':''}</div></div>`;
    c.onclick=()=>openFilter(f,i+1);g.appendChild(c);const job={card:c,f,B,scene:S.scene,vis:false};fQueue.push(job);if(fIO)fIO.observe(c);else job.vis=true;});
  if(!list.length)g.insertAdjacentHTML('beforeend','<div class="empty">해당 검색어의 필터가 없습니다.</div>');pump();}
/* filter modal */
let fm=null;
async function openFilter(f,idx){const B=await getBase(S.scene);const box=$('#mFbox');const full=fullData(B);
  box.innerHTML=`<div class="left"><div class="row" style="justify-content:space-between;margin-bottom:10px"><div class="seg" id="cmpSeg"><button class="on" data-m="slider">슬라이더 비교</button><button data-m="side">나란히 비교</button></div><span id="fStatus" style="font-family:var(--mono);font-size:12px;color:var(--tx3)"></span></div>
    <div class="cmp" id="cmp"><canvas class="before"></canvas><canvas class="after"></canvas><span class="l1">정상 사진</span><span class="l2">필터 ${idx} · ${esc(f.en)}</span><div class="bar"><i>⇆</i></div></div>
    <div class="side" id="side"><div><canvas class="sb"></canvas><div class="cap">정상 사진 · ORIGINAL</div></div><div><canvas class="sa"></canvas><div class="cap">필터 ${idx} · ${esc(f.ko)}</div></div></div>
    <div style="margin-top:14px"><div class="row" style="justify-content:space-between"><b style="font-size:13px">필터 강도</b><b id="strV" style="font-family:var(--mono);color:var(--amber)">100%</b></div><input type="range" id="str" min="0" max="150" value="100"></div>
    <div class="navbtns"><button class="btn sm" id="prevF">← 이전 필터</button><button class="btn sm" id="nextF">다음 필터 →</button></div></div>
   <div class="right"><button class="mclose" data-close>✕</button>
    <div class="meta"><span class="num">FILTER ${String(idx).padStart(2,'0')}</span><span class="tag">${esc(FX.CATS[f.cat])}</span></div>
    <div><h2>${esc(f.ko)}</h2><div style="font-family:var(--mono);color:var(--tx3);font-size:13px;margin-top:4px">${esc(f.en)}</div></div>
    <div class="blk"><h4>OPTICS · 광학 원리</h4><p>${esc(f.how)}</p></div>
    <div class="blk"><h4>USE · 대표 사용처 / 영화 예시</h4><p>${esc(f.use)}</p></div>
    <div class="blk"><h4>AI PROMPT KEYWORDS</h4><textarea class="prompt" id="fkw" spellcheck="false">${esc(f.kw)}</textarea><div class="row" style="margin-top:8px"><button class="btn pri" id="fCopy">📋 복사</button><button class="btn" id="fAdd">＋ Combo에 담기</button></div></div>
    ${refBlock(f.ref)}
    <div class="blk"><h4>TAGS</h4><p>${f.tags.split(',').map(s=>'#'+esc(s)).join(' ')}</p></div></div>`;
  const before=box.querySelector('.before'),after=box.querySelector('.after'),sb=box.querySelector('.sb'),sa=box.querySelector('.sa');[before,after,sb,sa].forEach(c=>{c.width=full.width;c.height=full.height;});
  before.getContext('2d').putImageData(full,0,0);sb.getContext('2d').putImageData(full,0,0);
  const cmp=box.querySelector('#cmp');cmp.style.aspectRatio=`${full.width}/${full.height}`;const bar=cmp.querySelector('.bar');
  const setPos=x=>{const r=cmp.getBoundingClientRect();const p=Math.min(1,Math.max(0,(x-r.left)/r.width));after.style.clipPath=`inset(0 0 0 ${p*100}%)`;bar.style.left=(p*100)+'%';};
  let drag=false;cmp.addEventListener('pointerdown',e=>{drag=true;cmp.setPointerCapture(e.pointerId);setPos(e.clientX);});cmp.addEventListener('pointermove',e=>{if(drag)setPos(e.clientX);});cmp.addEventListener('pointerup',()=>drag=false);
  let rt;const draw=s=>{$('#fStatus').textContent='렌더링…';clearTimeout(rt);rt=setTimeout(()=>{const t0=performance.now();const out=FX.run(f,full,s,B.meta);after.getContext('2d').putImageData(out,0,0);sa.getContext('2d').putImageData(out,0,0);$('#fStatus').textContent=`${out.width}×${out.height} · ${Math.round(performance.now()-t0)}ms`;},30);};
  draw(1);box.querySelector('#str').oninput=e=>{$('#strV').textContent=e.target.value+'%';clearTimeout(fm);fm=setTimeout(()=>draw(+e.target.value/100),180);};
  box.querySelector('#cmpSeg').onclick=e=>{const b=e.target.closest('button');if(!b)return;box.querySelectorAll('#cmpSeg button').forEach(x=>x.classList.toggle('on',x===b));const side=b.dataset.m==='side';cmp.style.display=side?'none':'';box.querySelector('#side').style.display=side?'grid':'none';};
  box.querySelector('#fCopy').onclick=()=>copy(box.querySelector('#fkw').value);box.querySelector('#fAdd').onclick=()=>{S.combo.filter=f.id;saveCombo();toast(`＋ Combo: ${f.ko}`);};
  const L=FX.FILTERS.filter(x=>(!S.fcat||x.cat===S.fcat)&&matches(x.hay,S.q));const i=L.indexOf(f);
  box.querySelector('#prevF').onclick=()=>{const k=(i-1+L.length)%L.length;openFilter(L[k],k+1);};box.querySelector('#nextF').onclick=()=>{const k=(i+1)%L.length;openFilter(L[k],k+1);};
  box.querySelector('[data-close]').onclick=closeModals;$('#mF').classList.add('on');document.body.style.overflow='hidden';}
