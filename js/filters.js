/* Cinema Atlas — optical filter engine (Canvas 2D, CPU, linear-light) */
(function(){
'use strict';
const LUT_TO_LIN=new Float32Array(256);for(let i=0;i<256;i++){const c=i/255;LUT_TO_LIN[i]=c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4);}
function toS(v){v=v<0?0:v>1?1:v;return v<=0.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-0.055;}
const TO_S=new Uint8ClampedArray(4096);for(let i=0;i<4096;i++)TO_S[i]=Math.round(toS(i/4095)*255);
function enc(v){v=v<0?0:v>1?1:v;return TO_S[(v*4095)|0];}

function fromImageData(id){const {width:w,height:h,data:d}=id,n=w*h;const r=new Float32Array(n),g=new Float32Array(n),b=new Float32Array(n);
  for(let i=0,j=0;i<n;i++,j+=4){r[i]=LUT_TO_LIN[d[j]];g[i]=LUT_TO_LIN[d[j+1]];b[i]=LUT_TO_LIN[d[j+2]];}return {w,h,r,g,b};}
function toImageData(im){const {w,h,r,g,b}=im;const id=new ImageData(w,h),d=id.data;
  for(let i=0,j=0;i<w*h;i++,j+=4){d[j]=enc(r[i]);d[j+1]=enc(g[i]);d[j+2]=enc(b[i]);d[j+3]=255;}return id;}
function clone(im){return {w:im.w,h:im.h,r:im.r.slice(),g:im.g.slice(),b:im.b.slice()};}
const lum=(r,g,b)=>0.2126*r+0.7152*g+0.0722*b;

/* separable box blur, 3 passes ~ gaussian */
function boxH(src,dst,w,h,r){const iarr=1/(r+r+1);for(let y=0;y<h;y++){let ti=y*w,li=ti,ri=ti+r;const fv=src[ti],lv=src[ti+w-1];let val=(r+1)*fv;
  for(let j=0;j<r;j++)val+=src[ti+Math.min(j,w-1)];
  for(let x=0;x<w;x++){val+=src[y*w+Math.min(x+r,w-1)]-src[y*w+Math.max(x-r-1,0)];dst[y*w+x]=val*iarr;}}}
function boxV(src,dst,w,h,r){const iarr=1/(r+r+1);for(let x=0;x<w;x++){let val=(r+1)*src[x];for(let j=0;j<r;j++)val+=src[Math.min(j,h-1)*w+x];
  for(let y=0;y<h;y++){val+=src[Math.min(y+r,h-1)*w+x]-src[Math.max(y-r-1,0)*w+x];dst[y*w+x]=val*iarr;}}}
function blur1(a,w,h,rad){rad=Math.max(1,Math.round(rad));const t=new Float32Array(a.length);let s=a.slice();
  const r=Math.max(1,Math.round(rad/1.73));for(let k=0;k<3;k++){boxH(s,t,w,h,r);boxV(t,s,w,h,r);}return s;}
function blurH(a,w,h,rad,passes){rad=Math.max(1,Math.round(rad));const t=new Float32Array(a.length);let s=a.slice();for(let k=0;k<(passes||2);k++){boxH(s,t,w,h,rad);s.set(t);}return s;}
function blurIm(im,rad){return {w:im.w,h:im.h,r:blur1(im.r,im.w,im.h,rad),g:blur1(im.g,im.w,im.h,rad),b:blur1(im.b,im.w,im.h,rad)};}
function highlights(im,thr,knee){const n=im.w*im.h,o={w:im.w,h:im.h,r:new Float32Array(n),g:new Float32Array(n),b:new Float32Array(n)};
  for(let i=0;i<n;i++){const L=lum(im.r[i],im.g[i],im.b[i]);let k=(L-thr)/(1-thr);if(k<=0)continue;k=Math.pow(Math.min(k,1.5),knee||1.4)/Math.max(L,1e-4)*L;const f=k/Math.max(L,1e-4);
    o.r[i]=im.r[i]*f;o.g[i]=im.g[i]*f;o.b[i]=im.b[i]*f;}return o;}
function pct(im,q){const n=im.w*im.h,H=new Uint32Array(1024);for(let i=0;i<n;i+=3){const L=lum(im.r[i],im.g[i],im.b[i]);H[Math.min(1023,(L*1023)|0)]++;}let c=0,t=n/3*q;for(let k=0;k<1024;k++){c+=H[k];if(c>=t)return k/1023;}return 1;}
function pointy(L,w,h,k){const b=blur1(L,w,h,10*k);for(let i=0;i<L.length;i++){L[i]=Math.max(0,L[i]-b[i]*0.8)*0.75+L[i]*0.06;}return L;}
function hlLum(im,thr,p,q){if(q){thr=Math.max(thr,Math.min(0.96,pct(im,q)));}const n=im.w*im.h,o=new Float32Array(n);for(let i=0;i<n;i++){const L=lum(im.r[i],im.g[i],im.b[i]);const k=(L-thr)/(1-thr);if(k>0)o[i]=Math.pow(k,p||1.5);}return o;}
function addTo(im,a,s,tint){const n=im.w*im.h;const tr=tint?tint[0]:1,tg=tint?tint[1]:1,tb=tint?tint[2]:1;
  if(a.r){for(let i=0;i<n;i++){im.r[i]+=a.r[i]*s*tr;im.g[i]+=a.g[i]*s*tg;im.b[i]+=a.b[i]*s*tb;}}
  else{for(let i=0;i<n;i++){const v=a[i]*s;im.r[i]+=v*tr;im.g[i]+=v*tg;im.b[i]+=v*tb;}}}
function mixIm(a,b,t){const n=a.w*a.h;for(let i=0;i<n;i++){a.r[i]+=(b.r[i]-a.r[i])*t;a.g[i]+=(b.g[i]-a.g[i])*t;a.b[i]+=(b.b[i]-a.b[i])*t;}}
function eachPx(im,fn){const n=im.w*im.h,w=im.w,h=im.h,o=[0,0,0];for(let i=0;i<n;i++){o[0]=im.r[i];o[1]=im.g[i];o[2]=im.b[i];fn(o,i%w/w,((i/w)|0)/h,i);im.r[i]=o[0];im.g[i]=o[1];im.b[i]=o[2];}}
/* perceptual (sRGB-ish) ops: operate on gamma-encoded values */
function perceptual(im,fn){eachPx(im,(c,x,y,i)=>{c[0]=Math.pow(Math.max(c[0],0),1/2.2);c[1]=Math.pow(Math.max(c[1],0),1/2.2);c[2]=Math.pow(Math.max(c[2],0),1/2.2);fn(c,x,y,i);
  c[0]=Math.pow(Math.max(c[0],0),2.2);c[1]=Math.pow(Math.max(c[1],0),2.2);c[2]=Math.pow(Math.max(c[2],0),2.2);});}
const sCurve=(v,k)=>{v=Math.min(Math.max(v,0),1);const s=v*v*(3-2*v);return v+(s-v)*k;};
function sat(c,k){const L=0.299*c[0]+0.587*c[1]+0.114*c[2];c[0]=L+(c[0]-L)*k;c[1]=L+(c[1]-L)*k;c[2]=L+(c[2]-L)*k;}
function mat(c,m){const r=c[0],g=c[1],b=c[2];c[0]=m[0]*r+m[1]*g+m[2]*b;c[1]=m[3]*r+m[4]*g+m[5]*b;c[2]=m[6]*r+m[7]*g+m[8]*b;}
function lerpMat(m,s){const I=[1,0,0,0,1,0,0,0,1];return m.map((v,i)=>I[i]+(v-I[i])*s);}
function vignette(im,k,soft){eachPx(im,(c,x,y)=>{const dx=(x-0.5)*1.25,dy=(y-0.5);const d=Math.sqrt(dx*dx+dy*dy);const v=1-k*Math.pow(Math.min(d/0.75,1),soft||2.2);c[0]*=v;c[1]*=v;c[2]*=v;});}
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296;};}
function grain(im,k,size){const R=rng(1234);const w=im.w,h=im.h;const sc=Math.max(1,Math.round((size||1)*w/900));const gw=Math.ceil(w/sc),gh=Math.ceil(h/sc);const G=new Float32Array(gw*gh);for(let i=0;i<G.length;i++)G[i]=(R()+R()+R()-1.5)*0.9;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;const L=lum(im.r[i],im.g[i],im.b[i]);const amp=k*(0.35+Math.sqrt(Math.max(L,0))*0.9)*Math.max(L,0.02)*1.6;const g=G[((y/sc)|0)*gw+((x/sc)|0)]*amp;im.r[i]+=g;im.g[i]+=g;im.b[i]+=g;}}
function dirStreak(src,w,h,angle,len,samples){const o=new Float32Array(src.length);const dx=Math.cos(angle),dy=Math.sin(angle);const N=samples||22;
  const ws=[];let tw=0;for(let k=1;k<=N;k++){const t=k/N;const wt=Math.pow(1-t,2.2);ws.push(wt);tw+=wt;}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=src[y*w+x];if(v<=0.002)continue;
    for(let k=1;k<=N;k++){const d=k/N*len,wt=ws[k-1]/tw*v;
      let px=(x+dx*d)|0,py=(y+dy*d)|0;if(px>=0&&px<w&&py>=0&&py<h)o[py*w+px]+=wt;
      px=(x-dx*d)|0;py=(y-dy*d)|0;if(px>=0&&px<w&&py>=0&&py<h)o[py*w+px]+=wt;}}
  return o;}
