'use strict';
function createMordaneEffects(scene){
 const c=scene.c, images=scene.images, art={backgrounds:{watch:scene.template.backgrounds[1],fleet:scene.template.backgrounds[2]},sea:scene.template.effects};
 const bloodwake=scene.appearance==='bloodwake';
 const reduced={get matches(){return scene.fx.reduced||!scene.fx.enabled;}};
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const mix=(a,b,p)=>a+(b-a)*p;
const seaBand={top:239,bottom:404,width:1360};
const railGaps=[[24,91],[119,269],[294,430],[456,594],[619,780],[808,916],[944,1079],[1112,1254],[1287,1332]];
const seascapes=new Map();
function seaCanvas(height){
  const el=document.createElement('canvas');el.width=seaBand.width;el.height=height;
  return el.getContext('2d');
}
function waterMask(phase){
  const mask=seaCanvas(seaBand.bottom-seaBand.top);
  mask.translate(0,-seaBand.top);mask.fillStyle='white';
  // Trace the waterline below the hulls, stone ribs and reefs. The holes
  // through the railing use the same coordinates in both phase paintings.
  const coast=phase==='fleet'?
    [[0,348],[45,345],[105,337],[142,341],[201,356],[236,351],[288,350],[320,349],[350,332],[373,355],[407,348],[520,341],[565,344],[612,348],[758,346],[805,341],[854,336],[911,346],[994,349],[1175,350],[1230,342],[1258,339],[1290,345],[1360,333]]:
    [[0,358],[56,347],[126,345],[202,357],[268,350],[340,346],[428,341],[541,334],[661,332],[755,337],[815,339],[877,347],[966,348],[1074,345],[1149,336],[1204,347],[1255,349],[1324,357],[1360,353]];
  mask.filter='blur(1.2px)';mask.beginPath();mask.moveTo(0,362);
  for(const [x,y] of coast)mask.lineTo(x,y);
  mask.lineTo(1360,362);mask.closePath();mask.fill();
  mask.filter='none';
  for(const [a,b] of railGaps)mask.fillRect(a,377,b-a,21);
  return mask.canvas;
}
function prepareSeascapes(){
  const bandH=seaBand.bottom-seaBand.top;
  for(const phase of ['watch','fleet']){
    const scene=seaCanvas(700),base=seaCanvas(bandH),water=seaCanvas(bandH);
    scene.drawImage(images.get(art.backgrounds[phase]),0,0,seaBand.width,700);
    base.drawImage(scene.canvas,0,seaBand.top,seaBand.width,bandH,0,0,seaBand.width,bandH);
    seascapes.set(phase,{scene,base,water,mask:waterMask(phase)});
  }
}
// Render crests only between the gunwale and deck. Behind the rail they may
// rise above the waterline when a swell hits the rock or the flagship's bow.
function behindRail(){
  const path=new Path2D();path.rect(0,seaBand.top,1360,363-seaBand.top);
  for(const [a,b] of railGaps)path.rect(a,377,b-a,21);
  return path;
}
const surfClip=behindRail();
const whitecaps=[
  [286,355,88,6.2,.12],[471,350,98,5.5,.52],[575,359,136,7.2,.72],
  [736,355,88,4.8,.31],[833,357,116,6.9,.88],[1164,355,114,6.4,.57],
  [178,389,174,5.6,.46],[490,389,210,6.1,.16],[744,391,202,6.6,.73],[1067,388,207,5.9,.28],[1210,393,142,5.2,.87]
];
const breakers=[
  {x:149,y:359,w:148,h:76,period:5.4,offset:.19},
  {x:365,y:357,w:78,h:31,period:6.7,offset:.61},
  {x:848,y:349,w:106,h:49,period:6.1,offset:.43},
  {x:1287,y:357,w:128,h:65,period:5.2,offset:.85}
];
function paintSurf(ctx,time,phase){
  const storm=phase==='fleet',crest=images.get(art.sea.crest),spray=images.get(art.sea.spray);
  ctx.save();ctx.clip(surfClip);
  for(const [x,y,width,period,offset] of whitecaps){
    const u=(time/period+offset)%1, pulsing=Math.sin(u*Math.PI);
    const w=width*(.63+.53*u),h=(y>370?13:8)*(.5+.9*pulsing)*(storm?1.2:1);
    ctx.globalAlpha=pulsing*pulsing*(storm?.93:.74);
    ctx.drawImage(crest,x+(u-.5)*(y>370?119:75)-w/2,y+u*(y>370?6:3)-h,w,h);
  }
  for(const b of breakers){
    const cycle=(time/b.period+b.offset)%1,p=cycle/.67;
    if(p>=1)continue;
    const rise=Math.sin(Math.PI*p)**.84,amount=storm?1:.78;
    const w=b.w*(.67+p*.76)*amount,h=b.h*(.2+rise)*amount;
    const x=b.x-p*16,y=b.y;
    ctx.globalAlpha=rise*(storm?.98:.83);ctx.drawImage(spray,x-w/2,y-h,w,h);
    // Fine windblown drops continue after the larger sheet of foam crests.
    for(let j=0;j<16;j++){
      const v=clamp((p-.13-(j%5)*.036)/.78);if(!v||v===1)continue;
      const lift=Math.sin(Math.PI*v),drift=((j*13)%31-15)*v;
      ctx.globalAlpha=lift*(1-v)*.80;ctx.fillStyle=j%3?(bloodwake?'#f5a49f':'#bde4e4'):'#fff0cf';
      const dx=x+Math.sin(j*4.7)*w*.20+drift-v*22,dy=y-9-lift*h*(.51+(j%7)*.12);
      ctx.fillRect(dx,dy,1.4+j%2,1.7+j%3);
    }
  }
  ctx.restore();
}
function paintSeascape(phase,ms){
  const {scene,base,water,mask}=seascapes.get(phase);
  if(reduced.matches){c.drawImage(images.get(art.backgrounds[phase]),0,0,1360,700);return;}
  const t=ms*.001, storm=phase==='fleet', bandH=base.canvas.height;
  water.clearRect(0,0,1360,bandH);
  // Pin both edges of each stretch. Only sample sea inside each opening:
  // an upward swell must never pull a second painted rail out of the water.
  function swell(left,right,top,middle,bottom){
    const upper=middle-top,lower=bottom-middle,y0=top-seaBand.top,mid=middle-seaBand.top;
    for(let x=left;x<right;x+=16){
      const w=Math.min(16,right-x),wave=Math.sin(x*.013-t*1.55),chop=Math.sin(x*.031+t*1.03);
      const dx=(wave*4.8+chop*1.6)*(storm?1.5:1),dy=(Math.cos(x*.013-t*1.55)*2.9+chop*.98)*(storm?1.55:1);
      const sx=clamp(x+dx,left,right-w);
      water.drawImage(base.canvas,sx,y0,w,upper,x,y0,w,upper+dy);
      water.drawImage(base.canvas,sx,mid,w,lower,x,mid+dy,w,lower-dy);
    }
  }
  swell(0,1360,319,350,362);
  for(const [left,right] of railGaps)swell(left,right,377,387,398);
  water.globalCompositeOperation='destination-in';water.drawImage(mask,0,0);water.globalCompositeOperation='source-over';
  scene.drawImage(base.canvas,0,seaBand.top);scene.drawImage(water.canvas,0,seaBand.top);
  paintSurf(scene,t,phase);c.drawImage(scene.canvas,0,0);
}
function light(x,y,r,color,alpha){
  if(alpha<=0)return;c.save();c.globalAlpha*=clamp(alpha);const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}
function surge(x,y,age,color,count=27,radius=110){
  if(age<0||age>750)return;
  const p=age/750;c.save();c.strokeStyle=color;c.lineCap='round';
  for(let i=0;i<count;i++){
    const a=i*2.39996-1.7,len=radius*(.44+((i*17)%29)/38),dist=len*(1-(1-p)**2);
    const xx=x+Math.cos(a)*dist, yy=y+Math.sin(a)*dist+p*p*37;
    c.globalAlpha=(1-p)*(.35+(i%4)*.17);c.lineWidth=1+(i%3);
    c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-Math.cos(a)*(4+10*(1-p)),yy-Math.sin(a)*(4+10*(1-p)));c.stroke();
  }c.restore();
}
function slash(x,y,age,heavy,spectral){
  if(age < -70 || age>410)return;
  const t=clamp((age+70)/315);c.save();c.translate(x,y);c.rotate(heavy?-.60:-.44);
  c.globalAlpha=clamp((410-age)/195);c.fillStyle=heavy?(bloodwake?'#ffb9a8':'#b8e3de'):'#fff5ce';c.shadowColor=spectral?(bloodwake?'#ff423f':'#58fff1'):'#ffa657';c.shadowBlur=13;
  const head=mix(104,-26,smooth(t)),tail=head+mix(18,106,Math.sin(t*Math.PI));
  c.beginPath();c.moveTo(head,head*head/165);c.quadraticCurveTo((head+tail)/2,-13,tail,tail*tail/165);
  c.quadraticCurveTo((head+tail)/2,-3,head,head*head/165);c.fill();c.restore();
  surge(x,y,age,heavy?(bloodwake?'#ff8074':'#9af3e9'):'#ffe39c',heavy?30:19,heavy?108:77);
  light(x,y,heavy?103:67,'#f7e1a5',.75*(1-clamp(age/123))*(age>=0));
}
function ghostTide(x,y,t,p){
  if(p<=0)return;c.save();c.globalAlpha=.55*clamp(p);c.strokeStyle=bloodwake?'#ed6258':'#91e3d9';c.lineWidth=2;
  for(let i=0;i<3;i++){
    const u=(t/1820+i/3)%1;c.globalAlpha=.35*clamp(p)*Math.sin(Math.PI*u);
    c.beginPath();c.ellipse(x,y-3,54+100*u,6+13*u,0,0,Math.PI*2);c.stroke();
  }
  for(let i=0;i<23;i++){
    const u=(t/(1160+i*21)+i/23)%1, a=i*2.39996;
    const xx=x+Math.cos(a)*(77+u*78)+Math.sin(u*4+i)*11,yy=y-u*(105+i%6*10);
    c.globalAlpha=.68*p*Math.sin(u*Math.PI);c.fillStyle=i%5?(bloodwake?'#ff5b4e':'#8ddedb'):'#ffeaba';c.fillRect(xx,yy,2,3+u*3);
  }c.restore();
}
function deckWave(x,y,age){
  if(age<0||age>860)return;const p=age/860;c.save();c.globalAlpha=(1-p)*.77;c.strokeStyle=bloodwake?'#ffc4af':'#bdfdf0';c.lineWidth=5*(1-p)+1;
  c.beginPath();c.ellipse(x,y-1,25+245*smooth(p),5+28*smooth(p),0,0,Math.PI*2);c.stroke();c.restore();
}

 prepareSeascapes();
 const ports=[[639,327],[1049,295],[1084,319]], texture=images.get(scene.template.effects.bombardment);
 return {
  background(e){
   const w=scene.canvas.width,h=scene.canvas.height;
   c.save();c.scale(w/1360,h/700);
   const changing=e?.type==='transform', phase=changing?1:scene.state.phase;
   paintSeascape(phase===1?'watch':'fleet',scene.clock);
   if(changing){c.globalAlpha=smooth((e.age/e.len-.24)/.52);paintSeascape('fleet',scene.clock);}
   c.restore();
  },
  front(e,ps){
   if(reduced.matches)return;
   if(scene.state.phase===2&&scene.state.units.find(u=>u.id==='boss').hp>0)ghostTide(ps.boss.x,ps.boss.y,scene.clock,.65);
   if(e?.type==='transform'){deckWave(ps.boss.x,ps.boss.y,e.age-900);surge(ps.boss.x,ps.boss.y-140,e.age-1250,bloodwake?'#ff766f':'#a8fff1',42,210);return;}
   if(e?.type!=='attack'||!ps[e.target])return;
   const target=ps[e.target],tx=target.x,ty=target.y-112;
   if(e.attack_kind!=='bombardment'){
    if(e.actor==='boss'||scene.template.crew[e.actor])slash(tx,ty,e.age-e.impact,e.actor==='boss',scene.state.phase===2);
    return;
   }
   const index=scene.state.units.filter(u=>!u.minion&&u.id!=='boss').findIndex(u=>u.id===e.target);
   const port=ports[Math.max(0,index)%3],x=port[0]*scene.canvas.width/1360,y=port[1]*scene.canvas.height/700;
   const t=(e.age-e.release)/(e.impact-e.release);
   light(x,y,32,'#ffeca6',1-clamp(Math.abs(t)*4));
   if(t>=0&&t<1){const px=mix(x,tx,t),py=mix(y,ty,t)-119*Math.sin(Math.PI*t),size=mix(40,265,t**.67);
    c.save();c.translate(px,py);c.rotate(Math.atan2(ty-y-119*Math.PI*Math.cos(Math.PI*t),tx-x)-2.51);
    c.drawImage(texture,512,0,512,512,-.235*size,-.695*size,size,size);c.restore();}
   if(t>=1){const age=e.age-e.impact,frame=age<118?2:age<360?3:4,size=215+clamp(age/450)*55;
    c.save();c.globalAlpha=1-clamp(age/650);c.drawImage(texture,frame%3*512,Math.floor(frame/3)*512,512,512,tx-size/2,ty-size/2,size,size);c.restore();surge(tx,ty,age,bloodwake?'#ffaea3':'#d0fff4');}
  }
 };
}
