/* Two problems. Two bullets. Native battle renderer, adapted from the original
   Jessie v2 artwork and 30 fps choreography. The battle owns time and damage. */
'use strict';
window.createJessieScene = function ({ctx, tr, battleArena, sprite, skip}) {
const poses = {
  wide: ["r1","r1","r1","r2","r2","r2","r3","r3","r3","r3","r3","r3","r3","r3","r3","r4","r4","r4","r5","r5","r5","r5","r5","r5"],
  jump: ["a0","a1","r0","a2","a2","a2","a3","a3","a4","a5","h1","h3","h5","d0","b2","d1","b3","d2","b4","p0","p1","p2","p3","p4","p5","d5","c2","s3","s4","c4","c5"],
  finish: ["l0","l0","l1","l1","l1","l1","l2","l3","l4","l4","l4","l4","l5","l5","l5","r0","r0","a1","a1","a0","a0","r1","r1","r2","r2","r3","r3","r4","r4","r5","r5","r5","r5"],
  frames: [
    {"id":"r1","rect":[0,0,512,512],"anchor":[258,479],"scale":1},
    {"id":"r2","rect":[512,0,512,512],"anchor":[242,478],"scale":1},
    {"id":"r3","rect":[1024,0,512,512],"anchor":[271,481],"scale":1},
    {"id":"r4","rect":[1536,0,512,512],"anchor":[251,481],"scale":1},
    {"id":"r5","rect":[2048,0,512,512],"anchor":[240,481],"scale":1},
    {"id":"a0","rect":[2560,0,512,512],"anchor":[260,485],"scale":0.985},
    {"id":"a1","rect":[3072,0,512,512],"anchor":[246,478],"scale":0.99},
    {"id":"r0","rect":[0,512,512,512],"anchor":[262,478],"scale":1},
    {"id":"a2","rect":[512,512,512,512],"anchor":[228,468],"scale":1.005},
    {"id":"a3","rect":[1024,512,512,512],"anchor":[236,488],"scale":0.98},
    {"id":"a4","rect":[1536,512,512,512],"anchor":[270,240],"scale":1.025},
    {"id":"a5","rect":[2048,512,512,512],"anchor":[256,197],"scale":1.012},
    {"id":"h1","rect":[2560,512,512,512],"anchor":[276,208],"scale":1},
    {"id":"h3","rect":[3072,512,512,512],"anchor":[274,209],"scale":1},
    {"id":"h5","rect":[0,1024,512,512],"anchor":[266,207],"scale":1},
    {"id":"d0","rect":[512,1024,512,512],"anchor":[261,199],"scale":1},
    {"id":"b2","rect":[1024,1024,512,512],"anchor":[266,199],"scale":1},
    {"id":"d1","rect":[1536,1024,512,512],"anchor":[256,199],"scale":1},
    {"id":"b3","rect":[2048,1024,512,512],"anchor":[242,201],"scale":0.99},
    {"id":"d2","rect":[2560,1024,512,512],"anchor":[242,199],"scale":1},
    {"id":"b4","rect":[3072,1024,512,512],"anchor":[226,199],"scale":0.99},
    {"id":"p0","rect":[0,1536,512,512],"anchor":[228,204],"scale":0.976},
    {"id":"p1","rect":[512,1536,512,512],"anchor":[218,204],"scale":0.976},
    {"id":"p2","rect":[1024,1536,512,512],"anchor":[218,203],"scale":0.976},
    {"id":"p3","rect":[1536,1536,512,512],"anchor":[240,203],"scale":0.98},
    {"id":"p4","rect":[2048,1536,512,512],"anchor":[244,201],"scale":0.98},
    {"id":"p5","rect":[2560,1536,512,512],"anchor":[241,201],"scale":0.98},
    {"id":"d5","rect":[3072,1536,512,512],"anchor":[246,198],"scale":1},
    {"id":"c2","rect":[0,2048,512,512],"anchor":[231,205],"scale":0.979},
    {"id":"s3","rect":[512,2048,512,512],"anchor":[279,209],"scale":0.98},
    {"id":"s4","rect":[1024,2048,512,512],"anchor":[259,210],"scale":0.978},
    {"id":"c4","rect":[1536,2048,512,512],"anchor":[246,209],"scale":0.975},
    {"id":"c5","rect":[2048,2048,512,512],"anchor":[239,209],"scale":0.975},
    {"id":"l0","rect":[2560,2048,512,512],"anchor":[279,224],"scale":0.976},
    {"id":"l1","rect":[3072,2048,512,512],"anchor":[263,238],"scale":0.962},
    {"id":"l2","rect":[0,2560,512,512],"anchor":[272,502],"scale":0.948},
    {"id":"l3","rect":[512,2560,512,512],"anchor":[272,492],"scale":0.95},
    {"id":"l4","rect":[1024,2560,512,512],"anchor":[252,489],"scale":0.945},
    {"id":"l5","rect":[1536,2560,512,512],"anchor":[247,492],"scale":0.95}
  ]
};
const W=1280,H=720,CX=W/2,CY=H/2, tau=Math.PI*2;
const A='#ffad47', B='#42f5e2', WHT='#fffde7', INK='#040817', AQUA='#08bbee',g='#ff6826';
const {sin,cos,abs,sqrt,min,max,pow,floor,PI,atan2,hypot}=Math;
const cv=ctx.canvas;
const images={},sprites=[],flats=new Map();
const sat=t=>min(1,max(0,t)), u=(t,a,b)=>sat((t-a)/(b-a)), lerp=(a,b,t)=>a+(b-a)*t;
const smooth=x=>x*x*(3-2*x), out=x=>1-pow(1-x,3), mix=(t,a,b)=>smooth(u(t,a,b)),val=(t,a,b,x,y)=>lerp(x,y,mix(t,a,b));
const rnd=i=>{const r=sin((i+2)*765.211)*18943.983;return r-floor(r)};
const blend=(mode,fn)=>{ctx.save();ctx.globalCompositeOperation=mode;fn();ctx.restore()};
const space=(x,y,s,r,fn)=>{ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.scale(s,s);fn();ctx.restore()};
const fade=(v,fn)=>{if(v<=0)return;ctx.save();ctx.globalAlpha*=sat(v);fn();ctx.restore()};
const rect=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)};
const wash=(col,a=1)=>fade(a,()=>rect(-30,-30,1340,780,col));
const path=(pts,col)=>{ctx.beginPath();ctx.moveTo(pts[0],pts[1]);for(let j=2;j<pts.length;j+=2)ctx.lineTo(pts[j],pts[j+1]);ctx.closePath();ctx.fillStyle=col;ctx.fill()};
function line(x,y,X,Y,col,w){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()}
function arc(x,y,r,col,w,a=0,b=tau){if(r<=0)return;ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,a,b);ctx.stroke()}
function orb(x,y,r,col){if(r<=0)return;ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()}
function grad(x,y,X,Y,...colors){
 const z=ctx.createLinearGradient(x,y,X,Y);colors.forEach((c,i)=>z.addColorStop(i/(colors.length-1),c));return z;
}
function light(x,y,r,col,a=1,ys=1,angle=0){
 if(a<=0||r<=0)return;
 let im=flats.get(col);
 if(!im){
  im=document.createElement('canvas');im.width=im.height=384;const gc=im.getContext('2d');
  const l=gc.createRadialGradient(192,192,0,192,192,192);
  [1,.79,.49,.28,.17,.085,.04,.013,0].forEach((v,i)=>l.addColorStop(i/8,col+Math.round(v*255).toString(16).padStart(2,'0')));
  gc.fillStyle=l;gc.fillRect(0,0,384,384);flats.set(col,im);
 }
 ctx.save();ctx.globalAlpha*=sat(a);ctx.globalCompositeOperation='lighter';ctx.translate(x,y);ctx.rotate(angle);ctx.drawImage(im,-r,-r*ys,2*r,2*r*ys);ctx.restore()
}
function star(x,y,r,col,a=1,ang=.1){
 if(r<=0||a<=0)return;
 light(x,y,r*1.25,col,a*.73);
 light(x,y,r*2.9,col,a*.78,.038,ang);
 fade(a,()=>space(x,y,r,ang,()=>{
  path([-1,0,-.1,-.037,0,-.61,.072,-.05,1,0,.07,.043,0,.61,-.07,.048],WHT);
  orb(0,0,.065,'#ffffff');
 }));
}
function lens(x,y,s,col){
 light(x,y,500*s,col,.44,.11);
 for(let i=0;i<5;i++){
   const p=.4+i*.45;
   fade(.12,()=>arc(lerp(x,CX,p),lerp(y,CY,p),max(1,(5+i*i)*s),col,1.7));
   light(lerp(x,CX,p),lerp(y,CY,p),40+i*17,col,.18);
 }
}
function seal(x,y,r,col,t,alpha=1,full=false){
 if(alpha<=0||r<.1)return;
 fade(alpha,()=>space(x,y,r/100,0,()=>{
   arc(0,0,92,col,1);arc(0,0,73,col,3,t*.045,t*.045+1.9);arc(0,0,73,col,3,t*.045+PI,t*.045+PI+1.9);
   for(let j=0;j<4;j++){
    ctx.save();ctx.rotate(PI*j/2);line(0,64,0,116,WHT,1.8);
    path([-6,104,0,94,6,104,0,116],col);ctx.restore();
   }
   ctx.save();ctx.rotate(-t*.024);
   for(let j=0;j<60;j++){
    const len=j%5?3:10;line(0,85-len,0,85,j%5?col:WHT,j%5?1.1:2);ctx.rotate(tau/60)
   }
   if(full){
    for(let j=0;j<6;j++){ctx.rotate(PI/3);arc(0,46,15,col,1.6);arc(0,46,11,col,1);orb(0,46,2.8,WHT)}
    arc(0,0,64,col,1.5);arc(0,0,19,col,2)
   }else{arc(0,0,16,col,1.2);orb(0,0,4,WHT)}
   ctx.restore();
 }));
 light(x,y,r*1.6,col,.15*alpha)
}
function motes(t,n,wind=0,boost=1){
 for(let i=0;i<n;i++){
  const a=rnd(i*6),b=rnd(i*6+1),s=rnd(i*6+2),depth=.2+s*s*1.6;
  const x=((a*1540+sin(t*.03+b*7)*24*depth-wind*t*depth+154000)%1540)-90;
  const y=(b*940-t*depth*1.8+94000)%940-95;
  const alpha=sat((.32+.42*sin(t*.075+i))*boost);if(!alpha)continue;
  const r=(1+2.3*s)*depth,col=i%3?A:B;
  fade(alpha,()=>space(x,y,1,t*.035+i,()=>path([-.7*r,0,0,r*1.8,.6*r,-r*.1,0,-r],col)));
  if(s>.6)light(x,y,6*r,col,.55*alpha);
 }
}
function burst(x,y,t,col,n=90,size=1,gravity=.35,seed=0,limit=38){
 if(t<0||t>limit)return;
 blend('lighter',()=>{
  for(let i=0;i<n;i++){
   const k=(i+seed)*7,theta=rnd(k)*tau,v=(4+64*rnd(k+1)**2)*size;
   const life=(.27+.73*rnd(k+2))*limit;if(t>=life)continue;
   const len=.6+1.9*rnd(k+3),a=1-(t/life)**2,s=1+rnd(k+4)*2.9;
   const dist=z=>v*11*(1-Math.exp(-z/11)),left=max(0,t-len),d=dist(t),e=dist(left);
   const X=x+cos(theta)*d,Y=y+sin(theta)*d+gravity*t*t;
   fade(a,()=>{line(x+cos(theta)*e,y+sin(theta)*e+gravity*left*left,X,Y,i%4?col:WHT,s*a);
    if(i%4===0)orb(X,Y,1.65*s*a,col)});
  }
 });
}
function streaks(t,a,col=B,angle=-.18,m=1){
 if(a<=0)return;
 fade(a,()=>space(CX,CY,1,angle,()=>{
  for(let i=0;i<93;i++){
   const f=rnd(i*4),y=(f-.5)*1070;
   if(abs(y)<160&&i%7)continue;
   const w=48+560*rnd(i*4+1),h=(i%9?1.2:8)*(.5+rnd(i*4+2));
   const x=((rnd(i*4+3)*2550-t*(35+100*f)*m+255000)%2550)-1150;
   fade(.12+.59*rnd(214+i),()=>path([x-w*.1,y,x+w,y-h,x+w*1.35,y,x+w*.58,y+h*.32],i%5?col:WHT));
  }
 }))
}
function speed(x,y,t,a,col='#86e7ff'){
 fade(a,()=>{for(let i=0;i<106;i++){
   const k=4*i,theta=rnd(k)*tau,dist=155+((rnd(k+1)*730+t*44)%710),l=155+400*rnd(k+2),w=.0007+.009*rnd(k+3)**5;
   fade(.22+.66*rnd(i*23),()=>path([x+dist*cos(theta),y+dist*sin(theta),x+(dist+l)*cos(theta-w),y+(dist+l)*sin(theta-w),x+(dist+l*.79)*cos(theta+w),y+(dist+l*.79)*sin(theta+w)],i%7?col:WHT));
 }})
}
function vign(a=.6){
 const l=ctx.createRadialGradient(CX,CY,235,CX,CY,760);l.addColorStop(0,'#01021800');l.addColorStop(.72,'#0206183d');l.addColorStop(1,'#020418e8');wash(l,a)
}
function room(t,x=640,y=350,scale=1,shade=0){
 space(x,y,scale,0,()=>{
   ctx.drawImage(images.place,-920,-423,1840,920);
   for(const i of [-1,1]){
    light(i*723,-5,128+12*sin(t*.54),'#ba70ff',.74);
    light(i*723,48,184,'#8562ff',.41)
   }
   light(37,-230,410,'#8ddfff',.45);
   fade(.107,()=>path([35,-340,77,-340,-68,272,-400,342],grad(0,-340,-100,350,'#c2eaff','#7db2ff','#436cff00')));
 });
 wash(INK,shade)
}
function shade(x,y,r,col=INK,opacity=.87){
 ctx.save();ctx.translate(x,y);ctx.scale(1,.125);
 const q=ctx.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,col);q.addColorStop(.45,col+'a5');q.addColorStop(1,col+'00');fade(opacity,()=>rect(-r,-r,r*2,r*2,q));ctx.restore()
}
const cels=new Map(poses.frames.map(z=>[z.id,z]));
function heroine(k,x,y,s){
 const z=cels.get(k),[a,b]=z.anchor;
 // All anatomical rotations are actually drawn, one whole, unwarped cel per exposure.
 const d=z.scale*s;
 ctx.drawImage(images.jessie,...z.rect,x-d*a,y-d*b,512*d,512*d);
}
// Keep the film's stage marks and normalize each battle atlas to its own
// visible bounds. Cache the analysis and the white contact flash per cel.
const targets=new Map();
function targetCel(id,mode,frame=0){
 const key=id+'-'+mode+'-'+frame;
 if(targets.has(key))return targets.get(key);
 const {image,rect:[x,y,w,h],float=0}=sprite(id,mode,frame);
 const mask=document.createElement('canvas');
 mask.width=w;mask.height=h;
 const m=mask.getContext('2d');
 m.drawImage(image,x,y,w,h,0,0,w,h);
 const data=m.getImageData(0,0,w,h).data;
 let top=h,bottom=0,total=0,cx=0;
 for(let j=0;j<h;j+=2)for(let i=0;i<w;i+=2){
  if(data[4*(j*w+i)+3]<170)continue;
  top=min(top,j);bottom=max(bottom,j);cx+=i;total++;
 }
 m.globalCompositeOperation='source-in';
 m.fillStyle=WHT;m.fillRect(0,0,w,h);
 const cel={image,x,y,w,h,mask,cx:total?cx/total:w/2,
   floor:bottom||h,height:max(1,bottom-top),float};
 targets.set(key,cel);
 return cel;
}
function foe(index,x,y,h,t,struck=-99,charging=false,evade=0){
 const id=event.hits[index].target;
 const mode=struck>=0?'hurt':charging?'charge':'idle';
 const frame=mode==='idle'?[0,1,2,3,2,1][floor(t/4)%6]:0;
 const cel=targetCel(id,mode,frame);
 const {image,x:sx,y:sy,w,h:sh,mask,cx,floor:feet}=cel;
 const s=h/cel.height;
 shade(x,y,142*h/270);
 const r=out(u(struck,0,8))*.103;
 space(x+out(u(struck,0,10))*49+evade*100,y-h*cel.float-evade*h*.19,s*(1-.20*evade),r+evade*.18,()=>{
  ctx.drawImage(image,sx,sy,w,sh,-cx,-feet,w,sh);
  if(struck>=0)fade(.97*(1-mix(struck,1,8)),()=>ctx.drawImage(mask,-cx,-feet));
 });
}
function solo(){return event.hits[0].target===event.hits.at(-1).target}
function art(which,frame,x,y,zoom=1,r=0,px=418,py=235){
 // Read a single cel from the 2 x 2 film sheet. Stay within the gutters.
 space(x,y,zoom*1280/824,r,()=>{
  ctx.drawImage(images[which],836*(frame%2)+6,470*floor(frame/2)+6,824,458,6-px,6-py,824,458)
 })
}
function slash(t,center,angle=-.35,col=B,wide=125){
 const a=(t-center)/4;if(abs(a)>1)return;
 space(640,360+910*a,1,angle,()=>{
  rect(-1150,-wide,2300,2*wide,grad(0,-wide,0,wide,col+'00',col+'66',WHT,col+'00'));
  path([-1370,-3,900,-18,1290,5,-960,13],WHT);
  light(80,0,1200,col,.7,.1);
 })
}
function ring(x,y,t,col,s=1,squish=.22,tilt=0){
 if(t<0||t>18)return;
 fade(1-u(t,1,18),()=>space(x,y,1,tilt,()=>{
  ctx.scale(1,squish);let r=s*out(t/18)*470+15;
  arc(0,0,r,col,10*(1-t/18)+1);
  arc(0,0,r*.96,WHT,3);
  for(let j=0;j<10;j++)arc(0,0,r*(1.03+.2*rnd(j)),col,8*rnd(j),j*PI/5+t*.01,j*PI/5+t*.01+.21)
 }))
}
function smoky(x,y,t,col,s=1){
 if(t<0||t>42)return;
 for(let j=0;j<24;j++){
  const z=t*.75+j*.55;
  light(x+sin(z*.14+j)*z*6*s,y-z*4*s+sin(j)*18*s,(33+z*2.7)*s,col,.105*(1-t/42),.76)
 }
}
function wide(t){
 // camera tracks from the hall to the two marks
 const k=t/24,s=.91+.105*out(k)+.16*k**5;
 space(CX-60*k,345,1,-.015-.035*k,()=>{
  ctx.scale(s,s);ctx.translate(-CX,-345);
  room(t,648,308,1.03,.23+.28*k);
  const who=poses.wide[t];
  shade(240,603,189);
  light(223,478,356,AQUA,.35);
  heroine(who,236,603,.924);
  const readySpark=sin(PI*u(t,6,15));
  star(436,277,68,A,readySpark,.18);
  if(t>17)star(336,192,49,B,sin(PI*u(t,17,24)),.04);
  if(solo())foe(0,937,610,402,t,-99,t>=18);
  else{
   foe(0,813,552,298,t,-99,t>=18);
   foe(1,1050,620,422,t,-99,t>=19);
  }
  const marks=solo()?[[918,365,3,A],[958,380,10,B]]:[[810,371,3,A],[1063,356,10,B]];
  for(const [x,y,start,col] of marks.slice(0,event.hits.length)){
   const q=out(u(t,start,start+6));
   seal(x,y,217-q*144,col,t,q);
   star(x,y,54*(1-u(t,start+5,start+11)),col,u(t,start+3,start+6))
  }
  ring(234,605,t-12,B,.53,.19);
 });
 motes(t,119,.42);vign();wash(INK,1-mix(t,-2,4));
}
function gun(t){
 const f=t-24,r=-.026+.05*u(f,0,16),p=1.23-.125*out(f/16)+.06*mix(f,9,16);
 const click=f===3||f===10;
 space(640+(click?-20:0),360+(click?6:0),p*1280/824,r,()=>{
  ctx.drawImage(images.detail,6,476,824,458,-412,-229,824,458);
  star(25,-182,96,A,.55+.23*sin(f*.43),.14+f*.035);
  const q=out(f/16);
  star(-120+340*q,84-216*q,75,A,.97*sin(q*PI),-.22+q*.3);
 });
 if(click)wash(A,.095);
 motes(t,65,1.5);vign(.53);
}
function eye(t){
 const f=t-40,y=f<6?0:1,zoom=1.06+.12*out(u(f,0,15))+.66*pow(u(f,15,22),3);
 const sc=1280/824*zoom;
 space(700,359,sc,.012-f*.0013,()=>{
  ctx.drawImage(images.detail,y*836+6,6,824,458,-488,-242,824,458);
  if(y){
   const a=1-u(f,8,18);
   blend('lighter',()=>{for(let i=0;i<25;i++){
    const ang=i*.102+.36;
    line(33*cos(ang),4+39*sin(ang),42*cos(ang),4+56*sin(ang),i%3?'#ff9c2673':'#fff2b891',1)
   }});
   light(0,13,128,A,.23+a*.3);
   star(-52+92*out(u(f,6,19)),1,32+a*24,WHT,.9,-.15);
   light(0,0,354,A,.8*a,.021,-.137);
  }
 });
 if(f>=6){lens(693,365,.48*(1-u(f,7,18)),A);wash(A,.19*(1-u(f,6,11)))}
 vign(.73);motes(t,58,.9);
}
function air(z){
 const k=poses.jump[z];
 // Ground anchors lead into one continuous ballistic path at the hips.
 // After her wrists cross, track up from the belt to the eyes.
 if(z<8) return [k,277+3*mix(z,2,6),651,1.059];
 const x=338+315*out(u(z,8,29))-13*mix(z,25,30);
 const y=258+.657*(z-20.5)**2+(z===8?24:0);
 const s=1.035+.082*mix(z,8,25),push=pow(u(z,26,31),2.6);
 return [k,x,y+309*push,s+1.77*push];
}
function loopRibbon(t,col,k,front){
 const a=t*.155+k*PI;
 const endTime=.7+u(t,5,19)*4,ang=front?0:PI;
 const p=z=>[564+522*cos(z+a),454+135*sin(z+a)-92*cos(z+a)-1.9*t];
 for(let j=0;j<77;j++){
  let z=-j/77*endTime;
  if((sin(a+z)>0)!==front)continue;
  const [x,y]=p(z),[X,Y]=p(z-.084);
  fade((1-j/77)*.64,()=>{line(x,y,X,Y,col,7*(1-j/77));line(x,y,X,Y,WHT,1.75)});
 }
 if((sin(a)>0)===front){const [x,y]=p(0);star(x,y,51,col)}
}
function vault(t){
 const f=t-61,q=u(f,0,31),jump=u(f,6,20);
 room(t,865-440*q,264+315*jump,1.22,.21+.69*jump);
 light(601,424,654,'#1966cb',.79);
 if(f<=12)shade(285+8*max(0,f-7),652,232,INK,.95*(1-mix(f,7,13)));
 ring(275,652,f-8,B,1.25,.168);
 burst(142,640,f-7,A,70,.73,.6,4,22);
 burst(386,640,f-7,B,50,.58,.68,84,22);
 streaks(t,sat(.22+.77*jump),B,-.41+.16*q,1.3);
 if(f>13){seal(630,311,339*jump,A,t,.33*mix(f,13,24),true);speed(550,365,t,.34)}
 if(f>=8)for(let j=0;j<2;j++)loopRibbon(f,j?B:A,j,false);
 const z=air(f);light(z[1]-65,z[2]-91,340,B,.2);heroine(...z);
 if(f>=8)for(let j=0;j<2;j++)loopRibbon(f,j?B:A,j,true);
 motes(t,108,3);vign(.35)
}
function charge(x,y,frame,col,angle){
 if(frame<0)return;
 const p=sat(frame/8);
 seal(x,y,90-30*p,col,frame,.52+.47*p,true);
 light(x,y,218*p,col,.96);light(x,y,71*p,WHT,.98);
 star(x,y,52*p,col,.98,angle+frame*.1);
 for(let i=0;i<30;i++){
  const r=25+(1-((i/30+frame*.073)%1))*173,a=i*2.399+frame*.07;
  fade(.74,()=>line(x+r*cos(a),y+r*sin(a),x+r*1.1*cos(a+.02),y+r*1.1*sin(a+.02),col,2))
 }
}
function fire(x,y,f,col){
 if(f<0||f>11)return;
 const a=1-u(f,1,9);
 light(x,y,720,col,a);star(x,y,252,col,a,.36-.06*f);
 if(f<6){
  for(let i=0;i<34;i++){
    const k=3*i+f*53,v=rnd(k)*tau,r=(.15+rnd(k+1))*(f+1)*144;
    const w=.038+rnd(k+2)**3*.19;
    fade(a,()=>path([x,y,x+r*.58*cos(v-w),y+r*.58*sin(v-w),x+r*cos(v),y+r*sin(v),x+r*.5*cos(v+w),y+r*.5*sin(v+w)],i%3?col:WHT))
  }
  orb(x,y,max(0,77-10*f),WHT)
 }
 ring(x,y,f+1,col,1.6,1);burst(x,y,f+1,col,121,1.55,.07,6,15)
}
function guns(t){
 const f=t-92;
 const k=f<15?0:f<26?1:f<37?2:3;
 const punch=k===0?1.265-.228*out(u(f,0,16)):k===1?1.021+(f-15)*.0018:k===2?1.043:1.19-.12*out(u(f,37,43));
 const kick=t===115||(t===126&&event.hits.length>1);
 const x=640+(kick?-12:0),y=360+(kick?13:0);
 const s=1280/824*punch;
 const X=a=>x+(a-418)*s,Y=b=>y+(b-235)*s;
 art('shot',k,x,y,punch);
 if(k===0){
  for(const [a,b,z,col] of [[174,70,-1,A],[693,78,1,B]]){
   const p=(f-1)/14;
   light(X(a),Y(b),230,col,.42);
   star(X(a-103*z*p),Y(b+156*p),89,col,sin(sat(p)*PI),.82*z)
  }
 }
 if(k===1){
   charge(X(55),Y(232),f-15,A,.2);fire(X(55),Y(232),t-115,A);
   light(X(783),Y(27),175,B,.36);
 }
 if(k===2){
   light(X(73),Y(290),135,A,.74);
   smoky(X(73),Y(282),t-113,'#abb9ff',.62);
   if(event.hits.length>1)charge(X(782),Y(290),f-26,B,-.4);
   if(event.hits.length>1)fire(X(782),Y(290),t-126,B);
 }
 if(k===3){
   smoky(X(202),Y(59),f-36,'#84d7ff',.81);smoky(X(678),Y(87),f-36,'#84d7ff',.95);
   burst(1210,461,f-33,B,109,1.7,.12,4,16)
 }
 if(kick)wash(WHT,.32);
 if(t===116||(t===127&&event.hits.length>1))wash(t===116?A:B,.095);
 const peak=max(1-u(abs(f-15),0,4),1-u(abs(f-26),0,3));
 speed(682,335,f,.15+.59*peak);
 if(f===14||f===25)streaks(t,.94,f===14?A:B,f===14?.47:-.5);
 motes(t,86,2.7);vign(.34)
}
// A fast dolly parallel to the shots, then up the barrel axis. Rotating rifling
// highlights and specular bands inside the traced cones are animated separately.
function round(x,y,theta,r,col,t){
 const bronze=col===A?'#ae4524':'#0e8196';
 space(x,y,r,theta,()=>{
  light(0,0,334,col,.67,.43);
  path([-1700,0,-79,-36,-19,-28,12,0,-50,28,-430,23],grad(-1150,0,0,0,col+'00',col+'98',WHT));
  light(-350,0,1200,col,1,.06);
  ctx.beginPath();ctx.moveTo(-65,-34);ctx.lineTo(14,-34);ctx.bezierCurveTo(53,-34,77,-13,78,0);
  ctx.bezierCurveTo(77,13,53,34,14,34);ctx.lineTo(-65,34);ctx.closePath();
  ctx.fillStyle=grad(0,-34,0,34,WHT,col,bronze,WHT,col,'#4b243c',bronze,col);ctx.fill();
  ctx.save();ctx.clip();
  for(let j=-2;j<=6;j++){
    const phase=j*.99+t*.52;if(cos(phase)<0)continue;
    const d=sin(phase)*33;line(-77,d,-31,d+4.5,WHT,1.5)
  }
  for(let j=0;j<3;j++){
    ctx.beginPath();ctx.ellipse(-58+j*9,0,6,35,0,0,tau);ctx.strokeStyle=bronze;ctx.lineWidth=3;ctx.stroke()
  }
  ctx.restore();
  star(49,-16,39,col,.87,.06);
  for(let j=0;j<6;j++){
    const z=t*.58+j*1.05;
    ctx.beginPath();ctx.ellipse(-90-4*j,0,13,60+8*sin(z),-.1,z,z+.85);
    ctx.strokeStyle=j%2?col:WHT;ctx.lineWidth=3;ctx.stroke()
  }
 })
}
function flight(t){
 const f=t-135,q=u(f,0,16);
 wash(grad(40,0,1200,690,'#281531','#05061a','#0e3459'));
 speed(623,354,t,.52);streaks(f,.96,'#b8dfff',-.08,1.7);
 for(let i=0;i<event.hits.length;i++){
  const sign=i?1:-1,x=-90+q*1630+(i?-150:50),y=360+sign*247*cos(q*PI);
  const angle=-.44*sign*sin(q*PI);
  const s=.37+1.65*sin(q*PI);
  const col=i?B:A;
  for(let k=0;k<31;k++){
   const a=f-k*.45,z=a/16,px=-90+z*1630+(i?-150:50),py=360+sign*247*cos(z*PI);
   light(px,py,108,col,.5*(1-k/31),.61,angle)
  }
  round(x,y,angle,s,col,t)
 }
 star(574,357,243,WHT,pow(sin(q*PI),14)*.77,-.59);vign(.3)
}
function fracture(x,y,t,col,reverse){
 if(t<0||t>32)return;
 const a=1-u(t,3,20);
 const angle=reverse?-.45:.46;
 space(x,y,1,angle,()=>{
   const d=max(0,1-t/12);
   if(d>0){
    light(0,0,1230,col,d,.092);
    path([-1360,-14*d,0,-20*d,1260,0,-210,12*d,-1070,d],WHT);
   }
   for(let j=0;j<13;j++){
    const r=54+349*rnd(j*3),v=rnd(j*3+1)*tau;
    const p=out(u(t,0,15))*r,xx=p*cos(v),yy=p*sin(v);
    fade(a,()=>path([xx,yy,xx-41*cos(v-.32),yy-41*sin(v-.32),xx-14*cos(v+.1),yy-28*sin(v+.1)],j%3?col:WHT))
   }
 });
 for(let j=0;j<31;j++){
  const k=j+5,l=rnd(k*27)*tau,dist=(45+396*rnd(k))*out(u(t,0,8)),w=(.013+rnd(k+35)*.09)*a;
  if(a>0)fade(a,()=>path([x,y,x+dist*.68*cos(l-w),y+dist*.68*sin(l-w),x+dist*cos(l),y+dist*sin(l),x+dist*.77*cos(l+w),y+dist*.77*sin(l+w)],j%2||t<1?WHT:col))
 }
 light(x,y,560,col,a*.93);light(x,y,141,WHT,a);ring(x,y,t+.35,col,1.13,.78,angle+.9);
 burst(x,y,t+1,col,127,1.16,.37,reverse?120:3);smoky(x,y,t,col,.93);
}
function impact(t){
 const hit=event.hits.some(h=>h.amount>0);
 const a=t-154,b=t-165,c=t-174,shake=max(event.hits[0].amount?1-u(a,0,8):0,
   b>=0&&event.hits[1]?.amount?1-u(b,0,8):0,hit&&c>=0?1-u(c,0,11):0);
 const z=1.17+.11*mix(t,151,161)-.32*mix(t,162,167)+.14*mix(t,175,188);
 const s=-.084+.125*mix(t,161,168)-.081*mix(t,175,190);
 const x=810-302*mix(t,157,164)+114*mix(t,165,178);
 space(x+shake*24*sin(t*1.8),363+shake*19*cos(t*3),z,s,()=>{
  ctx.translate(-640,-360);
  room(t,608,264,1.34,.45+.44*mix(t,164,176));
  light(560,460,892,'#8143ee',.27);
  const dodge=(i,age)=>event.hits[i]?.outcome==='dodge'?mix(age,-5,0)*(1-mix(age,1,6)):0;
  const contact=(i,age)=>event.hits[i]?.amount&&age>=0?age:-99;
  if(solo()){
   // Two locks on a single body. Keep the original dolly and both impact cues.
   const age=contact(1,b)>=0?b:contact(0,a);
   foe(0,640,607,476,t,age,age<0,max(dodge(0,a),dodge(1,b)));
  }else{
   foe(0,371,583,412,t,contact(0,a),t<154,dodge(0,a));
   foe(1,878,624,505,t,contact(1,b),t<165,dodge(1,b));
  }
  const marks=solo()?[[614,322,a,A,false],[687,313,b,B,true]]:[[378,322,a,A,false],[907,297,b,B,true]];
  for(const [X,Y,T,col,rev] of marks.slice(0,event.hits.length)){
   const miss=event.hits[rev?1:0].outcome==='dodge';
   if(T<1||(miss&&T<5)){
    if(T<1)seal(X,Y,97,col,t,.97);
    if(T>=-3){
     const d=miss?-T/3:1-u(T,-3,0);
     const pass=miss?290:0;
     round(X-d*775,Y+pass+(rev?1:-1)*d*385,rev?-.46:.46,.39,col,t)
    }
   }
   if(!miss)fracture(X,Y,T,col,rev)
  }
  if(c>=-3&&hit){
   const z=u(c,-3,2);
   for(const sign of [1,-1]){
    const col=sign>0?A:B;
    space(648,337,1,.48*sign,()=>{
     fade((1-u(c,0,11))*z,()=>{
       light(0,0,1350,col,.96,.13);
       path([-1370,0,-48,-28,874,0,12,31],col);
       path([-1220,0,0,-7,1150,0,0,9],WHT)
     })
    })
   }
   if(c>=0){
    burst(641,330,c+1,B,167,2.1,.36,8);burst(644,342,c+1,A,124,1.38,.28,61);
    light(644,332,740,WHT,(1-u(c,1,10))*.96);
    ring(645,365,c+1,WHT,2.5,.83)
   }
  }
 });
 speed(670,360,t,shake*.41);
 if((t===154&&event.hits[0].amount)||(t===165&&event.hits[1]?.amount))wash(WHT,.39);
 if(hit&&c===0)wash('#c3faff',.55);
 if(hit&&c===1)wash(WHT,.77);
 vign(.6);wash(INK,mix(t,183,189))
}
function land(t){
 const f=t-189,n=poses.finish[f];
 // Accelerate into contact. Hold the boot line through impact, compression and recovery.
 const drop=u(f,0,6),s=.929+.2*smooth(drop);
 const x=620-115*(1-drop)**1.6;
 const y=f<6?241+20*drop+132*drop*drop:654;
 room(t,582-76*u(f,0,30),281,1.167,.43);
 light(628,353,550,AQUA,.31);
 shade(618,656,161+83*drop,INK,.16+.80*drop);ring(620,642,f-6,A,.93,.146);
 ring(620,648,f-8,B,1.25,.163);
 burst(481,646,f-6,A,52,.76,.8,3);
 burst(752,647,f-6,B,47,.63,.88,38);
 smoky(622,667,f-5,'#879fee');
 const foc=mix(f,10,19);
 seal(607,350,330*foc,B,f,.44*foc,true);
 light(606,369,453,B,.23*foc);
 heroine(n,x,y,s);
 if(f>=29){
  const m=x+94;
  light(m,148,93,A,.52);
  star(m,149,61,A,.85,.028*f);
 }
 motes(t,158,2.2,1.4);
 if(f>=12){
  const v=out(u(f,12,19));
  const X=925+48*v,Y=412;
  seal(X,Y,39*v,A,t,v,false);
  light(X,Y,153,A,.64,.32);
  fade(v,()=>{
    ctx.font='600 31px Georgia';ctx.fillStyle=WHT;ctx.textAlign='left';
    ctx.fillText('F O C U S',X+57,Y+11);
    line(X+55,Y+23,X+194,Y+23,A,1.2)
  })
 }
 vign(.56)
}
// The last close-up has a painted window behind the pistol. Expose the
// battle layer there, following the contour in the detail sheet's pixels.
const portraitBackdrop=new Path2D(`
 M1260 470 H1672 V940 H1593 L1617 908 L1619 896 L1611 882
 Q1621 853 1604 840 Q1598 821 1590 819 Q1584 799 1570 799 L1562 790
 Q1585 756 1562 741 L1552 735 L1556 714 L1543 704 L1552 684 L1545 671
 L1568 561 L1559 555 L1560 548 Q1548 542 1538 547 L1536 555 L1527 552
 L1527 562 L1533 572 L1506 688 L1500 694 L1482 761 L1485 776 L1480 781
 Q1461 779 1461 794 Q1475 783 1489 795 L1493 809 L1483 816 L1483 825
 L1494 822 L1498 839 Q1485 848 1499 878 L1511 899 L1505 905 L1508 940
 H1455 Q1456 882 1427 883 L1343 868 Q1354 831 1412 799
 L1271 794 L1279 777 L1260 754 Z
 M1543 758 Q1567 741 1570 776 Q1564 754 1540 770 Z
`);
// The stray hairs cross blue glass. Keep their fine edges with a small
// blue-screen matte, cached once for all fights and drawn above the arena.
function portraitFringe(){
 if(images.fringe)return images.fringe;
 const layer=document.createElement('canvas');
 layer.width=196;layer.height=318;
 const g=layer.getContext('2d');
 g.drawImage(images.detail,1256,476,196,318,0,0,196,318);
 const pixels=g.getImageData(0,0,196,318),data=pixels.data;
 for(let i=0;i<data.length;i+=4){
  const blue=data[i+2]-data[i];
  data[i+3]=255*(1-mix(blue,4,24));
 }
 g.putImageData(pixels,0,0);
 return images.fringe=layer;
}
function end(t){
 const f=t-222,p=u(f,0,44);
 const zoom=1.067+.047*p;
 art('detail',3,638,366,zoom);
 const s=1280/824*zoom;
 space(638,366,s,0,()=>{
  ctx.translate(-1254,-705);
  ctx.save();
  ctx.clip(portraitBackdrop);
  ctx.drawImage(images.place,784,470,940,470);
  rect(836,470,836,470,'#04081755');
  ctx.restore();
  ctx.drawImage(portraitFringe(),1256,476);
 });
 for(let i=0;i<4;i++){
  const x=638+(715-418)*s,y=366+(76-235)*s;
  ctx.beginPath();
  for(let j=0;j<63;j++){
   const X=x+j*.5+sin(j*.071-f*.095+.22*i)*j*.41,Y=y-3*j;
   j?ctx.lineTo(X,Y):ctx.moveTo(X,Y)
  }
  ctx.strokeStyle='#beebff24';ctx.lineWidth=1.6+i*2;ctx.stroke()
 }
 wash(grad(0,480,861,390,'#02055475','#00011382','#030a2200'),.9);
 wash(grad(0,240,0,781,'#01051e00','#04071c39','#020518d8'));
 motes(t,117,1.52,.91);vign(.62);
 const v=out(u(f,0,9));
 fade(v,()=>space(80-83*(1-v),436,1,0,()=>{
  ctx.textAlign='left';ctx.textBaseline='alphabetic';
  ctx.font='bold 23px Georgia';ctx.fillStyle='#ffda96';ctx.fillText('J E S S I E',0,-13);
  line(150,-20,385,-20,grad(146,0,386,0,A,A+'00'),1.3);
  ctx.fillStyle=WHT;ctx.font='italic 68px Georgia';
  ctx.shadowColor='#000924';ctx.shadowBlur=14;
  ctx.fillText('Two problems.',-3,62);
  fade(out(u(f,5,13)),()=>{ctx.fillStyle='#ffdc9b';ctx.fillText('Two bullets.',-3+38*(1-out(u(f,5,13))),137)});
  ctx.shadowBlur=0;star(152+160*p,-20,29,A,sin(PI*p),-.3);
 }));
 wash(INK,mix(f,36,45))
}
function render(t){
 ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality='high';wash(INK);ctx.save();
 if(t<24)wide(t);else if(t<40)gun(t);else if(t<61)eye(t);else if(t<92)vault(t);
 else if(t<135)guns(t);else if(t<151)flight(t);else if(t<189)impact(t);else if(t<222)land(t);else end(t);
 ctx.restore();
 for(const [center,ang,col,w] of [[24,-.33,A,150],[40,.15,B,88],[61,-.22,B,226],[92,.34,A,156],[135,-.72,B,250],[222,-.28,A,116]]){
  if(abs(center-t)<5)slash(t,center,ang,col,w)
 }
 const bar=13+10*mix(t,12,24)-10*mix(t,186,191);
 rect(0,0,1280,bar,INK);rect(0,720-bar,1280,bar,INK);
}
const canvas=ctx.canvas, stage=canvas.closest('#battle-stage,.stage');
const sound=document.getElementById('sound'), effects=document.getElementById('effects');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const root='/assets/demo-battle/jessie-two-bullets/';
const track=new Audio();
track.volume=.52;
let lastFrame=-1;
let loaded=false, loading, event=null, playing=false, pending=null;
const skipButton=document.createElement('button');
skipButton.className='jessie-skip';
skipButton.type='button';
const skipLabel=tr('Saltar','Skip')+' ↠';
skipButton.textContent=skipLabel;
skipButton.hidden=true;
skipButton.onclick=()=>{ if(event||pending)skip(); };
stage.append(skipButton);
effects.addEventListener('change',prepare);
reduced.addEventListener('change',prepare);