function maskBlur(im,rad,maskFn){const b=blurIm(im,rad);const n=im.w*im.h,w=im.w,h=im.h;for(let i=0;i<n;i++){const m=maskFn((i%w)/w,((i/w)|0)/h);if(m<=0)continue;im.r[i]+=(b.r[i]-im.r[i])*m;im.g[i]+=(b.g[i]-im.g[i])*m;im.b[i]+=(b.b[i]-im.b[i])*m;}}
function ellipseOut(meta,x,y){const f=meta.focus;const dx=(x-f[0])/f[2],dy=(y-f[1])/f[3];const d=Math.sqrt(dx*dx+dy*dy);return Math.min(Math.max((d-0.85)/0.9,0),1);}
function hsv2rgb(h,s,v){const i=Math.floor(h*6),f=h*6-i,p=v*(1-s),q=v*(1-f*s),t=v*(1-(1-f)*s);return [[v,t,p],[q,v,p],[p,v,t],[p,q,v],[t,p,v],[v,p,q]][((i%6)+6)%6];}

/* ---------- Filters ---------- */
const R=(im)=>im.w/640; // radius scale
function promist(level,black){return (im,s,meta)=>{const k=R(im);const thr=black?[0.62,0.55,0.45][level]:0.4;
  const hl=highlights(im,thr,1.2);const g1=blurIm(hl,(10+level*8)*k),g2=blurIm(hl,(28+level*22)*k);
  const amt=[0.55,0.95,1.5][level]*s;addTo(im,g1,amt*0.55);addTo(im,g2,amt*0.75);
  if(!black){const b=blurIm(im,30*k);mixIm(im,b,0.28*s);eachPx(im,c=>{c[0]+=0.018*s;c[1]+=0.018*s;c[2]+=0.02*s;});}
  else{perceptual(im,c=>{for(let j=0;j<3;j++)c[j]=c[j]>0.75?0.75+(c[j]-0.75)*(1-0.25*s):c[j];});}
  return im;};}
function streak(tint,thr,lenMul){return (im,s)=>{const k=R(im);const L=pointy(hlLum(im,thr,1.8,0.992),im.w,im.h,k);
  const a=blurH(L,im.w,im.h,14*k,2),b=blurH(L,im.w,im.h,60*k*lenMul,2),c=blurH(L,im.w,im.h,170*k*lenMul,2);
  const n=im.w*im.h;const S=new Float32Array(n);for(let i=0;i<n;i++)S[i]=a[i]*1.6+b[i]*4.5+c[i]*9;
  addTo(im,S,2.8*s,tint);
  const veil=blurIm({w:im.w,h:im.h,r:L,g:L,b:L},40*k);addTo(im,veil.r,0.9*s,tint);return im;};}
function star(points){return (im,s)=>{const k=R(im);const L=pointy(hlLum(im,0.72,2.2,0.995),im.w,im.h,k);const n=im.w*im.h;const tot=new Float32Array(n);
  const angs=points===4?[0,Math.PI/2]:[0,Math.PI/3,2*Math.PI/3];angs.forEach(a=>{const o=dirStreak(L,im.w,im.h,a+0.26,70*k*(0.6+0.5*s),26);for(let i=0;i<n;i++)tot[i]+=o[i];});
  const core=blur1(L,im.w,im.h,3*k);addTo(im,tot,9*s);addTo(im,core,2.5*s);return im;};}

