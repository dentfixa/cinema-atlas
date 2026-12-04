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
