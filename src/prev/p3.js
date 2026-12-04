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
