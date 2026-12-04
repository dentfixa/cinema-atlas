/* Cinema Atlas — app */
(function(){
'use strict';
const T=window.TECHNIQUES,DIMS=window.DIMS,FX=window.CinemaFX,PV=window.CinemaPreview;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const GL={Video:'Video 영상',Image:'Image 이미지',Directing:'Directing & Editing 연출·편집'};
const LV={1:'기초',2:'중급',3:'고급'};
const SYN={'헐리우드':'블록버스터 헐리우드 hollywood 아나모픽 틸오렌지 웅장','할리우드':'헐리우드 블록버스터','어지러운':'어지러운 현기증 혼란 dutch 스노리캠 돌리줌','긴장감':'긴장 서스펜스 압박','무서운':'공포 점프 현기증','감성':'감성 보케 골든 미스트','몽환':'몽환 꿈 소프트 미스트 프리즘','레트로':'레트로 빈티지 vhs 필름 16mm','밤':'밤 야간 네온 달빛','왼쪽':'좌 우→좌 left','오른쪽':'우 좌→우 right','위':'up 상승 틸트업','아래':'down 하강 틸트다운'};
function norm(s){return String(s||'').toLowerCase().replace(/\s+/g,'');}
T.forEach(t=>{t.hay=norm([t.ko,t.en,t.tags,t.dimKo,t.dim,t.g,GL[t.g],t.d,t.use,t.dk,t.de,t.p,'#'+t.n].join(' '));});
FX.FILTERS.forEach(f=>{f.hay=norm([f.ko,f.en,f.tags,FX.CATS[f.cat],f.how,f.use,f.kw].join(' '));});
function matches(hay,q){if(!q)return true;const parts=q.split(/\s+/).filter(Boolean);return parts.every(p=>{const n=norm(p);if(hay.includes(n))return true;const syn=SYN[p];return syn?syn.split(' ').some(s=>hay.includes(norm(s))):false;});}
let toastT;function toast(m){const el=$('#toast');el.textContent=m;el.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('on'),1600);}
async function copy(text){try{await navigator.clipboard.writeText(text);}catch(e){const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');}catch(_){}ta.remove();}toast('📋 복사했습니다');}
/* ---------- state ---------- */
const S={view:'tech',g:'',dim:'',lv:'',src:'',q:'',fcat:'',scene:'neon',combo:JSON.parse(localStorage.getItem('ca.combo')||'{}')};
function saveCombo(){localStorage.setItem('ca.combo',JSON.stringify(S.combo));updateBadge();}
/* ---------- tabs / routing ---------- */
function show(v){S.view=v;$$('.tab').forEach(b=>b.classList.toggle('on',b.dataset.v===v));$$('section.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));if(location.hash!=='#'+v)history.replaceState(null,'','#'+v);
  if(v==='filters')renderFilters();if(v==='combo')renderCombo();if(v==='guide')renderGuide();window.scrollTo({top:0});}
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('.tab');if(b)show(b.dataset.v);});
/* ---------- search ---------- */
let qT;$('#q').addEventListener('input',e=>{clearTimeout(qT);qT=setTimeout(()=>{S.q=e.target.value.trim();if(S.view==='combo'||S.view==='guide')show('tech');if(S.view==='tech')renderTech();else renderFilters();},120);});
document.addEventListener('keydown',e=>{if(e.key==='/'&&document.activeElement.tagName!=='INPUT'&&document.activeElement.tagName!=='TEXTAREA'){e.preventDefault();$('#q').focus();}if(e.key==='Escape'){closeModals();}});
/* ---------- techniques ---------- */
function chipsTech(){const gC={'':T.length};T.forEach(t=>gC[t.g]=(gC[t.g]||0)+1);
  $('#gChips').innerHTML=[['','전체'],['Video',GL.Video],['Image',GL.Image],['Directing',GL.Directing]].map(([k,l])=>`<button class="chip ${S.g===k?'on':''}" data-g="${k}">${l} <span class="c">${gC[k]||0}</span></button>`).join('');
  const pool=T.filter(t=>!S.g||t.g===S.g);const dC={};pool.forEach(t=>dC[t.dim]=(dC[t.dim]||0)+1);
  $('#dChips').innerHTML=`<button class="chip ${!S.dim?'on':''}" data-d="">전체 차원 <span class="c">${pool.length}</span></button>`+Object.keys(DIMS).filter(d=>dC[d]).map(d=>`<button class="chip ${S.dim===d?'on':''}" data-d="${d}">${DIMS[d]} <span class="c">${dC[d]}</span></button>`).join('');}
$('#gChips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;S.g=b.dataset.g;S.dim='';renderTech();});
$('#dChips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;S.dim=b.dataset.d;renderTech();});
$('#lvSel').addEventListener('change',e=>{S.lv=e.target.value;renderTech();});
$('#srcSel').addEventListener('change',e=>{S.src=e.target.value;renderTech();});
const cardCache=new Map();
function techCard(t){if(cardCache.has(t.n))return cardCache.get(t.n);const el=document.createElement('article');el.className='card';el.dataset.n=t.n;
  el.innerHTML=`<div class="vf" data-open><canvas></canvas></div><div class="body">
   <div class="meta"><span class="num">#${String(t.n).padStart(3,'0')}</span><span class="tag g-${t.g}">${t.g==='Directing'?'Directing & Editing':t.g}</span><span class="tag">${esc(t.dimKo)}</span><span class="tag lv lv${t.lv}">${LV[t.lv]}</span>${t.src==='add'?'<span class="tag add">보강</span>':t.src==='add2'?'<span class="tag add2">NEW</span>':''}</div>
   <h3 data-open>${esc(t.ko)}</h3><div class="en">${esc(t.en)}</div>
   <div class="dirb"><b>방향</b><span>${esc(t.dk)}</span></div>
   <p class="d">${esc(t.d)}</p>
   <div class="acts"><button class="btn sm" data-copy>📋 프롬프트</button><button class="btn sm" data-add>＋ Combo</button><button class="btn sm ghost" data-open>자세히 →</button></div></div>`;
  el.querySelector('[data-copy]').onclick=()=>copy(t.p);el.querySelector('[data-add]').onclick=()=>addCombo(t);
  el.querySelectorAll('[data-open]').forEach(x=>x.onclick=()=>openTech(t.n));
  el._pv=PV.attach(el.querySelector('canvas'),t,{w:400});cardCache.set(t.n,el);return el;}
let lastList=[];
function renderTech(){chipsTech();const list=T.filter(t=>(!S.g||t.g===S.g)&&(!S.dim||t.dim===S.dim)&&(!S.lv||String(t.lv)===S.lv)&&(!S.src||t.src===S.src)&&matches(t.hay,S.q));lastList=list;
  $('#tCount').textContent=`${list.length}개 기법 표시 중`+(S.q?` · "${S.q}" 검색`:'');const g=$('#tGrid');g.textContent='';
  if(!list.length){g.innerHTML=`<div class="empty">검색 결과가 없습니다. "흔들리는", "흐린 배경", "옛날 필름", "좌→우" 같은 말로 다시 찾아보세요.</div>`;return;}
  const frag=document.createDocumentFragment();list.forEach(t=>frag.appendChild(techCard(t)));g.appendChild(frag);}
/* ---------- technique modal ---------- */
let mItem=null,mN=0;
function openTech(n){const t=T.find(x=>x.n===n);if(!t)return;mN=n;const box=$('#mTbox');if(mItem)PV.detach(mItem);
  const opts=t.dopts||[];
  box.innerHTML=`<div class="left"><canvas class="big"></canvas>
    <div class="row" style="margin-top:12px;justify-content:space-between"><div class="seg" id="dirSeg">${opts.length?opts.map((o,i)=>`<button class="${i?'':'on'}" data-i="${i}">${esc(o[0])}</button>`).join(''):'<button class="on">기본</button>'}</div>
    <span style="font-size:12px;color:var(--tx3)">방향을 바꾸면 프리뷰와 프롬프트가 함께 바뀝니다</span></div>
    <div class="navbtns"><button class="btn sm" id="prevT">← 이전</button><button class="btn sm" id="nextT">다음 →</button></div></div>
   <div class="right"><button class="mclose" data-close>✕</button>
    <div class="meta"><span class="num">#${String(t.n).padStart(3,'0')}</span><span class="tag g-${t.g}">${GL[t.g]}</span><span class="tag">${esc(t.dimKo)} · ${esc(t.dim)}</span><span class="tag lv lv${t.lv}">${LV[t.lv]}</span>${t.src==='add'?'<span class="tag add">24frames에 없는 보강 기법</span>':t.src==='add2'?'<span class="tag add2">리서치 추가 기법 (12/04)</span>':''}</div>
    <div><h2>${esc(t.ko)}</h2><div style="font-family:var(--mono);color:var(--tx3);font-size:13px;margin-top:4px">${esc(t.en)}</div></div>
    <div class="blk"><h4>DEFINITION · 핵심 정의</h4><p>${esc(t.d)}</p></div>
    <div class="blk dir"><h4>DIRECTION · 방향</h4><div class="big">${esc(t.dk)}</div><div class="en2">${esc(t.de)}</div><p>${esc(t.dpsy)}</p></div>
    <div class="blk"><h4>WHEN · 언제 쓰나 (연출 의도·감정)</h4><p>${esc(t.use)}</p></div>
    <div class="blk"><h4>TIP · 실전 팁 / 흔한 실수</h4><p>${esc(t.tip)}</p></div>
    <div class="blk"><h4>AI PROMPT · 영문 프롬프트 템플릿</h4><textarea class="prompt" id="mPrompt" spellcheck="false"></textarea>
     <div class="row" style="margin-top:8px"><button class="btn pri" id="mCopy">📋 복사</button><button class="btn" id="mAdd">＋ Combo에 담기</button><span style="font-size:12px;color:var(--tx3)">[subject] 자리에 피사체를 넣으세요</span></div></div>
    ${refBlock(t.ref)}
    <div class="blk"><h4>TAGS · 느낌 키워드</h4><div class="links">${t.tags.split(',').map(s=>`<button class="chip" data-tag="${esc(s)}">#${esc(s)}</button>`).join('')}</div></div>
   </div>`;
  let di=0;const setP=()=>{const o=opts[di];let p=t.p;if(o&&o[1])p=`${p}. Direction: ${dirSentence(o[1],'[subject]','[scene]')}`;$('#mPrompt').value=p;};setP();
  mItem=PV.attach(box.querySelector('canvas.big'),t,{w:880,hi:1,always:1});
  box.querySelector('#dirSeg').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.i==null)return;di=+b.dataset.i;box.querySelectorAll('#dirSeg button').forEach(x=>x.classList.toggle('on',x===b));mItem.rev=di===1;mItem.t0=performance.now();setP();};
  box.querySelector('#mCopy').onclick=()=>copy($('#mPrompt').value);box.querySelector('#mAdd').onclick=()=>addCombo(t,di);
  box.querySelectorAll('[data-tag]').forEach(b=>b.onclick=()=>{closeModals();$('#q').value=b.dataset.tag;S.q=b.dataset.tag;show('tech');renderTech();});
  const idx=lastList.findIndex(x=>x.n===n),L=lastList.length?lastList:T;box.querySelector('#prevT').onclick=()=>{const i=L.findIndex(x=>x.n===n);openTech(L[(i-1+L.length)%L.length].n);};box.querySelector('#nextT').onclick=()=>{const i=L.findIndex(x=>x.n===n);openTech(L[(i+1)%L.length].n);};
  box.querySelector('[data-close]').onclick=closeModals;$('#mT').classList.add('on');document.body.style.overflow='hidden';}
function dirSentence(ph,subj,scene){ph=(ph||'').trim().replace(/,$/,'');if(!ph)return '';scene=scene||'the scene';if(/(looking out through|outside through)$/.test(ph))return ph+' a doorway';if(/(through|revealing)$/.test(ph)&&/(climbs|dives|god rays|beams|ridge)/.test(ph))return ph+' '+scene;if(/\b(toward|from|around|of|at|to|onto|on|past|across|through|revealing|over|behind|with|away from|in front of|into|up to|above|far from)$/.test(ph))return ph+' '+subj;return ph;}
function refHost(u){try{return new URL(u).hostname.replace(/^www\./,'');}catch(e){return u;}}
function refBlock(r){if(!r||!r.length)return '';return `<div class="blk ref"><h4>SOURCE · 조사 출처</h4><ul>${r.map(u=>`<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(refHost(u))}</a> <span>${esc(decodeURIComponent(u.replace(/^https?:\/\/[^/]+/,'')).slice(0,70))}</span></li>`).join('')}</ul></div>`;}
function closeModals(){$$('.modal').forEach(m=>m.classList.remove('on'));document.body.style.overflow='';if(mItem){PV.detach(mItem);mItem=null;}if(window.__fModalClose)window.__fModalClose();}
$$('.modal').forEach(m=>m.addEventListener('click',e=>{if(e.target===m)closeModals();}));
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
/* ---------- combo studio ---------- */
const SLOTS=[
 {k:'cam',ko:'카메라 무빙 · 앵글',dims:['Camera Move','Camera Angle'],lab:'Camera'},
 {k:'size',ko:'샷 사이즈',dims:['Shot Size'],lab:'Framing'},
 {k:'lens',ko:'렌즈 · 초점 · 렌즈 종류',dims:['Lens','Lens Type'],lab:'Lens'},
 {k:'light',ko:'조명 기법',dims:['Lighting'],lab:'Lighting'},
 {k:'color',ko:'색감 · 스타일',dims:['Color','Style','Genre','Texture'],lab:'Look'},
 {k:'comp',ko:'구도',dims:['Composition'],lab:'Composition'},
 {k:'pace',ko:'편집 · 페이싱',dims:['Pacing','Transition','Directing','Sound','Screenwriting','AI Workflow'],lab:'Editing'}];
function slotFor(t){return (SLOTS.find(s=>s.dims.includes(t.dim))||SLOTS[6]).k;}
function addCombo(t,di){const k=slotFor(t);S.combo[k]={n:t.n,di:di||0};saveCombo();toast(`＋ Combo · ${SLOTS.find(s=>s.k===k).ko}: ${t.ko}`);if(S.view==='combo')renderCombo();}
function updateBadge(){const n=SLOTS.filter(s=>S.combo[s.k]).length+(S.combo.filter?1:0);$('#nCombo').textContent=n;$('#cbN').textContent=n;$('#cbadge').classList.toggle('on',n>0&&S.view!=='combo');}
$('#cbadge').onclick=()=>show('combo');
const byEn=en=>T.find(t=>t.en===en);
const PRESETS=[
 {ko:'🎬 헐리우드 블록버스터',subject:'a lone astronaut in a weathered suit',setting:'a vast red desert canyon at dusk',cam:['Rise + Orbit',0],size:['Wide / Full Shot',0],lens:['Anamorphic Lens Flare',0],light:['Golden Hour',0],color:['Teal and Orange',0],comp:['Depth Layering',0],pace:['Slow Motion',0],filter:'bluestreak'},
 {ko:'💜 왕가위 네온 로맨스',subject:'a woman in a red dress holding a cigarette',setting:'a crowded rainy Hong Kong street at night',cam:['Handheld',0],size:['Medium Close-Up',0],lens:['Shallow Depth of Field',0],light:['Practical Neon',0],color:['90s Hong Kong Film',0],comp:['Frame within a Frame',0],pace:['Speed Ramp',0],filter:'bpm14'},
 {ko:'🕶 누아르 스릴러',subject:'a detective in a trench coat',setting:'a smoky office with venetian blinds',cam:['Dolly In / Push In',0],size:['Close-Up',0],lens:['Deep Focus',0],light:['Chiaroscuro',0],color:['Black-and-white Noir',0],comp:['Diagonal Composition',0],pace:['Static Hold',0],filter:'noir'},
 {ko:'🌀 현기증 서스펜스',subject:'a terrified young man',setting:'the top of a spiral staircase',cam:['Dolly Zoom (Vertigo)',0],size:['Close-Up',0],lens:['Wide-Angle Lens',0],light:['Hard Light',0],color:['Bleach Bypass',0],comp:['Symmetry',0],pace:['Riser',0],filter:'bleach'},
 {ko:'📹 다큐 리얼리즘',subject:'an elderly fisherman mending his net',setting:'a small harbor in early morning fog',cam:['Following Shot',0],size:['Medium Shot',0],lens:['Telephoto Compression',0],light:['Motivated Lighting',0],color:['Documentary Realism',0],comp:['Rule of Thirds',0],pace:['Long Take',0],filter:'k500t'},
 {ko:'🌿 지브리 감성',subject:'a girl with a straw hat on a bicycle',setting:'a green countryside road under summer clouds',cam:['Crane Up / Down',0],size:['Extreme Wide Shot',0],lens:['Deep Focus',0],light:['Volumetric Light / God Rays',0],color:['Hand-drawn 2D Animation',0],comp:['Negative Space',0],pace:['Ambience Bed',0],filter:'wpm'}];
function applyPreset(p){const c={subject:p.subject,setting:p.setting,filter:p.filter,extra:''};SLOTS.forEach(s=>{if(p[s.k]){const t=byEn(p[s.k][0]);if(t)c[s.k]={n:t.n,di:p[s.k][1]};}});S.combo=c;saveCombo();renderCombo();toast(p.ko+' 프리셋 적용');}
$('#presets').innerHTML=PRESETS.map((p,i)=>`<button class="chip" data-i="${i}">${p.ko}</button>`).join('');
$('#presets').onclick=e=>{const b=e.target.closest('[data-i]');if(b)applyPreset(PRESETS[+b.dataset.i]);};
function renderCombo(){const c=S.combo;const h=[];
 h.push(`<div class="slot"><label>피사체 SUBJECT</label><input data-f="subject" placeholder="예: a young woman with an umbrella" value="${esc(c.subject||'')}"></div>`);
 h.push(`<div class="slot"><label>장소 SETTING</label><input data-f="setting" placeholder="예: a rainy neon street at night" value="${esc(c.setting||'')}"></div>`);
 SLOTS.forEach(s=>{const pool=T.filter(t=>s.dims.includes(t.dim));const v=c[s.k];const t=v&&T.find(x=>x.n===v.n);
  const opts=`<option value="">— 선택 안 함 —</option>`+s.dims.map(d=>`<optgroup label="${esc(DIMS[d])}">`+pool.filter(t=>t.dim===d).map(x=>`<option value="${x.n}" ${t&&t.n===x.n?'selected':''}>#${x.n} ${esc(x.ko)} · ${esc(x.en)}</option>`).join('')+`</optgroup>`).join('');
  const dsel=t&&t.dopts&&t.dopts.length?`<select data-d="${s.k}" style="margin-top:6px">`+t.dopts.map((o,i)=>`<option value="${i}" ${v.di===i?'selected':''}>방향 ▸ ${esc(o[0])}</option>`).join('')+`<option value="-1" ${v.di===-1?'selected':''}>방향 ▸ 지정 안 함</option></select>`:'';
  h.push(`<div class="slot"><label>${s.ko}<br><small style="color:var(--tx3);font-family:var(--mono);font-weight:500">${s.lab.toUpperCase()}</small></label><div><select data-s="${s.k}">${opts}</select>${dsel}</div></div>`);});
 h.push(`<div class="slot"><label>영화 필터<br><small style="color:var(--tx3);font-family:var(--mono);font-weight:500">FILTER</small></label><select data-fl>${'<option value="">— 선택 안 함 —</option>'+Object.entries(FX.CATS).map(([k,l])=>`<optgroup label="${l}">`+FX.FILTERS.filter(f=>f.cat===k).map(f=>`<option value="${f.id}" ${c.filter===f.id?'selected':''}>${esc(f.ko)} · ${esc(f.en)}</option>`).join('')+'</optgroup>').join('')}</select></div>`);
 h.push(`<div class="slot"><label>추가 지시 EXTRA</label><input data-f="extra" placeholder="예: light rain, reflections on wet asphalt" value="${esc(c.extra||'')}"></div>`);
 $('#slots').innerHTML=h.join('');buildOut();updateBadge();}
$('#slots').addEventListener('input',e=>{const el=e.target;if(el.dataset.f!=null){S.combo[el.dataset.f]=el.value;saveCombo();buildOut();}});
$('#slots').addEventListener('change',e=>{const el=e.target;if(el.dataset.s){S.combo[el.dataset.s]=el.value?{n:+el.value,di:0}:null;if(!el.value)delete S.combo[el.dataset.s];saveCombo();renderCombo();}
 else if(el.dataset.d){S.combo[el.dataset.d].di=+el.value;saveCombo();buildOut();}else if(el.dataset.fl!=null){S.combo.filter=el.value;saveCombo();buildOut();}});
['model','ar','dur'].forEach(id=>$('#'+id).addEventListener('change',buildOut));
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function buildOut(){const c=S.combo,model=$('#model').value,ar=$('#ar').value,dur=$('#dur').value;const subj=(c.subject||'').trim()||'the subject';const setg=(c.setting||'').trim()||'the scene';const ref='the subject';
 const sub=p=>p.replace(/\[(subject|character|protagonist|detailed character description)\]/gi,ref).replace(/\[(scene|location|environment|landscape|city|interior|set|workplace)\]/gi,setg).replace(/\[([^\]]+)\]/g,(m,x)=>'the '+x.split('/')[0].trim()).replace(/\s+/g,' ').trim().replace(/[.,]$/,'');
 const parts=[],ko=[],mj=[];
 const head=[subj,c.setting&&c.setting.trim()?('in '+c.setting.trim()):''].filter(Boolean).join(' ');
 SLOTS.forEach(s=>{const v=c[s.k];if(!v)return;const t=T.find(x=>x.n===v.n);if(!t)return;const o=t.dopts&&v.di>=0?t.dopts[v.di]:null;
  let line=sub(t.p);let dirTxt='';if(o&&o[1]){dirTxt=cap(dirSentence(o[1],ref,setg));line=v.di>0?`${dirTxt} (${t.en.toLowerCase()}, direction reversed), smooth and deliberate`:dirTxt+'; '+line;}
  parts.push(`${s.lab}: ${line}.`);mj.push(dirTxt?dirTxt.toLowerCase()+', '+t.en.toLowerCase():t.en.toLowerCase());
  ko.push(`<b>${s.ko}</b> ${esc(t.ko)}${o&&o[1]?` <span style="color:var(--amber)">[${esc(o[0])}]</span>`:''} — ${esc(t.use.split(/[.,]/)[0])}`);});
 const f=c.filter&&FX.FILTERS.find(x=>x.id===c.filter);if(f){parts.push(`Lens filter: ${f.kw}.`);mj.push(f.kw);ko.push(`<b>필터</b> ${esc(f.ko)} — ${esc(f.how.split('.')[0])}`);}
 if(c.extra&&c.extra.trim()){parts.push(cap(c.extra.trim())+'.');mj.push(c.extra.trim());}
 let out;
 if(model==='mj'){const arv=ar==='2.39:1'?'239:100':ar;out=`cinematic film still of ${head}, ${mj.join(', ')}, photorealistic, highly detailed --ar ${arv} --style raw --v 7`;}
 else{const tail={grok:`${dur}-second continuous shot, ${ar} aspect ratio, cinematic, photorealistic, consistent character, natural motion, no text, no watermark.`,
   veo:`Duration ${dur}s, aspect ratio ${ar}. Cinematic realism, natural physics. Audio: subtle ambient sound matching the scene, no music unless specified. No subtitles, no text.`,
   sora:`A single ${dur}-second shot in ${ar}. Filmed like a high-end feature film; stable subject identity, realistic motion blur, no on-screen text.`,
   kling:`${dur}s, ${ar}, cinematic, high detail, smooth camera motion, stable face, no distortion.`}[model];
  out=`${cap(head)}.\n`+parts.join('\n')+`\n${tail}`;}
 $('#out').value=SLOTS.some(s=>c[s.k])||f||c.subject?out:'';
 $('#outKo').innerHTML=ko.length?ko.join('<br>'):'슬롯을 채우면 조합 의도를 한국어로 설명해 드립니다. 프리셋을 눌러 시작해 보세요.';}
$('#copyOut').onclick=()=>{const v=$('#out').value;if(!v)return toast('먼저 슬롯을 채워 주세요');copy(v);};
$('#clearC').onclick=()=>{S.combo={};saveCombo();renderCombo();};
$('#randC').onclick=()=>{const pick=a=>a[Math.floor(Math.random()*a.length)];const c={subject:S.combo.subject||'a mysterious traveler in a long coat',setting:S.combo.setting||pick(['a neon-lit alley in the rain','a misty pine forest at dawn','an abandoned train station','a rooftop at blue hour']),extra:S.combo.extra||''};
 SLOTS.forEach(s=>{if(s.k==='pace'&&Math.random()<0.4)return;const t=pick(T.filter(x=>s.dims.includes(x.dim)&&(s.k!=='color'||x.dim!=='Texture')));c[s.k]={n:t.n,di:t.dopts&&t.dopts.length?Math.floor(Math.random()*t.dopts.length):0};});c.filter=pick(FX.FILTERS).id;S.combo=c;saveCombo();renderCombo();};
/* ---------- guide ---------- */
const STEPS=[
 ['01','SCREENPLAY','시나리오 — 한 줄로 말할 수 있는가','로그라인 한 문장, 첫 3초의 훅, 갈등과 반전을 먼저 정한다. AI 영상은 15초 단위 블록이므로 블록마다 "질문 하나 → 답 하나"를 배치.',['로그라인을 "누가 / 무엇을 원하고 / 무엇이 막는가"로 작성','첫 컷에 질문을 던지는 장면(Cold Open)','설정한 소품은 반드시 회수(Setup & Payoff)'],['Logline','Opening Hook / Cold Open','Three-Act Structure','Conflict','Setup & Payoff','Plot Twist','Cliffhanger','Subtext']],
 ['02','BLOCKING','연출 · 콘티 — 동선과 시선의 방향을 설계','인물이 어디서 어디로 움직이는지(좌→우 = 전진, 우→좌 = 귀환·저항), 카메라는 180° 선 어느 쪽에 있는지 먼저 정하고 샷 리스트로 만든다.',['설정 샷 → 미디엄 → 클로즈업 순서로 관객을 안내','대화 장면은 180° 규칙과 시선 일치(Eyeline Match)를 지킨다','미장센: 화면 안의 모든 것이 의미를 갖게'],['Shot List / Storyboard','Establishing Shot','180-Degree Rule','Shot / Reverse Shot','Eyeline Match','Blocking','Mise-en-scène','Kuleshov Effect']],
 ['03','CAMERA','촬영 — 사이즈 · 렌즈 · 무빙 · 방향','감정의 거리 = 샷 사이즈, 공간감 = 렌즈, 감정의 변화 = 무빙. 무빙은 방향이 곧 의미다: Push In은 몰입, Pull Back은 고립, Tilt Up은 경외, 시계 방향 오빗은 고조.',['한 컷에 무빙은 하나만 (AI 영상에서 특히 중요)','망원 = 압축·고립 / 광각 = 공간·왜곡','무빙의 시작과 끝 프레임을 먼저 상상'],['Dolly In / Push In','Truck / Track Left-Right','Tilt Up / Down','Orbit / Arc Shot','Dolly Zoom (Vertigo)','Close-Up','Telephoto Compression','Rack Focus']],
 ['04','LIGHT & COLOR','조명 · 색 — 빛의 방향이 성격을 만든다','키 라이트의 입사 방향(정면·45°·90°·역광·탑)이 인물의 성격과 장르를 결정한다. 색은 대비 한 쌍(틸/오렌지, 웜/쿨)을 정하고 필터로 질감을 더한다.',['45° 렘브란트 = 드라마, 90° 스플릿 = 이중성, 역광 = 신비·영웅','실내는 화면 속 광원(Practical)으로 조명을 정당화','영화 필터 비교 탭에서 미스트·스트릭 필터를 미리 확인'],['Rembrandt Lighting','Split Lighting','Rim / Backlight','Chiaroscuro','Motivated Lighting','Teal and Orange','Golden Hour','Bleach Bypass']],
 ['05','EDIT','편집 — 리듬과 연결','컷은 문장 부호다. 하드컷은 마침표, 디졸브는 쉼표, 스매시 컷은 느낌표. 동작 중에 자르면(Cut on Action) 컷이 보이지 않는다.',['긴장 = 컷을 짧게, 여운 = 롱테이크','매치컷으로 두 장면을 의미로 연결','숨은 컷(Occlusion)으로 15초 블록을 이어 원테이크처럼'],['Hard Cut','Cut on Action','Match Cut','Smash Cut','Long Take','Speed Ramp','Occlusion Transition / Hidden Cut','J-Cut / L-Cut']],
 ['06','SOUND','사운드 — 화면의 절반','관객은 화면보다 소리로 감정을 먼저 느낀다. 앰비언스로 공간을 깔고, 폴리로 질감을, 라이저와 침묵으로 긴장을 만든다.',['J컷: 다음 장면 소리를 먼저 들려 전환을 부드럽게','클라이맥스 직전 1초의 침묵','AI 영상은 립싱크·효과음을 별도 생성 후 합성'],['Ambience Bed','Foley','Riser','Silence','Score / Music','Voice-over']],
 ['07','AI MAKING','AI 제작 — 한 프롬프트 한 샷','Grok Imagine · Veo · Sora는 한 프롬프트에 한 샷이 가장 안정적이다. 캐릭터 시트로 일관성을 잡고, 첫·끝 프레임으로 블록을 이어 붙인다. 프롬프트 조합기에서 방향까지 지정해 완성하자.',['프롬프트 순서: 피사체 → 장소 → 카메라(방향) → 렌즈 → 조명 → 룩 → 필터','캐릭터 레퍼런스 이미지를 매 블록에 동일하게','부정 프롬프트로 왜곡·자막·워터마크 제거'],['Character Consistency','Character Sheet / Turnaround','Image-to-Video','One Shot per Prompt','First & Last Frame','Negative Prompt','Lip Sync','Style Reference']]];
let guideDone=false;function renderGuide(){if(guideDone)return;guideDone=true;$('#steps').innerHTML=STEPS.map(s=>`<div class="step"><div class="k">${s[0]}<small>${s[1]}</small></div><div><h3>${esc(s[2])}</h3><p>${esc(s[3])}</p><ul>${s[4].map(x=>`<li>${esc(x)}</li>`).join('')}</ul><div class="links">${s[5].map(en=>{const t=byEn(en);return t?`<button class="chip" data-n="${t.n}">#${t.n} ${esc(t.ko)}</button>`:'';}).join('')}</div></div></div>`).join('')+
 `<div class="step"><div class="k">→<small>NEXT</small></div><div><h3>바로 만들어 보기</h3><p>프리셋 하나를 골라 프롬프트 조합기에서 방향과 필터를 바꿔 보세요.</p><button class="btn pri" id="goCombo">🧩 프롬프트 조합기 열기</button></div></div>`;
 $('#steps').onclick=e=>{const b=e.target.closest('[data-n]');if(b)openTech(+b.dataset.n);if(e.target.id==='goCombo')show('combo');};}
/* ---------- init ---------- */
$('#nTech').textContent=T.length;$('#nFil').textContent=FX.FILTERS.length;if($('#sTech'))$('#sTech').textContent=T.length;if($('#sFil'))$('#sFil').textContent=FX.FILTERS.length;
renderTech();updateBadge();const h=location.hash.slice(1);if(['tech','filters','combo','guide'].includes(h))show(h);
window.addEventListener('hashchange',()=>{const v=location.hash.slice(1);if(['tech','filters','combo','guide'].includes(v)&&v!==S.view)show(v);});
})();
