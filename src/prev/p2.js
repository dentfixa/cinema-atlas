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