function prepare(){
 if(!effects.checked||reduced.matches||loading)return;
 track.src=root+'sound.mp3';
 loading=Promise.all(['atlas','detail','shot'].map(async file=>{
  const im=new Image();
  im.src=root+file+'.webp?v=original';
  await im.decode();
  images[file==='atlas'?'jessie':file]=im;
 })).then(()=>{loaded=true}).catch(()=>{loading=null});
}
function quiet(){track.pause();playing=false}
function clearPending(){
 pending=null;
 skipButton.textContent=skipLabel;
 skipButton.hidden=true;
}
function stop(){
 if(pending)clearPending();
 if(!event)return;
 quiet();event=null;targets.clear();lastFrame=-1;
 stage.classList.remove('jessie-active');
 stage.style.removeProperty('--jessie-arena');
 images.place=null;
 skipButton.hidden=true;
}
function play(e){
 if(!effects.checked||reduced.matches||!e.hits.length)return;
 if(!loaded){
  if(loading)pending={e,start:performance.now()};
  return;
 }

 // A replay can choose a different Hunt region without reloading this page.
 images.place=battleArena();
 stage.style.setProperty('--jessie-arena','url('+JSON.stringify(images.place.src)+')');
 event=e;
 e.duration=267*1000/30;
 e.beats=e.hits.map((h,i)=>({...h,at:(154+11*i)*1000/30}));
 e.beats.push({at:201*1000/30,focus:true,state:e.state});
 stage.classList.add('jessie-active');
 skipButton.hidden=false;
}
function waiting(){
 if(!pending)return false;
 const delay=performance.now()-pending.start;
 if(loading&&!loaded&&effects.checked&&!reduced.matches&&delay<30000){
  if(delay>300&&skipButton.hidden){
   skipButton.textContent=tr('Cargando… · ','Loading… · ')+skipLabel;
   skipButton.hidden=false;
  }
  return true;
 }
 const {e}=pending;
 clearPending();
 if(loaded)play(e);
 return false;
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet()});
function sync(ms,paused){
 if(paused||document.hidden||!sound.checked){if(playing)quiet();return}
 if(!playing||abs(track.currentTime-ms/1000)>.15)track.currentTime=ms/1000;
 if(!playing){playing=true;track.play().catch(()=>{})}
 const f=ms*.03;
 // Omit the absent second report and soften contact sounds on a miss.
 track.volume=event.hits.length===1&&f>=124&&f<133 ? 0 :
   [154,165].some((at,i)=>f>=at-1&&f<=at+6&&!event.hits[i]?.amount) ? .08 : .52;
}

// Use the game's canvas and resolved event clock, with the same 16:9 frame
// as the 1920x1080 master. CSS fits the entire shot between the HUD and dock.
function draw(ms,paused){
 if(!event)return false;
 sync(ms,paused);
 const frame=min(266,floor(ms*.03+1e-7));
 if(frame!==lastFrame){
  if(lastFrame<0){
   cv.width=window.innerWidth>760?1920:1280;
   cv.height=cv.width*9/16;
  }
  ctx.save();
  render(frame);
  ctx.restore();
  lastFrame=frame;
 }
 return true;
}
return {prepare,play,waiting,draw,stop,quiet,get active(){return !!event},get enabled(){return effects.checked&&!reduced.matches}};
};
