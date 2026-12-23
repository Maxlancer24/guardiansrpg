/* Procedural canvas effects, kept separate from sprite artwork and combat results. */
(()=>{'use strict';
const clamp=x=>Math.max(0,Math.min(1,x)),noise=n=>{const v=Math.sin(n*127.1+19.7)*43758.5453;return v-Math.floor(v)};
class Effects{
 constructor(){this.enabled=true;this.reduced=false;this.bursts=[];this.numbers=[];this.shakeAt=-1e9;this.flashAt=-1e9;this.audio=null;this.sound=false;}
 reset(){this.bursts=[];this.numbers=[];this.shakeAt=-1e9;this.flashAt=-1e9;this.bossHit=null;}
 bossImpact(x,y,time,{phase=1,empowered=false,parry=false}={}){
  if(!this.enabled)return;
  const power=parry?.38:empowered?1.45:phase===2?1.2:1;
  this.bossHit={x,y,time,power,parry};
 }
 burst(kind,x,y,time,amount='',sound=true){this.bursts.push({kind,x,y,time});if(amount!=='')this.numbers.push({text:String(amount),x,y,time,kind});if(kind==='hit'||kind==='slam')this.shakeAt=time;if(kind==='transform')this.flashAt=time;if(sound)this.note(kind);}
 async enableAudio(on){this.sound=on;if(!on)return;try{this.audio??=new (window.AudioContext||window.webkitAudioContext)();await this.audio.resume()}catch{this.sound=false}}
 note(kind){const player=this.soundPlayer,ac=player?player.context:this.audio;if(!(player?player.enabled:this.sound)||!ac||ac.state!=='running'||document.hidden)return;const level=player?player.level:.5;if(level<=0)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=kind==='parry'?'triangle':'sine';const start=kind==='transform'?66:kind==='heal'?440:kind==='parry'?880:120;o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(kind==='heal'?660:Math.max(35,start*.45),t+.18);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0001,.065*level),t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.3);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.31);}
 camera(time){if(!this.enabled||this.reduced)return[0,0];const hit=this.bossHit,age=hit?time-hit.time:Infinity;
  if(age>=0&&age<360){const k=(1-age/360)**2*hit.power;return[(Math.cos(age*.085)*9+Math.sin(age*.041)*3)*k,Math.cos(age*.11)*7*k]}
  const a=time-this.shakeAt;if(a<0||a>240)return[0,0];const k=1-a/240;return[Math.sin(a*.13)*3*k,Math.cos(a*.16)*2*k]}
 screen(c,time){
  const hit=this.bossHit,age=hit?time-hit.time:Infinity;
  if(!this.enabled||this.reduced||age<0||age>=210||hit.parry)return;
  // One warm pulse at contact, fixed to the scene rather than the shaken camera.
  const fade=(1-age/210)**2;c.save();c.fillStyle=`rgba(255,231,174,${.16*hit.power*fade})`;c.fillRect(0,0,c.canvas.width,c.canvas.height);c.restore();
 }
 back(c,p,phase,time,{transform=0,dead=false}={}){
 if(!this.enabled||dead)return;const t=this.reduced?0:time*.001,power=phase===2?1:clamp(transform),cx=p.x-85,cy=p.y-205;
 c.save();c.globalCompositeOperation='screen';
 const glow=c.createRadialGradient(cx,cy,12,cx,cy,235);glow.addColorStop(0,'rgba(233,223,171,'+(.14+power*.17)+')');glow.addColorStop(.5,'rgba(172,153,101,'+(.05+power*.10)+')');glow.addColorStop(1,'rgba(100,126,147,0)');c.fillStyle=glow;c.fillRect(cx-235,cy-270,470,530);
 c.save();c.translate(cx,cy-16);c.rotate(t*.045);c.strokeStyle='rgba(227,207,151,'+(.24+power*.3)+')';c.lineWidth=1.5;c.shadowColor='#ebc66f';c.shadowBlur=8+power*10;
 const radius=142+power*27;c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.stroke();
 c.setLineDash([16,15]);c.beginPath();c.arc(0,0,radius+10,0,Math.PI*2);c.stroke();c.setLineDash([]);
 for(let i=0;i<12;i++){c.save();c.rotate(i*Math.PI/6);c.translate(0,-radius);c.beginPath();c.moveTo(-4,-5);c.lineTo(0,-12);c.lineTo(4,-5);c.lineTo(0,2);c.closePath();c.stroke();c.restore()}c.restore();
 // The floor sigil is flat, anchored to the boss and never a targeting indicator.
 c.save();c.translate(cx,p.y+2);c.scale(1,.25);c.rotate(-t*.10);c.lineWidth=2;c.strokeStyle='rgba(228,208,154,'+(.24+power*.2)+')';
 for(const r of [100,130,143]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()}
 for(let i=0;i<16;i++){c.rotate(Math.PI/8);c.beginPath();c.moveTo(133,0);c.lineTo(140,5);c.lineTo(147,0);c.lineTo(140,-5);c.closePath();c.stroke()}c.restore();
 if(power>.05){c.save();c.globalAlpha=(.30+Math.sin(t*1.7)*.06)*power;c.strokeStyle='#edce82';c.shadowColor='#f3d795';c.shadowBlur=24;c.lineWidth=5;
 for(const side of [-1,1]){c.beginPath();c.moveTo(cx+side*80,p.y-12);c.bezierCurveTo(cx+side*230,p.y-130,cx+side*(170+Math.sin(t*1.2)*16),cy-160,cx+side*35,cy-225);c.stroke()}
 c.restore();}
 for(let i=0;i<(this.reduced?12:48);i++){const speed=.09+noise(i+7)*.07,u=(noise(i)*1.1+t*speed)%1,side=noise(i+90)*2-1;
 const x=cx+side*(80+noise(i+30)*115)+Math.sin(t+noise(i)*6)*12,y=p.y-u*400;
 c.globalAlpha=(.30+power*.40)*Math.sin(u*Math.PI);c.fillStyle=i%4?'#d8bf79':'#fff1c2';const r=1+noise(i+21)*1.8;c.fillRect(x-r,y-r,r*2,r*2);}
 if(power>.05)for(let i=0;i<6;i++){const x=cx+(i-2.5)*43,y=p.y-13;c.globalAlpha=.30*power;c.strokeStyle='#f2e4bd';c.lineWidth=1.5;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+50*Math.sin(t+i),y-100,x-40,y-200,x+25*Math.cos(t+i),y-350);c.stroke();}
 c.restore();
 }
 oath(c,p,oath,time,{size=400,dead=false,empowered=false}={}){
 if(!this.enabled||dead||!oath)return;
 const s=size/410,t=this.reduced?0:time*.001,ready=oath.ready||empowered,cx=p.x-80*s,top=p.y-size-22*s;
 c.save();c.globalCompositeOperation='screen';
 if(ready){
  const pulse=.65+.2*Math.sin(t*2.6),glow=c.createRadialGradient(cx,p.y-size*.6,10,cx,p.y-size*.6,size*.65);
  glow.addColorStop(0,`rgba(255,190,65,${pulse*.24})`);glow.addColorStop(.5,`rgba(255,216,112,${pulse*.1})`);glow.addColorStop(1,'rgba(255,187,40,0)');c.fillStyle=glow;c.fillRect(cx-size,top,size*2,size*1.4);
  c.strokeStyle=`rgba(255,214,108,${pulse*.75})`;c.lineWidth=2*s;c.shadowColor='#ffd470';c.shadowBlur=12*s;
  for(const side of [-1,1]){c.beginPath();c.moveTo(cx+side*size*.18,p.y-25*s);c.bezierCurveTo(cx+side*size*.46,p.y-size*.35,cx+side*size*.42,p.y-size*.72,cx+side*size*.13,top+30*s);c.stroke()}
 }
 const required=oath.required||3,lit=empowered?required:oath.charges,spacing=Math.min(32,190/required)*s;
 for(let i=0;i<required;i++){const x=cx+(i-(required-1)/2)*spacing,y=top+(this.reduced?0:Math.sin(t*1.8+i)*2*s),on=i<lit,r=7*s;
  c.shadowColor='#ffe19a';c.shadowBlur=on?12*s:0;c.strokeStyle=on?'#ffe5a5':'#78908a';c.fillStyle=on?'#f7d078':'#112824';c.lineWidth=1.5*s;c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.72,y);c.lineTo(x,y+r);c.lineTo(x-r*.72,y);c.closePath();c.fill();c.stroke();
 }
 c.restore();
 }
 front(c,time){
 this.bursts=this.bursts.filter(b=>time-b.time<1100);this.numbers=this.numbers.filter(b=>time-b.time<1350);
 const hit=this.bossHit,age=hit?time-hit.time:Infinity;
 if(this.enabled&&hit&&age>=0&&age<540){
  const u=clamp(age/540),radius=this.reduced?30:24+Math.sqrt(u)*145*hit.power;
  c.save();c.translate(hit.x,hit.y);c.globalCompositeOperation='screen';c.globalAlpha=(1-u)**2*(this.reduced?.25:.85);c.strokeStyle=hit.parry?'#bdeeff':'#ffe4a3';c.lineWidth=this.reduced?2:5*(1-u)+1;
  c.beginPath();c.ellipse(0,0,radius,radius*.68,-.3,0,Math.PI*2);c.stroke();
  if(!this.reduced){const glow=c.createRadialGradient(0,0,0,0,0,70*hit.power);glow.addColorStop(0,hit.parry?'#ecfbff':'#fff3cd');glow.addColorStop(.15,'rgba(255,229,164,.8)');glow.addColorStop(1,'rgba(255,210,120,0)');c.fillStyle=glow;c.fillRect(-110,-110,220,220);}
  c.restore();
 }
 if(this.enabled)for(const b of this.bursts){
 if(b.kind==='miss')continue;
 const age=time-b.time,u=clamp(age/700),parry=b.kind==='parry',heal=b.kind==='heal',transform=b.kind==='transform';c.save();c.translate(b.x,b.y);
 if(this.reduced){c.globalAlpha=(1-u)*.25;c.strokeStyle=heal?'#83e0af':'#e9d7a3';c.lineWidth=3;c.beginPath();c.arc(0,0,26,0,Math.PI*2);c.stroke();c.restore();continue}
 c.globalCompositeOperation='screen';c.globalAlpha=1-u;c.strokeStyle=heal?'#85edbe':parry?'#a0e5ff':'#f7dfa1';c.fillStyle=c.strokeStyle;c.lineWidth=parry?3:2;
 if(parry){c.beginPath();c.arc(0,0,28+u*54,-1.3,1.3);c.stroke();c.beginPath();c.moveTo(-15,-35);c.lineTo(15,35);c.stroke();}
 else if(heal){for(let i=0;i<5;i++){const x=(i-2)*22,y=-u*65+Math.sin(i)*25;c.fillRect(x-2,y-7,4,14);c.fillRect(x-7,y-2,14,4)}}
 else{const count=transform?42:22;for(let i=0;i<count;i++){const a=noise(i+5)*Math.PI*2,r=(18+noise(i+20)*75)*u*(transform?2:1),x=Math.cos(a)*r,y=Math.sin(a)*r;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*(5+noise(i)*14)*(1-u),y+Math.sin(a)*(5+noise(i)*14)*(1-u));c.stroke();}}
 if(!heal){c.globalAlpha=(1-u)*.25;c.beginPath();c.ellipse(0,b.kind==='slam'?42:0,18+u*(transform?220:90),8+u*25,0,0,Math.PI*2);c.stroke()}
 c.restore();}
 for(const b of this.numbers){const u=clamp((time-b.time)/1350);c.save();c.globalAlpha=1-u;c.font='bold '+Math.round(23*(this.textScale||1))+'px system-ui';const half=c.measureText(b.text).width/2+12,x=Math.max(half,Math.min(c.canvas.width-half,b.x));c.textAlign='center';c.lineWidth=4;c.strokeStyle='#091017';c.fillStyle=b.kind==='heal'?'#9fecbc':b.kind==='parry'?'#a8e7f8':'#ffe4af';c.strokeText(b.text,x,b.y-u*48);c.fillText(b.text,x,b.y-u*48);c.restore();}
 if(this.enabled&&!this.reduced){const a=time-this.flashAt;if(a>=0&&a<600){c.fillStyle='rgba(242,230,194,'+(.10*(1-a/600))+')';c.fillRect(0,0,c.canvas.width,c.canvas.height)}}
}
}
window.RaidEffects=Effects;
})();
