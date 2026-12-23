// The same hand-registered poses as the quick team battle.
window.raidAllies=function(ctx,imgs){
const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>{t=clamp(t);return t*t*(3-2*t)},lerp=(x,y,t)=>x+(y-x)*t;
function drawFrame(key,rect,x,y,ax,ay,s){ctx.drawImage(imgs[key],...rect,x-ax*s,y-ay*s,rect[2]*s,rect[3]*s)}
 const guardR=[[0,0,560,520],[560,0,490,520],[1050,0,486,520],[0,520,560,504],[560,520,550,504],[1110,520,426,504]],guardA=[275,224,252,291,212,171],guardF=[516,516,516,473,470,474];
 function garrick(mode,f,p){
  if(mode==='idle'){const row=Math.floor(f/3);drawFrame('gidle',[f%3*512,row*512,512,512],p.x,p.y,270,row?501:504,.48);}
  // Motion drawings have a larger anatomical scale inside their cells than attack.png.
  // Match head/torso proportions, not bounding-box height (dash and jump bend the legs).
  else if(mode==='motion')drawFrame('gmotion',[f%3*512,Math.floor(f/3)*512,512,512],p.x,p.y,[275,288,273,266,276,268][f],[465,468,468,465,378,459][f],.53);
  else if(mode==='guard')drawFrame('gguard',guardR[f],p.x,p.y,guardA[f],guardF[f],.54);
  else if(mode==='attack'){const rs=[[0,0,512,512],[512,0,512,512],[1024,0,512,512],[0,512,540,512],[560,512,464,512],[1024,512,512,512]];drawFrame('gattack',rs[f],p.x,p.y,[270,296,296,270,222,296][f],[482,482,482,443,446,452][f],.6);}
  else if(mode==='hurt'){drawFrame('ghurt',[[0,0,627,627],[627,0,627,627],[0,627,650,627],[650,627,604,627]][f],p.x,p.y,[316,297,324,295][f],[612,612,597,612][f],.41);}
  else{const rs=[[0,0,645,623],[645,0,609,623],[0,623,645,631],[645,623,609,631]],defs={rest:[[310,280,340,282],[618,619,621,621]],victory:[[324,281,324,280],[618,618,619,620]],defeat:[[275,265,280,280],[619,613,578,587]]};drawFrame('g'+mode,rs[f],p.x,p.y,defs[mode][0][f],defs[mode][1][f],.41);}
 }
 function garrickAttackPose(time){
  if(time<650)return {mode:'motion',f:time<180?0:time<420?1:2};
  if(time<1450)return {mode:'attack',f:time<850?1:time<1120?2:time<1280?3:4};
  if(time<2090)return {mode:'motion',f:time<1600?3:time<1950?4:5};
  if(time<2230)return {mode:'attack',f:5};
  return {mode:'idle',f:0};
 }
 function garrickTravel(time,home,target,reduced=false){
  const outward=ease((time-180)/470),back=ease((time-1450)/500),u=outward*(1-back);
  const groundY=lerp(home.y,target.y,u),lift=reduced?0:Math.sin(Math.PI*clamp((time-1450)/500))*48;
  return {x:lerp(home.x,target.x-125,u),y:groundY-lift,groundY,lift};
 }
const zoeScale={idle:1,attack:.90,parry:.96,hurt:.96,rest:1,victory:1,defeat:1,motion:1,special:.97};
function zScale(mode){return 245/ZOE_PACK.specs[mode].height*(zoeScale[mode]||1)}
function zFrame(mode,f,p){const spec=ZOE_PACK.specs[mode],im=imgs['z'+mode];if(!spec||!im)return;const w=im.width/3,split=spec.split||im.height/2,row=f<3?0:1,y=row?split:0,h=row?im.height-split:split,s=zScale(mode);drawFrame('z'+mode,[f%3*w,y,w,h],p.x,p.y,spec.anchors[f],spec.feet[f],s)}
function zAttack(time){return time<220?0:time<660?1:time<920?2:time<1130?3:time<1390?4:5}


return {garrick,garrickAttackPose,garrickTravel,zFrame,zAttack};
};
