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
  drawWorld(ctx,W,H,c,{t,pal:k==='negspace'?'dusk':'night',subjects:subs,tower:k==='symmetry'||k==='lines',dof:k==='layers'});
  ctx.save();ctx.strokeStyle='rgba(255,196,92,0.75)';ctx.lineWidth=Math.max(1,W/320);ctx.globalAlpha=Math.min(1,ph*3);
  if(k==='thirds'||k==='leadroom'){for(let i=1;i<3;i++){ctx.beginPath();ctx.moveTo(W*i/3,0);ctx.lineTo(W*i/3,H);ctx.moveTo(0,H*i/3);ctx.lineTo(W,H*i/3);ctx.stroke();}ctx.fillStyle='#ffc45c';ctx.beginPath();ctx.arc(rev?W*2/3:W/3,H/3,4,0,TAU);ctx.fill();
    if(k==='leadroom'){ctx.fillStyle='rgba(255,196,92,0.13)';ctx.fillRect(rev?0:W*0.4,0,W*0.6,H);}}
  if(k==='symmetry'){ctx.setLineDash([6,5]);ctx.beginPath();ctx.moveTo(W/2,0);ctx.lineTo(W/2,H);ctx.stroke();ctx.setLineDash([]);}
  if(k==='lines'){ctx.beginPath();[[0,H],[W,H],[0,H*0.7],[W,H*0.7]].forEach(([x,y])=>{ctx.moveTo(x,y);ctx.lineTo(lerp(x,W/2,e),lerp(y,H/2,e));});ctx.stroke();}
  if(k==='framein'){ctx.globalAlpha=1;ctx.fillStyle='#030305';const m=W*0.22*e;ctx.fillRect(0,0,m,H);ctx.fillRect(W-m,0,m,H);ctx.fillRect(0,0,W,H*0.12*e);}
  if(k==='diagonal'){ctx.beginPath();if(rev){ctx.moveTo(0,0);ctx.lineTo(W*e,H*e);}else{ctx.moveTo(0,H);ctx.lineTo(W*e,H-H*e);}ctx.stroke();}
  if(k==='golden'){ctx.beginPath();let s=H*0.62,x=W*0.62,y=H*0.38;const phi=1.618;let ang=Math.PI;const N=Math.floor(e*8)+1;let px=x,py=y;
    for(let i=0;i<N;i++){const a0=ang,a1=ang+Math.PI/2;for(let q=0;q<=12;q++){const a=lerp(a0,a1,q/12);const X=px+Math.cos(a)*s,Y=py+Math.sin(a)*s;(i===0&&q===0)?ctx.moveTo(X,Y):ctx.lineTo(X,Y);}
      const ns=s/phi;px+=Math.cos(a1)*(s-ns);py+=Math.sin(a1)*(s-ns);s=ns;ang=a1;}ctx.stroke();}
  ctx.restore();hud(ctx,W,H,t,c);}
