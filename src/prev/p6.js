function panel(ctx,x,y,w,h,pal,t,opts){ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.translate(x,y);ctx.scale(w/480,h/270);const c=cam0();Object.assign(c,opts||{});drawWorld(ctx,480,270,c,{t,pal,subjects:(opts&&opts.subs)||[{x:0,z:6}]});ctx.restore();ctx.strokeStyle='rgba(255,196,92,0.6)';ctx.lineWidth=1;ctx.strokeRect(x,y,w,h);}
function txt(ctx,s,x,y,sz,col,al){ctx.font=`700 ${sz}px Pretendard,"Noto Sans KR",sans-serif`;ctx.fillStyle=col||'#fff';ctx.textAlign=al||'center';ctx.textBaseline='alphabetic';ctx.fillText(s,x,y);}
function renderDiagram(ctx,W,H,tech,t,rev){const [fam,k]=tech.a.split(':');ctx.fillStyle='#0c0d10';ctx.fillRect(0,0,W,H);const g=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,W*0.7);g.addColorStop(0,'rgba(255,196,92,0.07)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const p=(t%6)/6,e=ease(clamp(p/0.7,0,1));const fs=Math.max(9,W*0.028);const A='#ffc45c';ctx.lineWidth=2;ctx.strokeStyle=A;ctx.fillStyle=A;const pw=W*0.26,ph=pw*0.5625;
  if(fam==='wr'){const x0=W*0.1,x1=W*0.9,yb=H*0.8;ctx.strokeStyle='rgba(255,255,255,0.25)';ctx.beginPath();ctx.moveTo(x0,yb);ctx.lineTo(x1,yb);ctx.stroke();
    if(k==='logline'||k==='subtext'){const s=k==='logline'?'A [주인공] must [목표] before [위기]':'“괜찮아.”  (속마음: 떠나지 마)';const n=Math.floor(s.length*e);txt(ctx,s.slice(0,n)+(Math.floor(t*2)%2?'▍':''),W/2,H*0.5,fs*1.05);if(k==='subtext'&&p>0.75)txt(ctx,'말 ≠ 의미',W/2,H*0.68,fs,A);}
    else{ctx.strokeStyle=A;ctx.lineWidth=3;ctx.beginPath();const N=60;for(let i=0;i<=N*e;i++){const q=i/N;let v;
      if(k==='threeact')v=q<0.25?0.15+q*0.4:q<0.75?0.25+(q-0.25)*1.1+0.08*Math.sin(q*30):0.8-(q-0.75)*2.2;else if(k==='cliff')v=Math.pow(q,1.6)*0.9;else if(k==='twist')v=q<0.7?q*0.7:0.49-(q-0.7)*1.2+Math.max(0,(q-0.8))*4;else if(k==='hook')v=q<0.08?0.9:0.3+q*0.4;else if(k==='conflict')v=0.3+0.3*Math.abs(Math.sin(q*9))*q;else v=0.2+q*0.5;
      const x=lerp(x0,x1,q),y=yb-v*H*0.6;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();
      if(k==='threeact')['1막 설정','2막 대립','3막 해결'].forEach((s,i)=>txt(ctx,s,lerp(x0,x1,[0.12,0.5,0.88][i]),yb+fs*1.3,fs*0.8,'rgba(255,255,255,0.75)'));
      if(k==='cliff'&&p>0.72){ctx.fillStyle='#000';ctx.fillRect(lerp(x0,x1,0.9),0,W,H);txt(ctx,'TO BE CONTINUED',W*0.5,H*0.3,fs,A);}
      if(k==='hook')txt(ctx,'0–3초 훅!',lerp(x0,x1,0.06)+fs*2.5,H*0.3,fs,A);
      if(k==='twist'&&p>0.72)txt(ctx,'반전!',lerp(x0,x1,0.75),H*0.3,fs,A);
      if(k==='conflict'){txt(ctx,'욕망 →',W*0.25,H*0.32,fs,'#5ae08a');txt(ctx,'← 장애물',W*0.75,H*0.32,fs,'#ff6a6a');}
      if(k==='payoff'){ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(lerp(x0,x1,0.15),yb-H*0.1);ctx.quadraticCurveTo(W/2,H*0.1,lerp(x0,x1,0.85),yb-H*0.42);ctx.stroke();ctx.setLineDash([]);txt(ctx,'복선 SETUP',lerp(x0,x1,0.15),yb+fs*1.3,fs*0.8);txt(ctx,'회수 PAYOFF',lerp(x0,x1,0.85),yb+fs*1.3,fs*0.8);}}
    hud(ctx,W,H,t,null,{fmt:'SCRIPT'});return;}
  switch(fam+':'+k){
  case 'ai:consistency':case 'ai:sheet':{const labels=k==='sheet'?['FRONT','SIDE','BACK']:['SHOT 1','SHOT 2','SHOT 3'];for(let i=0;i<3;i++){const x=W*0.06+i*W*0.31,y=H*0.28;if(k==='sheet'){ctx.fillStyle='#e9e6e0';ctx.fillRect(x,y,pw,ph*1.5);drawPerson(ctx,x+pw/2,y+ph*1.42,ph*0.72,PAL.day,{col:['#2b3a55','#33476a','#1f2b40'][i]},t);}else panel(ctx,x,y,pw,ph,['night','dusk','day'][i],t,{subs:[{x:0,z:5,col:'#2b3a55',label:'★'}]});txt(ctx,labels[i],x+pw/2,y-6,fs*0.75,A);}txt(ctx,'같은 얼굴 · 같은 의상 · 같은 헤어',W/2,H*0.88,fs*0.85,'#ddd');break;}
  case 'ai:i2v':case 'ai:oneshot':case 'ai:firstlast':case 'ai:styleref':{const x1=W*0.08,x2=W*0.66,y=H*0.3;if(k==='oneshot'){ctx.fillStyle='rgba(255,255,255,0.08)';ctx.fillRect(x1,y,pw,ph);txt(ctx,'PROMPT',x1+pw/2,y+ph*0.42,fs*0.8,A);txt(ctx,'1 shot · 1 action',x1+pw/2,y+ph*0.75,fs*0.65,'#ccc');}
      else panel(ctx,x1,y,pw,ph,k==='styleref'?'cyber':'night',0,{});
      panel(ctx,x2,y,pw,ph,k==='styleref'?'cyber':k==='firstlast'?'dusk':'night',k==='i2v'||k==='oneshot'?t:0,k==='firstlast'?{z:2,yaw:0.3}:{z:lerp(-2,2,e)});
      ctx.strokeStyle=A;ctx.fillStyle=A;ctx.beginPath();ctx.moveTo(x1+pw+8,y+ph/2);ctx.lineTo(lerp(x1+pw+8,x2-8,e),y+ph/2);ctx.stroke();arrowHead(ctx,lerp(x1+pw+8,x2-8,e),y+ph/2,0,8);
      txt(ctx,{i2v:'IMAGE → VIDEO',oneshot:'ONE PROMPT = ONE SHOT',firstlast:'FIRST → LAST FRAME',styleref:'STYLE REF → NEW IMAGE'}[k],W/2,H*0.85,fs,A);break;}
  case 'ai:negative':{txt(ctx,'NEGATIVE PROMPT',W/2,H*0.26,fs,A);['extra fingers','garbled text','watermark','flicker'].forEach((s,i)=>{const y=H*0.4+i*H*0.11;txt(ctx,s,W/2,y,fs*0.85,'#ddd');if(e>(i+1)/5){ctx.strokeStyle='#ff4a4a';ctx.beginPath();ctx.moveTo(W*0.32,y-fs*0.35);ctx.lineTo(W*0.68,y-fs*0.35);ctx.stroke();}});break;}
  case 'ai:lipsync':{const m=Math.abs(Math.sin(t*9))*0.8+0.1;ctx.fillStyle='#2a1a1a';ctx.beginPath();ctx.ellipse(W/2,H*0.45,W*0.12,H*0.06*m+2,0,0,TAU);ctx.fill();ctx.strokeStyle='#d07a7a';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#3ad0e6';ctx.lineWidth=1.5;ctx.beginPath();for(let x=W*0.1;x<W*0.9;x+=3){const a=Math.abs(Math.sin(x*0.05+t*9))*H*0.06;ctx.moveTo(x,H*0.72-a);ctx.lineTo(x,H*0.72+a);}ctx.stroke();txt(ctx,'"안녕하세요"',W/2,H*0.88,fs,A);break;}
  case 'ai:aspect':{const rs=[9/16,1,16/9,2.39];const i=Math.floor(t/1.5)%4,j=(i+1)%4;const q=ease(clamp((t%1.5)/0.6,0,1));const r=lerp(rs[i],rs[j],q);let h=H*0.6,w=h*r;if(w>W*0.86){w=W*0.86;h=w/r;}panel(ctx,W/2-w/2,H*0.52-h/2,w,h,'dusk',t,{});txt(ctx,['9:16 숏폼','1:1','16:9','2.39:1 시네마'][q>0.5?j:i],W/2,H*0.92,fs,A);break;}
  case 'ai:inpaint':{panel(ctx,W*0.15,H*0.22,W*0.7,H*0.6,'night',t,{});ctx.setLineDash([5,4]);ctx.strokeStyle='#ff5aa0';ctx.beginPath();ctx.ellipse(W*0.5,H*0.5,W*0.08,H*0.16,0,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=`rgba(255,90,160,${0.25+0.2*Math.sin(t*4)})`;ctx.fill();txt(ctx,'MASK → REGENERATE',W/2,H*0.92,fs,A);break;}
  case 'dir:storyboard':{for(let i=0;i<6;i++){const x=W*0.06+(i%3)*W*0.31,y=H*0.22+Math.floor(i/3)*H*0.36;if(e*6>i)panel(ctx,x,y,pw,ph,i%2?'dusk':'night',t,[{fl:20},{fl:50,z:2},{fl:85,z:3},{y:6,pitch:-0.4},{yaw:0.3},{fl:24,roll:0.2}][i]);txt(ctx,'#'+(i+1),x+4,y+ph+fs,fs*0.7,A,'left');}break;}
  case 'dir:180':{const cx=W/2,cy=H*0.52;ctx.fillStyle='rgba(80,220,120,0.08)';ctx.fillRect(W*0.1,cy,W*0.8,H*0.36);ctx.fillStyle='rgba(255,60,60,0.06)';ctx.fillRect(W*0.1,H*0.2,W*0.8,cy-H*0.2);
    ctx.strokeStyle='rgba(255,255,255,0.45)';ctx.setLineDash([6,5]);ctx.beginPath();ctx.moveTo(W*0.1,cy);ctx.lineTo(W*0.9,cy);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#4aa3ff';ctx.beginPath();ctx.arc(W*0.35,cy,H*0.05,0,TAU);ctx.fill();ctx.fillStyle='#ff7a4a';ctx.beginPath();ctx.arc(W*0.65,cy,H*0.05,0,TAU);ctx.fill();txt(ctx,'A',W*0.35,cy+5,fs*0.9,'#fff');txt(ctx,'B',W*0.65,cy+5,fs*0.9,'#fff');
    const a=Math.PI*(0.15+0.7*((Math.sin(t*0.7)+1)/2));const cross=Math.sin(t*0.35)>0.75;const camx=cx+Math.cos(a)*W*0.3,camy=cy+(cross?-1:1)*Math.sin(a)*H*0.3;ctx.fillStyle=cross?'#ff4a4a':'#5ae08a';ctx.fillRect(camx-8,camy-6,16,12);
    txt(ctx,cross?'✕ 축을 넘음 → 좌우 반전':'✓ 축 한쪽 180° 안에서 촬영',W/2,H*0.95,fs*0.9,cross?'#ff6a6a':'#5ae08a');txt(ctx,'180° LINE',W*0.11,cy-6,fs*0.6,'rgba(255,255,255,0.6)','left');break;}
  case 'dir:reverse':case 'dir:reaction':case 'dir:insert':case 'dir:eyeline':case 'dir:kuleshov':{const i=Math.floor(t/1.4)%(k==='kuleshov'?6:2);
    if(k==='kuleshov'&&i%2===1){ctx.fillStyle='#16110d';ctx.fillRect(0,0,W,H);txt(ctx,['수프 → "배고픔"','관 → "슬픔"','아이 → "사랑"'][(i-1)/2|0],W/2,H/2,fs*1.3,A);}
    else if(k==='insert'&&i===1){ctx.fillStyle='#2a2018';ctx.fillRect(0,0,W,H);ctx.save();ctx.translate(W/2,H/2);ctx.rotate(-0.08);ctx.fillStyle='#efe6d2';ctx.fillRect(-W*0.25,-H*0.25,W*0.5,H*0.5);ctx.fillStyle='#333';for(let l=0;l<5;l++)ctx.fillRect(-W*0.2,-H*0.15+l*H*0.07,W*0.4*(l===4?0.5:1),2);ctx.restore();txt(ctx,'INSERT',W/2,H*0.93,fs,A);}
    else if(k==='eyeline'&&i===1){const c=cam0();c.yaw=0.5;drawWorld(ctx,W,H,c,{t,tower:1,subjects:[]});txt(ctx,'→ 인물이 본 것 (POV)',W/2,H*0.93,fs,A);}
    else{const c=cam0();c.fl=50;c.z=2.5;c.fstop=1.8;c.focus=3.5;const isB=(k==='reverse'||k==='reaction')&&i===1;drawWorld(ctx,W,H,c,{t,dof:true,pal:isB?'dusk':'night',subjects:[{x:isB?0.35:-0.35,z:6,label:isB?'B':'A'},{x:isB?-0.9:0.9,z:3.2,col:'#050506'}]});
      txt(ctx,{reverse:isB?'B ← 화면 왼쪽을 봄':'A → 화면 오른쪽을 봄',reaction:isB?'REACTION · 듣는 사람':'말하는 사람',insert:'WIDE',eyeline:'시선 → 화면 오른쪽',kuleshov:'무표정 얼굴'}[k],W/2,H*0.93,fs,A);}
    break;}
  case 'dir:blocking':case 'dir:mise':{ctx.strokeStyle='rgba(255,255,255,0.15)';ctx.lineWidth=1;ctx.strokeRect(W*0.1,H*0.2,W*0.8,H*0.65);ctx.fillStyle='#3a3020';ctx.fillRect(W*0.12,H*0.22,W*0.12,H*0.04);txt(ctx,'DOOR',W*0.18,H*0.31,fs*0.6,'#aaa');ctx.fillStyle='#2a3a4a';ctx.fillRect(W*0.75,H*0.22,W*0.13,H*0.04);txt(ctx,'WINDOW',W*0.81,H*0.31,fs*0.6,'#aaa');
    if(k==='mise'){[['소파',0.4,0.6],['램프',0.7,0.5],['액자',0.5,0.3],['소품',0.25,0.72]].forEach(([s,x,y],i)=>{if(e*4>i){ctx.fillStyle='rgba(255,196,92,0.25)';ctx.fillRect(W*x-W*0.06,H*y-H*0.05,W*0.12,H*0.1);txt(ctx,s,W*x,H*y+5,fs*0.7);}});break;}
    const path=[[0.18,0.3],[0.4,0.62],[0.8,0.35]];ctx.strokeStyle=A;ctx.setLineDash([5,4]);ctx.beginPath();path.forEach(([x,y],i)=>i?ctx.lineTo(W*x,H*y):ctx.moveTo(W*x,H*y));ctx.stroke();ctx.setLineDash([]);
    const q=e*2;const seg=Math.min(1,Math.floor(q)),f=Math.min(1,q-seg);const a=path[seg],b=path[seg+1];ctx.fillStyle='#4aa3ff';ctx.beginPath();ctx.arc(W*lerp(a[0],b[0],f),H*lerp(a[1],b[1],f),H*0.04,0,TAU);ctx.fill();
    ctx.fillStyle='#fff';ctx.fillRect(W*lerp(0.5,0.6,e)-7,H*0.78,14,10);txt(ctx,'CAM',W*lerp(0.5,0.6,e),H*0.9,fs*0.6);break;}
  default:txt(ctx,tech.en,W/2,H/2,fs,A);}
  hud(ctx,W,H,t,null,{fmt:'PLAN'});}
const FLIP={L2R:'R2L',R2L:'L2R',up:'down',down:'up',fwd:'back',back:'fwd',cw:'ccw',ccw:'cw'};
function render(ctx,W,H,tech,t,opts){opts=opts||{};const rev=!!opts.rev;ctx.save();const fam=tech.a.split(':')[0];
  try{switch(fam){case 'cam':renderCam(ctx,W,H,tech,t,rev);break;case 'size':renderSize(ctx,W,H,tech,t);break;case 'lens':renderLens(ctx,W,H,tech,t,rev);break;case 'light':renderLight(ctx,W,H,tech,t,rev);break;
    case 'grade':renderGrade(ctx,W,H,tech,t);break;case 'tex':renderTex(ctx,W,H,tech,t);break;case 'comp':renderComp(ctx,W,H,tech,t,rev);break;case 'pace':renderPace(ctx,W,H,tech,t);break;
    case 'tr':renderTr(ctx,W,H,tech,t,rev);break;case 'snd':renderSnd(ctx,W,H,tech,t);break;case 'style':renderStyle(ctx,W,H,tech,t);break;default:renderDiagram(ctx,W,H,tech,t,rev);}}catch(err){if(!render._w){console.warn(tech.n,err);render._w=1;}}
  ctx.restore();ctx.setLineDash([]);
  if(opts.dir!==false){let tt=tech;if(rev){const d=Object.assign({},tech);d.darr=FLIP[tech.darr]||tech.darr;const o=tech.dopts&&tech.dopts[1];if(o)d.dk=o[0]+' · ';tt=d;}
    const ph=fam==='cam'?clamp(((t%6)/6-0.08)/0.75,0,1):null;dirOverlay(ctx,W,H,tt,t,ph);}}
const live=new Set();let last=0;
function attach(canvas,tech,opts){opts=opts||{};const dpr=Math.min(window.devicePixelRatio||1,opts.hi?2:1.5);const W=opts.w||480,H=Math.round(W*9/16);canvas.width=W*dpr;canvas.height=H*dpr;
  const item={canvas,ctx:canvas.getContext('2d'),tech,W,H,dpr,vis:!!opts.always,t0:performance.now()-(opts.hi?0:Math.random()*3000),hi:opts.hi,rev:false};
  if(!opts.always&&'IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(en=>{item.vis=en.isIntersecting;}),{rootMargin:'120px'});io.observe(canvas);item.io=io;}else item.vis=true;
  live.add(item);drawItem(item,performance.now());return item;}
function detach(item){if(!item)return;if(item.io)item.io.disconnect();live.delete(item);}
function drawItem(it,now){const ctx=it.ctx;ctx.setTransform(it.dpr,0,0,it.dpr,0,0);render(ctx,it.W,it.H,it.tech,(now-it.t0)/1000,{rev:it.rev});}
let paused=false;document.addEventListener('visibilitychange',()=>{paused=document.hidden;});
function loop(now){requestAnimationFrame(loop);if(paused)return;const grid=now-last>40;if(grid)last=now;for(const it of live){if(!it.canvas.isConnected){detach(it);continue;}if(!it.vis)continue;if(it.hi||grid)drawItem(it,now);}}
requestAnimationFrame(loop);
window.CinemaPreview={attach,detach,render};
})();
