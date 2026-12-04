/* Cinema Atlas — cinematic viewfinder motion previews (Canvas 2D, 2.5D camera) */
(function(){
'use strict';
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const HAS_FILTER=(()=>{try{const c=document.createElement('canvas').getContext('2d');c.filter='blur(2px)';return c.filter==='blur(2px)';}catch(e){return false;}})();
function rnd(seed){let s=seed;return()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};}
const R=rnd(7);const BUILD=[];for(let i=0;i<22;i++){const x=-60+i*5.6+R()*3,z=34+R()*30,w=4+R()*5,h=8+R()*26;const win=[];const cols=Math.max(2,(w/1.1)|0),rows=Math.max(3,(h/1.6)|0);
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)if(R()<0.38)win.push([c/cols,r/rows,R()]);BUILD.push({x,z,w,h,win,hue:R()});}
BUILD.push({x:0,z:46,w:7,h:48,win:[],hue:0.5,tower:1});
const LAMPS=[];for(let i=0;i<6;i++){LAMPS.push({x:-4.2,z:4+i*7});LAMPS.push({x:4.2,z:7.5+i*7});}
const PAL={
 night:{sky:['#070a12','#16213a','#3a2a3c'],ground:'#0b0d12',grid:'rgba(120,150,200,0.10)',bld:'#0c1018',win:['#ffcf7a','#7ad7ff','#ff6fb1'],lamp:'#ffc56b',subj:'#151820',rim:'#ffb347',fog:'rgba(40,50,80,0.25)'},
 day:{sky:['#2f6fb8','#79aee0','#d9e9f5'],ground:'#55624a',grid:'rgba(255,255,255,0.10)',bld:'#8193a6',win:['#cfe6ff','#b8d4f0','#e6f2ff'],lamp:'#ffffff',subj:'#2a2f38',rim:'#fff3d0',fog:'rgba(200,220,240,0.25)'},
 dusk:{sky:['#1b1f3d','#7a3d5c','#f29a4a'],ground:'#1d1715',grid:'rgba(255,190,120,0.12)',bld:'#231b22',win:['#ffd38a','#ffb36b','#ffe3a8'],lamp:'#ffcf8a',subj:'#1a1416',rim:'#ffb86b',fog:'rgba(240,140,90,0.18)'},
 cyber:{sky:['#06020f','#1c0730','#3b0d4a'],ground:'#07040d',grid:'rgba(255,60,200,0.18)',bld:'#0d0716',win:['#ff2fd2','#22f0ff','#8a5cff'],lamp:'#22f0ff',subj:'#0d0b14',rim:'#ff3fd8',fog:'rgba(120,20,160,0.25)',rain:1},
 western:{sky:['#4a7fb5','#e8b77a','#f6d7a0'],ground:'#b48a56',grid:'rgba(90,50,20,0.15)',bld:'#7a5434',win:['#3a2414','#3a2414','#3a2414'],lamp:'#ffffff',subj:'#2b1a10',rim:'#ffd08a',fog:'rgba(230,190,130,0.3)',nolamp:1},
 scifi:{sky:['#05080c','#0d1a24','#1a2c38'],ground:'#0a1116',grid:'rgba(120,220,255,0.18)',bld:'#101a22',win:['#9fe8ff','#e8fbff','#5ad1ff'],lamp:'#bff3ff',subj:'#121a20',rim:'#9fe8ff',fog:'rgba(80,160,200,0.15)'},
 hk:{sky:['#03100c','#0f2a22','#22433a'],ground:'#061210',grid:'rgba(120,255,190,0.12)',bld:'#0a1a15',win:['#ffb347','#5cffb0','#ff5a5a'],lamp:'#f6ff9a',subj:'#0b1411',rim:'#ffd27a',fog:'rgba(30,90,70,0.25)',rain:1},
 noir:{sky:['#050505','#1a1a1a','#3a3a3a'],ground:'#0b0b0b',grid:'rgba(255,255,255,0.08)',bld:'#111',win:['#ddd','#bbb','#999'],lamp:'#fff',subj:'#0a0a0a',rim:'#fff',fog:'rgba(120,120,120,0.2)',rain:1},
 wuxia:{sky:['#c8d4cf','#e4e8e0','#f2f1ea'],ground:'#a9b5a8',grid:'rgba(40,60,50,0.08)',bld:'#4d5f57',win:[],lamp:'#fff',subj:'#1d2622',rim:'#ffffff',fog:'rgba(240,244,238,0.55)',nolamp:1,bamboo:1}
};
function cam0(){return {x:0,y:1.6,z:-2,yaw:0,pitch:0,roll:0,fl:35,focus:8,fstop:2.8};}
function proj(c,W,px,py,pz){const f=c.fl/36*W;const dx=px-c.x,dy=py-c.y,dz=pz-c.z;const cy=Math.cos(c.yaw),sy=Math.sin(c.yaw);const x1=dx*cy-dz*sy,z1=dx*sy+dz*cy;
  const cp=Math.cos(c.pitch),sp=Math.sin(c.pitch);const y2=dy*cp-z1*sp,z2=dy*sp+z1*cp;if(z2<0.08)return null;return {x:x1*f/z2,y:-y2*f/z2,s:f/z2,z:z2};}
function blurFor(c,z,W,on){if(!on||!HAS_FILTER)return 0;const coc=Math.abs(1/z-1/c.focus)*(c.fl*c.fl)/(c.fstop*36*36)*W*0.35;return Math.min(coc,14);}
function drawWorld(ctx,W,H,c,o){o=o||{};const P=PAL[o.pal||'night'];const t=o.t||0;
  ctx.save();ctx.translate(W/2,H/2);ctx.rotate(c.roll||0);
  const f=c.fl/36*W;const hz=Math.tan(c.pitch)*f;const D=Math.hypot(W,H);
  let g=ctx.createLinearGradient(0,hz-H*1.2,0,hz);g.addColorStop(0,P.sky[0]);g.addColorStop(0.6,P.sky[1]);g.addColorStop(1,P.sky[2]);ctx.fillStyle=g;ctx.fillRect(-D,-D*1.5,D*2,D*1.5+hz+1);
  if(o.pal==='night'||!o.pal){const mx=-Math.sin(c.yaw)*f*1.2+W*0.28,my=hz-H*0.55;ctx.fillStyle='rgba(255,240,210,0.9)';ctx.beginPath();ctx.arc(mx,my,W*0.018,0,TAU);ctx.fill();
    const mg=ctx.createRadialGradient(mx,my,0,mx,my,W*0.12);mg.addColorStop(0,'rgba(255,220,170,0.25)');mg.addColorStop(1,'rgba(255,220,170,0)');ctx.fillStyle=mg;ctx.fillRect(mx-W*0.12,my-W*0.12,W*0.24,W*0.24);}
  if(o.pal==='western'){const sx=-Math.sin(c.yaw)*f+W*0.1,sy=hz-H*0.08;const sg=ctx.createRadialGradient(sx,sy,0,sx,sy,W*0.3);sg.addColorStop(0,'rgba(255,240,200,1)');sg.addColorStop(0.1,'rgba(255,200,120,0.7)');sg.addColorStop(1,'rgba(255,160,80,0)');ctx.fillStyle=sg;ctx.fillRect(-D,-D,D*2,D*2);}
  g=ctx.createLinearGradient(0,hz,0,hz+H);g.addColorStop(0,P.fog.replace(/[\d.]+\)$/,'0.9)'));g.addColorStop(0.08,P.ground);g.addColorStop(1,P.ground);ctx.fillStyle=g;ctx.fillRect(-D,hz,D*2,D*1.5);
  ctx.strokeStyle=P.grid;ctx.lineWidth=1;
  for(let gx=-30;gx<=30;gx+=2.5){ctx.beginPath();let pen=false;for(let gz=c.z-2;gz<c.z+90;gz+=1.5){const p=proj(c,W,gx,0,gz);if(!p){pen=false;continue;}if(!pen){ctx.moveTo(p.x,p.y);pen=true;}else ctx.lineTo(p.x,p.y);}ctx.stroke();}
  for(let gz=Math.ceil(c.z/3)*3;gz<c.z+80;gz+=3){ctx.beginPath();let pen=false;for(let gx=-30;gx<=30;gx+=3){const p=proj(c,W,gx,0,gz);if(!p){pen=false;continue;}if(!pen){ctx.moveTo(p.x,p.y);pen=true;}else ctx.lineTo(p.x,p.y);}ctx.stroke();}
  if(P.rain||o.wet){ctx.globalCompositeOperation='lighter';for(const L of LAMPS){const p=proj(c,W,L.x,0,L.z);if(!p)continue;const rg=ctx.createLinearGradient(0,p.y,0,p.y+p.s*3);rg.addColorStop(0,'rgba(255,190,110,0.25)');rg.addColorStop(1,'rgba(255,190,110,0)');ctx.fillStyle=rg;ctx.fillRect(p.x-p.s*0.25,p.y,p.s*0.5,p.s*3);}ctx.globalCompositeOperation='source-over';}
  const objs=[];
  for(const b of BUILD){if(b.tower&&!o.tower)continue;const p=proj(c,W,b.x,0,b.z);if(p)objs.push({z:p.z,k:'b',p,b});}
  if(!P.nolamp)for(const L of LAMPS){const p=proj(c,W,L.x,0,L.z);if(p)objs.push({z:p.z,k:'l',p});}
  if(P.bamboo)for(let i=0;i<26;i++){const bx=-14+i*1.15+Math.sin(i*7)*0.4,bz=7+((i*37)%11);const p=proj(c,W,bx,0,bz);if(p)objs.push({z:p.z,k:'bam',p,i});}
  (o.subjects||[{x:0,z:6}]).forEach((s)=>{const p=proj(c,W,s.x,s.y||0,s.z);if(p)objs.push({z:p.z,k:'s',p,s});});
  (o.props||[]).forEach(pr=>{const p=proj(c,W,pr.x,0,pr.z);if(p)objs.push({z:p.z,k:pr.k,p,pr});});
  objs.sort((a,b)=>b.z-a.z);
  for(const ob of objs){const bl=blurFor(c,ob.z,W,o.dof);if(bl>0.6)ctx.filter=`blur(${bl.toFixed(1)}px)`;const p=ob.p;
    if(ob.k==='b'){const b=ob.b,w=b.w*p.s,h=b.h*p.s;ctx.fillStyle=P.bld;ctx.fillRect(p.x-w/2,p.y-h,w,h);
      if(P.win.length&&w>3){for(const wn of b.win){const col=P.win[(wn[2]*P.win.length)|0];ctx.fillStyle=col;ctx.globalAlpha=0.35+0.6*wn[2];ctx.fillRect(p.x-w/2+wn[0]*w+w*0.02,p.y-h+wn[1]*h+h*0.02,Math.max(1,w*0.05),Math.max(1,h*0.025));}ctx.globalAlpha=1;}
      if(b.tower){ctx.fillStyle='rgba(255,80,80,'+(0.5+0.5*Math.sin(t*3))+')';ctx.beginPath();ctx.arc(p.x,p.y-h,Math.max(1.5,p.s*0.4),0,TAU);ctx.fill();}}
    else if(ob.k==='l'){const hgt=4.6*p.s;ctx.strokeStyle='#202430';ctx.lineWidth=Math.max(1,p.s*0.1);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,p.y-hgt);ctx.stroke();
      ctx.globalCompositeOperation='lighter';const r=Math.max(3,p.s*1.6);const lg=ctx.createRadialGradient(p.x,p.y-hgt,0,p.x,p.y-hgt,r);lg.addColorStop(0,P.lamp);lg.addColorStop(0.15,'rgba(255,200,120,0.5)');lg.addColorStop(1,'rgba(255,170,80,0)');ctx.fillStyle=lg;ctx.fillRect(p.x-r,p.y-hgt-r,r*2,r*2);
      if(o.flare){const fw=W*0.9*Math.min(1,p.s/30);const fg=ctx.createLinearGradient(p.x-fw,0,p.x+fw,0);fg.addColorStop(0,'rgba(60,140,255,0)');fg.addColorStop(0.5,'rgba(120,190,255,0.55)');fg.addColorStop(1,'rgba(60,140,255,0)');ctx.fillStyle=fg;ctx.fillRect(p.x-fw,p.y-hgt-1.5,fw*2,3);}
      ctx.globalCompositeOperation='source-over';}
    else if(ob.k==='bam'){ctx.strokeStyle='rgba(40,70,55,0.85)';ctx.lineWidth=Math.max(1,p.s*0.12);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.quadraticCurveTo(p.x+Math.sin(t+ob.i)*p.s*0.6,p.y-p.s*4,p.x+Math.sin(t*1.3+ob.i)*p.s*1.2,p.y-p.s*9);ctx.stroke();}
    else if(ob.k==='s'){drawPerson(ctx,p.x,p.y,p.s,P,ob.s,t);}
    else if(ob.k==='pillar'){const w=(ob.pr.w||0.8)*p.s;ctx.fillStyle='#050608';ctx.fillRect(p.x-w/2,p.y-12*p.s,w,14*p.s);}
    else if(ob.k==='door'){const w=2.4*p.s,h=3*p.s,th=0.35*p.s;ctx.fillStyle='#07080b';ctx.fillRect(-D,p.y-h-th*8,D+p.x-w/2,h+th*9);ctx.fillRect(p.x+w/2,p.y-h-th*8,D,h+th*9);ctx.fillRect(p.x-w/2,p.y-h-th*8,w,th*8);}
    else if(ob.k==='ridge'){ctx.fillStyle='#04060a';ctx.beginPath();ctx.moveTo(-D,p.y+2);for(let k=-10;k<=10;k++){ctx.lineTo(p.x+k*p.s*1.4,p.y-p.s*(3.2+Math.sin(k*1.7)*0.8));}ctx.lineTo(D,p.y+2);ctx.lineTo(D,D);ctx.lineTo(-D,D);ctx.fill();}
    else if(ob.k==='debris'){ctx.fillStyle='rgba(255,220,180,0.8)';const rr=rnd(3);for(let k=0;k<40;k++){const q=proj(c,W,(rr()-0.5)*4,0.3+rr()*2.4,ob.pr.z+(rr()-0.5)*3);if(q)ctx.fillRect(q.x,q.y,Math.max(1,q.s*0.05),Math.max(1,q.s*0.05));}}
    ctx.filter='none';}
  if(P.rain||o.rain){ctx.strokeStyle='rgba(180,200,255,0.25)';ctx.lineWidth=1;const rr=rnd(11);ctx.beginPath();for(let k=0;k<90;k++){const x=(rr()*2-1)*W*0.7,y=((rr()*H*1.4+t*H*1.6)%(H*1.4))-H*0.7;ctx.moveTo(x,y);ctx.lineTo(x-2,y+10);}ctx.stroke();}
  ctx.restore();
}
function drawPerson(ctx,x,y,s,P,o,t){ctx.save();ctx.translate(x,y);
  const walk=o.walk?Math.sin(t*7):0;const col=o.col||P.subj;
  ctx.fillStyle=col;ctx.beginPath();
  ctx.moveTo(-0.16*s,0);ctx.lineTo(-0.1*s+walk*0.08*s,-0.85*s);ctx.lineTo(0.1*s+walk*0.08*s,-0.85*s);ctx.lineTo(0.16*s,0);ctx.lineTo(0.05*s,0);ctx.lineTo(0,-0.6*s);ctx.lineTo(-0.05*s,0);ctx.fill();
  ctx.beginPath();ctx.moveTo(-0.24*s,-0.75*s);ctx.quadraticCurveTo(-0.28*s,-1.42*s,-0.2*s,-1.46*s);ctx.lineTo(0.2*s,-1.46*s);ctx.quadraticCurveTo(0.28*s,-1.42*s,0.24*s,-0.75*s);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.arc(0,-1.6*s,0.12*s,0,TAU);ctx.fill();
  if(o.umbrella){ctx.strokeStyle='rgba(230,240,255,0.5)';ctx.lineWidth=Math.max(1,s*0.02);ctx.beginPath();ctx.moveTo(0.12*s,-1.2*s);ctx.lineTo(0.12*s,-1.95*s);ctx.stroke();ctx.fillStyle='rgba(220,235,255,0.22)';ctx.beginPath();ctx.ellipse(0.12*s,-1.95*s,0.55*s,0.22*s,0,Math.PI,0);ctx.fill();}
  ctx.strokeStyle=o.rim||P.rim;ctx.globalAlpha=0.85;ctx.lineWidth=Math.max(1,s*0.025);ctx.beginPath();ctx.arc(0,-1.6*s,0.12*s,-1.4,0.5);ctx.moveTo(0.2*s,-1.46*s);ctx.quadraticCurveTo(0.28*s,-1.42*s,0.24*s,-0.75*s);ctx.stroke();ctx.globalAlpha=1;
  if(o.label){ctx.fillStyle='rgba(255,200,90,0.9)';ctx.font=`600 ${Math.max(9,s*0.18)}px Inter,sans-serif`;ctx.textAlign='center';ctx.fillText(o.label,0,-1.85*s);}
  ctx.restore();}
