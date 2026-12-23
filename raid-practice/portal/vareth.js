/* Vareth presentation. Damage and the selected attack come only from raid events. */
(()=>{'use strict';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
// Sample the authored action. Ground offsets align the planted rear foot;
// short transitions soften frame changes without substituting an idle pose.
function sample(p,age,loop=false){
 const total=p.sequence.reduce((sum,row)=>sum+row[1],0);
 let t=loop?Math.max(0,age)%total:Math.min(Math.max(0,age),total-1);
 for(let i=0;i<p.sequence.length;i++){
  const [frame,ms]=p.sequence[i];if(t>=ms){t-=ms;continue;}
  const next=p.sequence[i+1]?.[0]??(loop?p.sequence[0][0]:frame);
  const blend=Math.min(p.blend_ms||0,ms*.3),mix=blend?smooth((t-ms+blend)/blend):0;
  return {frame,next,mix};
 }
}
function mouthAt(p,age){
 const f=sample(p,age),point=i=>{const m=p.mouth[i],o=p.offsets?.[i]||[0,0];return [m[0]+o[0],m[1]+o[1]];};
 const a=point(f.frame),b=point(f.next);return [a[0]+(b[0]-a[0])*f.mix,a[1]+(b[1]-a[1])*f.mix];
}
function sprite(c,scene,u,pos,po){
 const p=scene.pack('boss',po.mode),s=scene.bossSize()/410,f=sample(p,po.age,['idle','motion'].includes(po.mode));
 if(f.mix){
  const layer=scene.varethBlend??=Object.assign(document.createElement('canvas'),{width:640,height:512}),b=layer.getContext('2d');b.clearRect(0,0,640,512);
  for(const [index,alpha] of [[f.frame,1-f.mix],[f.next,f.mix]]){const o=p.offsets[index];b.globalAlpha=alpha;b.globalCompositeOperation='lighter';b.drawImage(scene.images.get(p.src),index*512,0,512,512,64+o[0],o[1],512,512);}
  b.globalAlpha=1;b.globalCompositeOperation='source-over';c.drawImage(layer,pos.x-(p.anchor[0]+64)*s,pos.y-p.anchor[1]*s,640*s,512*s);
 }else{const o=p.offsets?.[f.frame]||[0,0];c.drawImage(scene.images.get(p.src),f.frame*p.cell[0],0,...p.cell,pos.x+(o[0]-p.anchor[0])*s,pos.y+(o[1]-p.anchor[1])*s,p.cell[0]*s,p.cell[1]*s);}
}
// Advect detailed flame texture through a narrow strip mesh. The nozzle stays
// fixed while rolls and wisps flow outward. No solid cone or geometric beam.
function plume(c,texture,start,end,age,opacity=1,height=170,reduced=false,white=false){
 if(!texture||opacity<=0)return;
 const length=Math.hypot(end.x-start.x,end.y-start.y);if(length<2)return;
 c.save();c.translate(start.x,start.y);c.rotate(Math.atan2(end.y-start.y,end.x-start.x)-Math.PI);
 const n=reduced?40:64,w=texture.width,h=texture.height,t=reduced?0:age*.008;
 c.globalCompositeOperation='source-over';c.globalAlpha*=opacity;
 if(white)c.filter='saturate(.55) brightness(1.25)';
 for(let i=0;i<n;i++){
  const u=i/n,v=(i+1)/n;
  const warp=q=>clamp(q+.018*Math.sin(q*17-t)*Math.sin(Math.PI*q));
  const a=warp(u),b=warp(v),heightScale=1+.065*Math.sin(u*19-t)*u;
  const dh=height*heightScale,dy=reduced?0:Math.sin(u*15-t)*7*u;
  c.drawImage(texture,w*(1-b),0,Math.max(.1,w*(b-a)),h,-length*v,-dh*.565+dy,length/n+.75,dh);
 }
 c.restore();
}
function glow(c,x,y,r,color,alpha=.6){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');c.save();c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();}
// Emitters use the image rectangle, so the fire stays on the architecture even
// when the portrait viewport crops the sides of the arena.
function background(c,time,W,H,{enabled,reduced,phase,map},boss){
 if(!enabled)return;const t=reduced?0:time/1000,hot=phase===2;
 const rect=map||{x:0,y:0,width:W,height:H},sx=u=>rect.x+u*rect.width,sy=v=>rect.y+v*rect.height;
 c.save();c.globalCompositeOperation='screen';
 const fires=[[.025,.49],[.085,.49],[.18,.49],[.23,.49],[.36,.49],[.474,.47],[.56,.49],[.70,.49],[.77,.49],[.87,.49],[.95,.49],[.14,.41],[.815,.41]];
 for(let i=0;i<fires.length;i++){
  const [x,y]=fires[i],pulse=reduced?1:1+.18*Math.sin(t*3.1+i*4)+.08*Math.sin(t*7.3+i);
  glow(c,sx(x),sy(y),rect.width*.055,hot?'#ffb250':'#e87318',.16*pulse);
 }
 // The seal softly illuminates the wall; low ash follows the floor.
 glow(c,sx(.474),sy(.36),rect.width*.18,hot?'#ffc76f':'#e37a30',.095+.018*Math.sin(t*.8));
 for(let i=0;i<5;i++){
  const u=.12+i*.19+Math.sin(t*.17+i)*.025;
  c.save();c.translate(sx(u),sy(.56+i%2*.055));c.scale(1,.18);
  glow(c,0,0,rect.width*.14,'#a68665',.065);c.restore();
 }
 if(!reduced)for(let i=0,n=W<1200?38:64;i<n;i++){
  const f=fires[i%fires.length],life=(t*(.08+i%4*.008)+i*.618)%1;
  const x=sx(f[0])+Math.sin(i*8+life*4)*rect.width*.017+life*18,y=sy(f[1])-life*rect.height*(.14+i%3*.045);
  c.globalAlpha=Math.sin(life*Math.PI)*(.35+i%3*.1);c.strokeStyle=i%3?'#ef9b49':'#ffe2a4';c.lineWidth=1+i%2*.4;
  c.beginPath();c.moveTo(x,y);c.lineTo(x-1.2,y+2+i%3);c.stroke();
 }
 c.restore();
}
function aura(c,pos,size,boss,time,enabled,reduced,phase,transform=0){
 if(!enabled||boss.hp<=0)return;
 const s=size/410,t=reduced?0:time/1000,hot=phase===2,ready=boss.banked_flame?.ready_round!=null;
 const rise=Math.sin(clamp(transform)*Math.PI),strength=(hot?1.35:1)+(ready?.45:0)+rise*.9;
 const color=hot||transform>.45?'#ffd899':'#ef7e25';
 c.save();c.translate(pos.x,pos.y);c.scale(s,s);c.globalCompositeOperation='screen';
 // Wide reflected heat below the feet, and a warm halo behind the silhouette.
 c.save();c.translate(-20,-2);c.scale(1,.19);glow(c,0,0,250,color,.34*strength);c.restore();
 glow(c,-45,-215,235,color,.13*strength);
 glow(c,-130,-235,115,hot?'#fff0c4':'#ff9e3c',.16*strength);
 // Soft, rising columns of heat. No solid outline obscures the wings.
 for(let i=0;i<7;i++){
  const life=reduced?.45:(t*.16+i*.143)%1,x=-210+i*59+Math.sin(t*.7+i*2)*12,y=-35-life*390;
  c.save();c.translate(x,y);c.scale(.45,1.4);glow(c,0,0,58,color,Math.sin(life*Math.PI)*.07*strength);c.restore();
 }
 if(!reduced)for(let i=0;i<34;i++){
  const life=(t*(.13+i%3*.013)+i*.618)%1,angle=i*2.4+t*.32;
  const x=-20+Math.cos(angle)*(140+life*75),y=-15-life*450;
  c.globalAlpha=Math.sin(life*Math.PI)*.7;c.fillStyle=i%4?color:'#ffefc1';
  c.beginPath();c.ellipse(x,y,1.1+i%3*.45,2+i%2,angle*.2,0,Math.PI*2);c.fill();
 }
 c.restore();
}
function draw(c,scene,ps,boss){
 if(!scene.fx.enabled)return;
 const event=scene.current;
 if(event?.type==='transform'&&event.actor==='boss'){
  const k=clamp(event.age/event.len),p=ps.boss,s=scene.bossSize()/410;
  c.save();c.globalCompositeOperation='screen';
  glow(c,p.x-80*s,p.y-230*s,240*s,'#ffe5b3',Math.sin(k*Math.PI)**2*.18);
  if(!scene.fx.reduced)for(let i=0;i<28;i++){
   const a=i*2.399,r=(45+k*245)*s,x=p.x-60*s+Math.cos(a)*r,y=p.y-210*s+Math.sin(a)*r*.8;
   c.globalAlpha=Math.sin(k*Math.PI)*.8;c.strokeStyle=i%3?'#ffc872':'#fff2d3';c.lineWidth=1.5;
   c.beginPath();c.moveTo(x,y);c.lineTo(x-Math.cos(a)*9*s,y-Math.sin(a)*9*s);c.stroke();
  }
  c.restore();
 }
 const flame=boss.banked_flame;
 if(boss.hp>0&&flame?.ready_round!=null&&ps[flame.target]){
  const p=ps[flame.target];c.save();c.strokeStyle='#ffbe72';c.lineWidth=2;const r=scene.fx.reduced?32:32+4*Math.sin(scene.clock*.004);c.beginPath();c.ellipse(p.x,p.y+3,r,11,0,0,Math.PI*2);c.stroke();c.fillStyle='#ffd392';c.font='bold '+(scene.mobile?22:16)+'px system-ui';c.textAlign='center';
  const label=(document.documentElement.lang==='es'?'ALIENTO':'ASHEN BREATH')+' · R'+flame.ready_round;
  c.strokeStyle='#10151b';c.lineWidth=4;
  c.strokeText(label,p.x,p.y-scene.heroSize()-30,210);c.fillText(label,p.x,p.y-scene.heroSize()-30,210);c.restore();
 }
 const e=scene.current;if(e?.type!=='attack'||e.actor!=='boss'||!ps[e.target])return;
 const special=e.attack_kind==='ashen-breath',p=scene.pack('boss',special?'attack2':'attack'),s=scene.bossSize()/410;
 const mouth=mouthAt(p,e.age),launch=mouthAt(p,e.release??800),origin=special||e.age<(e.release??800)?mouth:launch,start={x:ps.boss.x+(origin[0]-p.anchor[0])*s,y:ps.boss.y+(origin[1]-p.anchor[1])*s},target={x:ps[e.target].x,y:ps[e.target].y-140};
 const age=e.age,release=e.release??800,impact=e.impact,white=scene.state.phase===2,color=white?'#fff0b9':'#ff962c';
 c.save();c.globalCompositeOperation='screen';
 if(age<release){const k=clamp(age/release);glow(c,start.x,start.y,10+25*k,color,k*.85);}
 else if(special&&age<impact+300){
  const k=scene.fx.reduced?1:clamp((age-release)/(impact-release)),x=start.x+(target.x-start.x)*k,y=start.y+(target.y-start.y)*k;
  const fade=smooth((age-release)/80)*(1-smooth((age-impact-70)/230));
  plume(c,scene.images.get(scene.template.effects?.flame),start,{x,y},age,fade*.94,(110+70*k)*s,scene.fx.reduced,white);
  glow(c,start.x,start.y,27*s,color,fade*.6);
  if(!scene.fx.reduced)for(let i=0;i<24;i++){const u=(age*.0013+i*.618)%1,px=start.x+(x-start.x)*u,py=start.y+(y-start.y)*u+Math.sin(i*73+age*.004)*u*65*s;c.globalAlpha=fade*(1-u)*.75;c.fillStyle=i%3?'#ffb44c':'#fff0b0';c.beginPath();c.ellipse(px,py,1.3+i%2,1,0,0,Math.PI*2);c.fill();}c.globalAlpha=1;
  glow(c,x,y,65*s,color,fade*.22);
 }else if(!special&&age<impact){
  const k=clamp((age-release)/(impact-release)),x=start.x+(target.x-start.x)*k,y=start.y+(target.y-start.y)*k;
  if(!scene.fx.reduced){c.strokeStyle=color;c.lineWidth=15;c.lineCap='round';c.globalAlpha=.4;c.beginPath();c.moveTo(x+(start.x-x)*.23,y+(start.y-y)*.23);c.lineTo(x,y);c.stroke();c.globalAlpha=1;}
  glow(c,x,y,46,color,.8);
  const angle=Math.atan2(target.y-start.y,target.x-start.x);c.save();c.translate(x,y);c.rotate(angle);
  c.fillStyle=white?'#ffc664':'#ff541c';c.beginPath();c.moveTo(15,0);c.bezierCurveTo(5,-27,-23,-16,-65,-4);c.quadraticCurveTo(-22,0,-48,16);c.bezierCurveTo(-12,13,1,25,15,0);c.fill();
  c.fillStyle=color;c.beginPath();c.ellipse(0,0,20,15,0,0,Math.PI*2);c.fill();
  c.fillStyle='#fff6dc';c.beginPath();c.ellipse(4,0,11,8,0,0,Math.PI*2);c.fill();
  if(!scene.fx.reduced)for(let i=0;i<6;i++){const u=(age*.002+i/6)%1;c.globalAlpha=1-u;c.fillStyle=color;c.fillRect(-25-u*70,Math.sin(age*.015+i)*14,3,2);}
  c.restore();
 }
 if(age>=impact&&age<impact+260&&!['miss','dodge'].includes(e.outcome)){const k=(age-impact)/260;glow(c,target.x,target.y,30+48*k,color,(1-k)*.85);}
 c.restore();
}
window.VarethFX={background,aura,draw,sprite,sample,mouthAt,plume};
})();
