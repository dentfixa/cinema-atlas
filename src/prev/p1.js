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