function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function hud(ctx,W,H,t,c,o){o=o||{};const a='rgba(255,196,92,';ctx.save();const m=W*0.035,L=W*0.05;ctx.strokeStyle=a+'0.9)';ctx.lineWidth=Math.max(1.2,W/400);
  [[m,m,1,1],[W-m,m,-1,1],[m,H-m,1,-1],[W-m,H-m,-1,-1]].forEach(([x,y,sx,sy])=>{ctx.beginPath();ctx.moveTo(x,y+sy*L*0.6);ctx.lineTo(x,y);ctx.lineTo(x+sx*L,y);ctx.stroke();});
  ctx.strokeStyle=a+'0.35)';ctx.beginPath();ctx.moveTo(W/2-6,H/2);ctx.lineTo(W/2+6,H/2);ctx.moveTo(W/2,H/2-6);ctx.lineTo(W/2,H/2+6);ctx.stroke();
  const fs=Math.max(8,W*0.022);ctx.font=`600 ${fs}px "JetBrains Mono",ui-monospace,monospace`;ctx.textBaseline='top';
  if(Math.floor(t*2)%2===0){ctx.fillStyle='#ff3b3b';ctx.beginPath();ctx.arc(m+fs*0.4,m+fs*1.1,fs*0.3,0,TAU);ctx.fill();}
  ctx.fillStyle='rgba(255,255,255,0.85)';ctx.fillText('REC',m+fs,m+fs*0.65);
  const fr=Math.floor(t*24);const tc=`00:00:${String(Math.floor(fr/24)%60).padStart(2,'0')}:${String(fr%24).padStart(2,'0')}`;ctx.textAlign='right';ctx.fillStyle=a+'0.95)';ctx.fillText(tc,W-m-fs*0.3,m+fs*0.65);
  ctx.textBaseline='bottom';ctx.textAlign='left';ctx.fillStyle='rgba(255,255,255,0.75)';
  if(c)ctx.fillText(`${Math.round(c.fl)}mm  f/${c.fstop.toFixed(1)}  ISO 800  1/48`,m+fs*0.3,H-m-fs*0.3);
  ctx.textAlign='right';ctx.fillText(o.fmt||'4K · 24p',W-m-fs*0.3,H-m-fs*0.3);
  ctx.restore();}
function letterbox(ctx,W,H,r){const h=(H-W/r)/2;if(h<=0)return;ctx.fillStyle='#000';ctx.fillRect(0,0,W,h);ctx.fillRect(0,H-h,W,h);}
function arrowHead(ctx,x,y,ang,sz){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-Math.cos(ang-0.5)*sz,y-Math.sin(ang-0.5)*sz);ctx.lineTo(x-Math.cos(ang+0.5)*sz,y-Math.sin(ang+0.5)*sz);ctx.closePath();ctx.fill();}
function dirOverlay(ctx,W,H,tech,t,ph){const code=tech.darr;const lbl=(tech.dk||'').split(' · ')[0];const A='#ffc45c';ctx.save();
  const fs=Math.max(9,W*0.026);ctx.font=`700 ${fs}px Pretendard,"Noto Sans KR",sans-serif`;const txt='방향 ▸ '+lbl;const tw=ctx.measureText(txt).width+fs*1.2;
  const px=W/2-tw/2,py=H*0.105;ctx.fillStyle='rgba(8,8,10,0.62)';ctx.strokeStyle='rgba(255,196,92,0.7)';ctx.lineWidth=1;rr(ctx,px,py,tw,fs*1.7,fs*0.85);ctx.fill();ctx.stroke();
  ctx.fillStyle=A;ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(txt,W/2,py+fs*0.87);
  ctx.strokeStyle=A;ctx.fillStyle=A;ctx.lineWidth=Math.max(2,W/170);ctx.globalAlpha=0.9;ctx.shadowColor='rgba(0,0,0,0.6)';ctx.shadowBlur=4;
  const cx=W/2,cy=H*0.78,k=W*0.12,p=ph==null?(t%2)/2:ph;const hs=W*0.025;
  if(code==='L2R'||code==='R2L'){const s=code==='L2R'?1:-1;const x0=cx-s*k*1.3,x1=cx+s*k*1.3;const xm=lerp(x0,x1,ease(p));ctx.beginPath();ctx.moveTo(x0,cy);ctx.lineTo(xm,cy);ctx.stroke();arrowHead(ctx,xm+s*hs*0.3,cy,s>0?0:Math.PI,hs);
    ctx.font=`700 ${fs*0.8}px sans-serif`;ctx.fillText(s>0?'L':'R',x0-s*fs,cy);ctx.fillText(s>0?'R':'L',x1+s*fs*1.2,cy);}
  else if(code==='up'||code==='down'){const s=code==='up'?-1:1;const x=W*0.9,y0=H*0.5-s*H*0.22,y1=H*0.5+s*H*0.22;const ym=lerp(y0,y1,ease(p));ctx.beginPath();ctx.moveTo(x,y0);ctx.lineTo(x,ym);ctx.stroke();arrowHead(ctx,x,ym+s*hs*0.3,s<0?-Math.PI/2:Math.PI/2,hs);
    ctx.font=`700 ${fs*0.75}px sans-serif`;ctx.fillText(s<0?'UP':'DOWN',x,y1+s*fs);}
  else if(code==='fwd'||code==='back'||code==='in'){const inward=code!=='back';for(let i=0;i<3;i++){const q=((t*0.8+i/3)%1);const sc=inward?1-q:q;ctx.globalAlpha=0.9*(1-Math.abs(q-0.5)*1.6);const w=k*0.7*sc+4,y=cy-H*0.04;ctx.beginPath();ctx.moveTo(cx-w,y+w*0.35);ctx.lineTo(cx,y-w*0.15);ctx.lineTo(cx+w,y+w*0.35);ctx.stroke();}
    ctx.globalAlpha=0.95;ctx.font=`700 ${fs*0.8}px sans-serif`;ctx.fillText(code==='back'?'▼ 후퇴 · BACK':(code==='in'?'▶ 확대 · TIGHTER ◀':'▲ 전진 · FORWARD'),cx,cy+H*0.075);}
  else if(code==='cw'||code==='ccw'){const s=code==='cw'?1:-1;const r=Math.min(W,H)*0.1,x=W*0.88,y=H*0.32;const a0=-Math.PI/2,a1=a0+s*TAU*0.8*ease(p);ctx.beginPath();ctx.arc(x,y,r,a0,a1,s<0);ctx.stroke();arrowHead(ctx,x+Math.cos(a1)*r,y+Math.sin(a1)*r,a1+s*Math.PI/2,hs);
    ctx.font=`700 ${fs*0.8}px sans-serif`;ctx.fillText(s>0?'CW':'CCW',x,y);}
  else if(code==='f2b'){const x=W*0.88,y0=H*0.68,y1=H*0.36;const q=(Math.sin(t*1.05)+1)/2;const ym=lerp(y0,y1,ease(q));ctx.font=`700 ${fs*0.72}px sans-serif`;ctx.fillText('전경 F',x,y0+fs);ctx.fillText('배경 B',x,y1-fs);ctx.beginPath();ctx.moveTo(x,y0);ctx.lineTo(x,y1);ctx.globalAlpha=0.35;ctx.stroke();ctx.globalAlpha=1;ctx.beginPath();ctx.arc(x,ym,hs*0.5,0,TAU);ctx.fill();}
  else if(/^(side45|side90|back|front|top|diag)$/.test(code)){const x=W*0.87,y=H*0.34,r=H*0.12;ctx.shadowBlur=0;ctx.fillStyle='rgba(0,0,0,0.55)';ctx.beginPath();ctx.arc(x,y,r*1.3,0,TAU);ctx.fill();ctx.strokeStyle='rgba(255,196,92,0.4)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke();
    ctx.fillStyle=A;ctx.beginPath();ctx.arc(x,y,r*0.16,0,TAU);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(x-r*0.14,y+r*0.92,r*0.28,r*0.18);
    const ang={side45:-Math.PI*0.75,side90:Math.PI,back:-Math.PI/2,front:Math.PI/2+0.25,top:-Math.PI/2+0.01,diag:-Math.PI*0.8}[code]+Math.sin(t*0.8)*0.1;const lx=x+Math.cos(ang)*r,ly=y+Math.sin(ang)*r;
    ctx.fillStyle='#fff6d0';ctx.beginPath();ctx.arc(lx,ly,r*0.17,0,TAU);ctx.fill();ctx.strokeStyle=A;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(x+Math.cos(ang)*r*0.32,y+Math.sin(ang)*r*0.32);ctx.stroke();ctx.fillStyle=A;arrowHead(ctx,x+Math.cos(ang)*r*0.3,y+Math.sin(ang)*r*0.3,ang+Math.PI,hs*0.7);
    ctx.font=`600 ${fs*0.6}px sans-serif`;ctx.fillStyle='rgba(255,255,255,0.8)';ctx.fillText('빛 방향 (TOP VIEW)',x,y-r*1.45);}
  else if(code==='split'){ctx.font=`700 ${fs*0.85}px sans-serif`;ctx.fillText('◀ 근경 초점',W*0.25,cy);ctx.fillText('원경 초점 ▶',W*0.75,cy);ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(W/2,H*0.22);ctx.lineTo(W/2,H*0.86);ctx.stroke();ctx.setLineDash([]);}
  else if(code==='time'){const x0=W*0.3,x1=W*0.7,y=H*0.2+fs*2.2;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(lerp(x0,x1,p),y);ctx.stroke();arrowHead(ctx,lerp(x0,x1,p)+hs*0.3,y,0,hs*0.7);}
  else if(code==='shake'){const j=Math.sin(t*23)*W*0.008;[[0,-1],[0,1],[-1,0],[1,0]].forEach(([dx,dy])=>{const x=W*0.88+dx*W*0.04+j,y=H*0.32+dy*W*0.04;arrowHead(ctx,x,y,Math.atan2(dy,dx),hs*0.7);});}
  ctx.restore();}
function minimap(ctx,W,H,c,subs){const w=W*0.17,h=w*0.62,x=W*0.035+2,y=H*0.62;ctx.save();ctx.fillStyle='rgba(0,0,0,0.55)';ctx.strokeStyle='rgba(255,196,92,0.5)';ctx.lineWidth=1;ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h);
  ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();const sx=v=>x+w/2+v*w/24,sz=v=>y+h-4-(v+4)*h/22;ctx.fillStyle='#ffc45c';(subs||[{x:0,z:6}]).forEach(s=>{ctx.beginPath();ctx.arc(sx(s.x),sz(s.z),2.5,0,TAU);ctx.fill();});
  const X=sx(c.x),Z=sz(c.z);const ang=-Math.PI/2+c.yaw;const fov=Math.atan(18/c.fl);ctx.fillStyle='rgba(255,196,92,0.2)';ctx.beginPath();ctx.moveTo(X,Z);ctx.lineTo(X+Math.cos(ang-fov)*h*0.9,Z+Math.sin(ang-fov)*h*0.9);ctx.lineTo(X+Math.cos(ang+fov)*h*0.9,Z+Math.sin(ang+fov)*h*0.9);ctx.fill();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(X,Z,3,0,TAU);ctx.fill();ctx.font=`600 ${Math.max(7,W*0.016)}px sans-serif`;ctx.fillStyle='rgba(255,255,255,0.7)';ctx.fillText('TOP VIEW',x+3,y+Math.max(8,W*0.02));ctx.restore();}
