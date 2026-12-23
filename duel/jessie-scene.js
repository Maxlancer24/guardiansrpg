/* Two problems. Two bullets. Native battle renderer, adapted from the original
   Jessie v2 artwork and 30 fps choreography. The battle owns time and damage. */
'use strict';
window.createJessieScene = function ({ctx, tr, pose, homes, nameOf, aimPoint, skip}) {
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
const images={},flats=new Map();
const sat=t=>min(1,max(0,t)), u=(t,a,b)=>sat((t-a)/(b-a)), lerp=(a,b,t)=>a+(b-a)*t;
const smooth=x=>x*x*(3-2*x), out=x=>1-pow(1-x,3), mix=(t,a,b)=>smooth(u(t,a,b)),val=(t,a,b,x,y)=>lerp(x,y,mix(t,a,b));
const rnd=i=>{const r=sin((i+2)*765.211)*18943.983;return r-floor(r)};
const blend=(mode,fn)=>{ctx.save();ctx.globalCompositeOperation=mode;fn();ctx.restore()};
const space=(x,y,s,r,fn)=>{ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.scale(s,s);fn();ctx.restore()};
const fade=(v,fn)=>{if(v<=0)return;ctx.save();ctx.globalAlpha*=sat(v);fn();ctx.restore()};
const rect=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)};
const wash=(col,a=1)=>fade(a,()=>rect(-1800,-2100,4900,5100,col));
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
 wash(INK,.21+.58*jump);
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
function guns(t){
 const f=t-92;
 const k=f<15?0:1;
 const punch=k?1.021+(f-15)*.0018:1.265-.228*out(u(f,0,16));
 const x=640,y=360;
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
   charge(X(55),Y(232),f-15,A,.2);
   light(X(783),Y(27),175,B,.36);
 }
 motes(t,86,2.7);vign(.34);
}
function round(x,y,theta,r,col,t){
 const bronze=col===A?'#ae4524':'#0e8196';
 space(x,y,r,theta,()=>{
  light(0,0,334,col,.67,.43);
  light(-48,0,130,col,.8,.24);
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
 light(x,y,420,col,a*.55);light(x,y,107,WHT,a*.72);ring(x,y,t+.35,col,1.13,.78,angle+.9);
 burst(x,y,t+1,col,127,1.16,.37,reverse?120:3);smoky(x,y,t,col,.93);
}

// World coordinates are the same as the normal arena. The close-up camera
// interpolates from and back to the game's projection, including on resize.
const canvas=ctx.canvas, stage=canvas.closest('#battle-stage,.stage');
const sound=document.getElementById('sound'), effects=document.getElementById('effects');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const root='/assets/demo-battle/jessie-two-bullets/';
const track=new Audio();
track.volume=.52;
let aim;
let loaded=false, loading, event=null, playing=false, pending=null;
const skipButton=document.createElement('button');
skipButton.className='jessie-skip';
skipButton.type='button';
skipButton.textContent=tr('Saltar','Skip')+' ↠';
skipButton.hidden=true;
skipButton.onclick=()=>{ if(event)skip(); };
stage.append(skipButton);

function prepare(){
 if(!effects.checked||reduced.matches||loading)return;
 track.src=root+'sound.mp3';
 loading=Promise.all(['atlas','detail','shot'].map(async file=>{
  const im=new Image();
  im.src=root+file+'.webp';
  await im.decode();
  images[file==='atlas'?'jessie':file]=im;
 })).then(()=>{loaded=true}).catch(()=>{loading=null});
}
function quiet(){track.pause();playing=false}
function stop(){
 pending=null;
 if(!event)return;
 quiet();event=null;
 stage.classList.remove('jessie-active');
 skipButton.hidden=true;
}
function play(e){
 if(!effects.checked||reduced.matches||!e.hits.length)return;
 if(!loaded){
  if(loading)pending={e,until:performance.now()+2000};
  return;
 }
 aim=aimPoint();
 event=e;
 e.duration=232*1000/30;
 e.beats=e.hits.map((h,i)=>({...h,at:(154+11*i)*1000/30}));
 e.beats.push({at:201*1000/30,focus:true,state:e.state});
 stage.classList.add('jessie-active');
 skipButton.hidden=false;
}
function waiting(){
 if(!pending)return false;
 if(loading&&!loaded&&performance.now()<pending.until)return true;
 const {e}=pending;
 pending=null;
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
const colors=[A,B];
function caption(text,x,y,size,col){
 ctx.save();
 ctx.font='bold '+size+'px Georgia';
 ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=size*.18;
 ctx.strokeStyle='#04101dee';ctx.strokeText(text,x,y);
 ctx.fillStyle=col;ctx.fillText(text,x,y);ctx.restore();
}
function fighter(id,x,y,s,angle=0){
 shade(x,y,110*s);
 space(x,y,s,angle,()=>pose(id,{x:0,y:0}));
}
function lock(id,x,y,r,f){
 const indices=event.hits.map(h=>h.target);
 const first=indices.indexOf(id);
 if(first<0)return;
 const q=out(u(f,first*6,first*6+10));
 seal(x,y,r*(2.2-1.2*q),colors[first],f,q);
 if(indices.lastIndexOf(id)!==first)fade(mix(f,9,17),()=>arc(x,y,r*1.15,B,3,f*.1,f*.1+PI));
}
function lineup(f,camera){
 const intro=f<24, push=intro?mix(f,0,22):1-mix(f,205,231);
 const {actor}=event;
 const hero=homes[actor];
 const party=homes.length===4;
 const x=lerp(hero.x*camera.zoom+camera.x,party&&actor===1?430:288,push);
 const floor=lerp(hero.y*camera.zoom+camera.y,590,push);
 const s=lerp(.51*camera.zoom,.93,push);
 wash(INK,.34*push);
 homes.forEach((p,id)=>{
  if(id===actor)return;
  const enemy=id>=(party?2:1);
  const px=lerp(p.x*camera.zoom+camera.x,party?[121,521,807,1070][id]:964,push);
  const py=lerp(p.y*camera.zoom+camera.y,party&&id%2===0?503:580,push);
  const size=lerp(camera.zoom,enemy?1.39:.91,push);
  fade(enemy?1:1-.52*push,()=>fighter(id,px,py,size));
  if(intro)lock(id,px+size*aim.x,py-size*aim.y,74,f);
 });
 shade(x,floor,169*s);
 if(intro){
  light(x,floor-209*s,316*s,AQUA,.29*push);
  heroine(poses.wide[f],x,floor,s);
  ring(x,floor,f-10,A,.6);
 }else{
  const z=f-189,drop=u(z,0,6);
  const y=z<6?floor-s*(385-147*drop*drop):floor;
  ring(x,floor,z-6,A,.84,.17);ring(x,floor,z-8,B,1.18,.16);
  burst(x-110,floor,z-6,A,51,.66,.78,3);
  burst(x+110,floor,z-6,B,47,.63,.88,38);
  smoky(x,floor,z-5,'#879fee',.68);
  const focus=event.state.actors[actor].focus?mix(z,11,16)*push:0;
  seal(x,floor-s*215,250*focus,B,z,.52*focus,true);
  heroine(poses.finish[min(z,32)],x-80*(1-drop)**2,y,s);
  fade(focus,()=>caption('Focus',x,floor-465*s,46,B));
 }
 motes(f,85,1.4,push);vign(.4*push);
}

// Keep the muzzle, flight path, reticle and recoil in one coordinate system.
// A dodge moves the body out of the locked trajectory. Only actual hits burst.
function volley(f){
 const {hits}=event;
 const ids=[...new Set(hits.map(h=>h.target))].sort((a,b)=>homes[a].x-homes[b].x);
 const targets=new Map(ids.map((id,i)=>{
  const s=ids.length===1?1.72:1.29;
  const x=ids.length===1?977:i?1083:768;
  const floor=ids.length===1?555:i?565:425;
  return [id,{x:x+s*aim.x,baseX:x,floor,s,y:floor-s*aim.y}];
 }));
 const shots=hits.map((h,i)=>{
  const goal=targets.get(h.target), start=115+i*11, end=154+i*11;
  return {...h,...goal,start,end,age:f-end,col:colors[i],index:i};
 });
 const first=shots[0],last=shots.at(-1);
 const second=shots.length>1?mix(f,119,125):0;
 const aimY=lerp(first.y,last.y,second);
 const kick=shots.reduce((k,h)=>k+(f<=h.start?0:1-u(f,h.start+1,h.start+7)),0);
 const pan=mix(f,134,154)*(1-mix(f,177,189));
 const camera=lerp(first.x,last.x,mix(f,156,164));
 const tall=canvas.height>1000;
 const zoom=1+pan*(ids.length===1?(tall?.75:.34):.19);
 const shake=shots.reduce((k,h)=>k+(h.amount&&h.age>=0?1-u(h.age,0,7):0),0);
 const tilt=atan2(aimY-177,lerp(first.x,last.x,second)-414);
 const hipX=257-kick*19,hipY=258+20*mix(f,116,171)+94*mix(f,174,189);
 const angle=tilt+.08-.16*kick;
 const size=.86;
 const muzzleX=hipX+size*(176*cos(angle)+105*sin(angle));
 const muzzleY=hipY+size*(176*sin(angle)-105*cos(angle));
 wash(INK,.32+.17*pan);
 space(640+10*shake*sin(f*2),360+7*shake*cos(f),zoom,0,()=>{
  ctx.translate(-lerp(640,camera,pan),-360);
  light(hipX,hipY,478,AQUA,.35);
  shade(hipX,603,130,INK,.53);
  // Turn through the recoil, then draw the knees in before landing.
  const turn=f<114?'h1':kick>.48?'h5':f>=181?'l0':f>=173?'h1':'h3';
  space(hipX,hipY,size,angle*(1-mix(f,171,183)),()=>heroine(turn,0,0,1));
  for(const [id,p] of targets){
   let dx=0,dy=0,lean=0;
   for(const h of shots.filter(h=>h.target===id)){
    const d=h.age;
    if(h.outcome==='dodge'){
     const evade=mix(d,-7,-1)*(1-mix(d,1,7));
     dy-=206*evade;dx+=70*evade;lean+=.19*evade;
    }else if(d>=0){
     const recoil=out(u(d,0,3))*(1-mix(d,4,11));
     dx+=38*recoil;lean+=.15*recoil;
    }
   }
   fighter(id,p.baseX+dx,p.floor+dy,p.s,lean);
   caption(nameOf(id),p.baseX,p.floor+34,tall?32:26,WHT);
  }
  for(const h of shots){
   const {x,y,col,age,index,start}=h;
   if(age<0&&f>=start-4){
    const strength=out(u(f,start-5,start+2));
    seal(x,y,(index?81:65)+20*(1-strength),col,f,strength*.88);
   }
   if(f<start){
    if(f>=start-5)star(muzzleX,muzzleY,60,col,u(f,start-6,start));
    continue;
   }
   const report=1-u(f,start,start+5);
   star(muzzleX,muzzleY,131,col,report,tilt);
   burst(muzzleX,muzzleY,f-start,col,48,.56,.1,index*53,10);
   const miss=h.outcome==='dodge';
   if(age<0||(miss&&age<9)){
    const a=atan2(y-177,x-414);
    const originX=257+size*(176*cos(a+.08)+105*sin(a+.08));
    const originY=258+20*mix(start,116,171)+size*(176*sin(a+.08)-105*cos(a+.08));
    const at=t=>{
     const p=max(0,(t-start)/(h.end-start));
     const q=p<1?.5*p+.5*p**3:1+(p-1)*4;
     // Send the shot for the rear lane past the other fighter's feet.
     const arc=ids.length===1?(index?1:-1)*35:h.target===ids[1]?185:-8;
     const bend=arc*sin(min(q,1)*PI)**2;
     return [lerp(originX,x,q),lerp(originY,y,q)+bend];
    };
    const [X,Y]=at(f),[px,py]=at(f-1);
    for(let i=1;i<=13;i++){
     const [tx,ty]=at(f-i);
     fade((1-i/14)*.8,()=>line(tx,ty,...at(f-i+1),col,12-i*.72));
    }
    round(X,Y,atan2(Y-py,X-px),.3+.18*sin(PI*u(f,start,h.end)),col,f);
   }else if(!miss)space(x,y,.70,0,()=>fracture(0,0,age,col,index===1));
  }
  for(const h of shots){
   if(h.age<0)continue;
   const repeated=ids.length===1&&shots.length>1;
   const text=h.outcome==='dodge'?tr('Esquiva','Dodge'):'−'+h.amount;
   fade(1-mix(f,181,189),()=>caption(text,h.x+(repeated?(h.index?75:-75):0),
    h.y-99-38*out(u(h.age,0,15)),46,h.col));
  }
 });
 speed(790,344,f,.18+.21*shake);
 motes(f,83,2);vign(.45);
}

function draw(ms,paused,view){
 if(!event)return false;
 sync(ms,paused);
 const f=min(231,floor(ms*.03));
 const h=canvas.height;
 const s=min(1,h/660);
 const offset=(h-H*s)/2;
 const camera={zoom:view.zoom/s,x:(view.x-640)/s+640,y:(view.y-offset)/s};
 ctx.save();
 ctx.imageSmoothingEnabled=true;
 ctx.translate(640,offset);ctx.scale(s,s);ctx.translate(-640,0);
 if(f<24||f>=189)lineup(f,camera);
 else if(f>=111)volley(f);
 else {
  // Extend the actual arena behind the cut-ins on tall displays.
  const close=f<61||f>=92;
  if(close){
   rect(-1500,-1600,4300,4000,'#02041596');
   const fill=min(1.32,max(1/s,h/1450));
   ctx.translate(640,360);ctx.scale(fill,fill);ctx.translate(-640,-360);
  }
  if(f<40)gun(f);else if(f<61)eye(f);else if(f<92)space(640,360,min(1.6,max(1,h/925)),0,()=>{ctx.translate(-640,-360);vault(f)});else guns(f);
 }
 for(const [center,ang,col,w] of [[24,-.33,A,142],[40,.15,B,88],[61,-.22,B,180],[92,.34,A,130],[111,-.28,B,82],[189,.3,A,94]]){
  if(abs(center-f)<5)slash(f,center,ang,col,w);
 }
 ctx.restore();
 return true;
}
return {prepare,play,waiting,draw,stop,quiet,get active(){return !!event},get enabled(){return effects.checked&&!reduced.matches}};
};