const F=[
 {id:'bpm18',cat:'diffusion',ko:'블랙 프로미스트 1/8',en:'Black Pro-Mist 1/8',fn:promist(0,true),
  how:'필터 유리 속 미세한 검은/흰 입자가 밝은 빛만 살짝 퍼뜨려 하이라이트 주변에 은은한 헤일로를 만든다. 검은 입자 덕분에 블랙이 뜨지 않는다.',
  use:'디지털 시네마 카메라의 날카로움을 살짝 죽이는 "보험용" 기본 디퓨전. 넷플릭스 드라마·광고 인물 촬영에서 상시 장착하는 경우가 많다.',kw:'subtle Black Pro-Mist 1/8 diffusion, gentle highlight bloom, softened digital edges',tags:'미스트,디퓨전,은은한,블룸'},
 {id:'bpm14',cat:'diffusion',ko:'블랙 프로미스트 1/4',en:'Black Pro-Mist 1/4',fn:promist(1,true),
  how:'1/8보다 입자 밀도가 높아 가로등·네온 같은 점광원 주위에 눈에 띄는 글로우가 생기고 피부 질감이 부드러워진다.',
  use:'야간 도시·네온·비 오는 장면의 "시네마틱 글로우" 표준값. 뮤직비디오·감성 광고에서 가장 많이 쓰는 강도.',kw:'Black Pro-Mist 1/4 filter, glowing halos around neon and street lights, cinematic bloom, soft skin',tags:'미스트,블룸,네온,감성,글로우'},
 {id:'bpm12',cat:'diffusion',ko:'블랙 프로미스트 1/2',en:'Black Pro-Mist 1/2',fn:promist(2,true),
  how:'강한 확산으로 하이라이트가 크게 번지고 중간톤 대비도 낮아진다. 몽환·회상 장면 수준의 효과.',
  use:'꿈, 회상, 70년대풍 로맨스, 몽환적 뮤직비디오. 일반 장면엔 과할 수 있다.',kw:'heavy Black Pro-Mist 1/2 diffusion, dreamy large halation glow, nostalgic dreamlike haze',tags:'미스트,몽환,꿈,회상,강한'},
 {id:'wpm',cat:'diffusion',ko:'화이트 프로미스트',en:'White Pro-Mist',fn:promist(1,false),
  how:'흰 입자가 빛을 화면 전체로 퍼뜨려 블랙이 들뜨고(리프트) 안개 낀 듯 대비가 낮아진다. 블랙 프로미스트보다 훨씬 "하얗게" 보인다.',
  use:'70~80년대 영화 룩, 로맨틱 코미디, 몽환적 회상, 빛 바랜 레트로.',kw:'White Pro-Mist filter, milky haze, lifted blacks, low contrast vintage glow',tags:'미스트,안개,레트로,뿌연,화이트'},
 {id:'glimmer',cat:'diffusion',ko:'글리머글래스',en:'Glimmerglass',fn:(im,s)=>{const k=R(im);const hl=highlights(im,0.7,1.6);addTo(im,blurIm(hl,2.5*k),1.1*s);addTo(im,blurIm(hl,9*k),0.5*s);mixIm(im,blurIm(im,1.6*k),0.35*Math.min(s,1));
   const L=hlLum(im,0.85,2,0.997);const o=dirStreak(L,im.w,im.h,0.6,10*k,8),o2=dirStreak(L,im.w,im.h,-0.6,10*k,8);for(let i=0;i<o.length;i++)o[i]+=o2[i];addTo(im,o,0.8*s);return im;},
  how:'유리 표면의 미세한 반짝이 입자가 반사광·유리잔 같은 작은 하이라이트에 섬세한 반짝임을 더하고 전체를 살짝 부드럽게 한다.',
  use:'뷰티·주얼리·음료 광고, 웨딩, 카페 인물. 피부는 매끄럽게, 반짝임은 살리고 싶을 때.',kw:'Glimmerglass diffusion filter, delicate sparkle on specular highlights, subtle softening, beauty glow',tags:'반짝임,뷰티,글리머,디퓨전'},
 {id:'satin',cat:'diffusion',ko:'블랙 새틴',en:'Black Satin',fn:(im,s)=>{const k=R(im);const b=blurIm(im,4*k);const n=im.w*im.h;
   for(let i=0;i<n;i++){const L=lum(im.r[i],im.g[i],im.b[i]);const m=Math.min(1,Math.max(0,(L-0.03)*3))*0.55*Math.min(s,1.4);im.r[i]+=(b.r[i]-im.r[i])*m;im.g[i]+=(b.g[i]-im.g[i])*m;im.b[i]+=(b.b[i]-im.b[i])*m;}
   addTo(im,blurIm(highlights(im,0.55,1.3),18*k),0.35*s,[1.05,1,0.95]);return im;},
  how:'중간톤의 미세 디테일(피부 결·잔주름)을 부드럽게 하면서도 블랙과 큰 윤곽은 유지한다. 헤일로는 약하다.',
  use:'클로즈업 인물, 뷰티 광고, 배우 피부 보정이 필요한 근접 촬영.',kw:'Black Satin filter, smooth skin texture, preserved blacks, refined soft portrait',tags:'피부,뷰티,부드러운,새틴'},
 {id:'classicsoft',cat:'diffusion',ko:'클래식 소프트',en:'Classic Soft',fn:(im,s)=>{const k=R(im);const b=blurIm(im,12*k);eachPx(im,()=>{});const n=im.w*im.h;
   for(let i=0;i<n;i++){const t=0.42*s;im.r[i]=im.r[i]*(1-t)+(1-(1-im.r[i])*(1-b.r[i]))*t*0.95+b.r[i]*t*0.05;im.g[i]=im.g[i]*(1-t)+(1-(1-im.g[i])*(1-b.g[i]))*t*0.95+b.g[i]*t*0.05;im.b[i]=im.b[i]*(1-t)+(1-(1-im.b[i])*(1-b.b[i]))*t*0.95+b.b[i]*t*0.05;}return im;},
  how:'렌즈 앞에 미세한 렌즈렛(작은 볼록 렌즈) 패턴이 있어 선명한 상 위에 흐린 상이 겹친다. 초점은 살아 있으면서 전체가 빛난다.',
  use:'고전 할리우드 여배우 클로즈업, 웨딩, 로맨스, 회상 장면.',kw:'classic soft focus filter, Hollywood glamour glow, sharp core with soft luminous overlay',tags:'소프트,할리우드,글래머,몽환,헐리우드'},
 {id:'pearl',cat:'diffusion',ko:'펄레센트',en:'Pearlescent',fn:(im,s)=>{const k=R(im);const hl=highlights(im,0.45,1.2);const g=blurIm(hl,22*k);const n=im.w*im.h,w=im.w;
   for(let i=0;i<n;i++){const x=(i%w)/w,y=((i/w)|0)/im.h;const c=hsv2rgb((x*0.6+y*0.3+0.55)%1,0.35,1);im.r[i]+=g.r[i]*c[0]*1.1*s;im.g[i]+=g.g[i]*c[1]*1.1*s;im.b[i]+=g.b[i]*c[2]*1.2*s;}
   eachPx(im,c=>{c[0]+=0.012*s;c[1]+=0.012*s;c[2]+=0.02*s;});return im;},
  how:'진주층 같은 미세 코팅이 하이라이트를 무지갯빛 파스텔 톤으로 퍼뜨린다. 디퓨전 + 은은한 색 번짐.',
  use:'패션 필름, 뷰티, 판타지·몽환 MV, 웨딩.',kw:'Pearlescent filter, iridescent pastel highlight glow, ethereal pearly diffusion',tags:'진주,파스텔,몽환,무지개'},
 {id:'bluestreak',cat:'flare',ko:'아나모픽 블루 스트릭',en:'Anamorphic Blue Streak',fn:streak([0.22,0.5,1.35],0.55,1),
  how:'렌즈 앞 수직 홈(또는 실·와이어)이 강한 점광원을 수평으로 길게 늘린다. 아나모픽 렌즈의 시그니처 블루 플레어를 구면 렌즈로 흉내 내는 필터.',
  use:'SF, 야간 카체이스, 블록버스터 룩. J.J. 에이브럼스 "스타트렉(2009)"의 수평 플레어가 대표적 예.',kw:'anamorphic blue horizontal lens flare streaks across the frame, sci-fi blockbuster look',tags:'플레어,블루,아나모픽,스트릭,헐리우드,SF'},
 {id:'goldstreak',cat:'flare',ko:'골드/앰버 스트릭',en:'Gold / Amber Streak',fn:streak([1.35,0.78,0.28],0.55,0.9),
  how:'블루 스트릭과 같은 구조에 호박색 코팅. 수평 플레어가 따뜻한 금빛으로 나온다.',
  use:'골든아워, 레트로 70s, 따뜻한 야간 도시, 뮤직비디오.',kw:'warm amber gold horizontal lens flare streaks, vintage anamorphic warmth',tags:'플레어,골드,따뜻한,레트로,스트릭'},
 {id:'star4',cat:'flare',ko:'스타 필터 (4포인트)',en:'Star / Cross Filter 4pt',fn:star(4),
  how:'유리에 격자로 새긴 미세한 홈이 점광원을 회절시켜 십자(4방향) 빛살을 만든다.',
  use:'야경, 크리스마스·연말 무드, 보석·조명 광고, 80년대 MV 오마주.',kw:'4-point star cross filter, sparkling starbursts on point lights',tags:'별,빛살,크리스마스,야경,반짝'},
 {id:'star6',cat:'flare',ko:'스타 필터 (6포인트)',en:'Star Filter 6pt',fn:star(6),
  how:'60° 간격 홈으로 6방향 빛살이 생긴다. 4포인트보다 화려하고 장식적이다.',
  use:'축제·파티, 무대 공연, 판타지 반짝임.',kw:'6-point star filter, glamorous starburst highlights, festive sparkle',tags:'별,빛살,화려한,파티'},
 {id:'rainbow',cat:'flare',ko:'레인보우 스트릭',en:'Rainbow Streak',fn:(im,s)=>{const k=R(im);const L=pointy(hlLum(im,0.6,1.8,0.992),im.w,im.h,k);const b=blurH(L,im.w,im.h,50*k,2),c=blurH(L,im.w,im.h,150*k,2);const n=im.w*im.h,w=im.w;
   for(let i=0;i<n;i++){const v=(b[i]*3+c[i]*7)*1.8*s;if(v<0.0005)continue;const x=(i%w)/w;const col=hsv2rgb((x*1.4)%1,0.9,1);im.r[i]+=v*col[0];im.g[i]+=v*col[1];im.b[i]+=v*col[2];}return im;},
  how:'회절 격자(디프랙션)가 빛을 파장별로 나눠 무지갯빛 수평 띠를 만든다.',
  use:'사이키델릭 MV, 몽환·환각 장면, 콘서트 영상.',kw:'rainbow diffraction streak filter, spectral horizontal light bands, psychedelic flare',tags:'무지개,사이키델릭,환각,스트릭'},
 {id:'nd',cat:'exposure',ko:'ND 필터 (3스톱)',en:'ND 0.9 Neutral Density',fn:(im,s,meta)=>{const k=R(im);maskBlur(im,7*k*s,(x,y)=>ellipseOut(meta,x,y));
   if(meta.water){const b={w:im.w,h:im.h,r:blurH(im.r,im.w,im.h,18*k*s,3),g:blurH(im.g,im.w,im.h,18*k*s,3),b:blurH(im.b,im.w,im.h,18*k*s,3)};const n=im.w*im.h,w=im.w;
     for(let i=0;i<n;i++){const x=(i%w)/w,y=((i/w)|0)/im.h;const m=meta.water(x,y);if(m>0){im.r[i]+=(b.r[i]-im.r[i])*m;im.g[i]+=(b.g[i]-im.g[i])*m;im.b[i]+=(b.b[i]-im.b[i])*m;}}}return im;},
  how:'색 변화 없이 빛의 양만 줄인다(0.9 = 3스톱 = 1/8). 노출 자체를 어둡게 하려는 게 아니라, 밝은 낮에도 조리개를 f/1.4로 개방(얕은 심도)하거나 셔터를 길게(물결·모션블러) 쓰기 위한 도구다. 미리보기는 "같은 노출에서 개방 조리개+장노출"을 시뮬레이션.',
  use:'한낮 야외 인물의 아웃포커스, 180° 셔터 규칙 유지(24fps→1/48s), 폭포·바다 장노출.',kw:'shot with ND filter wide open at f/1.4 in bright daylight, shallow depth of field, silky water',tags:'ND,노출,아웃포커스,장노출,셔터'},
 {id:'vnd',cat:'exposure',ko:'가변 ND (X자 얼룩)',en:'Variable ND',fn:(im,s)=>{const stops=1.5*s;const f=Math.pow(2,-stops);const ex=Math.max(0,s-0.6)*1.4;
   eachPx(im,(c,x,y)=>{const ax=(x-0.5)*1.778,ay=y-0.5;const d1=Math.abs(ax-ay)/1.41,d2=Math.abs(ax+ay)/1.41;const cross=Math.exp(-Math.min(d1,d2)*Math.min(d1,d2)*90)*Math.min(1,Math.sqrt(ax*ax+ay*ay)*2.2);
     const m=f*(1-cross*ex*0.85);c[0]*=m*1.04;c[1]*=m*0.97;c[2]*=m*1.02;});return im;},
  how:'편광판 두 장을 돌려 1.5~8스톱을 무단 조절한다. 편리하지만 최대 근처로 돌리면 화면에 어두운 "X자 얼룩"과 마젠타/갈색 캐스트가 생긴다(미리보기 강도 100% 이상에서 재현).',
  use:'다큐·런앤건·웨딩처럼 필터를 갈아 끼울 시간이 없는 현장. 극단값 사용은 금물.',kw:'variable ND filter exposure control, natural daylight exposure',tags:'가변ND,VND,노출,얼룩'},
 {id:'gnd',cat:'exposure',ko:'그라데이션 ND (GND)',en:'Graduated ND 0.9',fn:(im,s,meta)=>{const hz=meta.horizon;eachPx(im,(c,x,y)=>{const t=Math.min(1,Math.max(0,(hz-y)/0.22+0.15));const m=Math.pow(2,-2.2*s*t*t*(3-2*t)/1);c[0]*=m;c[1]*=m;c[2]*=m;});
   perceptual(im,(c,x,y)=>{if(y<hz){const t=Math.min(1,(hz-y)/hz);for(let j=0;j<3;j++)c[j]=sCurve(c[j],0.35*s*t);sat(c,1+0.2*s*t);}});return im;},
  how:'위쪽 절반만 어둡고 아래로 갈수록 투명해지는 ND. 밝은 하늘을 2~3스톱 눌러 구름 디테일을 살리고 땅과 노출을 맞춘다.',
  use:'풍경, 일출·일몰, 하늘이 날아가는 야외 장면, 드라마틱한 하늘.',kw:'graduated ND filter, darkened dramatic sky with rich cloud detail, balanced exposure',tags:'GND,하늘,구름,풍경,노출'},
 {id:'cpl',cat:'exposure',ko:'원형 편광 (CPL)',en:'Circular Polarizer',fn:(im,s,meta)=>{perceptual(im,(c,x,y)=>{const mx=Math.max(c[0],c[1],c[2]),mn=Math.min(c[0],c[1],c[2]);const sv=mx>0?(mx-mn)/mx:0;
   const sky=Math.max(0,Math.min(1,(c[2]-Math.max(c[0],c[1]))*4))*(y<meta.horizon+0.05?1:0.6);
   const glare=y>meta.horizon-0.02?Math.max(0,(mx-0.72)/0.28)*Math.max(0,1-sv*2.2):0;
   const d=1-0.3*s*sky-0.45*s*glare;for(let j=0;j<3;j++)c[j]*=d;sat(c,1+0.28*s+0.25*s*sky);const L=(c[0]+c[1]+c[2])/3;for(let j=0;j<3;j++)c[j]=L+(c[j]-L)*1.04;});return im;},
  how:'특정 방향으로 진동하는 빛(편광)만 걸러낸다. 태양과 90° 방향의 파란 하늘이 짙어지고, 물·유리·잎사귀 표면의 반사 글레어가 사라져 색이 깊어진다.',
  use:'풍경·건축, 물속이 비치는 호수·바다, 자동차 광고(유리 반사 제거), 녹음.',kw:'circular polarizer, deep saturated blue sky, reduced reflections and glare on water and glass, rich foliage color',tags:'편광,CPL,하늘,반사,풍경'},
 {id:'ir720',cat:'exposure',ko:'적외선 720nm',en:'Infrared 720nm',fn:(im,s)=>{const o=clone(im);perceptual(o,(c)=>{const r=c[0],g=c[1],b=c[2];
   const ir=Math.min(1.1,Math.max(0,0.15*r+1.45*g-0.55*b+0.12+Math.max(0,g-r)*0.6));const skyness=Math.max(0,Math.min(1,(b-Math.max(r,g))*3.2+ (b>0.5&&g<b?0.2:0)));
   const base=ir*(1-skyness*0.75);c[0]=base*1.0+skyness*0.06;c[1]=base*0.93+skyness*0.22;c[2]=base*0.9+skyness*0.55;});
   const hl=highlights(o,0.6,1.2);addTo(o,blurIm(hl,10*R(im)),0.5);mixIm(im,o,Math.min(s,1.5));return im;},
  how:'720nm 이상 근적외선만 통과시킨다. 엽록소가 적외선을 강하게 반사해 나무·풀이 눈처럼 하얗게(우드 효과), 하늘과 물은 짙게 변한다. 풀스펙트럼 개조 카메라 + 채널 스왑으로 초현실적 색이 된다.',
  use:'초현실·꿈 장면, 뮤직비디오, 아트필름. 코닥 에어로크롬 적외선 필름 룩과도 연결된다.',kw:'720nm infrared photography, white glowing foliage, dark surreal sky, Wood effect, channel-swapped false color',tags:'적외선,초현실,IR,하얀나무,몽환'},
 {id:'85b',cat:'temp',ko:'85B 웜 필터',en:'85B Warming',fn:(im,s)=>{eachPx(im,c=>{c[0]*=Math.pow(1.12,s);c[1]*=Math.pow(0.92,s);c[2]*=Math.pow(0.6,s);});return im;},
  how:'주황색 변환 필터. 원래 텅스텐(3200K) 필름으로 낮(5600K)에 찍을 때 색을 맞추기 위한 표준 필터. 디지털에선 따뜻한 감성 톤으로 쓴다.',
  use:'따뜻한 회상, 시골·여름 낮, 노스탤지어, 골든아워 강조.',kw:'85B warming filter, warm amber daylight tones, nostalgic summer warmth',tags:'따뜻한,웜,주황,노스탤지어,85B'},
 {id:'80a',cat:'temp',ko:'80A 쿨 필터',en:'80A Cooling',fn:(im,s)=>{eachPx(im,c=>{c[0]*=Math.pow(0.6,s);c[1]*=Math.pow(0.86,s);c[2]*=Math.pow(1.15,s);});return im;},
  how:'파란색 변환 필터. 데이라이트 필름으로 텅스텐 조명 아래 찍을 때 색을 맞추는 필터. 낮 장면에 쓰면 차갑고 냉정한 톤이 된다.',
  use:'차가운 스릴러, 겨울, 병원·실험실, 고독·이별 장면.',kw:'80A cooling filter, cold blue tones, clinical chilly atmosphere',tags:'차가운,쿨,파란,겨울,80A'},
 {id:'d4n',cat:'temp',ko:'데이 포 나이트 (D4N)',en:'Day-for-Night',fn:(im,s)=>{perceptual(im,(c,x,y)=>{const L=0.3*c[0]+0.59*c[1]+0.11*c[2];const t=Math.min(1,s);
   let r=L*0.55,g=L*0.72,b=L*1.05;const hl=Math.max(0,L-0.82)*2.2;r+=hl*0.6;g+=hl*0.65;b+=hl*0.7;
   const ex=Math.pow(0.42,s);r*=ex;g*=ex;b*=ex;const v=1-0.5*Math.pow(Math.hypot((x-0.5)*1.3,y-0.5)/0.75,2);r*=v;g*=v;b*=v;
   c[0]=c[0]+(r-c[0])*t;c[1]=c[1]+(g-c[1])*t;c[2]=c[2]+(b-c[2])*t;});return im;},
  how:'낮에 찍고 2~3스톱 언더 노출 + 저채도 + 블루 틴트로 달밤처럼 만든다. 전통적으로는 블루 필터와 편광 필터를 카메라에 달아 촬영 현장에서 구현했다.',
  use:'조명 설치가 불가능한 넓은 사막·바다의 야간 장면. "매드맥스: 분노의 도로" 야간 장면, 트뤼포의 "아메리카의 밤(1973)".',kw:'day for night, underexposed moonlit blue night look, desaturated, cinematic night exterior',tags:'밤,달빛,야간,매드맥스,데이포나이트'},
 {id:'sepia',cat:'temp',ko:'세피아',en:'Sepia',fn:(im,s)=>{perceptual(im,c=>{const L=0.3*c[0]+0.59*c[1]+0.11*c[2];const r=L*1.07+0.05,g=L*0.86+0.02,b=L*0.62;const t=Math.min(1,0.85*s);c[0]+=(r-c[0])*t;c[1]+=(g-c[1])*t;c[2]+=(b-c[2])*t;});return im;},
  how:'갈색 단색 톤. 원래 은 사진을 세피아 토너로 처리해 보존성을 높인 데서 온 색.',
  use:'과거 회상, 시대극, 서부극, 빛바랜 기억.',kw:'sepia toned, antique brown monochrome, old photograph',tags:'세피아,옛날,회상,갈색,시대극'},
 {id:'coral',cat:'temp',ko:'코랄 틴트',en:'Coral Tint',fn:(im,s)=>{perceptual(im,(c,x,y)=>{const t=0.5*s;c[0]+=(Math.min(1,c[0]*1.08+0.04)-c[0])*t;c[1]+=(c[1]*0.86+0.02-c[1])*t;c[2]+=(c[2]*0.78+0.03-c[2])*t;});return im;},
  how:'산호색(주황-핑크) 컬러 틴트. 해질녘 같은 따뜻함을 화면 전체에 은은하게 입힌다.',
  use:'석양 강조, 여름 휴양지, 로맨스, 피부톤을 건강하게.',kw:'coral tint filter, warm pink-orange sunset cast, romantic summer tone',tags:'코랄,석양,따뜻한,핑크'},
 {id:'diopter',cat:'special',ko:'스플릿 디옵터',en:'Split Diopter',special:'diopter',fn:(im,s,meta)=>{const k=R(im);const w=im.w,h=im.h;const sp=meta.split||0.5;const src=clone(im);const left=blurIm(im,3.5*k*s);const seam=blurIm(im,9*k);
   const sc=1+0.045*s;const cx=sp+(1-sp)/2,cy=0.5;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,fx=x/w;const d=(fx-sp)*w/(18*k);
     if(fx<sp){im.r[i]=left.r[i];im.g[i]=left.g[i];im.b[i]=left.b[i];}
     else{const ux=((fx-cx)/sc+cx)*w,uy=((y/h-cy)/sc+cy)*h;const j=Math.min(h-1,Math.max(0,uy|0))*w+Math.min(w-1,Math.max(0,ux|0));im.r[i]=src.r[j];im.g[i]=src.g[j];im.b[i]=src.b[j];}
     const m=Math.exp(-d*d*1.6)*Math.min(1,s);im.r[i]+=(seam.r[i]-im.r[i])*m;im.g[i]+=(seam.g[i]-im.g[i])*m;im.b[i]+=(seam.b[i]-im.b[i])*m;}return im;},
  how:'렌즈 앞 절반에만 돋보기(+디옵터) 반쪽 렌즈를 붙인다. 한쪽은 가까운 피사체, 다른 쪽은 먼 피사체에 초점이 맞아 "불가능한 심도"가 생기고, 두 영역 사이에 흐린 경계선과 미세한 배율 차이가 남는다.',
  use:'두 인물의 긴장 관계, 전경 소품과 배경 인물 동시 강조. 브라이언 드 팔마("블로우 아웃"), 스필버그 "죠스"가 대표적.',kw:'split diopter shot, two focal planes both in sharp focus, visible soft seam line, De Palma style',tags:'디옵터,이중초점,드팔마,긴장,스플릿'},
 {id:'lowcon',cat:'special',ko:'로우 콘트라스트',en:'Low Contrast',fn:(im,s)=>{const k=R(im);const b=blurIm(im,50*k);const n=im.w*im.h;let m=0;for(let i=0;i<n;i+=7)m+=lum(im.r[i],im.g[i],im.b[i]);m/=n/7;
   for(let i=0;i<n;i++){const t=0.2*s;im.r[i]+=(b.r[i]*0.7+m*0.3)*t*0.9;im.g[i]+=(b.g[i]*0.7+m*0.3)*t*0.9;im.b[i]+=(b.b[i]*0.7+m*0.3)*t*0.9;im.r[i]*=1-t*0.35;im.g[i]*=1-t*0.35;im.b[i]*=1-t*0.35;}return im;},
  how:'화면 속 밝은 빛을 그림자 영역으로 살짝 흘려보내 블랙을 들어 올린다. 하이라이트는 그대로 두고 대비만 낮춰 계조가 부드럽고 필름 같다.',
  use:'70년대 필름 룩, 강한 햇빛 아래 대비 완화, 서정적 드라마.',kw:'low contrast filter, lifted shadows, gentle flat filmic tonality, 1970s film look',tags:'저대비,필름,70년대,부드러운'},
 {id:'halation',cat:'special',ko:'빈티지 소프트 / 할레이션',en:'Vintage Soft / Halation',fn:(im,s)=>{const k=R(im);const hl=highlights(im,0.5,1.2);addTo(im,blurIm(hl,9*k),0.9*s,[1.25,0.32,0.12]);addTo(im,blurIm(hl,26*k),0.6*s,[1.1,0.28,0.1]);
   mixIm(im,blurIm(im,2.2*k),0.3*Math.min(s,1));perceptual(im,c=>{c[0]=c[0]*0.94+0.05*s;c[1]=c[1]*0.95+0.03*s;c[2]=c[2]*0.9+0.03*s;});vignette(im,0.35*s);grain(im,0.05*s,1.4);return im;},
  how:'필름 감광층을 통과한 강한 빛이 필름 뒷면에서 반사돼 하이라이트 주위에 붉은-주황 테두리(할레이션)가 생긴다. 빈티지 렌즈의 낮은 해상력·비네팅까지 결합한 룩.',
  use:'70~90년대 필름 오마주, 레트로 광고, 감성 MV.',kw:'vintage lens softness, red film halation around highlights, vignetting, warm retro film',tags:'할레이션,빈티지,레트로,필름,붉은'},
 {id:'prism',cat:'special',ko:'프리즘 굴절',en:'Prism Refraction',fn:(im,s)=>{const w=im.w,h=im.h;const src=clone(im);const off=0.075*w,offy=-0.02*h;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;const m=Math.max(0,1-(x/w)/0.48)*0.62*s;if(m<=0)continue;
     const sx=(dx)=>{const xx=Math.min(w-1,Math.max(0,(x+off+dx)|0)),yy=Math.min(h-1,Math.max(0,(y-offy)|0));return yy*w+xx;};
     const jr=sx(off*0.12),jg=sx(0),jb=sx(-off*0.12);im.r[i]=im.r[i]*(1-m*0.35)+src.r[jr]*m;im.g[i]=im.g[i]*(1-m*0.35)+src.g[jg]*m;im.b[i]=im.b[i]*(1-m*0.35)+src.b[jb]*m;}
   maskBlur(im,4*R(im)*s,(x)=>Math.max(0,1-x/0.35));return im;},
  how:'렌즈 앞 가장자리에 프리즘(삼각 유리)을 대면 장면 일부가 굴절돼 겹쳐 보이고 색이 분리된다. 핸드헬드로 움직이면 화면이 유동적으로 흔들린다.',
  use:'몽환·환각, 회상, 뮤직비디오, 패션 필름.',kw:'prism lens effect, refracted ghost duplicate, rainbow chromatic fringe on frame edge, dreamy kaleidoscopic',tags:'프리즘,굴절,몽환,환각,MV'},
 {id:'k500t',cat:'film',ko:'코닥 Vision3 500T',en:'Kodak Vision3 500T 5219',fn:(im,s)=>{const k=R(im);const hl=highlights(im,0.5,1.2);addTo(im,blurIm(hl,6*k),0.7*s,[1.3,0.3,0.12]);
   perceptual(im,c=>{const t=Math.min(1.2,s);const L=0.3*c[0]+0.59*c[1]+0.11*c[2];c[0]+=(-0.02+0.06*L)*t;c[1]+=(0.005)*t;c[2]+=(0.05-0.08*L)*t;for(let j=0;j<3;j++)c[j]=sCurve(c[j],0.25*t);sat(c,1-0.08*t);});
   grain(im,0.09*s,1.6);return im;},
  how:'텅스텐(3200K) 밸런스 고감도 컬러 네거티브 필름. 야간 인공광에서 자연스러운 색, 굵은 유기적 그레인, 하이라이트 주변의 붉은 할레이션(특히 렘젯 제거 시)이 특징.',
  use:'필름으로 찍는 야간 도시·실내 장면의 표준. 네온·가로등 아래에서 시네마틱한 질감.',kw:'shot on Kodak Vision3 500T 35mm film, tungsten balanced, red halation around lights, organic film grain, night cinematography',tags:'500T,코닥,필름,할레이션,야간,네온'},
 {id:'k2383',cat:'film',ko:'코닥 2383 프린트',en:'Kodak 2383 Print Film',fn:(im,s)=>{perceptual(im,c=>{const t=Math.min(1.3,s);const L=0.3*c[0]+0.59*c[1]+0.11*c[2];
   mat(c,lerpMat([1.08,-0.06,-0.02,-0.03,1.02,0.01,-0.02,-0.1,1.12],t));for(let j=0;j<3;j++)c[j]=sCurve(c[j],0.55*t);
   const sh=Math.max(0,0.5-L)*2;c[0]-=0.03*sh*t;c[1]+=0.005*sh*t;c[2]+=0.035*sh*t;const hi=Math.max(0,L-0.5)*2;c[0]+=0.03*hi*t;c[2]-=0.04*hi*t;
   for(let j=0;j<3;j++)c[j]=c[j]*0.97+0.01;});return im;},
  how:'극장 상영용 필름 프린트 스톡. 네거티브를 이 필름에 인화해 상영했기 때문에 "영화 같은" 색의 기준이 됐다. 깊고 차가운 블랙, 따뜻한 하이라이트, 진한 대비와 붉은색.',
  use:'디지털 촬영본을 "필름 상영관 룩"으로 만들 때 가장 많이 쓰는 프린트 에뮬레이션 LUT.',kw:'Kodak 2383 print film emulation, rich contrast, deep cool blacks, warm highlights, theatrical film look',tags:'2383,프린트,코닥,LUT,시네마틱'},
 {id:'bleach',cat:'film',ko:'블리치 바이패스 (은잔류)',en:'Bleach Bypass',fn:(im,s)=>{perceptual(im,c=>{const t=Math.min(1.3,s);const L=0.3*c[0]+0.59*c[1]+0.11*c[2];
   const ov=L<0.5?2*L*L:1-2*(1-L)*(1-L);for(let j=0;j<3;j++){let v=c[j]+(L-c[j])*0.6*t;const o=v<0.5?2*v*ov:1-2*(1-v)*(1-ov);c[j]=v+(o-v)*0.75*t;}});return im;},
  how:'현상 과정에서 표백(블리치) 단계를 건너뛰어 은 입자가 컬러 염료 위에 남는다. 흑백 사진을 컬러 위에 겹친 것처럼 저채도·고대비·금속성 톤이 된다.',
  use:'전쟁·범죄·디스토피아. "라이언 일병 구하기", 데이비드 핀처 "세븐"(CCE 공정), "1984".',kw:'bleach bypass look, desaturated high contrast silver metallic tones, gritty war film aesthetic',tags:'블리치,은잔류,전쟁,거친,라이언일병,세븐'},
 {id:'tealorange',cat:'film',ko:'틸 & 오렌지',en:'Teal & Orange',fn:(im,s)=>{perceptual(im,c=>{const t=Math.min(1.3,s);const L=0.3*c[0]+0.59*c[1]+0.11*c[2];
   const warm=Math.max(0,Math.min(1,(c[0]-c[2])*2.5));const tr=0.05+L*0.95;const tealT=[L*0.55,L*0.92,L*1.02],orT=[Math.min(1,L*1.35),L*0.88,L*0.55];
   const m=warm*0.5+Math.max(0,L-0.55)*0.6;const tg=[tealT[0]+(orT[0]-tealT[0])*m,tealT[1]+(orT[1]-tealT[1])*m,tealT[2]+(orT[2]-tealT[2])*m];
   for(let j=0;j<3;j++){c[j]+=(tg[j]-c[j])*0.55*t;c[j]=sCurve(c[j],0.25*t);}sat(c,1+0.15*t);});return im;},
  how:'인간 피부(오렌지)와 보색인 틸(청록)로 그림자·배경을 밀어 인물을 튀어나오게 하는 컬러 그레이딩. 물리 필터가 아닌 DI(디지털 색보정) 룩.',
  use:'할리우드 블록버스터 액션의 표준. "트랜스포머", "매드맥스: 분노의 도로" 등.',kw:'teal and orange color grade, warm skin against teal shadows, Hollywood blockbuster look',tags:'틸오렌지,블록버스터,헐리우드,청록,액션'},
 {id:'techni',cat:'film',ko:'테크니컬러 3-스트립',en:'Technicolor 3-Strip',fn:(im,s)=>{perceptual(im,c=>{const t=Math.min(1.3,s);const r=c[0],g=c[1],b=c[2];
   const nr=r+(r-(g+b)/2)*0.75,ng=g+(g-(r+b)/2)*0.55,nb=b+(b-(r+g)/2)*0.65;c[0]+=(nr-r)*t;c[1]+=(ng-g)*t;c[2]+=(nb-b)*t;sat(c,1+0.25*t);for(let j=0;j<3;j++)c[j]=sCurve(c[j],0.3*t);c[0]+=0.015*t;});return im;},
  how:'빔 스플리터로 빨강·초록·파랑을 흑백 필름 3개에 따로 기록한 뒤 염료를 전사(Dye Transfer)해 인화. 원색이 비현실적으로 진하고 순수하다.',
  use:'1930~50년대 고전 할리우드 컬러. "오즈의 마법사(1939)", "바람과 함께 사라지다(1939)". 웨스 앤더슨식 레트로 화사함.',kw:'three-strip Technicolor look, saturated pure primary colors, dye transfer print, 1939 classic Hollywood',tags:'테크니컬러,고전,원색,화려한,오즈의마법사'},
 {id:'eterna',cat:'film',ko:'후지 이터나',en:'Fuji Eterna',fn:(im,s)=>{perceptual(im,c=>{const t=Math.min(1.3,s);const L=0.3*c[0]+0.59*c[1]+0.11*c[2];sat(c,1-0.3*t);
   for(let j=0;j<3;j++)c[j]=c[j]*(1-0.12*t)+0.05*t;const sh=Math.max(0,0.55-L)*1.8;c[0]-=0.02*sh*t;c[1]+=0.025*sh*t;c[2]+=0.012*sh*t;c[2]+=0.01*t;});grain(im,0.04*s,1.1);return im;},
  how:'후지필름의 영화용 네거티브. 낮은 채도와 부드러운 대비, 그림자의 은은한 녹청색이 특징인 차분하고 서정적인 팔레트.',
  use:'잔잔한 드라마, 아시아 예술영화 감성, 인디 필름 룩. 후지 카메라의 "ETERNA" 필름 시뮬레이션으로도 유명.',kw:'Fuji Eterna film look, low saturation, soft contrast, subtle green-cyan shadows, quiet cinematic drama',tags:'후지,이터나,차분한,저채도,인디'},
 {id:'noir',cat:'film',ko:'모노크롬 누아르',en:'Monochrome Noir (B&W High Contrast)',fn:(im,s)=>{perceptual(im,c=>{const t=Math.min(1.3,s);const L=Math.min(1,0.62*c[0]+0.33*c[1]+0.05*c[2]);let v=sCurve(sCurve(L,0.9*t),0.6*t);
   v=Math.pow(Math.max(0,v),0.85);for(let j=0;j<3;j++)c[j]+=(v-c[j])*Math.min(1,t);});vignette(im,0.45*s);grain(im,0.06*s,1.3);return im;},
  how:'흑백 필름 + 레드 필터 효과(하늘을 어둡게, 피부를 밝게) + 강한 S커브. 깊은 블랙과 날카로운 명암으로 그림자가 이야기를 한다.',
  use:'필름 누아르, 범죄 스릴러, 미스터리. "제3의 사나이", "시민 케인", 현대의 "씬 시티".',kw:'high contrast black and white film noir, deep blacks, hard shadows, red filter monochrome, grain',tags:'흑백,누아르,명암,범죄,탐정'}
];
const CATS={diffusion:'디퓨전·미스트',flare:'플레어·스트릭',exposure:'노출·편광·적외선',temp:'색온도·컬러',special:'특수 광학',film:'필름·시네마 룩'};
const SCENES={
  neon:{ko:'비 오는 네온 밤거리',file:'scene-neon',focus:[0.47,0.52,0.12,0.42],horizon:0.5,split:0.42},
  daylight:{ko:'호숫가 건축 · 낮',file:'scene-daylight',focus:[0.74,0.52,0.22,0.22],horizon:0.54,split:0.55,water:(x,y)=>(y>0.56&&x<0.6)?Math.min(1,(y-0.56)*12):0},
  interior:{ko:'창가 카페 · 실내',file:'scene-interior',focus:[0.6,0.8,0.36,0.22],horizon:0.42,split:0.5}
};
function run(filter,imgData,strength,meta){const im=fromImageData(imgData);const out=filter.fn(im,strength,meta||{focus:[0.5,0.5,0.25,0.3],horizon:0.5,split:0.5});return toImageData(out||im);}
/* lightweight grades used by technique previews */
window.CinemaFX={FILTERS:F,CATS,SCENES,run,fromImageData,toImageData,_:{blurIm,perceptual,sat,sCurve,vignette,grain,eachPx,highlights,addTo,mixIm}};
})();