/* left/right reversal support for direction variants (combo / modal toggle) */
function camRecipe(kind,t,rev){const c=cam0();const ph=(t%6)/6;let e=ease(clamp((ph-0.08)/0.75,0,1));if(rev)e=1-e;let o={dof:false,subjects:[{x:0,z:6,umbrella:1}]};let mm=true;
  switch(kind){
  case 'push':c.z=lerp(-7,2.6,e);c.pitch=-0.02;break;
  case 'pull':c.z=lerp(2.8,-12,e);break;
  case 'pan':c.z=-3;c.yaw=lerp(-0.75,0.75,e);o.subjects=[{x:-3,z:6,label:'A'},{x:3.5,z:7,label:'B'}];break;
  case 'truck':c.z=-1;c.x=lerp(-5,5,e);o.props=[{k:'pillar',x:-2,z:1.2,w:0.5},{k:'pillar',x:2.5,z:1.6,w:0.5}];break;
  case 'follow':{const sz=lerp(4,22,ph);o.subjects=[{x:0,z:sz,walk:1}];c.z=sz-4.2;c.y=1.7+Math.sin(t*7)*0.03;break;}
  case 'ots':o.subjects=[{x:0.2,z:7},{x:-0.6,z:2.4,col:'#050506'}];c.z=0.6;c.x=-0.2+Math.sin(t*0.6)*0.15;o.dof=true;c.focus=6.4;c.fstop=1.8;c.fl=50;break;
  case 'wipe':c.z=-1;c.x=lerp(-3,3,e);o.props=[{k:'pillar',x:0,z:0.5,w:1.6}];o.pal=c.x>0?'dusk':'night';break;
  case 'tilt':c.z=1.5;c.y=1.2;c.pitch=lerp(-0.42,0.62,e);o.tower=1;break;
  case 'crane':c.z=-3;c.y=lerp(0.6,11,e);c.pitch=lerp(0.03,-0.36,e);break;
  case 'orbit':{const a=lerp(-1.1,1.1,e);c.x=Math.sin(a)*6;c.z=6-Math.cos(a)*6;c.yaw=-a;break;}
  case 'dollyzoom':{c.z=lerp(-1,-14,e);c.fl=35*(6-c.z)/7;break;}
  case 'macro':c.z=lerp(2.4,4.9,e);c.fl=90;o.dof=true;c.focus=Math.max(0.5,6-c.z);break;
  case 'steadicam':{const sz=lerp(6,26,ph);o.subjects=[{x:0,z:sz,walk:1}];c.z=sz-3.6;c.x=Math.sin(t*0.7)*0.3;o.props=[{k:'door',x:0,z:14}];break;}
  case 'riseorbit':{const a=lerp(-0.9,1.3,e);c.x=Math.sin(a)*6.5;c.z=6-Math.cos(a)*6.5;c.yaw=-a;c.y=lerp(1.2,9,e);c.pitch=-Math.atan((c.y-1)/6.5);break;}
  case 'aerial':c.z=lerp(-1,6,e);c.y=lerp(0.8,14,e);c.pitch=lerp(0.05,-0.22,e);o.props=[{k:'ridge',x:0,z:2}];o.pal='dusk';break;
  case 'lowangle':c.y=0.3;c.z=lerp(2.5,3.4,e);c.pitch=0.42;c.fl=20;o.tower=1;break;
  case 'dutch':c.z=0;c.roll=lerp(0,0.38,e);break;
  case 'pov':c.z=lerp(-4,8,ph);c.y=1.6+Math.sin(t*7)*0.04;c.yaw=Math.sin(t*0.9)*0.08;o.subjects=[{x:1.5,z:14}];o.hands=1;break;
  case 'handheld':c.z=1;c.yaw=Math.sin(t*2.3)*0.02+Math.sin(t*5.1)*0.01;c.pitch=Math.sin(t*3.1)*0.015;c.roll=Math.sin(t*1.7)*0.02;c.fl=40;break;
  case 'whip':{c.z=-2;let k=clamp((ph-0.4)/0.15,0,1);if(rev)k=1-k;c.yaw=lerp(-0.9,0.9,ease(k));o.subjects=[{x:-5,z:6,label:'A'},{x:5,z:6,label:'B'}];o.motion=Math.sin(k*Math.PI);break;}
  case 'fpv':c.z=lerp(-8,40,ph);c.y=lerp(4,0.7,Math.sin(ph*Math.PI));c.roll=Math.sin(t*1.4)*0.35;c.yaw=Math.sin(t*1.4)*0.15;c.fl=18;o.subjects=[];break;
  case 'crashzoom':{c.z=-2;const k=clamp((ph-0.45)/0.08,0,1);c.fl=lerp(24,150,k*k);break;}
  case 'snorricam':c.z=3.2;c.roll=Math.sin(t*1.6)*0.22;c.yaw=Math.sin(t*1.1)*0.18;c.pitch=Math.sin(t*1.9)*0.05;o.subjects=[];o.locked=1;c.fl=24;break;
  case 'roll':c.z=1;c.roll=e*TAU;break;
  case 'passthrough':c.z=lerp(-6,10,e);o.props=[{k:'door',x:0,z:3}];o.subjects=[{x:0,z:13}];break;
  case 'bullettime':{const a=lerp(-1.4,1.4,e);c.x=Math.sin(a)*5;c.z=6-Math.cos(a)*5;c.yaw=-a;o.subjects=[{x:0,z:6,y:0.5}];o.props=[{k:'debris',x:0,z:6}];break;}
  case 'eyelevel':case 'highangle':case 'shoulder':case 'hiplevel':case 'knee':case 'ground':{const HT={eyelevel:1.6,highangle:4.4,shoulder:1.42,hiplevel:1.0,knee:0.5,ground:0.1};let h=HT[kind];if(rev)h=kind==='eyelevel'?1.42:kind==='shoulder'?1.6:kind==='highangle'?0.45:Math.min(4.4,3.2-h);
    const q=ease(clamp((ph-0.05)/0.5,0,1));c.y=lerp(1.6,h,q);c.z=kind==='ground'?1.2:2.2;c.x=Math.sin(t*0.4)*0.08;c.fl=kind==='ground'?24:35;
    if(kind==='ground'){const sz=rev?lerp(4,12,ph):lerp(12,4.2,ph);o.subjects=[{x:0,z:sz,walk:1}];c.pitch=Math.atan2(0.5-c.y,sz-c.z);}
    else{o.subjects=[{x:0,z:6.2}];const ty=kind==='hiplevel'&&!rev?1.05:1.5;c.pitch=Math.atan2(ty-c.y,6.2-c.z);}
    o.dof=true;c.focus=6.2-c.z;c.fstop=2.8;o.angleMeter=c.y;break;}
  case 'pedestal':c.z=1.2;c.y=lerp(0.4,4.2,e);c.pitch=0;o.tower=1;break;
  case 'zoom':c.z=-3;c.fl=lerp(24,120,e);c.x=0;o.tower=1;break;
  case 'whiptilt':{c.z=1.2;let k=clamp((ph-0.4)/0.15,0,1);if(rev)k=1-k;c.pitch=lerp(0.75,-0.25,ease(k));o.tower=1;o.vmotion=Math.sin(k*Math.PI);break;}
  case 'slider':c.z=2;c.x=lerp(-0.9,0.9,e);o.props=[{k:'pillar',x:0.4,z:3.1,w:0.18}];o.dof=true;c.focus=4;c.fstop=2;c.fl=50;break;
  case 'gimbal':{const sz=lerp(5,20,ph);o.subjects=[{x:0,z:sz,walk:1}];c.z=rev?sz+3.2:sz-3.2;if(rev)c.yaw=Math.PI;c.y=1.15+Math.sin(t*1.3)*0.04;c.x=Math.sin(t*0.5)*0.5;o.props=[{k:'pillar',x:-2.2,z:sz+1,w:0.4},{k:'pillar',x:2.2,z:sz+5,w:0.4}];break;}
  case 'jib':c.z=-2;c.y=lerp(0.8,5,e);c.x=lerp(-1.6,1.6,e);c.pitch=lerp(0.04,-0.32,e);c.yaw=-c.x*0.1;break;
  case 'cablecam':c.y=7.5;c.z=rev?lerp(14,-8,ph):lerp(-8,14,ph);c.pitch=-0.42;c.fl=24;o.subjects=[{x:-2,z:8},{x:1.2,z:10},{x:0,z:13},{x:2.4,z:16},{x:-1,z:19}];break;
  case 'moco':{const pass=Math.floor(t/6)%2;c.z=lerp(-4,1.5,e);c.x=lerp(-1.2,1.2,e);c.yaw=-c.x*0.06;o.subjects=pass?[{x:-0.9,z:6,label:'PASS 1'},{x:0.9,z:6,label:'PASS 2',col:'#2a2430'}]:[{x:-0.9,z:6,label:'PASS 1'}];break;}
  case 'oth':{const s=rev?-1:1;o.subjects=[{x:0.35*s,z:6.6},{x:-0.75*s,z:2.0,col:'#050506'}];c.z=0.2;c.y=1.0;c.x=-0.25*s+Math.sin(t*0.6)*0.08;c.pitch=0.07;o.dof=true;c.focus=6.4;c.fstop=1.8;c.fl=40;break;}
  case 'topdown':mm=false;break;
  default:c.z=0;}
  return {c,o,mm,ph};}
function drawTopdown(ctx,W,H,t){ctx.save();ctx.fillStyle='#14161b';ctx.fillRect(0,0,W,H);ctx.translate(W/2,H/2);ctx.rotate(t*0.08);const s=W/14;
  ctx.strokeStyle='rgba(255,255,255,0.05)';for(let i=-12;i<=12;i++){ctx.beginPath();ctx.moveTo(i*s,-W);ctx.lineTo(i*s,W);ctx.stroke();}
  ctx.fillStyle='#e8e2d6';ctx.fillRect(-W,-s*0.8,W*2,s*1.6);for(let i=-8;i<=8;i++){ctx.fillStyle='#1b1d22';ctx.fillRect(i*s*1.1-s*0.3,-s*0.8,s*0.6,s*1.6);}
  ctx.fillStyle='rgba(0,0,0,0.45)';ctx.beginPath();ctx.ellipse(s*1.2,s*0.4,s*1.4,s*0.28,0.35,0,TAU);ctx.fill();
  ctx.fillStyle='#d24b3e';ctx.beginPath();ctx.arc(0,0,s*0.7,0,TAU);ctx.fill();ctx.fillStyle='#2a1a16';ctx.beginPath();ctx.arc(0,0,s*0.28,0,TAU);ctx.fill();ctx.restore();}
function fade(ctx,W,H,ph){const a=ph>0.94?(ph-0.94)/0.06:ph<0.03?1-ph/0.03:0;if(a>0){ctx.fillStyle=`rgba(0,0,0,${a})`;ctx.fillRect(0,0,W,H);}}
let tmpC=null;function tmp(W,H){if(!tmpC)tmpC=document.createElement('canvas');if(tmpC.width!==W||tmpC.height!==H){tmpC.width=W;tmpC.height=H;}return tmpC;}
function motionSmear(ctx,W,H,k){const tc=tmp(ctx.canvas.width,ctx.canvas.height);const tx=tc.getContext('2d');tx.setTransform(1,0,0,1,0,0);tx.clearRect(0,0,tc.width,tc.height);tx.drawImage(ctx.canvas,0,0);
  ctx.save();ctx.setTransform(1,0,0,1,0,0);for(let i=1;i<=6;i++){ctx.globalAlpha=0.22;ctx.drawImage(tc,i*k*tc.width*0.03,0);ctx.drawImage(tc,-i*k*tc.width*0.03,0);}ctx.restore();}
function zoomBlur(ctx,k){const tc=tmp(ctx.canvas.width,ctx.canvas.height);const tx=tc.getContext('2d');tx.setTransform(1,0,0,1,0,0);tx.drawImage(ctx.canvas,0,0);ctx.save();ctx.setTransform(1,0,0,1,0,0);
  for(let i=1;i<=5;i++){const s=1+i*0.03*k;ctx.globalAlpha=0.18;ctx.drawImage(tc,tc.width*(1-s)/2,tc.height*(1-s)/2,tc.width*s,tc.height*s);}ctx.restore();}
function vSmear(ctx,k){const tc=tmp(ctx.canvas.width,ctx.canvas.height);const tx=tc.getContext('2d');tx.setTransform(1,0,0,1,0,0);tx.clearRect(0,0,tc.width,tc.height);tx.drawImage(ctx.canvas,0,0);
  ctx.save();ctx.setTransform(1,0,0,1,0,0);for(let i=1;i<=6;i++){ctx.globalAlpha=0.22;ctx.drawImage(tc,0,i*k*tc.height*0.04);ctx.drawImage(tc,0,-i*k*tc.height*0.04);}ctx.restore();}
function angleMeter(ctx,W,H,y){const x=W*0.93,top=H*0.2,bot=H*0.72;ctx.save();ctx.fillStyle='rgba(0,0,0,0.5)';ctx.fillRect(x-W*0.035,top-H*0.05,W*0.07,bot-top+H*0.1);ctx.strokeStyle='rgba(255,255,255,0.35)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,bot);ctx.stroke();
  const fs=Math.max(7,W*0.015);ctx.font=`600 ${fs}px sans-serif`;ctx.fillStyle='rgba(255,255,255,0.6)';ctx.textAlign='center';const Y=v=>lerp(bot,top,clamp(v/4.6,0,1));
  [['눈',1.6],['어깨',1.42],['허리',1.0],['무릎',0.5],['바닥',0.08]].forEach(([l,v])=>{ctx.fillRect(x-4,Y(v),8,1);ctx.fillText(l,x-W*0.022,Y(v)+fs*0.35);});
  ctx.fillStyle='#ffc45c';ctx.beginPath();ctx.arc(x,Y(y),Math.max(3,W*0.008),0,TAU);ctx.fill();ctx.fillText('CAM',x,top-H*0.02);ctx.restore();}
function renderCam(ctx,W,H,tech,t,rev){const kind=tech.a.split(':')[1];if(kind==='topdown'){drawTopdown(ctx,W,H,t);hud(ctx,W,H,t,{fl:24,fstop:5.6});return;}
  const r=camRecipe(kind,t,rev);const c=r.c,o=r.o;o.t=t;if(!o.pal)o.pal='night';drawWorld(ctx,W,H,c,o);
  if(o.locked){drawPerson(ctx,W/2,H*1.02,W*0.38,PAL.night,{},t);}
  if(o.hands){ctx.fillStyle='#1a1512';ctx.beginPath();ctx.ellipse(W*0.3,H*1.02,W*0.08,H*0.14,0.4,0,TAU);ctx.ellipse(W*0.7,H*1.02,W*0.08,H*0.14,-0.4,0,TAU);ctx.fill();}
  if(o.motion>0.05){motionSmear(ctx,W,H,o.motion);}
  if(o.vmotion>0.05){vSmear(ctx,o.vmotion);}
  if(o.angleMeter!=null){angleMeter(ctx,W,H,o.angleMeter);}
  if(kind==='crashzoom'){const k=clamp(((t%6)/6-0.45)/0.08,0,1);if(k>0&&k<1)zoomBlur(ctx,0.5);}
  fade(ctx,W,H,r.ph);hud(ctx,W,H,t,c);if(r.mm)minimap(ctx,W,H,c,o.subjects);}
function eyeDetail(ctx,W,H,t){ctx.save();const cx=W/2,cy=H/2,r=H*0.42;const g=ctx.createRadialGradient(cx,cy,0,cx,cy,W*0.6);g.addColorStop(0,'#3a2a26');g.addColorStop(1,'#0b0b0e');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#e9e4de';ctx.beginPath();ctx.ellipse(cx,cy,r*1.7,r*0.75,0,0,TAU);ctx.fill();const ig=ctx.createRadialGradient(cx,cy,r*0.15,cx,cy,r*0.62);ig.addColorStop(0,'#0d0806');ig.addColorStop(0.3,'#5a3a1c');ig.addColorStop(0.8,'#2a5a52');ig.addColorStop(1,'#0e1e1c');ctx.fillStyle=ig;ctx.beginPath();ctx.arc(cx,cy,r*0.62,0,TAU);ctx.fill();
  const pr=r*(0.2+0.04*Math.sin(t*1.3));ctx.fillStyle='#000';ctx.beginPath();ctx.arc(cx,cy,pr,0,TAU);ctx.fill();ctx.fillStyle='rgba(255,255,255,0.85)';ctx.beginPath();ctx.arc(cx-r*0.22,cy-r*0.22,r*0.08,0,TAU);ctx.fill();
  ctx.strokeStyle='#1a1210';ctx.lineWidth=r*0.18;ctx.beginPath();ctx.ellipse(cx,cy,r*1.75,r*0.8,0,Math.PI*1.05,Math.PI*1.95);ctx.stroke();ctx.restore();}
function renderSize(ctx,W,H,tech,t){const N=parseFloat(tech.a.split(':')[1]);const c=cam0();c.z=0;const d=6;
  c.fl=(0.9*H/(1.75/N))*d/W*36;const tgt=N>1.3?1.58:N>0.9?1.3:N>0.5?1.1:0.9;c.y=tgt;c.fstop=N>1?1.8:4;c.focus=6;c.x=Math.sin(t*0.5)*0.05/N;
  const two=/Two Shot/.test(tech.en);const subs=two?[{x:-0.45,z:6},{x:0.45,z:6,col:'#2a2430'}]:[{x:0,z:6,umbrella:N<1?1:0}];
  if(N>=3)eyeDetail(ctx,W,H,t);else drawWorld(ctx,W,H,c,{t,dof:true,subjects:subs,pal:'night'});hud(ctx,W,H,t,c);
  const sizes=[['EWS',0.18],['FS',0.42],['MS',0.7],['MCU',1.15],['CU',1.6],['ECU',3.2]];let best=0;sizes.forEach((s,i)=>{if(Math.abs(Math.log(s[1]/N))<Math.abs(Math.log(sizes[best][1]/N)))best=i;});
  const gx=W*0.25,gw=W*0.5,gy=H*0.9;ctx.save();ctx.font=`700 ${Math.max(8,W*0.02)}px sans-serif`;ctx.textAlign='center';
  sizes.forEach((s,i)=>{const x=gx+gw*i/(sizes.length-1);ctx.fillStyle=i===best?'#ffc45c':'rgba(255,255,255,0.35)';ctx.fillText(s[0],x,gy);});ctx.restore();}
function bulge(ctx,amt){const cv=ctx.canvas;const tc=tmp(cv.width,cv.height);const tx=tc.getContext('2d');tx.setTransform(1,0,0,1,0,0);tx.drawImage(cv,0,0);const W=cv.width,H=cv.height,R=Math.hypot(W,H)/2;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);const N=14;for(let i=N;i>=1;i--){const r=R*i/N;const s=1+amt*(1-Math.pow(i/N,2));ctx.save();ctx.beginPath();ctx.arc(W/2,H/2,r,0,TAU);ctx.clip();ctx.drawImage(tc,W/2-W*s/2,H/2-H*s/2,W*s,H*s);ctx.restore();}
  const vg=ctx.createRadialGradient(W/2,H/2,R*0.55,W/2,H/2,R);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,'+(amt>0.3?0.95:0.5)+')');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);ctx.restore();}
function postBlur(ctx,css,mask,alpha,mode){if(!HAS_FILTER)return;const tc=tmp(ctx.canvas.width,ctx.canvas.height),tx=tc.getContext('2d');tx.setTransform(1,0,0,1,0,0);tx.clearRect(0,0,tc.width,tc.height);tx.filter=css;tx.drawImage(ctx.canvas,0,0);tx.filter='none';
  if(mask){tx.globalCompositeOperation='destination-out';const g=tx.createLinearGradient(0,0,0,tc.height);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(0.42,'rgba(0,0,0,1)');g.addColorStop(0.58,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');tx.fillStyle=g;tx.fillRect(0,0,tc.width,tc.height);tx.globalCompositeOperation='source-over';}
  ctx.save();ctx.setTransform(1,0,0,1,0,0);if(mode)ctx.globalCompositeOperation=mode;ctx.globalAlpha=alpha||1;ctx.drawImage(tc,0,0);ctx.restore();}
function vig(ctx,W,H,k){const g=ctx.createRadialGradient(W/2,H/2,H*0.3,W/2,H/2,Math.hypot(W,H)*0.55);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,'+k+')');ctx.save();ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore();}
function maskedBlur(ctx,css,maskFn){if(!HAS_FILTER)return;const cv=ctx.canvas;const tc=tmp(cv.width,cv.height),tx=tc.getContext('2d');tx.setTransform(1,0,0,1,0,0);tx.clearRect(0,0,tc.width,tc.height);tx.filter=css;tx.drawImage(cv,0,0);tx.filter='none';
  tx.globalCompositeOperation='destination-in';maskFn(tx,tc.width,tc.height);tx.globalCompositeOperation='source-over';ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(tc,0,0);ctx.restore();}
function edgeBlur(ctx,W,H,x,y,r0,r1,css,t){const d=ctx.canvas.width/W;maskedBlur(ctx,css,(tx,w,h)=>{const g=tx.createRadialGradient(x*d,y*d,r0*d,x*d,y*d,r1*d);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,1)');tx.fillStyle=g;tx.fillRect(0,0,w,h);});
  if(t!=null){ctx.save();ctx.strokeStyle='rgba(255,255,255,0.05)';ctx.lineWidth=W*0.01;for(let i=0;i<14;i++){const a=i/14*TAU+t*0.15;ctx.beginPath();ctx.arc(x,y,r1*0.95,a,a+0.35);ctx.stroke();}ctx.restore();}}
function tiltBlur(ctx,W,H,ang,css){const d=ctx.canvas.width/W;maskedBlur(ctx,css,(tx,w,h)=>{tx.save();tx.translate(w/2,h/2);tx.rotate(ang);const g=tx.createLinearGradient(0,-h,0,h);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(0.42,'rgba(0,0,0,0)');g.addColorStop(0.58,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,1)');tx.fillStyle=g;tx.fillRect(-w*2,-h*2,w*4,h*4);tx.restore();});}
function renderLens(ctx,W,H,tech,t,rev){const k=tech.a.split(':')[1];const c=cam0();const ph=(t%6)/6;let e=ease(clamp((ph-0.08)/0.75,0,1));if(rev)e=1-e;let o={t,pal:'night',subjects:[{x:0,z:6,umbrella:1}]};
  switch(k){
  case 'wide':c.fl=14;c.z=3.6;c.y=1.2;c.x=Math.sin(t*0.5)*0.4;o.tower=1;break;
  case 'tele':c.fl=220;c.z=-34;c.x=lerp(-0.5,0.5,e);c.y=1.5;o.tower=1;break;
  case 'shallow':c.fl=85;c.z=-3;c.fstop=1.4;c.focus=9;o.dof=true;break;
  case 'macro':c.fl=100;c.z=3.6;c.fstop=2.8;c.focus=2.4;o.dof=true;break;
  case 'anamorphic':c.fl=40;c.z=-3;c.x=lerp(-1.5,1.5,e);o.flare=1;o.dof=true;c.focus=9;c.fstop=2;break;
  case 'rack':c.fl=85;c.z=-2;c.fstop=1.4;o.dof=true;o.subjects=[{x:0.7,z:11,label:'B'},{x:-0.4,z:2.6,label:'A',col:'#1d1a22'}];{let q=(Math.sin(t*1.05)+1)/2;c.focus=lerp(4.6,13,ease(q));}break;
  case 'fisheye':c.fl=16;c.z=3.8;c.y=1.0;c.yaw=Math.sin(t*0.5)*0.2;break;
  case 'flare':c.fl=40;c.z=-3;c.yaw=lerp(-0.25,0.25,e);o.flare=1;break;
  case 'deep':c.fl=24;c.z=-1;c.fstop=16;o.subjects=[{x:-1.2,z:2.5,label:'A'},{x:0.8,z:7,label:'B'},{x:-0.4,z:15,label:'C'}];break;
  case 'tiltshift':c.y=26;c.z=-14;c.pitch=-0.75;c.fl=50;o.subjects=[{x:Math.sin(t)*3,z:8,walk:1},{x:-2,z:12}];o.pal='day';break;
  case 'soft':c.fl=50;c.z=1;break;
  case 'followfocus':{const sz=rev?lerp(4,15,ph):lerp(15,4,ph);c.z=-1;c.fl=85;c.fstop=1.4;o.dof=true;o.subjects=[{x:0,z:sz,walk:1},{x:1.8,z:18,label:'BG'}];c.focus=sz-c.z;c.pitch=-0.02;break;}
  case 'hyperfocal':c.fl=24;c.z=-1;c.fstop=rev?1.8:11;c.focus=rev?3.2:14;o.dof=true;o.subjects=[{x:-1,z:2.2,label:'2m'},{x:0.9,z:7,label:'8m'},{x:-0.3,z:20,label:'∞'}];o.tower=1;break;
  case 'breathing':{let q=(Math.sin(t*1.05)+1)/2;q=ease(q);if(rev)q=1-q;c.fl=85*lerp(1.08,1,q);c.z=-2;c.fstop=1.4;o.dof=true;c.focus=lerp(4.4,15,q);o.subjects=[{x:-0.5,z:2.6,label:'A',col:'#1d1a22'},{x:0.8,z:13,label:'B'}];o.breath=c.fl;break;}
  case 'freelens':c.fl=50;c.z=1;o.dof=true;c.focus=5;c.fstop=2;break;
  case 'prime':c.fl=35;c.z=lerp(-3,1.5,e);c.fstop=1.4;o.dof=true;c.focus=6-c.z;break;
  case 'zoomlens':c.z=-6;c.fl=lerp(24,240,e);o.tower=1;o.dof=true;c.focus=12;c.fstop=4;break;
  case 'spherical':c.fl=40;c.z=-3;c.x=lerp(-1,1,e);o.dof=true;c.focus=9;c.fstop=1.6;break;
  case 'squeeze':c.fl=40;c.z=-3;c.x=lerp(-0.6,0.6,e);o.flare=1;o.dof=true;c.focus=9;c.fstop=2;break;
  case 'normal':c.fl=50;c.z=lerp(-1,0.6,e);o.dof=true;c.focus=6-c.z;c.fstop=2.8;break;
  case 'ultrawide':c.fl=12;c.z=rev?-2:3.9;c.y=1.0;c.x=Math.sin(t*0.4)*0.3;o.tower=1;o.props=[{k:'pillar',x:-2.2,z:4.6,w:0.4},{k:'pillar',x:2.2,z:4.6,w:0.4}];break;
  case 'petzval':c.fl=58;c.z=-1;c.fstop=1.6;o.dof=true;c.focus=7;c.x=rev?Math.sin(t*0.6)*1.2:0;break;
  case 'probe':c.y=0.12;c.fl=24;c.fstop=11;c.z=rev?lerp(4.5,1,e):lerp(1,4.5,e);o.props=[{k:'pillar',x:-0.35,z:3.4,w:0.12},{k:'pillar',x:0.4,z:4.2,w:0.12},{k:'pillar',x:-0.25,z:5.2,w:0.12}];o.subjects=[{x:0,z:6.4}];c.pitch=0.06;break;
  case 'lensbaby':c.fl=50;c.z=0;o.dof=true;c.focus=6;c.fstop=4;break;
  case 'pinhole':c.fl=30;c.z=-1;o.subjects=[{x:Math.sin(t*1.2)*1.5,z:7,walk:1}];o.tower=1;break;
  case 'vintage':c.fl=40;c.z=-2;c.yaw=Math.sin(t*0.35)*(rev?0.05:0.22);o.flare=1;o.dof=true;c.focus=8;c.fstop=2;break;}
  if(k==='splitdiopter'){const c1=cam0();c1.fl=50;c1.z=-1;c1.fstop=1.4;o.dof=true;o.subjects=rev?[{x:1.0,z:2.2,label:'NEAR'},{x:-1.4,z:14,label:'FAR'}]:[{x:-1.0,z:2.2,label:'NEAR'},{x:1.4,z:14,label:'FAR'}];
    ctx.save();ctx.beginPath();ctx.rect(0,0,W/2,H);ctx.clip();c1.focus=rev?15:3.2;drawWorld(ctx,W,H,c1,o);ctx.restore();ctx.save();ctx.beginPath();ctx.rect(W/2,0,W/2,H);ctx.clip();c1.focus=rev?3.2:15;drawWorld(ctx,W,H,c1,o);ctx.restore();
    const g=ctx.createLinearGradient(W/2-W*0.02,0,W/2+W*0.02,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(0.5,'rgba(255,255,255,0.1)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(W/2-W*0.02,0,W*0.04,H);hud(ctx,W,H,t,c1);return;}
  drawWorld(ctx,W,H,c,o);
  if(k==='fisheye')bulge(ctx,0.55);if(k==='wide')bulge(ctx,0.14);
  if(k==='tiltshift')postBlur(ctx,'blur(5px) saturate(1.5)',true);
  if(k==='soft')postBlur(ctx,'blur(8px) brightness(1.3)',false,0.55,'screen');
  if(k==='anamorphic')letterbox(ctx,W,H,2.39);
  if(k==='freelens'){const a=(rev?-1:1)*0.5+Math.sin(t*0.5)*0.15;tiltBlur(ctx,W,H,a,'blur(7px)');const g=ctx.createRadialGradient(rev?W:0,H*0.3,0,rev?W:0,H*0.3,W*0.6);g.addColorStop(0,'rgba(255,140,60,'+(0.45+0.15*Math.sin(t*1.3))+')');g.addColorStop(1,'rgba(255,120,40,0)');ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore();}
  if(k==='petzval'){edgeBlur(ctx,W,H,W/2,H/2,H*0.22,W*0.55,'blur(6px)',t);vig(ctx,W,H,0.75);}
  if(k==='lensbaby'){const sx=rev?W*(0.78+0.06*Math.sin(t*0.6)):W*(0.5+0.08*Math.sin(t*0.6)),sy=H*(0.45+0.05*Math.cos(t*0.5));edgeBlur(ctx,W,H,sx,sy,H*0.08,H*0.42,'blur(8px)');}
  if(k==='pinhole'){postBlur(ctx,'blur(1.6px) sepia(0.25)',false,1);vig(ctx,W,H,0.95);}
  if(k==='vintage'){postBlur(ctx,'blur(6px) brightness(1.35)',false,0.4,'screen');ctx.save();ctx.fillStyle='rgba(255,215,170,0.08)';ctx.fillRect(0,0,W,H);ctx.restore();}
  if(k==='spherical')letterbox(ctx,W,H,1.85);
  if(k==='squeeze'){const ph2=(t%6)/6,sq=ph2<0.45?(rev?0.75:0.5):lerp(rev?0.75:0.5,1,ease(clamp((ph2-0.45)/0.2,0,1)));if(sq<1){const tc=tmp(ctx.canvas.width,ctx.canvas.height),tx=tc.getContext('2d');tx.setTransform(1,0,0,1,0,0);tx.clearRect(0,0,tc.width,tc.height);tx.drawImage(ctx.canvas,0,0);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#000';ctx.fillRect(0,0,tc.width,tc.height);ctx.drawImage(tc,tc.width*(1-sq)/2,0,tc.width*sq,tc.height);ctx.restore();}
    if(sq>=0.999)letterbox(ctx,W,H,rev?1.78:2.39);ctx.save();ctx.font=`700 ${Math.max(9,W*0.024)}px sans-serif`;ctx.fillStyle='#ffc45c';ctx.textAlign='center';ctx.fillText(sq<1?(rev?'1.33x 압축 원본':'2x 압축 원본 (SQUEEZED)'):'펼침 → '+(rev?'16:9 와이드':'2.39:1'),W/2,H*0.93);ctx.restore();}

  const FMT={anamorphic:'2.39:1 · 24p',prime:'35mm PRIME',zoomlens:'ZOOM 24–240mm',spherical:'1.85:1 SPHERICAL',normal:'50mm NORMAL',ultrawide:'14mm RECTILINEAR',petzval:'PETZVAL 58mm',probe:'PROBE 24mm',lensbaby:'LENSBABY',pinhole:'PINHOLE f/180',vintage:'DETUNED VINTAGE',hyperfocal:rev?'f/1.8 · 3m':'f/11 · HYPERFOCAL',breathing:'FOV '+Math.round(c.fl)+'mm'};
  hud(ctx,W,H,t,c,{fmt:FMT[k]});}
const LIGHTS={
 rembrandt:{L:[{a:-0.8,e:0.7,c:'#ffe2b8',i:1,h:0.55}],tri:1,bg:'#0b0a0c'},
 rim:{L:[{a:Math.PI,e:0.2,c:'#ffd08a',i:1,rim:1}],bg:'#05060a',haze:1},
 hard:{L:[{a:-1.2,e:0.5,c:'#fff3dd',i:1.1,h:0.95}],bg:'#141210',blinds:1},
 soft:{L:[{a:-0.5,e:0.3,c:'#ffeedd',i:0.9,h:0.1},{a:0.8,e:0.1,c:'#cfd8ff',i:0.35,h:0.05}],bg:'#2a2a30'},
 golden:{L:[{a:2.6,e:0.08,c:'#ffb35a',i:1.1,rim:1},{a:-0.4,e:0.1,c:'#ffcc88',i:0.4,h:0.2}],bg:'golden'},
 neon:{L:[{a:-1.4,e:0.1,c:'#ff3fd0',i:1,h:0.4},{a:1.4,e:0.1,c:'#22e6ff',i:1,h:0.4}],bg:'#07040c'},
 window:{L:[{a:-1.3,e:0.2,c:'#e8f0ff',i:1,h:0.25}],bg:'#1a1a1e',win:1},
 side:{L:[{a:-1.57,e:0.1,c:'#fff0dc',i:1.05,h:0.9}],bg:'#09090b'},
 silhouette:{L:[],bg:'bright',sil:1},
 highkey:{L:[{a:0,e:0.2,c:'#ffffff',i:1,h:0.05},{a:-1,e:0.2,c:'#fff',i:0.6,h:0.05},{a:1,e:0.2,c:'#fff',i:0.6,h:0.05}],bg:'#f0f0f2'},
 lowkey:{L:[{a:-0.3,e:1.0,c:'#ffe6c8',i:1,h:0.8}],bg:'#020203',beam:1},
 chiaro:{L:[{a:-0.9,e:0.9,c:'#ffd9a8',i:1.1,h:0.85}],bg:'#020202'},
 motivated:{L:[{a:1.1,e:0.1,c:'#ffb866',i:0.9,h:0.35},{a:-1.2,e:0.3,c:'#bcd0ff',i:0.6,h:0.3}],bg:'#141218',lamp:1,win:1},
 threepoint:{L:[{a:-0.75,e:0.5,c:'#fff1e0',i:1,h:0.35},{a:0.8,e:0.1,c:'#ffffff',i:0.35,h:0.1},{a:2.8,e:0.4,c:'#ffe0b0',i:0.9,rim:1}],bg:'#1c1d22'},
 butterfly:{L:[{a:0,e:0.9,c:'#fff2e2',i:1.05,h:0.5}],bg:'#16141a',bfly:1},
 godray:{L:[{a:-1.1,e:0.7,c:'#ffe7b0',i:0.8,h:0.5}],bg:'#0a0a0c',rays:1},
 loop:{L:[{a:-0.75,e:0.45,c:'#ffe8cc',i:1,h:0.5},{a:0.7,e:0.1,c:'#ffffff',i:0.22,h:0.05}],bg:'#141216',loop:1},
 broad:{L:[{a:0.75,e:0.35,c:'#ffeedd',i:1.05,h:0.4}],bg:'#16151a',turn:-1},
 short:{L:[{a:-0.75,e:0.35,c:'#ffeedd',i:1.05,h:0.65}],bg:'#0b0a0d',turn:-1},
 clamshell:{L:[{a:0,e:0.9,c:'#fff3e6',i:1,h:0.3},{a:0,e:-0.7,c:'#ffffff',i:0.55,h:0.1}],bg:'#2a2629',clam:1},
 kicker:{L:[{a:-0.6,e:0.3,c:'#cfd6ff',i:0.32,h:0.05},{a:2.3,e:0.2,c:'#fff2d8',i:1,rim:1}],bg:'#060709'},
 hair:{L:[{a:-0.6,e:0.4,c:'#ffeedd',i:0.6,h:0.3}],bg:'#08080a',hair:1},
 top:{L:[{a:0,e:1.45,c:'#fff3dd',i:1.1,h:0.85}],bg:'#050506',sockets:1},
 under:{L:[{a:0,e:-1.2,c:'#ffd9a0',i:1.15,h:0.75}],bg:'#040405',torch:1},
 cross:{L:[{a:-1.8,e:0.25,c:'#ffe2c0',i:1,h:0.9},{a:1.8,e:0.25,c:'#d8e4ff',i:1,h:0.9}],bg:'#060608'},
 cameo:{L:[{a:-0.2,e:0.8,c:'#fff1dc',i:1,h:0.5}],bg:'#000000',spot:1},
 bounce:{L:[{a:-0.9,e:-0.15,c:'#fff6ea',i:0.85,h:0.05}],bg:'#222024',board:1},
 book:{L:[{a:-0.9,e:0.25,c:'#fff4e6',i:1,h:0.01},{a:-0.3,e:0.1,c:'#fff4e6',i:0.45,h:0.01}],bg:'#1d1b20',book:1},
 negfill:{L:[{a:1.0,e:0.3,c:'#fff0dc',i:1,h:0.4}],bg:'#3a383c',flag:1},
 cookie:{L:[{a:-0.9,e:0.6,c:'#ffe7b8',i:1,h:0.7}],bg:'#2a241c',cookie:1},
 practical:{L:[{a:1.1,e:0.0,c:'#ffb35a',i:1,h:0.35}],bg:'#120e0c',lamp:1},
 natural:{L:[{a:-0.9,e:0.6,c:'#fff6e8',i:1,h:0.6},{a:0.5,e:0.4,c:'#cfe0ff',i:0.4,h:0.05}],bg:'sky'},
 gel:{L:[{a:-0.8,e:0.3,c:'#ffa040',i:1,h:0.4},{a:2.6,e:0.3,c:'#3f7bff',i:1,rim:1}],bg:'#05060c'},
 ratio:{L:[{a:-0.9,e:0.35,c:'#ffeedd',i:1,h:0.5},{a:0.9,e:0.1,c:'#ffffff',i:0.5,h:0.05}],bg:'#141316',ratio:1}
};
function renderLight(ctx,W,H,tech,t,rev){const k=tech.a.split(':')[1];let S=LIGHTS[k]||LIGHTS.soft;let ratioV=0;if(S.ratio){const q=(Math.sin(t*0.7)+1)/2;ratioV=lerp(2,8,rev?1-q:q);S=Object.assign({},S,{L:[S.L[0],Object.assign({},S.L[1],{i:1/ratioV})]});}ctx.save();
  if(rev){ctx.translate(W,0);ctx.scale(-1,1);}
  if(S.bg==='golden'){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#3b2a4a');g.addColorStop(0.55,'#f0904a');g.addColorStop(1,'#5a2e1e');ctx.fillStyle=g;}
  else if(S.bg==='bright'){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#ffd9a0');g.addColorStop(0.6,'#ff8a4a');g.addColorStop(1,'#5a2010');ctx.fillStyle=g;}
  else if(S.bg==='sky'){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#6fa6dc');g.addColorStop(0.7,'#cfe3f2');g.addColorStop(1,'#7d8b6a');ctx.fillStyle=g;}
  else ctx.fillStyle=S.bg;ctx.fillRect(0,0,W,H);
  if(S.bg==='golden'||S.bg==='bright'){const sx=W*0.5+Math.sin(t*0.3)*W*0.04,sy=H*0.56;const g=ctx.createRadialGradient(sx,sy,0,sx,sy,W*0.35);g.addColorStop(0,'rgba(255,250,220,1)');g.addColorStop(0.12,'rgba(255,210,140,0.9)');g.addColorStop(1,'rgba(255,140,60,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
  if(S.win){ctx.fillStyle='rgba(190,210,255,0.16)';ctx.fillRect(W*0.04,H*0.12,W*0.2,H*0.55);ctx.strokeStyle='#0c0c10';ctx.lineWidth=W*0.012;ctx.strokeRect(W*0.04,H*0.12,W*0.2,H*0.55);ctx.beginPath();ctx.moveTo(W*0.14,H*0.12);ctx.lineTo(W*0.14,H*0.67);ctx.moveTo(W*0.04,H*0.4);ctx.lineTo(W*0.24,H*0.4);ctx.stroke();}
  if(S.lamp){const lx=W*0.8,ly=H*0.45;ctx.fillStyle='#3a2a18';ctx.fillRect(lx-2,ly,4,H*0.4);ctx.fillStyle='#d9a056';ctx.beginPath();ctx.moveTo(lx-W*0.05,ly);ctx.lineTo(lx+W*0.05,ly);ctx.lineTo(lx+W*0.03,ly-H*0.1);ctx.lineTo(lx-W*0.03,ly-H*0.1);ctx.fill();const g=ctx.createRadialGradient(lx,ly,0,lx,ly,W*0.25);g.addColorStop(0,'rgba(255,190,100,0.5)');g.addColorStop(1,'rgba(255,170,80,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
  if(S.haze){const g=ctx.createRadialGradient(W/2,H*0.4,0,W/2,H*0.4,W*0.45);g.addColorStop(0,'rgba(255,200,130,0.35)');g.addColorStop(1,'rgba(255,200,130,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
  if(S.rays){ctx.globalCompositeOperation='lighter';for(let i=0;i<5;i++){const x0=W*(0.05+i*0.07),a=0.08+0.04*Math.sin(t*0.8+i);ctx.fillStyle=`rgba(255,225,160,${a})`;ctx.beginPath();ctx.moveTo(x0,0);ctx.lineTo(x0+W*0.05,0);ctx.lineTo(x0+W*0.55,H);ctx.lineTo(x0+W*0.4,H);ctx.fill();}
    ctx.fillStyle='rgba(255,230,180,0.6)';const r=rnd(5);for(let i=0;i<50;i++){const x=(r()*W+t*6*(r()-0.3)+W)%W,y=(r()*H+t*4)%H;ctx.fillRect(x,y,1.2,1.2);}ctx.globalCompositeOperation='source-over';}
  if(S.spot){const g=ctx.createRadialGradient(W/2,H*0.5,0,W/2,H*0.55,W*0.32);g.addColorStop(0,'rgba(255,236,205,0.22)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.fillStyle='rgba(255,236,205,0.10)';ctx.beginPath();ctx.moveTo(W*0.44,0);ctx.lineTo(W*0.56,0);ctx.lineTo(W*0.74,H);ctx.lineTo(W*0.26,H);ctx.fill();}
  if(S.board){ctx.fillStyle='#e8e6e2';ctx.save();ctx.translate(W*0.12,H*0.78);ctx.rotate(-0.5);ctx.fillRect(-W*0.08,-H*0.12,W*0.16,H*0.24);ctx.restore();}
  if(S.book){ctx.save();ctx.fillStyle='#d9d6d0';ctx.beginPath();ctx.moveTo(W*0.06,H*0.15);ctx.lineTo(W*0.18,H*0.3);ctx.lineTo(W*0.18,H*0.85);ctx.lineTo(W*0.06,H*0.95);ctx.fill();ctx.fillStyle='rgba(255,255,255,0.75)';ctx.beginPath();ctx.moveTo(W*0.3,H*0.12);ctx.lineTo(W*0.18,H*0.3);ctx.lineTo(W*0.18,H*0.85);ctx.lineTo(W*0.3,H*0.98);ctx.fill();ctx.restore();}
  if(S.flag){ctx.fillStyle='#000';ctx.fillRect(W*0.04,H*0.1,W*0.16,H*0.8);ctx.strokeStyle='#555';ctx.lineWidth=2;ctx.strokeRect(W*0.04,H*0.1,W*0.16,H*0.8);}
  if(S.clam){ctx.fillStyle='rgba(240,240,240,0.85)';ctx.beginPath();ctx.ellipse(W*0.5,H*1.02,W*0.2,H*0.09,0,Math.PI,TAU);ctx.fill();}
  const cx=W*0.5+Math.sin(t*0.4)*W*0.01,cy=H*0.47,hr=H*0.2;const bust=new Path2D();bust.ellipse(cx,cy,hr*0.78,hr,0,0,TAU);bust.rect(cx-hr*0.28,cy+hr*0.7,hr*0.56,hr*0.6);
  bust.moveTo(cx-hr*2.1,H);bust.quadraticCurveTo(cx-hr*1.9,cy+hr*1.25,cx-hr*0.3,cy+hr*1.2);bust.lineTo(cx+hr*0.3,cy+hr*1.2);bust.quadraticCurveTo(cx+hr*1.9,cy+hr*1.25,cx+hr*2.1,H);bust.closePath();
  ctx.fillStyle=S.sil?'#000':(k==='highkey'?'#8a7a70':S.bg==='sky'?'#3a3330':'#0d0b0b');ctx.fill(bust);
  if(!S.sil){ctx.save();ctx.clip(bust);ctx.globalCompositeOperation='lighter';
    for(const L of S.L){const a=L.a+Math.sin(t*0.6)*0.06;
      if(L.rim){ctx.strokeStyle=L.c;ctx.lineWidth=hr*0.1;ctx.globalAlpha=0.9*L.i;const sd=Math.sin(a)>=0?1:-1;ctx.beginPath();if(sd>0)ctx.ellipse(cx,cy,hr*0.78,hr,0,-1.7,0.9);else ctx.ellipse(cx,cy,hr*0.78,hr,0,Math.PI-0.9,Math.PI+1.7);ctx.stroke();
        ctx.beginPath();ctx.moveTo(cx+sd*hr*0.3,cy+hr*1.2);ctx.quadraticCurveTo(cx+sd*hr*1.9,cy+hr*1.25,cx+sd*hr*2.1,H);ctx.stroke();ctx.globalAlpha=1;continue;}
      const dx=Math.sin(a),dy=-Math.sin(L.e)*0.8;const front=Math.max(0,Math.cos(a));const lx=cx+dx*hr*1.0,ly=cy+dy*hr;
      const g=ctx.createLinearGradient(lx,ly,cx-dx*hr*1.1,cy-dy*hr*0.6);const hard=L.h||0.3;const mid=0.5-0.25*front;
      g.addColorStop(0,L.c);g.addColorStop(Math.max(0,mid-0.5*(1-hard)),L.c);g.addColorStop(Math.min(1,mid+0.5*(1-hard)*0.9+0.02),'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,0)');
      ctx.globalAlpha=0.85*L.i;ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      const rg=ctx.createRadialGradient(lx,ly,0,lx,ly,hr*0.9);rg.addColorStop(0,'rgba(255,255,255,0.35)');rg.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=rg;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;}
    ctx.globalCompositeOperation='source-over';
    if(S.tri){ctx.fillStyle='rgba(255,226,184,0.75)';ctx.beginPath();ctx.moveTo(cx+hr*0.12,cy-hr*0.02);ctx.lineTo(cx+hr*0.5,cy-hr*0.02);ctx.lineTo(cx+hr*0.22,cy+hr*0.38);ctx.closePath();ctx.fill();}
    if(S.bfly){ctx.fillStyle='rgba(0,0,0,0.55)';ctx.beginPath();ctx.ellipse(cx,cy+hr*0.38,hr*0.14,hr*0.06,0,0,TAU);ctx.fill();}
    ctx.restore();
    if(S.loop){ctx.save();ctx.clip(bust);ctx.fillStyle='rgba(0,0,0,0.5)';ctx.beginPath();ctx.ellipse(cx+hr*0.14,cy+hr*0.34,hr*0.11,hr*0.07,0.5,0,TAU);ctx.fill();ctx.restore();}
    if(S.sockets){ctx.save();ctx.clip(bust);ctx.fillStyle='rgba(0,0,0,0.85)';ctx.beginPath();ctx.ellipse(cx-hr*0.3,cy-hr*0.02,hr*0.2,hr*0.13,0,0,TAU);ctx.ellipse(cx+hr*0.3,cy-hr*0.02,hr*0.2,hr*0.13,0,0,TAU);ctx.ellipse(cx,cy+hr*0.45,hr*0.18,hr*0.07,0,0,TAU);ctx.fill();ctx.fillStyle='rgba(0,0,0,0.9)';ctx.fillRect(cx-hr*0.6,cy+hr*0.85,hr*1.2,hr*0.5);ctx.restore();}
    if(S.hair){ctx.save();ctx.strokeStyle='#ffe9c4';ctx.lineWidth=hr*0.09;ctx.globalAlpha=0.9;ctx.beginPath();ctx.ellipse(cx,cy,hr*0.8,hr*1.02,0,Math.PI*1.12,Math.PI*1.88);ctx.stroke();const g=ctx.createRadialGradient(cx,cy-hr,0,cx,cy-hr,hr*0.9);g.addColorStop(0,'rgba(255,230,190,0.35)');g.addColorStop(1,'rgba(255,230,190,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore();}
    const tx0=(S.turn||0)*hr*0.16;if(S.turn){ctx.save();ctx.clip(bust);ctx.fillStyle='rgba(0,0,0,0.45)';ctx.beginPath();ctx.moveTo(cx+tx0*1.6,cy);ctx.lineTo(cx+tx0*2.6,cy+hr*0.32);ctx.lineTo(cx+tx0*1.3,cy+hr*0.34);ctx.fill();ctx.restore();}
    ctx.fillStyle='rgba(0,0,0,0.55)';ctx.beginPath();ctx.ellipse(cx-hr*0.3+tx0,cy-hr*0.08,hr*0.12*(S.turn?0.85:1),hr*0.05,0,0,TAU);ctx.ellipse(cx+hr*0.3+tx0*1.4,cy-hr*0.08,hr*0.12*(S.turn?1.05:1),hr*0.05,0,0,TAU);ctx.fill();}
  if(S.blinds){ctx.save();ctx.globalAlpha=0.55;ctx.fillStyle='#000';const off=(t*4)%(H*0.1);for(let i=-1;i<11;i++)ctx.fillRect(0,H*0.1*i+off,W,H*0.045);ctx.restore();}
  if(S.beam){const g=ctx.createLinearGradient(cx,0,cx,cy);g.addColorStop(0,'rgba(255,230,200,0.18)');g.addColorStop(1,'rgba(255,230,200,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(cx-hr*0.4,0);ctx.lineTo(cx+hr*0.4,0);ctx.lineTo(cx+hr*1.2,cy);ctx.lineTo(cx-hr*1.2,cy);ctx.fill();}
  if(S.torch){const g=ctx.createRadialGradient(cx,H*0.98,0,cx,H*0.98,W*0.18);g.addColorStop(0,'rgba(255,240,200,0.95)');g.addColorStop(0.2,'rgba(255,210,140,0.35)');g.addColorStop(1,'rgba(255,200,120,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.fillStyle='#222';ctx.fillRect(cx-W*0.015,H*0.92,W*0.03,H*0.08);}
  if(S.cookie){ctx.save();const r=rnd(13);ctx.fillStyle='rgba(0,0,0,0.42)';for(let i=0;i<34;i++){const x=(r()*W*1.3+t*W*0.02)%(W*1.3)-W*0.15,y=r()*H,rx=W*(0.03+r()*0.05),ry=rx*(0.35+r()*0.4);ctx.beginPath();ctx.ellipse(x,y,rx,ry,r()*3,0,TAU);ctx.fill();}ctx.restore();}
  ctx.restore();
  if(S.ratio){ctx.save();ctx.font=`700 ${Math.max(10,W*0.03)}px sans-serif`;ctx.fillStyle='#ffc45c';ctx.textAlign='center';ctx.fillText('키 : 필 = '+ratioV.toFixed(1)+' : 1',W/2,H*0.93);ctx.restore();}
  hud(ctx,W,H,t,{fl:85,fstop:2});}
const IMG={};function photo(name){if(!IMG[name]){const im=new Image();IMG[name]={im,ready:false,cache:{}};im.onload=()=>IMG[name].ready=true;im.src=`assets/thumb-${name}.jpg`;}return IMG[name];}
const GRADES={
 teal:{scene:'neon',f:'tealorange'},bleach:{scene:'interior',f:'bleach'},d4n:{scene:'daylight',f:'d4n'},
 warmcool:{scene:'interior',px:(c,x)=>{const w=1-x;c[0]*=0.8+w*0.5;c[1]*=0.9+w*0.12;c[2]*=0.75+x*0.75;}},
 muted:{scene:'interior',px:(c)=>{const L=(c[0]+c[1]+c[2])/3;for(let j=0;j<3;j++)c[j]=(L+(c[j]-L)*0.35)*0.9+0.05;}},
 vivid:{scene:'daylight',px:(c)=>{const L=(c[0]+c[1]+c[2])/3;for(let j=0;j<3;j++)c[j]=L+(c[j]-L)*1.8;}},
 mono:{scene:'neon',px:(c)=>{const L=0.3*c[0]+0.59*c[1]+0.11*c[2];c[0]=L*0.35;c[1]=L*0.75;c[2]=Math.min(1,L*1.5);}},
 morandi:{scene:'interior',px:(c)=>{const L=(c[0]+c[1]+c[2])/3;for(let j=0;j<3;j++)c[j]=(L+(c[j]-L)*0.4)*0.75+0.2;c[0]+=0.02;}},
 bluehour:{scene:'daylight',px:(c)=>{const L=0.3*c[0]+0.59*c[1]+0.11*c[2];c[0]=c[0]*0.35+L*0.1;c[1]=c[1]*0.5+L*0.15;c[2]=Math.min(1,c[2]*0.8+L*0.3);}},
 earthy:{scene:'interior',px:(c)=>{const L=(c[0]+c[1]+c[2])/3;c[0]=L+(c[0]-L)*0.7+0.04;c[1]=L+(c[1]-L)*0.6+0.01;c[2]=L*0.7+(c[2]-L)*0.3;}},
 airy:{scene:'interior',px:(c)=>{for(let j=0;j<3;j++)c[j]=Math.pow(Math.max(0,c[j]),0.55)*0.85+0.15;c[2]+=0.03;c[1]+=0.01;}}
};
function gradeCanvas(kind){const G=GRADES[kind]||GRADES.muted;const P=photo(G.scene);if(!P.ready)return null;if(P.cache[kind])return P.cache[kind];
  const w=480,h=270;const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(P.im,0,0,w,h);let id=x.getImageData(0,0,w,h);
  if(G.f){const F=window.CinemaFX.FILTERS.find(f=>f.id===G.f);id=window.CinemaFX.run(F,id,1,window.CinemaFX.SCENES[G.scene]);}
  else{const d=id.data;const c=[0,0,0];for(let i=0;i<d.length;i+=4){c[0]=d[i]/255;c[1]=d[i+1]/255;c[2]=d[i+2]/255;G.px(c,((i/4)%w)/w);d[i]=c[0]*255;d[i+1]=c[1]*255;d[i+2]=c[2]*255;}}
  x.putImageData(id,0,0);P.cache[kind]=cv;return cv;}
function loading(ctx,W,H){ctx.fillStyle='#0b0b0d';ctx.fillRect(0,0,W,H);ctx.fillStyle='#555';ctx.font='12px sans-serif';ctx.textAlign='center';ctx.fillText('loading…',W/2,H/2);}
function renderGrade(ctx,W,H,tech,t){const k=tech.a.split(':')[1];const G=GRADES[k]||GRADES.muted;const P=photo(G.scene);if(!P.ready){loading(ctx,W,H);return;}const gc=gradeCanvas(k);
  ctx.drawImage(P.im,0,0,W,H);const p=(Math.sin(t*0.9)+1)/2;const sx=lerp(W*0.15,W*0.85,ease(p));ctx.save();ctx.beginPath();ctx.rect(sx,0,W-sx,H);ctx.clip();ctx.drawImage(gc,0,0,W,H);ctx.restore();
  ctx.fillStyle='#ffc45c';ctx.fillRect(sx-1,0,2,H);ctx.font=`700 ${Math.max(9,W*0.024)}px sans-serif`;ctx.fillStyle='rgba(255,255,255,0.9)';ctx.textAlign='left';ctx.fillText('원본',W*0.05,H*0.25);ctx.textAlign='right';ctx.fillText('GRADE',W*0.95,H*0.25);hud(ctx,W,H,t,null,{fmt:'LOG → REC709'});}
let NOISE=null;function noise(){if(NOISE)return NOISE;NOISE=[];for(let f=0;f<4;f++){const c=document.createElement('canvas');c.width=240;c.height=135;const x=c.getContext('2d');const id=x.createImageData(240,135);for(let i=0;i<id.data.length;i+=4){const v=Math.random()*255;id.data[i]=id.data[i+1]=id.data[i+2]=v;id.data[i+3]=255;}x.putImageData(id,0,0);NOISE.push(c);}return NOISE;}
function renderTex(ctx,W,H,tech,t){const k=tech.a.split(':')[1];
  if(k==='longexpo'){const c=cam0();c.z=-4;c.y=2.5;c.pitch=-0.08;drawWorld(ctx,W,H,c,{t,pal:'night',subjects:[]});ctx.save();ctx.globalCompositeOperation='lighter';const len=((t%5)/5);
    for(let l=0;l<4;l++){ctx.strokeStyle=l<2?'rgba(255,60,40,0.9)':'rgba(255,240,200,0.9)';ctx.lineWidth=W*0.008;ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=10;ctx.beginPath();let first=true;for(let s=0;s<=40*len;s++){const z=60-s*1.5;const p=proj(c,W,l<2?1.2+l*0.5:-1.2-(l-2)*0.5,0.6,z);if(!p)continue;const X=W/2+p.x,Y=H/2+p.y;first?ctx.moveTo(X,Y):ctx.lineTo(X,Y);first=false;}ctx.stroke();}ctx.restore();hud(ctx,W,H,t,{fl:24,fstop:11},{fmt:'30s EXPOSURE'});return;}
  const scene={grain:'interior',clean:'daylight',matte:'interior',wet:'neon',vhs:'neon',ccd:'interior'}[k]||'interior';const P=photo(scene);if(!P.ready){loading(ctx,W,H);return;}
  ctx.drawImage(P.im,0,0,W,H);
  if(k==='grain'){const N=noise();ctx.save();ctx.globalCompositeOperation='overlay';ctx.globalAlpha=0.5;ctx.drawImage(N[Math.floor(t*24)%4],0,0,W,H);ctx.restore();ctx.fillStyle='rgba(255,170,90,0.06)';ctx.fillRect(0,0,W,H);}
  if(k==='matte'){ctx.save();ctx.fillStyle='rgba(60,55,60,1)';ctx.globalCompositeOperation='lighten';ctx.globalAlpha=0.6;ctx.fillRect(0,0,W,H);ctx.restore();}
  if(k==='wet'){ctx.save();ctx.globalCompositeOperation='lighter';const r=rnd(9);for(let i=0;i<60;i++){const x=r()*W,y=H*0.6+r()*H*0.4,ph=Math.sin(t*3+i*1.7);if(ph<0.6)continue;const s=(ph-0.6)*W*0.02;ctx.fillStyle='rgba(255,255,255,0.9)';ctx.beginPath();ctx.moveTo(x-s,y);ctx.lineTo(x,y-s*0.2);ctx.lineTo(x+s,y);ctx.lineTo(x,y+s*0.2);ctx.fill();}ctx.restore();}
  if(k==='vhs'){const j=Math.sin(t*13)*W*0.004;ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=0.35;ctx.drawImage(P.im,j+W*0.006,0,W,H);ctx.restore();ctx.fillStyle='rgba(0,0,0,0.18)';for(let y=0;y<H;y+=3)ctx.fillRect(0,y,W,1);
    const by=(t*60)%H;ctx.fillStyle='rgba(255,255,255,0.12)';ctx.fillRect(0,by,W,H*0.03);ctx.font=`700 ${W*0.04}px monospace`;ctx.fillStyle='#fff';ctx.textAlign='left';ctx.fillText('PLAY ▶',W*0.06,H*0.2);ctx.textAlign='right';ctx.fillText('DEC 24 1996',W*0.94,H*0.88);return;}
  if(k==='ccd'){const f=Math.max(0,Math.sin(t*1.2))>0.97?0.6:0;ctx.fillStyle=`rgba(255,255,255,${0.08+f})`;ctx.fillRect(0,0,W,H);ctx.font=`700 ${W*0.04}px monospace`;ctx.fillStyle='#ff9a2a';ctx.textAlign='right';ctx.fillText("'04 12 04",W*0.93,H*0.9);return;}
  hud(ctx,W,H,t,{fl:50,fstop:4});}
function renderComp(ctx,W,H,tech,t,rev){const k=tech.a.split(':')[1];const c=cam0();const ph=(t%6)/6,e=ease(clamp(ph/0.6,0,1));let subs=[{x:0,z:6,umbrella:1}];c.z=-2;const sgn=rev?-1:1;
  if(k==='thirds'||k==='leadroom')subs=[{x:lerp(0,-1.55*sgn,e),z:6,umbrella:1}];
  if(k==='negspace'){c.pitch=0.35;subs=[{x:-3.2,z:14}];}
  if(k==='diagonal'){c.roll=-0.45*sgn;}
  if(k==='layers'){subs=[{x:-1.8,z:1.4,col:'#020203'},{x:0.4,z:6},{x:2.5,z:16}];c.x=Math.sin(t*0.6)*1.2;c.focus=6;c.fstop=2;}
  let dof=k==='layers';let props;
  if(k==='clean'){c.z=2;c.fl=60;subs=[{x:0.6,z:6.5}];dof=true;c.focus=4.5;c.fstop=1.6;}
  if(k==='dirty'){c.z=2;c.fl=60;subs=[{x:0.6*sgn,z:6.5},{x:-0.95*sgn,z:3.3,col:'#050506'}];dof=true;c.focus=4.5;c.fstop=1.6;}
  if(k==='headroom'){c.z=2.5;c.fl=60;c.y=1.5;c.pitch=rev?0.12:-0.01;subs=[{x:0,z:6.2}];}
  if(k==='shortside'){c.z=1.5;c.fl=50;subs=[{x:rev?-0.9:0.9,z:6}];}
  if(k==='odds'){c.z=0;c.fl=35;subs=rev?[{x:-1.8,z:7},{x:-0.6,z:7},{x:0.6,z:7},{x:1.8,z:7}]:[{x:-1.4,z:7.4},{x:0,z:6.6},{x:1.4,z:7.4}];}
  if(k==='triangle'){c.z=0;c.fl=35;subs=[{x:-1.2,z:6,label:'A'},{x:1.3,z:6.6,label:'B'}];}
  if(k==='triblock'){c.z=-1;c.y=2.2;c.pitch=-0.12;c.fl=35;subs=rev?[{x:0,z:4.2},{x:-1.6,z:9},{x:1.6,z:9}]:[{x:0,z:9},{x:-1.6,z:4.6,col:'#1a1820'},{x:1.6,z:4.6,col:'#1a1820'}];}
  if(k==='fill'){if(rev){c.z=-8;c.fl=24;c.pitch=0.1;subs=[{x:0,z:9}];}else{c.z=4.3;c.fl=85;c.y=1.55;subs=[{x:0,z:6}];}}
  if(k==='balance'){c.z=0;c.fl=40;subs=[{x:1.2,z:6.5}];if(!rev)props=[{k:'pillar',x:-1.6,z:7.5,w:0.45}];}
  drawWorld(ctx,W,H,c,{t,pal:k==='negspace'?'dusk':'night',subjects:subs,props,tower:k==='symmetry'||k==='lines',dof});
  ctx.save();ctx.strokeStyle='rgba(255,196,92,0.75)';ctx.lineWidth=Math.max(1,W/320);ctx.globalAlpha=Math.min(1,ph*3);
  if(k==='thirds'||k==='leadroom'){for(let i=1;i<3;i++){ctx.beginPath();ctx.moveTo(W*i/3,0);ctx.lineTo(W*i/3,H);ctx.moveTo(0,H*i/3);ctx.lineTo(W,H*i/3);ctx.stroke();}ctx.fillStyle='#ffc45c';ctx.beginPath();ctx.arc(rev?W*2/3:W/3,H/3,4,0,TAU);ctx.fill();
    if(k==='leadroom'){ctx.fillStyle='rgba(255,196,92,0.13)';ctx.fillRect(rev?0:W*0.4,0,W*0.6,H);}}
  const P=(x,y,z)=>{const q=proj(c,W,x,y,z);return q?{x:W/2+q.x,y:H/2+q.y}:{x:W/2,y:H/2};};
  if(k==='headroom'){const hd=P(0,1.88,6.2);ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(W*0.3,0);ctx.lineTo(W*0.3,hd.y);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(W*0.27,hd.y);ctx.lineTo(W*0.33,hd.y);ctx.stroke();ctx.fillStyle='#ffc45c';ctx.font=`700 ${Math.max(9,W*0.022)}px sans-serif`;ctx.fillText(rev?'헤드룸 과다':'헤드룸',W*0.15,Math.max(14,hd.y/2));}
  if(k==='shortside'||k==='balance'){const hd=P(subs[0].x,1.55,subs[0].z);if(k==='shortside'){const dir=rev?1:1;ctx.fillStyle='rgba(255,196,92,0.14)';if(rev)ctx.fillRect(hd.x,0,W-hd.x,H);else ctx.fillRect(hd.x,0,W-hd.x,H);ctx.beginPath();ctx.moveTo(hd.x,hd.y);ctx.lineTo(hd.x+W*0.08*dir,hd.y);ctx.stroke();ctx.fillStyle='#ffc45c';ctx.font=`700 ${Math.max(9,W*0.022)}px sans-serif`;ctx.fillText(rev?'시선 → 넓은 리드룸':'시선 → 막힌 공간',Math.min(W*0.7,hd.x+W*0.02),hd.y-H*0.06);}
    else{ctx.beginPath();ctx.moveTo(W*0.1,H*0.86);ctx.lineTo(W*0.9,H*0.86);ctx.stroke();ctx.fillStyle='#ffc45c';ctx.beginPath();ctx.moveTo(W/2,H*0.86);ctx.lineTo(W/2-8,H*0.9);ctx.lineTo(W/2+8,H*0.9);ctx.fill();const tilt=rev?0.06:0;ctx.save();ctx.translate(W/2,H*0.86);ctx.rotate(tilt);ctx.fillRect(-W*0.4,-2,W*0.8,3);ctx.restore();}}
  if(k==='triangle'){const d1=rev?[[0,0],[W,H]]:[[0,H],[W,0]];ctx.beginPath();ctx.moveTo(...d1[0]);ctx.lineTo(...d1[1]);const dx=d1[1][0]-d1[0][0],dy=d1[1][1]-d1[0][1],L2=dx*dx+dy*dy;[[rev?W:0,rev?0:0],[rev?0:W,H]].forEach(([px,py])=>{const u=((px-d1[0][0])*dx+(py-d1[0][1])*dy)/L2;const fx=d1[0][0]+u*dx,fy=d1[0][1]+u*dy;ctx.moveTo(px,py);ctx.lineTo(lerp(px,fx,e),lerp(py,fy,e));});ctx.stroke();}
  if(k==='triblock'){const pts=subs.map(q=>P(q.x,1.6,q.z));ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);ctx.lineTo(pts[1].x,pts[1].y);ctx.lineTo(pts[2].x,pts[2].y);ctx.closePath();ctx.stroke();}
  if(k==='odds'){ctx.fillStyle='#ffc45c';ctx.font=`700 ${Math.max(10,W*0.03)}px sans-serif`;ctx.textAlign='center';ctx.fillText(rev?'4 · 짝수':'3 · 홀수',W/2,H*0.92);}
  if(k==='dirty'||k==='clean'){ctx.fillStyle='#ffc45c';ctx.font=`700 ${Math.max(10,W*0.026)}px sans-serif`;ctx.textAlign='center';ctx.fillText(k==='dirty'?'DIRTY SINGLE':'CLEAN SINGLE',W/2,H*0.92);}
  if(k==='fill'){ctx.fillStyle='#ffc45c';ctx.font=`700 ${Math.max(10,W*0.026)}px sans-serif`;ctx.textAlign='center';ctx.fillText(rev?'빈 프레임 · NEGATIVE':'꽉 찬 프레임 · FILL',W/2,H*0.92);}
  if(k==='symmetry'){ctx.setLineDash([6,5]);ctx.beginPath();ctx.moveTo(W/2,0);ctx.lineTo(W/2,H);ctx.stroke();ctx.setLineDash([]);}
  if(k==='lines'){ctx.beginPath();[[0,H],[W,H],[0,H*0.7],[W,H*0.7]].forEach(([x,y])=>{ctx.moveTo(x,y);ctx.lineTo(lerp(x,W/2,e),lerp(y,H/2,e));});ctx.stroke();}
  if(k==='framein'){ctx.globalAlpha=1;ctx.fillStyle='#030305';const m=W*0.22*e;ctx.fillRect(0,0,m,H);ctx.fillRect(W-m,0,m,H);ctx.fillRect(0,0,W,H*0.12*e);}
  if(k==='diagonal'){ctx.beginPath();if(rev){ctx.moveTo(0,0);ctx.lineTo(W*e,H*e);}else{ctx.moveTo(0,H);ctx.lineTo(W*e,H-H*e);}ctx.stroke();}
  if(k==='golden'){ctx.beginPath();let s=H*0.62,x=W*0.62,y=H*0.38;const phi=1.618;let ang=Math.PI;const N=Math.floor(e*8)+1;let px=x,py=y;
    for(let i=0;i<N;i++){const a0=ang,a1=ang+Math.PI/2;for(let q=0;q<=12;q++){const a=lerp(a0,a1,q/12);const X=px+Math.cos(a)*s,Y=py+Math.sin(a)*s;(i===0&&q===0)?ctx.moveTo(X,Y):ctx.lineTo(X,Y);}
      const ns=s/phi;px+=Math.cos(a1)*(s-ns);py+=Math.sin(a1)*(s-ns);s=ns;ang=a1;}ctx.stroke();}
  ctx.restore();hud(ctx,W,H,t,c);}
function sceneA(ctx,W,H,t){const c=cam0();c.z=-2;c.yaw=Math.sin(t*0.3)*0.1;drawWorld(ctx,W,H,c,{t,pal:'night',subjects:[{x:0,z:6,umbrella:1}]});}
function sceneB(ctx,W,H,t){const c=cam0();c.z=0;c.x=Math.sin(t*0.3);c.fl=28;drawWorld(ctx,W,H,c,{t,pal:'dusk',subjects:[{x:1,z:7,walk:1}],tower:1});}
function timeline(ctx,W,H,cuts,p,lbl){const y=H*0.84,h=H*0.05,x0=W*0.2,w=W*0.6;ctx.save();ctx.fillStyle='rgba(0,0,0,0.6)';ctx.fillRect(x0-4,y-4,w+8,h+8);let last=0;cuts.concat([1]).forEach((c,i)=>{ctx.fillStyle=i%2?'#c58b2a':'#7a5a24';ctx.fillRect(x0+w*last+1,y,w*(c-last)-2,h);last=c;});
  ctx.fillStyle='#fff';ctx.fillRect(x0+w*p-1,y-6,2,h+12);if(lbl){ctx.font=`700 ${Math.max(8,W*0.02)}px sans-serif`;ctx.fillStyle='rgba(255,255,255,0.85)';ctx.textAlign='center';ctx.fillText(lbl,x0+w/2,y-8);}ctx.restore();}
function renderPace(ctx,W,H,tech,t){const k=tech.a.split(':')[1];const p=(t%6)/6;
  if(k==='longtake'){const c=cam0();c.z=lerp(-6,10,p);c.yaw=Math.sin(p*TAU)*0.4;drawWorld(ctx,W,H,c,{t,subjects:[{x:Math.sin(p*5)*2,z:8+p*8,walk:1}]});timeline(ctx,W,H,[],p,'ONE TAKE · NO CUT');}
  else if(k==='fastcut'){const i=Math.floor(t*2.5)%5;const c=cam0();[()=>{c.z=3;c.fl=85},()=>{c.z=-6;c.yaw=0.4},()=>{c.y=6;c.pitch=-0.4},()=>{c.roll=0.3;c.z=1},()=>{c.fl=18;c.z=4}][i]();drawWorld(ctx,W,H,c,{t,pal:i%2?'cyber':'night'});timeline(ctx,W,H,[0.2,0.4,0.6,0.8],(t*2.5%5)/5,'1초 컷 × 5');}
  else if(k==='slowmo'){const c=cam0();c.z=1;drawWorld(ctx,W,H,c,{t:t*0.2,subjects:[{x:0,z:6}],rain:1});ctx.fillStyle='rgba(200,230,255,0.9)';const r=rnd(4);for(let i=0;i<40;i++){const x=r()*W,y=(r()*H+t*12)%H;ctx.beginPath();ctx.ellipse(x,y,2,3.5,0,0,TAU);ctx.fill();}timeline(ctx,W,H,[],p,'120fps → 24fps (×5 SLOW)');}
  else if(k==='montage'){[0,1,2,3].forEach((i)=>{ctx.save();const x=(i%2)*W/2,y=Math.floor(i/2)*H/2;ctx.beginPath();ctx.rect(x+2,y+2,W/2-4,H/2-4);ctx.clip();ctx.translate(x,y);ctx.scale(0.5,0.5);const c=cam0();const ph=Math.floor(t*1.2+i)%4;c.yaw=ph*0.4-0.6;c.z=-4+ph*2;drawWorld(ctx,W,H,c,{t,pal:['night','dusk','cyber','day'][(i+ph)%4]});ctx.restore();});}
  else if(k==='static'){const c=cam0();c.z=0;drawWorld(ctx,W,H,c,{t,subjects:[{x:0,z:6}]});ctx.fillStyle='rgba(200,200,220,0.06)';for(let i=0;i<5;i++){ctx.beginPath();ctx.ellipse(W*0.6+Math.sin(t*0.4+i)*20,H*0.4-i*12-((t*6)%40),30,10,0,0,TAU);ctx.fill();}timeline(ctx,W,H,[],p,'LOCKED-OFF');}
  else if(k==='timelapse'||k==='hyperlapse'){const pals=['day','dusk','night'];const i=Math.floor(p*3)%3;const c=cam0();c.z=k==='hyperlapse'?lerp(-10,20,p):-4;drawWorld(ctx,W,H,c,{t:t*8,pal:pals[i],subjects:[]});ctx.fillStyle='rgba(255,255,255,0.08)';for(let j=0;j<6;j++){ctx.beginPath();ctx.ellipse(((t*120+j*90)%(W+200))-100,H*0.12+j*6,60,10,0,0,TAU);ctx.fill();}timeline(ctx,W,H,[],p,k==='hyperlapse'?'HYPERLAPSE · 이동+가속':'TIMELAPSE · 6h → 6s');}
  else if(k==='ramp'){const c=cam0();c.z=1;drawWorld(ctx,W,H,c,{t,subjects:[{x:lerp(-3,3,p),z:6,walk:1}]});ctx.save();ctx.strokeStyle='#ffc45c';ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<=50;i++){const q=i/50,v=q<0.35?1:q<0.7?0.12:1;const x=W*0.2+q*W*0.6,y=H*0.9-v*H*0.12;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();ctx.fillStyle='#fff';ctx.fillRect(W*0.2+p*W*0.6-1,H*0.76,2,H*0.16);ctx.restore();}
  hud(ctx,W,H,t,null);}
function rippleFx(ctx,amp,t){const cv=ctx.canvas;const tc=tmp(cv.width,cv.height),tx=tc.getContext('2d');tx.setTransform(1,0,0,1,0,0);tx.clearRect(0,0,tc.width,tc.height);tx.drawImage(cv,0,0);ctx.save();ctx.setTransform(1,0,0,1,0,0);const n=40,h=Math.ceil(tc.height/n);for(let i=0;i<n;i++){const off=Math.sin(i*0.55+t*9)*amp*tc.width*0.03;ctx.drawImage(tc,0,i*h,tc.width,h,off,i*h,tc.width,h);}ctx.restore();}
function irisMask(ctx,W,H,r){ctx.save();ctx.fillStyle='#000';ctx.beginPath();ctx.rect(0,0,W,H);ctx.arc(W/2,H/2,Math.max(r,0.1),0,TAU,true);ctx.fill();ctx.restore();}
function renderTr(ctx,W,H,tech,t,rev){const k=tech.a.split(':')[1];const p=(t%5)/5;const A=p<0.5;const lbl={cut:'HARD CUT',fade:'FADE',dissolve:'DISSOLVE',cutaction:'CUT ON ACTION',match:'MATCH CUT',jump:'JUMP CUT',occlusion:'HIDDEN CUT',crosscut:'CROSS-CUT',jl:'J-CUT / L-CUT',smash:'SMASH CUT',iris:'IRIS WIPE',cutaway:'CUTAWAY · A → 컷어웨이 → A',cutin:'CUT-IN · 와이드 → 디테일',contrast:'CONTRAST CUT · 고요 → 폭발',defocus:'DEFOCUS · 흐림으로 연결',ripple:'RIPPLE DISSOLVE',wash:rev?'COLOR WASH':'WHITE FLASH WASH',morph:'MORPH',freeze:'FREEZE FRAME',split:'SPLIT SCREEN',axial:rev?'AXIAL CUT · 멀어짐':'AXIAL CUT · 가까워짐',intercut:'INTERCUT · 통화',flashback:rev?'FLASH-FORWARD · 미래':'FLASHBACK · 과거',dynamic:'DYNAMIC CUTTING'}[k]||'CUT';
  if(k==='dissolve'){sceneA(ctx,W,H,t);const a=clamp((p-0.35)/0.3,0,1);ctx.save();ctx.globalAlpha=a;sceneB(ctx,W,H,t);ctx.restore();}
  else if(k==='fade'){if(p<0.5)sceneA(ctx,W,H,t);else sceneB(ctx,W,H,t);const a=1-Math.abs(p-0.5)/0.15;ctx.fillStyle=`rgba(0,0,0,${clamp(a,0,1)})`;ctx.fillRect(0,0,W,H);}
  else if(k==='crosscut'){const seg=[0,0.25,0.42,0.56,0.67,0.75,0.82,0.87,0.91,0.94,0.97];let i=0;while(i<seg.length-1&&p>seg[i+1])i++;(i%2?sceneB:sceneA)(ctx,W,H,t);}
  else if(k==='jump'){const c=cam0();c.z=0;const i=Math.floor(p*5);drawWorld(ctx,W,H,c,{t,subjects:[{x:[-1.5,0.5,-0.4,1.4,0][i],z:6+i*0.3}]});}
  else if(k==='occlusion'){let x=lerp(-0.3,1.3,clamp((p-0.3)/0.4,0,1));if(rev)x=1-x;((rev?x>0.5:x<0.5)?sceneA:sceneB)(ctx,W,H,t);ctx.fillStyle='#030304';ctx.fillRect(W*(x-0.3),0,W*0.6,H);}
  else if(k==='iris'){if(A){sceneA(ctx,W,H,t);irisMask(ctx,W,H,Math.hypot(W,H)*0.6*(1-clamp((p-0.2)/0.3,0,1)));}else{sceneB(ctx,W,H,t);irisMask(ctx,W,H,Math.hypot(W,H)*0.6*clamp((p-0.5)/0.3,0,1));}}
  else if(k==='match'){ctx.fillStyle=A?'#0b0f1a':'#1a0f08';ctx.fillRect(0,0,W,H);const r=H*0.22;const g=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,r);if(A){g.addColorStop(0,'#fff8e0');g.addColorStop(1,'#c9b98a');}else{g.addColorStop(0,'#ffcf70');g.addColorStop(1,'#d2662a');}ctx.fillStyle=g;ctx.beginPath();ctx.arc(W/2,H/2,r,0,TAU);ctx.fill();ctx.font=`600 ${W*0.03}px sans-serif`;ctx.fillStyle='rgba(255,255,255,0.7)';ctx.textAlign='center';ctx.fillText(A?'달 MOON':'태양 SUN',W/2,H*0.76);}
  else if(k==='smash'){if(A){sceneA(ctx,W,H,t*0.2);ctx.fillStyle='rgba(0,0,0,0.4)';ctx.fillRect(0,0,W,H);}else{ctx.save();ctx.translate(Math.sin(t*50)*4,Math.cos(t*43)*3);const c=cam0();c.roll=0.2;drawWorld(ctx,W,H,c,{t,pal:'cyber'});ctx.restore();if(p<0.56){ctx.fillStyle='rgba(255,255,255,0.7)';ctx.fillRect(0,0,W,H);}}}
  else if(k==='cutaction'){const c=cam0();if(A){c.z=-1;}else{c.z=4;c.x=3;c.yaw=-0.5;}const sx=rev?lerp(2,-2,p):lerp(-2,2,p);drawWorld(ctx,W,H,c,{t,subjects:[{x:sx,z:6,walk:1}]});}
  else if(k==='cutaway'){(p<0.4||p>0.68?sceneA:sceneB)(ctx,W,H,t);}
  else if(k==='cutin'){if(A)sceneA(ctx,W,H,t);else{const c=cam0();c.z=3.4;c.fl=110;c.y=1.55;c.yaw=Math.sin(t*0.3)*0.02;drawWorld(ctx,W,H,c,{t,pal:'night',subjects:[{x:0,z:6,umbrella:1}],dof:true});}}
  else if(k==='contrast'){if(A){const c=cam0();c.z=-2;drawWorld(ctx,W,H,c,{t:t*0.3,pal:'wuxia',subjects:[{x:0,z:8}]});}else{ctx.save();ctx.translate(Math.sin(t*47)*5,Math.cos(t*39)*4);const c=cam0();c.z=-1;c.roll=0.08;drawWorld(ctx,W,H,c,{t,pal:'cyber',tower:1});ctx.restore();const g=ctx.createRadialGradient(W/2,H*0.55,0,W/2,H*0.55,W*0.5);g.addColorStop(0,'rgba(255,190,90,'+(0.7*(1-clamp((p-0.5)/0.4,0,1)))+')');g.addColorStop(1,'rgba(255,80,20,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}}
  else if(k==='defocus'){const b=p<0.5?clamp((p-0.15)/0.33,0,1):1-clamp((p-0.52)/0.33,0,1);(A?sceneA:sceneB)(ctx,W,H,t);if(b>0.02)postBlur(ctx,`blur(${(b*14).toFixed(1)}px)`,false,1);}
  else if(k==='ripple'){const r=Math.sin(clamp((p-0.25)/0.5,0,1)*Math.PI);if(p<0.5)sceneA(ctx,W,H,t);else sceneB(ctx,W,H,t);if(p>0.5&&p<0.75){ctx.save();ctx.fillStyle='rgba(255,226,170,0.12)';ctx.fillRect(0,0,W,H);ctx.restore();}if(r>0.02)rippleFx(ctx,r,t);}
  else if(k==='wash'){(A?sceneA:sceneB)(ctx,W,H,t);const a=Math.max(0,1-Math.abs(p-0.5)/0.12);ctx.fillStyle=rev?`rgba(255,160,60,${a})`:`rgba(255,255,255,${a})`;ctx.fillRect(0,0,W,H);}
  else if(k==='morph'){const m=ease(clamp((p-0.3)/0.4,0,1));ctx.fillStyle='#0d0f16';ctx.fillRect(0,0,W,H);const cx=W/2,cy=H/2,R=H*0.25;const n=48;ctx.beginPath();for(let i=0;i<=n;i++){const a=i/n*TAU;const cr=R,sq=R/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)))*0.86;const rr=lerp(cr,sq,m)*(1+0.03*Math.sin(a*6+t*3)*Math.sin(m*Math.PI));const X=cx+Math.cos(a)*rr,Y=cy+Math.sin(a)*rr;i?ctx.lineTo(X,Y):ctx.moveTo(X,Y);}ctx.closePath();
    const g=ctx.createLinearGradient(cx-R,cy-R,cx+R,cy+R);g.addColorStop(0,m<0.5?'#ffe7a0':'#7ad7ff');g.addColorStop(1,m<0.5?'#d98a2a':'#2a6aff');ctx.fillStyle=g;ctx.fill();ctx.font=`600 ${W*0.028}px sans-serif`;ctx.fillStyle='rgba(255,255,255,0.75)';ctx.textAlign='center';ctx.fillText(m<0.5?'달 MOON':'창문 WINDOW',cx,H*0.84);}
  else if(k==='freeze'){const fr=p>0.45;const tt=fr?Math.floor(t/5)*5+0.45*5:t;const c=cam0();c.z=0;drawWorld(ctx,W,H,c,{t:tt,subjects:[{x:lerp(-3,3,fr?0.45:p),z:6,walk:1}]});if(fr){ctx.save();ctx.globalCompositeOperation='saturation';ctx.fillStyle='rgba(128,128,128,0.75)';ctx.fillRect(0,0,W,H);ctx.restore();if(p<0.48){ctx.fillStyle='rgba(255,255,255,0.6)';ctx.fillRect(0,0,W,H);}ctx.save();ctx.font=`700 ${W*0.032}px sans-serif`;ctx.fillStyle='#ffc45c';ctx.textAlign='center';ctx.fillText('❚❚ FREEZE',W/2,H*0.2);ctx.restore();}}
  else if(k==='split'){ctx.save();ctx.beginPath();if(rev)ctx.rect(0,0,W,H/2);else ctx.rect(0,0,W/2,H);ctx.clip();if(rev){ctx.translate(0,-H*0.25);}else ctx.translate(-W*0.25,0);sceneA(ctx,W,H,t);ctx.restore();ctx.save();ctx.beginPath();if(rev)ctx.rect(0,H/2,W,H/2);else ctx.rect(W/2,0,W/2,H);ctx.clip();if(rev)ctx.translate(0,H*0.25);else ctx.translate(W*0.25,0);sceneB(ctx,W,H,t);ctx.restore();ctx.fillStyle='#000';if(rev)ctx.fillRect(0,H/2-2,W,4);else ctx.fillRect(W/2-2,0,4,H);}
  else if(k==='axial'){const i=Math.min(2,Math.floor(p*3));const zs=rev?[3.4,0,-6]:[-6,0,3.4];const c=cam0();c.z=zs[i];c.y=1.55;drawWorld(ctx,W,H,c,{t,subjects:[{x:0,z:6,umbrella:1}]});}
  else if(k==='intercut'){const seg=[0,0.2,0.38,0.55,0.72,0.86];let i=0;while(i<seg.length-1&&p>seg[i+1])i++;const c=cam0();c.z=2.6;c.fl=50;if(i%2){drawWorld(ctx,W,H,c,{t,pal:'dusk',subjects:[{x:-0.6,z:6.2,label:'B'}]});}else{drawWorld(ctx,W,H,c,{t,pal:'night',subjects:[{x:0.6,z:6.2,label:'A'}]});}ctx.save();ctx.font=`700 ${W*0.026}px sans-serif`;ctx.fillStyle='rgba(255,255,255,0.8)';ctx.textAlign='center';ctx.fillText(i%2?'📞 B (다른 장소)':'📞 A',W/2,H*0.18);ctx.restore();}
  else if(k==='flashback'){if(A)sceneA(ctx,W,H,t);else{sceneB(ctx,W,H,t);ctx.save();ctx.globalCompositeOperation=rev?'multiply':'multiply';ctx.fillStyle=rev?'rgba(120,170,255,0.65)':'rgba(255,200,130,0.7)';ctx.fillRect(0,0,W,H);ctx.restore();ctx.save();ctx.globalAlpha=0.15;const r=rnd(Math.floor(t*12));ctx.fillStyle='#fff';for(let i=0;i<120;i++)ctx.fillRect(r()*W,r()*H,1.5,1.5);ctx.restore();}const a=Math.max(0,1-Math.abs(p-0.5)/0.08);if(a>0){ctx.fillStyle=`rgba(255,255,255,${a*0.9})`;ctx.fillRect(0,0,W,H);}}
  else if(k==='dynamic'){const i=Math.floor(t*3.2)%6;const c=cam0();[()=>{c.z=3;c.fl=90},()=>{c.z=-6;c.yaw=0.5},()=>{c.y=7;c.pitch=-0.5},()=>{c.roll=0.35;c.z=1},()=>{c.fl=16;c.z=4},()=>{c.y=0.3;c.pitch=0.4;c.z=2}][i]();drawWorld(ctx,W,H,c,{t,pal:['cyber','night','dusk','hk','cyber','noir'][i]});const f=(t*3.2)%1;if(f<0.12){ctx.fillStyle=`rgba(255,255,255,${0.7*(1-f/0.12)})`;ctx.fillRect(0,0,W,H);}}
  else{(A?sceneA:sceneB)(ctx,W,H,t);}
  if(k==='jl'){const y=H*0.8;ctx.save();ctx.fillStyle='rgba(0,0,0,0.6)';ctx.fillRect(W*0.06,y-H*0.08,W*0.88,H*0.2);ctx.fillStyle='#7a5a24';ctx.fillRect(W*0.08,y-H*0.06,W*0.42,H*0.06);ctx.fillStyle='#c58b2a';ctx.fillRect(W*0.5,y-H*0.06,W*0.42,H*0.06);
    const ac=rev?0.6:0.4;ctx.fillStyle='#2a6a7a';ctx.fillRect(W*0.08,y+H*0.02,W*(ac-0.08),H*0.05);ctx.fillStyle='#3aa0b5';ctx.fillRect(W*ac,y+H*0.02,W*(0.92-ac),H*0.05);
    ctx.fillStyle='#fff';ctx.fillRect(W*0.08+W*0.84*p,y-H*0.08,2,H*0.18);ctx.font=`600 ${W*0.02}px sans-serif`;ctx.fillText('V',W*0.07-8,y-H*0.02);ctx.fillText('A',W*0.07-8,y+H*0.06);ctx.fillText(rev?'L-CUT':'J-CUT',W*0.5,y-H*0.1);ctx.restore();}
  else{const cuts={crosscut:[0.25,0.42,0.56,0.67,0.75,0.82,0.87,0.91,0.94,0.97],jump:[0.2,0.4,0.6,0.8],cutaway:[0.4,0.68],axial:[0.333,0.667],intercut:[0.2,0.38,0.55,0.72,0.86],dynamic:[0.16,0.31,0.47,0.62,0.78,0.93],split:[],freeze:[0.45]}[k]||[0.5];timeline(ctx,W,H,cuts,p,lbl);}
  hud(ctx,W,H,t,null);}
function renderSnd(ctx,W,H,tech,t){const k=tech.a.split(':')[1];const c=cam0();c.z=1;drawWorld(ctx,W,H,c,{t,subjects:[{x:0,z:6,walk:k==='foley'}]});ctx.fillStyle='rgba(0,0,0,0.5)';ctx.fillRect(0,H*0.62,W,H*0.38);
  ctx.save();ctx.strokeStyle='#3ad0e6';ctx.lineWidth=1.5;ctx.beginPath();const r=rnd(21);for(let x=0;x<=W;x+=2){const q=x/W;let a=0;
    switch(k){case 'sync':a=(Math.sin(q*60+t*8)*0.5+0.5)*(Math.sin(q*7+t)>0?0.8:0.15);break;case 'ambience':a=0.12+r()*0.1;break;case 'score':a=0.35+0.3*Math.sin(q*12+t*2);break;case 'vo':a=(Math.sin(q*90+t*6)*0.5+0.5)*0.6*(Math.sin(q*5+t*0.7)>-0.3?1:0.1);break;
      case 'foley':a=Math.exp(-Math.pow(((q*8+t*1.1)%1)-0.5,2)*200)*0.9+0.04;break;case 'riser':{const qq=(q+(t%4)/4)%1;a=Math.pow(qq,2)*(0.6+0.4*Math.sin(qq*200*qq));break;}case 'silence':a=q<0.5?0.5*Math.abs(Math.sin(q*80+t*3)):0.01;break;case 'async':a=(q<0.55?0.35+0.25*Math.sin(q*14+t*2):0.3+0.3*Math.sin(q*30+t*4))*(Math.sin(q*3+t*0.5)>-0.6?1:0.4);break;}
    const y=H*0.81,amp=H*0.15*a*(0.6+0.4*Math.sin(x*0.9+t*20));ctx.moveTo(x,y-amp);ctx.lineTo(x,y+amp);}ctx.stroke();
  ctx.font=`700 ${W*0.024}px sans-serif`;ctx.fillStyle='#3ad0e6';ctx.fillText({sync:'SYNC · 동시녹음',ambience:'ROOM TONE · 공간음',score:'♪ SCORE · 음악',vo:'V.O. · 화면 밖 목소리',foley:'FOLEY · 발소리',riser:'RISER ▲ 상승음',silence:'— SILENCE · 침묵 —',async:'♪ ASYNC · 그림과 어긋난 소리'}[k]||'',W*0.05,H*0.68);ctx.restore();hud(ctx,W,H,t,null,{fmt:'48kHz · 24bit'});}
function renderStyle(ctx,W,H,tech,t){const k=tech.a.split(':')[1];const pal={cyber:'cyber',western:'western',scifi:'scifi',hk:'hk',noir:'noir',wuxia:'wuxia',docu:'night'}[k]||'dusk';const c=cam0();c.z=lerp(-4,1,(Math.sin(t*0.4)+1)/2);
  if(k==='docu'){c.yaw=Math.sin(t*2.3)*0.02;c.roll=Math.sin(t*1.7)*0.015;}
  if(k==='pixel'){const tc=document.createElement('canvas');tc.width=96;tc.height=54;const x=tc.getContext('2d');drawWorld(x,96,54,c,{t,pal:'dusk'});ctx.imageSmoothingEnabled=false;ctx.drawImage(tc,0,0,W,H);ctx.imageSmoothingEnabled=true;hud(ctx,W,H,t,null,{fmt:'16-BIT'});return;}
  if(k==='ink'||k==='ukiyoe'){ctx.fillStyle=k==='ink'?'#efe9dc':'#efe0c0';ctx.fillRect(0,0,W,H);ctx.fillStyle=k==='ink'?'rgba(20,20,20,0.75)':'#1f3e6a';for(let m=0;m<3;m++){ctx.globalAlpha=0.25+m*0.25;ctx.beginPath();ctx.moveTo(0,H);for(let x=0;x<=W;x+=W/40){ctx.lineTo(x,H*(0.45+m*0.12)-Math.abs(Math.sin(x*0.01*(m+1)+m+t*0.05))*H*0.25*(1-m*0.2));}ctx.lineTo(W,H);ctx.fill();}
    ctx.globalAlpha=1;if(k==='ukiyoe'){ctx.strokeStyle='#fff';ctx.lineWidth=2;for(let i=0;i<6;i++){ctx.beginPath();ctx.arc(W*0.2+i*W*0.12,H*0.8+Math.sin(t+i)*4,W*0.05,Math.PI,TAU);ctx.stroke();}}
    ctx.fillStyle='#b8282a';ctx.fillRect(W*0.88,H*0.1,W*0.035,H*0.1);hud(ctx,W,H,t,null);return;}
  if(k==='collage'){ctx.fillStyle='#e9e0cf';ctx.fillRect(0,0,W,H);const cols=['#e04a3a','#2a5bd7','#f2c230','#111'];for(let i=0;i<7;i++){ctx.save();ctx.translate(W*(0.15+((i*37)%70)/100),H*(0.2+((i*53)%60)/100));ctx.rotate(Math.sin(t*0.5+i)*0.08+i);ctx.shadowColor='rgba(0,0,0,0.35)';ctx.shadowBlur=6;ctx.fillStyle=cols[i%4];ctx.fillRect(-W*0.08,-H*0.08,W*0.16,H*0.14);ctx.restore();}ctx.font=`900 ${W*0.08}px sans-serif`;ctx.fillStyle='#111';ctx.fillText('CINEMA',W*0.08,H*0.6);hud(ctx,W,H,t,null);return;}
  drawWorld(ctx,W,H,c,{t,pal,subjects:[{x:0,z:6,umbrella:pal==='cyber'||pal==='hk'?1:0}],tower:k==='scifi'});
  if(k==='noir'){ctx.save();ctx.globalCompositeOperation='saturation';ctx.fillStyle='#888';ctx.fillRect(0,0,W,H);ctx.restore();ctx.fillStyle='rgba(0,0,0,0.5)';for(let i=0;i<10;i++)ctx.fillRect(0,H*0.1*i+(t*3%(H*0.1)),W,H*0.035);}
  if(k==='anime'||k==='clay'||k==='3d'){ctx.save();ctx.globalCompositeOperation='soft-light';ctx.fillStyle=k==='anime'?'#8fd3ff':k==='clay'?'#ffb070':'#ffc8e8';ctx.fillRect(0,0,W,H);ctx.restore();}
  if(k==='hk')motionSmear(ctx,W,H,0.15);
  hud(ctx,W,H,t,c);}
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
