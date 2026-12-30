import {io} from 'socket.io-client'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const $=s=>document.querySelector(s), canvas=$('#room'), PI=Math.PI, sin=Math.sin,cos=Math.cos,clamp=T.MathUtils.clamp, V=(...p)=>new T.Vector3(...p)
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.1,70)
scene.background=new T.Color(0x43202d)
const matCache={},geoCache={}
const mat=c=>typeof c=='object'?c:matCache[c]??=new T.MeshStandardMaterial({color:c,roughness:.85})
const lit=c=>matCache['l'+c]??=new T.MeshBasicMaterial({color:c})
function add(p,m,x,y,z){m.position.set(x,y,z);p.add(m);return m}
function group(p,x=0,y=0,z=0,rot=0){let g=add(p,new T.Group(),x,y,z);g.rotation.y=rot;return g}
function mesh(p,geo,c,x,y,z){const m=add(p,new T.Mesh(geo,mat(c)),x,y,z);m.castShadow=m.receiveShadow=!m.material.isMeshBasicMaterial;return m}
function box(p,c,x,y,z,w,h,d,r=0){let key=[w,h,d,r];return mesh(p,geoCache[key]??=(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)),c,x,y,z)}
function ball(p,c,x,y,z,r,ry=r,rz=r){let m=mesh(p,geoCache.ball??=new T.SphereGeometry(1,14,10),c,x,y,z);m.scale.set(r,ry,rz);return m}
function cyl(p,c,x,y,z,r,h,rt=r,n=24){let k='c'+[r,h,rt,n];return mesh(p,geoCache[k]??=new T.CylinderGeometry(rt,r,h,n),c,x,y,z)}
function bar(p,c,a,b,r){let v=V(...b).sub(V(...a)),o=V(...a).addScaledVector(v,.5),m=cyl(p,c,...o,r,v.length(),r,10);m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return m}
function cord(p,c,pts,r){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(pt=>V(...pt))), pts.length*3,r,6),c,0,0,0)}
function star(p,c,x,y,z,r){let s=new T.Shape();for(let i=0;i<10;i++){let a=i*PI/5,R=i%2?r*.51:r;s[i?'lineTo':'moveTo'](sin(a)*R,cos(a)*R)}s.closePath();return mesh(p,new T.ExtrudeGeometry(s,{depth:r*.22,bevelSize:r*.07,bevelThickness:r*.065,bevelSegments:1}),c,x,y,z)}
function paint(w,h,fn){let el=document.createElement('canvas');el.width=w;el.height=h;let ctx=el.getContext('2d');fn(ctx,w,h);let tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex}
let radial=paint(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'white');g.addColorStop(.28,'#ffffff99');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)})
function glow(p,x,y,z,size,color=0xffaa39,o=.6){let k='g'+[color,o];let m=add(p,new T.Sprite(matCache[k]??=new T.SpriteMaterial({map:radial,color,opacity:o,transparent:true,blending:T.AdditiveBlending,depthWrite:false})),x,y,z);m.scale.setScalar(size);return m}
function plane(p,m,x,y,z,w,h){return mesh(p,new T.PlaneGeometry(w,h),m,x,y,z)}
function shade(p,x,z,w,d,y=.016,o=.55){let m=plane(p,new T.MeshBasicMaterial({map:radial,color:0x300e19,transparent:true,opacity:o,depthWrite:false}),x,y,z,w,d);m.rotation.x=-PI/2;return m}
function light(p,c,x,y,z,i,d){return add(p,new T.PointLight(c,i,d,1.55),x,y,z)}
const ivory=0xffefd4,white=0xfffbef,red=0xe12739,wine=0x9d1830,gold=0xffb832,oak=0xac5430,wood=0x753526,dark=0x422332,green=0x157056,pine=0x074b41,teal=0x26aa9c,black=0x251826
const world=group(scene), things=[],walls=[]
function thing(name,x,z,angle=0){let g=group(world,x,0,z,angle);things.push(g);g.userData.label=name;return g}
function obstacle(x,z,w,d){walls.push([x-w/2,x+w/2,z-d/2,z+d/2])}
let seed=99
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
scene.add(new T.HemisphereLight(0xffeee1,0xffb79b,1.33))
let sun=add(scene,new T.DirectionalLight(0xffdfb4,1.86),-4,10,6)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-12,right:12,top:10,bottom:-9,near:.1,far:32})
sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00035;sun.shadow.normalBias=.025;sun.shadow.radius=3
light(scene,0xffce82,0,5,2,7,12)
for(let i=0;i<35;i++)for(let j=-4;j<4;j++){
let x=j*3.8+(i*1.26)%3.8
box(world,[0xbd7046,0xc97e4e,0xd18450,0xc07749,0xb96943][~~(rand()*5)],x,-.09,-4.6+i*.77,3.795,.18,.768,.019)}
box(world,wood,0,-.21,8,30,.14,28)
for(let i=-21;i<=21;i++)box(world,[0x23605d,0x266462,0x235e5c][(i+21)%3],i*.65,3.8,-4.42,.649,7.6,.23,.022)
for(let y of [.19,1.48,6.36])box(world,wood,0,y,-4.23,28,.23,.22,.025)
for(let i=-21;i<=21;i++)box(world,0x84402a,i*.65,.8,-4.26,.642,1.27,.18,.022)
for(let s of [-1,1]){box(world,0x385752,s<0?-10:23,6,8,.28,13,26);for(let z=-4;z<21;z+=2)box(world,wood,s<0?-9.8:22.8,6,z,.33,13,.28)}
for(let j=0;j<17;j++)box(world,j%2?0x86452c:0x753b29,0,6.81+j*.651,-4.39,27,.652,.36,.047)
for(let s of [-1,1])for(let z=0;z<17;z+=4)box(world,oak,s<0?-9.75:22.75,.27,z,.25,.42,4,.04)
for(let i=-5;i<=5;i++){
 let x=i*1.82,y=7.32+.84*Math.abs(sin(i*.838))
 bar(world,0xd5a767,[x,y,-4.06],[x,12,-4.06],.019)
 star(world,i%2?gold:ivory,x,y,-4,.24+Math.abs(i%3)*.105)
 glow(world,x,y,-3.81,1.81,0xffab3b,.36)
}
const bulbs=[0xffec83,0xff5343,0x58fff0,0xffc03b,0xff84aa]
let fairy=[]
function bulb(p,x,y,z,i,r=.085){let c=bulbs[i%5];ball(p,lit(c),x,y,z,r,r*1.22,r);let a=glow(p,x,y,z+.05,r*8,c,.52);fairy.push([a,r*8])}
for(let k=-2;k<2;k++){
let pts=[]
for(let i=0;i<=40;i++){let u=i/40,x=(k+u)*5.1,y=6-.84*sin(u*PI);pts.push([x,y,-3.72]);if(i%3==1){cyl(world,black,x,y-.064,-3.72,.042,.15);bulb(world,x,y-.17,-3.72,i+k+5,.08)}}
cord(world,black,pts,.027)}
const winterStart=performance.now()
function windowScene(x,w){
let g=group(world,x,3.38,-4.01)
let sky=paint(768,512,(c,w,h)=>{let f=c.createLinearGradient(0,0,0,h);f.addColorStop(0,'#152359');f.addColorStop(1,'#638ad1');c.fillStyle=f;c.fillRect(0,0,w,h);c.fillStyle='#fffad5';c.beginPath();if(x<0){c.arc(490,118,50,0,7);c.fill()}
for(let i=0;i<100;i++){c.fillStyle='#d9eaff';c.beginPath();c.arc(rand()*w,rand()*h,rand()*3.7,0,7);c.fill()}
for(let j=0;j<2;j++)for(let i=0;i<12;i++){let x=i*74-12,y=rand()*140+134+j*78;for(let k=0;k<4;k++){for(let t=0;t<2;t++){let r=34+14*k-6*t,b=y+k*47-10*t;c.fillStyle=t?'#c4deff':j?'#153466':'#365790';c.beginPath();c.moveTo(x,b);c.lineTo(x-r,b+97);c.lineTo(x+r,b+97);c.fill()}}}})
const backdrop=sky.image,skyCtx=backdrop.getContext('2d'),clean=document.createElement('canvas')
clean.width=768;clean.height=512;clean.getContext('2d').drawImage(backdrop,0,0)
let passed=false,prev=-1
g.userData.tick=()=>{
let clock=(performance.now()-winterStart)/1000%31-(x<0?2:8.3)
if(clock<0||clock>6){if(passed){skyCtx.drawImage(clean,0,0);sky.needsUpdate=true;passed=false}return}
if(prev===Math.floor(clock*30))return
prev=Math.floor(clock*30);passed=true
let c=skyCtx;c.drawImage(clean,0,0);c.save()
c.translate(-327+clock*188,145-23*sin(clock*.87)+4*sin(clock*4))
function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function line(color,w,...pts){c.beginPath();c.moveTo(...pts[0]);for(let p of pts.slice(1))c.lineTo(...p);c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';c.lineWidth=w;c.stroke()}
const cream='#fffae8',suit='#ef2539',brass='#ffcb47',cocoa='#66342f'
for(let i=0;i<26;i++){let a=clock*5+i;c.globalAlpha=.52+.46*sin(a);dot(-85-i*6,23+sin(a*.65)*14,2+i%3,brass)}c.globalAlpha=1
line(brass,4,[32,-11],[87,8],[145,-9],[238,-15])
for(let j=0;j<2;j++){
c.save();c.translate(118+93*j,-12*j+6*sin(clock*6+j))
let d=sin(clock*7+j)*9
for(let s of [-1,1])line(cocoa,7,[s*14,2],[s*23+d,17],[s*32+d,19])
line('#ac5229',23,[-17,-3],[13,-3],[24,-25]);dot(30,-29,14,'#c96e34');dot(42,-27,8,'#ebb175');dot(49,-29,6,'#ff3939')
dot(31,-33,3,'#201834');line(cocoa,5,[23,-39],[14,-52],[13,-59]);line(cocoa,5,[18,-47],[8,-49]);line(cocoa,5,[16,-51],[24,-57])
line(suit,6,[14,-20],[26,-13]);dot(22,-12,4,brass);c.restore()}
dot(-51,-22,32,'#bc7733');dot(-42,-46,14,brass)
dot(-5,-23,31,suit);dot(-3,-56,23,cream);dot(3,-61,18,'#ffba8d')
dot(8,-64,2.7,'#272137');dot(19,-58,5,'#e07653')
dot(10,-45,14,cream);dot(0,-50,10,cream)
line(suit,20,[-19,-79],[-3,-85],[8,-81]);line(cream,9,[-25,-71],[15,-75]);dot(-32,-75,8,cream)
line(suit,13,[5,-29],[31,-15],[40,-24]);dot(41,-24,8,cream)
line(brass,5,[-72,26],[56,26],[68,17],[67,11]);line(brass,5,[-39,15],[-39,26]);line(brass,5,[25,15],[25,26])
c.fillStyle=suit;c.beginPath();c.moveTo(-83,-27);c.lineTo(-34,-10);c.lineTo(41,-10);c.lineTo(60,-21);c.lineTo(38,16);c.lineTo(-61,16);c.closePath();c.fill()
line(brass,6,[-83,-27],[-34,-10],[41,-10],[60,-21]);dot(-8,3,6,brass)
c.restore();sky.needsUpdate=true
}

plane(g,new T.MeshBasicMaterial({map:sky}),0,0,0,w,3.08)
for(let i of [-1,0,1]){box(g,ivory,i*w/2,0,.05,i?.17:.085,3.28,.16,.025);box(g,ivory,0,i*1.56,.06,w+.15,i?.16:.085,.18,.025)}
box(g,oak,0,-1.69,.13,w+.58,.18,.45,.03)
for(let s of [-1,1]){
for(let i=0;i<4;i++){let X=s*(w/2+.16-i*.17);bar(g,i%2?wine:0xc62c3a,[X+s*.22,-.63,.26],[X-s*.17,1.84,.26],.175);bar(g,i%2?wine:0xc62c3a,[X,-1.88,.26],[X+s*.22,-.63,.26],.18)}
box(g,gold,s*(w/2+.115),-.63,.29,.9,.19,.4,.075)}
bar(g,wood,[-w/2-.65,1.79,.21],[w/2+.65,1.79,.21],.075)
light(g,0x80bfff,0,.64,.68,3,4)
let snow=new T.BufferGeometry(),pos=[]
for(let i=0;i<52;i++)pos.push((rand()-.5)*(w-.2),rand()*3-1.5,.03)
snow.setAttribute('position',new T.Float32BufferAttribute(pos,3))
let fl=add(g,new T.Points(snow,new T.PointsMaterial({color:0xffffff,size:.046})),0,0,0)
fl.userData.tick=dt=>{let a=snow.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)-dt*(.17+(i%5)*.06);a.setY(i,y< -1.5?1.5:y)}a.needsUpdate=true}
}
windowScene(-5.9,4.65);windowScene(7.23,4.35)
const hearth=thing('Chimenea',-1.36,-3.44)
obstacle(-1.36,-3.4,4.05,2.55)
let fire=group(hearth)
box(hearth,0x9d4938,0,1.22,-.16,3.38,2.4,1.2)
box(hearth,0x311725,0,.99,.49,2.34,1.97,.14,.06)
for(let j=0;j<7;j++)for(let i=-2;i<=2;i++){
if(j<5&&Math.abs(i)<2)continue
box(hearth,[0xbf533a,0xad422f,0xca6243][~~(rand()*3)],i*.69,j*.333+.25,.573,.669,.313,.28,.033)}
for(let s of [-1,1])box(hearth,0xffc387,1.145*s,1,.72,.2,1.7,.35,.03)
box(hearth,0xffc387,0,1.87,.72,2.5,.2,.35,.03)
box(hearth,wood,0,.15,.33,3.9,.3,1.89,.06)
box(hearth,0xd98752,0,.31,.33,3.92,.13,1.92,.045)
box(hearth,wood,0,2.46,.06,3.91,.32,1.66,.045)
box(hearth,0xd48346,0,2.64,.06,4.06,.14,1.7,.04)
for(let i=-1;i<=1;i++)bar(hearth,0x52242a,[-.85,.46,.77+.2*i],[.85,.58,.85-.24*i],.123)
let flames=[]
for(let i=-4;i<=4;i++){let g=group(fire,i*.194,.55,.8+rand()*.22);let h=.5+rand()*.32-Math.abs(i)*.06
cyl(g,lit(0xff8021),0,h*.5,0,.19,h,0,7);ball(g,lit(0xffdb45),0,.14,.08,.14,h*.36,.13)
flames.push(g)}
glow(fire,0,.87,1.18,3.85,0xff6d13,.72)
let firelight=light(fire,0xff761e,0,.94,1.56,6,5)
for(let i=-8;i<=8;i++){let y=2.47+.12*cos(i*.78);ball(hearth,i%2?pine:green,i*.225,y,.99,.215,.175,.175);if(i%2==0)bulb(hearth,i*.225,y-.043,1.16,0,.058)}
function bow(p,x,y,z,r,c=red){for(let s of [-1,1]){ball(p,c,x+s*r*.69,y+.07*r,z,r*.76,r*.52,r*.34).rotation.z=s*.27;box(p,c,x+s*.42*r,y-r*.68,z,r*.48,r*1.49,r*.28,.02).rotation.z=s*.38}ball(p,c,x,y,z+.13*r,r*.44)}
for(let i=-1;i<=1;i++){
let g=group(hearth,i*1.14,2.41,1.17);g.rotation.z=-.17
let c=i===0?teal:red
box(g,c,0,-.31,0,.36,.57,.18,.065);box(g,c,-.08,-.6,0,.53,.26,.19,.11);box(g,white,0,-.085,0,.435,.19,.22,.047);star(g,ivory,0,-.37,.102,.094)}
let wreath=thing('Corona navideña',-1.36,-3.92)
for(let i=0;i<22;i++){let a=i*2*PI/22,x=.796*sin(a),y=3.96+.796*cos(a)
ball(wreath,[pine,green,0x28834d][i%3],x,y,0,.268,.27,.213);if(i%2===0){ball(wreath,i%4?red:gold,x,y,.199,.105);bulb(wreath,x+.106,y+.08,.21,0,.044)}}
bow(wreath,0,3.25,.32,.31)
star(wreath,gold,0,4,.04,.285)
function candle(p,x,y,z,h){cyl(p,ivory,x,y+h/2,z,.094,h);ball(p,lit(0xffed94),x,y+h+.075,z,.044,.098,.044);glow(p,x,y+h+.07,z,.71)}
for(let s of [-1,1]){candle(hearth,s*1.64,2.72,.38,.41);candle(hearth,s*1.39,2.72,.38,.25)}

const tree=thing('Árbol de Navidad',2.56,-2.06)
obstacle(2.65,-2.28,3.56,3.6)
shade(tree,0,0,5,4)
cyl(tree,wood,0,.54,0,.29,1.08)
let treeLights=group(tree),baubles=[]
for(let j=0;j<5;j++){
let y=.75+j*.74,r=1.69-j*.252,h=1.55
cyl(tree,[0x086044,0x0c7650,0x0c8052,0x12884e,0x169656][j],0,y+h/2,0,r,h,j===4?.018:r*.25,12)
cyl(tree,pine,0,y-.053,0,r*.88,.114,r,12)
let pts=[],n=26-j*4
for(let i=0;i<=n;i++){
let a=i*2*PI/n+j*.36,b=.23+.105*cos(a*5+j),R=r*(1-b*.49),x=sin(a)*R,z=cos(a)*R
pts.push([x,y+b,z])
if(i===n)continue
bulb(treeLights,x,y+b,z,i+j,.07)
if(i%2===0){let x=sin(a+.09)*(R-.114),z=cos(a+.09)*(R-.114);let g=group(tree,x,y+b+.35,z);cyl(g,0xe99528,0,.115,0,.05,.112);ball(g,[red,gold,teal,ivory,0xff4367][(i+j)%5],0,0,0,.137);ball(g,ivory,-.039,.054,.112,.025);baubles.push(g)}}
cord(tree,gold,pts,.021)}
let topper=star(tree,lit(0xffdc42),0,5.27,0,.48)
glow(treeLights,0,5.29,.18,2.3,0xffb12d,.85);light(treeLights,0xffad39,0,2,1.65,3.3,4.4)
const parcels=[]
function gift(x,z,s,c,r,a){
let g=thing('Regalo sorpresa',x,z,a)
shade(g,0,0,s*2,s*1.8)
box(g,c,0,s*.4,0,s,s*.8,s*.9,.05)
box(g,r,0,s*.4,0,s*.175,s*.8,s*.915)
let lid=group(g,0,s*.82,0)
box(lid,c,0,0,0,s*1.06,s*.18,s*.96,.028)
box(lid,r,0,0,0,s*.18,s*.19,s*.975)
box(lid,r,0,0,0,s*1.068,s*.19,s*.156)
bow(lid,0,.18*s,0,s*.21,r)
parcels.push({g,lid,h:s*.82});return g}
gift(1.55,-.9,.68,teal,ivory,.21);gift(2.44,-.64,.87,red,gold,-.15);gift(3.55,-.66,.74,ivory,red,.23);gift(4.07,-1.35,1.02,0x199485,gold,-.25);gift(3.09,-.32,.47,0xf29831,ivory,.33)
const tv=thing('Televisor',-5.38,-2.99,.19)
obstacle(-5.54,-3,4.03,2.4)
shade(tv,0,0,5,2.8)
for(let x of [-1.5,1.5])for(let z of [-.44,.44])cyl(tv,wood,x,.19,z,.092,.38,.13)
box(tv,oak,0,.55,0,3.65,.65,1.13,.044)
for(let i=-1;i<=1;i++){box(tv,i?0xcd763e:wood,i*1.16,.55,.56,1.106,.51,.09,.03);if(i)ball(tv,gold,i*1.16,.55,.65,.065);else for(let j=-3;j<=3;j++)box(tv,[red,teal,ivory,gold][(j+3)%4],j*.118,.49,.61,.092,.34,.21)}
box(tv,0xdf9355,0,.93,0,3.82,.15,1.26,.043)
for(let x of [-1,1])bar(tv,black,[x,1.23,0],[x*1.23,1,.24],.049)
box(tv,0x231d31,0,2.09,0,3.12,1.87,.185,.088)
let channel=0,tvTex=paint(640,360,()=>{}),tc=tvTex.image.getContext('2d')
function screen(t){
let c=tc
function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
if(channel===2){rect(0,0,640,360,'#241f37');return}
let bg=c.createLinearGradient(0,0,0,355);bg.addColorStop(0,channel?'#601c47':'#223e8d');bg.addColorStop(1,channel?'#e55842':'#71cfff');rect(0,0,640,360,bg)
c.fillStyle='#ffdc54';c.beginPath();for(let i=0;i<10;i++){let a=i*PI/5,r=i%2?16:38;c.lineTo(511+sin(a)*r,75-cos(a)*r)}c.fill()
dot(320,1420,1170,'#d3f1ff')
for(let x of [10,96,177,471,575,642]){
let h=30+55*(1+sin(x));for(let j=0;j<3;j++){
c.fillStyle=j%2?'#10877d':'#116474';c.beginPath();c.moveTo(x,h+j*49);c.lineTo(x-68,h+121+j*49);c.lineTo(x+68,h+121+j*49);c.fill()}}
if(!channel){
let x=317+17*sin(t*2)
dot(317,270,102,'white');dot(x,146,79,'white')
rect(x-70,198,144,23,'#e82e3d');rect(x+38,201,24,81,'#e82e3d')
for(let s of [-1,1]){dot(x+s*30,135,8,'#20213a');dot(x+s*48,153,10,'#ffbba8')}
rect(x-89,73,178,19,'#1b213b');rect(x-53,12,106,73,'#1b213b');rect(x-53,52,106,21,'#ef3648')
dot(x,151,13,'#ff7d28');for(let i=-2;i<3;i++)dot(x+i*12,181-i*i*2.4,4,'#20213a')
dot(316,254,10,'#293049');dot(316,299,10,'#293049')
}else{c.fillStyle='#fff6c3';c.textAlign='center';c.font='600 72px Fredoka,sans-serif';c.fillText('¡Feliz',320,143);c.fillText('Navidad!',320,221)}
for(let i=0;i<74;i++)dot(i*73%640,(i*147+t*(28+i%6*6))%360,1.5+i%4,'#ffffffce')
}
screen(0)
plane(tv,new T.MeshBasicMaterial({map:tvTex}),0,2.102,.098,2.94,1.658)
let tvlight=light(tv,0x75c6ff,0,2.2,.65,1.39,3.45)
const oven=thing('Horno de galletas',6.18,-2.8,-.28)
obstacle(6.3,-2.93,3.92,2.7)
shade(oven,0,0,4,3.4)
box(oven,0xa41f2f,0,1.02,0,2.47,1.99,1.48,.135)
box(oven,0xf54338,0,1,.65,2.48,1.98,.31,.097)
box(oven,0x321e2a,0,.86,.82,2.08,1.25,.11,.049)
box(oven,0x7c3425,0,.81,.91,1.83,.94,.088,.035)
box(oven,0x49303b,0,.66,1,1.79,.06,.22)
let cookies=group(oven)
for(let x of [-.64,-.22,.22,.64]){ball(cookies,0xffba54,x,.827,1,.169,.15,.088);for(let i=0;i<4;i++)ball(cookies,wood,x+.09*sin(i*1.57),.827+.09*cos(i*1.57),1.075,.026)}
let heat=glow(oven,0,.88,1.18,2.16,0xff7011,.67)
box(oven,ivory,0,1.441,.977,2.07,.126,.18,.05)
for(let i=-2;i<=2;i++){let m=cyl(oven,i===0?gold:ivory,i*.46,1.762,.862,.135,.14);m.rotation.x=PI/2;box(oven,wood,i*.46,1.829,.935,.021,.063,.012)}
box(oven,ivory,0,2.07,0,2.63,.19,1.66,.07)
for(let s of [-1,1])cyl(oven,black,s*.61,2.187,0,.49,.069)
cyl(oven,teal,-.56,2.48,0,.405,.55,.45);cyl(oven,ivory,-.56,2.768,0,.478,.08,.36);ball(oven,wood,-.56,2.86,0,.102)
for(let s of [-1,1])box(oven,black,-.56+s*.47,2.6,0,.24,.091,.19,.03)
const steam=group(oven)
for(let i=0;i<6;i++)ball(steam,new T.MeshBasicMaterial({color:white,transparent:true,opacity:.28,depthWrite:false}),0,0,0,.1)
const sofa=thing('Sofá',-5.43,1.31,1.29)
obstacle(-5.49,1.35,3,4.59)
shade(sofa,0,0,6.77,3.6)
box(sofa,0xd79b5e,0,.46,0,4.44,.63,1.98,.17)
box(sofa,0xffd59a,0,1.19,-.817,4.55,1.83,.59,.235)
for(let x of [-1.21,0,1.21]){
box(sofa,0xffdda2,x,.84,.145,1.204,.42,1.68,.139)
box(sofa,0xfac38b,x,1.51,-.49,1.23,1.18,.53,.16).rotation.x=-.12}
for(let s of [-1,1]){
box(sofa,0xffcc89,s*2.04,.91,0,.51,1.16,2.14,.194)
let g=group(sofa,s<0?-1.41:1.41,1.42,-.036,-s*.31);if(s<0)g.scale.setScalar(.72);g.rotation.x=-.27;g.rotation.z=-s*.16
box(g,s<0?green:red,0,0,0,.929,.893,.33,.16)
for(let d of [-1,1]){box(g,ivory,d*.26,0,.167,.044,.77,.01);box(g,ivory,0,d*.26,.17,.77,.044,.012)}
star(g,ivory,0,0,.179,.194)}
const lamp=thing('Lámpara',-7.47,-1.28)
cyl(lamp,wood,0,.105,0,.48,.2);cyl(lamp,gold,0,1.56,0,.058,2.94)
let shadeLamp=cyl(lamp,lit(0xffdf95),0,3.11,0,.77,1.07,.48,12)
let lampFX=group(lamp);glow(lampFX,0,2.92,.32,3.46,0xffab38,.48);light(lampFX,0xffab4b,0,2.52,.14,5,4.81)
const rug=group(world,0,.023,1.54)
function rugLayer(c,r,y){let m=cyl(rug,c,0,y,0,r,.017,r,96);m.scale.z=.727}
rugLayer(wine,4.14,0);rugLayer(0xd33a39,4.04,.011);rugLayer(0xffc67f,3.87,.022);rugLayer(wine,3.81,.033);rugLayer(0xffc67f,3.36,.044);rugLayer(0xc02534,3.303,.055);rugLayer(0xd32e38,3.2,.066)
for(let i=0;i<68;i++){let a=i*PI/34;let g=group(rug,3.58*sin(a),.108,2.6*cos(a),a);box(g,i%2?ivory:gold,0,0,0,i%2?.14:.079,.014,i%2?.14:.079).rotation.y=.785}
function snowflake(p,x,z,s){let g=group(p,x,.113,z);g.scale.setScalar(s);for(let i=0;i<6;i++){let a=group(g,0,0,0,i*PI/3);box(a,0xef8161,0,0,.31,.066,.009,.63);for(let d of [-1,1])box(a,0xef8161,d*.081,0,.417,.051,.009,.26).rotation.y=d*.86}}
for(let i=0;i<10;i++){let a=i*PI/5;snowflake(rug,2.66*sin(a),1.81*cos(a),.575)}
snowflake(rug,0,0,1.86)
const ott=thing('Gatito',5.14,2.05,-.46)
obstacle(5.16,2.05,2.44,2.22)
shade(ott,0,0,3.4,3.2)
cyl(ott,green,0,.46,0,1.02,.86,1.04,32);cyl(ott,gold,0,.28,0,1.03,.07,1.03,32);cyl(ott,teal,0,.898,0,1.084,.256,1.05,32)
let cat=group(ott,0,1.06,0)
let ginger=0xffffff
ball(cat,ginger,.15,.25,-.08,.726,.38,.49)
cord(cat,ivory,[[.6,.22,-.27],[.84,.21,.08],[.51,.16,.454],[.045,.17,.435]],.117)
for(let x of [-.55,-.121])ball(cat,ivory,x,.107,.431,.189,.119,.197)
let head=group(cat,-.354,.455,.249)
box(head,ginger,0,0,0,.825,.697,.723,.214)
for(let s of [-1,1]){
cyl(head,ginger,s*.269,.391,0,.208,.345,0,4)
ball(head,ivory,s*.077,-.086,.354,.107,.083,.04)
box(head,black,s*.183,.018,.359,.117,.032,.028,.013)}
for(let s of [-1,1])cyl(head,0xff9a99,s*.269,.399,.088,.128,.196,0,4)
ball(head,0xff7186,0,-.051,.389,.061,.047,.033)
const dogs=new Map()
function curlyDog(root,snow=false){
 const fur=snow?0xfffefa:0x191622,curl=snow?0xf0e9df:0x292530
 const ears=snow?0xe4dcda:0x100f1b,snout=snow?0xfff7eb:0x403a46
 const pup=group(root,0,.14,0)
 shade(root,0,0,2.27,1.45,.15,.73)
 for(let i of [-1,1])for(let s of [-1,1])ball(pup,fur,s*.287,.175,i*.252,.184,.188,.214)
 ball(pup,fur,0,.53,-.094,.534,.542,.582)
 const tail=group(pup,-.379,.393,-.334)
 ball(tail,fur,-.205,.161,0,.139,.332,.141).rotation.z=.82;ball(tail,curl,-.411,.316,0,.164)
 cyl(pup,snow?0x169abb:red,0,.815,.041,.425,.136,.439)
 if(snow)bow(pup,0,.78,.463,.146,0x169abb)
 ball(pup,gold,0,.772,.485,.091)
 const face=group(pup,0,1.178,.142)
 ball(face,fur,0,.021,0,.546,.445,.486)
 for(let i=0;i<14;i++){let a=2*PI*i/14;ball(face,i%3?fur:curl,.411*sin(a),.354*cos(a)+.06,0,.189,.177,.351)}
 for(let i=-2;i<=2;i++)ball(face,i%2?curl:fur,i*.161,.33-.026*i*i,.296,.159,.148,.158)
 for(let s of [-1,1]){
  ball(face,ears,.489*s,-.085,.042,.196,.352,.234).rotation.z=.237*s
  if(snow)for(let i=0;i<4;i++)ball(face,curl,s*(.51+.052*cos(i*2)),.016-i*.102,.198,.116)
  ball(face,black,s*.209,.036,.429,.081,.1,.054)
  ball(face,white,s*.209-.015,.067,.48,.03)
  ball(face,snout,s*.09,-.132,.457,.145,.114,.1)
 }
 ball(face,0x090812,0,-.071,.566,.102,.076,.052)
 ball(face,0x91858b,-.028,-.046,.611,.023)
 ball(face,0xff6575,0,-.242,.477,.077,.108,.041)
 
 const dog={face,parts:[pup,tail,face],bark:-8,notes:snow?[392,297,0,423,321]:[235,162,0,274,189],voice:snow?'¡Guau!':'¡Guau, guau!'}
 dog.animate=t=>{
  let f=clamp((t-dog.bark)/(snow?1.55:1.9),0,1)
  let u=t+(snow?1.95:0)
  pup.position.y=.14+(snow?.37:.29)*Math.abs(sin(f*PI*(snow?2:3)))
  face.rotation.z=.14*sin(u*1.68)+.18*sin(f*PI*4)
  face.rotation.x=snow?-.15:0
  tail.rotation.z=.43*sin(u*(f<1?18:6))
  face.rotation.y=.17*sin(u*1.2)
 }
 dogs.set(root,dog)
 return root
}
function goldenRetriever(root){
 const honey=0xf6b149,caramel=0xd47a25,cream=0xffdfa2,highlight=0xffce71
 shade(root,0,0,2.85,1.99,.149,.69)
 const body=group(root,0,.115,0)
 ball(body,honey,0,.641,-.169,.575,.668,.704)
 ball(body,cream,0,.762,.216,.426,.502,.303)
 const tail=group(body,.358,.438,-.482)
 cord(tail,honey,[[0,0,0],[.38,.059,-.064],[.736,.29,-.122],[.907,.602,-.08]],.091)
 for(let i=0;i<6;i++){
  const a=i/5
  ball(tail,i<4?highlight:cream,.306+.568*a,.052+.467*a*a,-.089,.148-.052*a,.206-.078*a,.149-.05*a).rotation.z=-.98+.79*a
 }
 const paws=[]
 for(const s of [-1,1]){
  ball(body,honey,s*.436,.377,-.289,.279,.399,.417)
  ball(body,highlight,s*.489,.159,-.117,.232,.162,.289)
  const leg=group(body,.24*s,.741,.276)
  ball(leg,honey,0,-.288,.038,.15,.362,.157)
  ball(leg,cream,0,-.585,.114,.199,.155,.261)
  for(let i=-1;i<2;i++)ball(leg,highlight,.098*i,-.594,.277,.075,.084,.104)
  paws.push(leg)
 }
 cyl(body,green,0,.986,.123,.472,.185,.456)
 const scarf=group(body,0,.876,.571)
 box(scarf,green,0,0,0,.341,.341,.057,.043).rotation.z=.785
 star(scarf,gold,0,.017,.045,.092)
 const face=group(body,0,1.546,.133)
 ball(face,honey,0,.051,.001,.641,.557,.565)
 for(const s of [-1,1]){
  ball(face,caramel,.565*s,-.048,.024,.228,.457,.291).rotation.z=s*.27
  ball(face,caramel,.611*s,-.235,.078,.193,.263,.264)
  ball(face,highlight,.259*s,.207,.458,.115,.051,.059).rotation.z=-s*.21
  ball(face,0x39221c,.267*s,.068,.503,.083,.094,.056)
  ball(face,0x140c0f,.267*s,.073,.544,.059,.067,.029)
  ball(face,white,.267*s-.023,.102,.566,.024)
 }
 ball(face,0x542634,0,-.239,.625,.213,.161,.118)
 const tongue=ball(face,0xff7482,0,-.333,.723,.131,.145,.048)
 ball(face,highlight,0,-.087,.527,.289,.197,.22)
 for(const s of [-1,1])ball(face,cream,s*.126,-.154,.655,.187,.148,.154)
 ball(face,0x261b1c,0,-.066,.786,.143,.094,.083)
 ball(face,0x88716a,-.032,-.041,.861,.031,.016,.009)
 // Keep the tongue separate from the fixed parts of the muzzle.
 face.remove(tongue)
 for(const part of [body,scarf,face,tail,...paws])batch(part)
 face.add(tongue)
 const dog={face,bark:-8,notes:[185,125,0,0,208,137],voice:'¡Dame la pata!'}
 dog.animate=t=>{
  const f=clamp((t-dog.bark)/2.1,0,1),wave=sin(PI*f)
  tail.rotation.y=.55*sin(t*5.8)+wave*.32*sin(18*t)
  tail.rotation.z=.145*sin(t*4.8)+wave*.23
  face.rotation.z=.066*sin(t*1.9)+wave*.227
  face.rotation.y=.122*sin(t*1.29)
  face.rotation.x=-.178+.029*sin(t*4.5)-wave*.16
  tongue.position.y=-.33+.024*sin(10*t)
  paws[0].rotation.x=-wave*(1.43+.22*sin(16*t))
  paws[0].rotation.z=-.19*wave
 }
 dogs.set(root,dog)
 return root
}
curlyDog(thing('Perrito negro',-3.33,3.19,.32))
function puppyMove(t){for(const dog of dogs.values())dog.animate(t)}




const table=thing('Caja del sorteo',1.48,1.59,-.16)
obstacle(1.48,1.59,2.19,1.99)
shade(table,0,0,3.25,2.86,.155)
for(let s of [-1,1])for(let d of [-1,1])bar(table,wood,[s*.612,.104,d*.51],[s*.49,.899,d*.42],.11)
cyl(table,wood,0,.856,0,1.044,.18);cyl(table,0xe69752,0,.971,0,1.103,.138)
let basket=group(table,0,1.05,0)
box(basket,red,0,.283,0,1.269,.564,1.044,.054)
box(basket,gold,0,.298,0,.229,.57,1.067)
box(basket,gold,0,.55,0,1.316,.101,1.089,.024)
box(basket,wine,0,.606,0,1.159,.021,.936)
star(basket,ivory,0,.307,.55,.172)
for(let i=-2;i<=2;i++){let g=group(basket,i*.201,.699,i%2?.2:-.113,.17*i);g.rotation.z=-.227*i;g.rotation.x=-.344
box(g,white,0,0,0,.383,.421,.049,.011);box(g,i%2?red:green,0,.031,.026,.308,.027,.007)}
let spark=[]
for(let i=0;i<9;i++){let a=i*2.4;let m=star(table,lit(0xffed91),.86*sin(a),1.89+rand()*.6,.5*cos(a),.055+rand()*.046);spark.push(m)}
glow(table,0,1.84,.1,2.18,0xffcc55,.45)

let signalToy=[0,0,0,0],drag=null,wide=false
const rails=thing('Tren navideño',0,8.79),cars=[],notes=[],cubes=[],trainSpeed=[.27,.61,0]
let trainMode=0,travel=.98
function railPoint(a,r=0){return [(6.36+r)*sin(a),.071,(3.3+r)*cos(a)]}
for(let s of [-1,1]){
 let line=[]
 for(let i=0;i<=80;i++)line.push(railPoint(i*PI/40,s*.225))
 cord(rails,0x604348,line,.054)
}
for(let i=0;i<78;i++){
 let a=i*PI/39,[x,y,z]=railPoint(a)
 box(rails,wood,x,.04,z,.176,.081,.78,.018).rotation.y=Math.atan2(3.3*sin(a),6.36*cos(a))
}
batch(rails)
for(let i=0;i<4;i++){
 let car=group(rails),c=[red,green,0xffaa21,0x397bb3][i]
 cars.push(car)
 box(car,wood,0,.34,0,1.17,.18,.72,.04)
 for(let s of [-1,1])for(let t of [-1,1]){
  bar(car,black,[s*.365,.23,t*.22],[s*.365,.23,t*.405],.184)
  bar(car,gold,[s*.365,.23,t*.401],[s*.365,.23,t*.431],.083)}
 if(i===0){
 box(car,red,-.32,.85,0,.59,.969,.76,.044)
 box(car,0x134f50,-.32,1.332,0,.75,.126,.91,.047)
 for(let s of [-1,1])box(car,0xffe784,-.31,1,s*.383,.331,.333,.045,.041)
 bar(car,green,[-.04,.74,0],[.6,.74,0],.309)
 bar(car,gold,[.58,.74,0],[.648,.74,0],.258)
 cyl(car,black,.366,1.118,0,.103,.4,.146)
 cyl(car,red,.366,1.326,0,.199,.117)
 ball(car,lit(0xfff5a7),.659,.764,0,.113)
 glow(car,.77,.77,0,.825)
 }else{
 box(car,c,0,.552,0,1.072,.376,.681,.047)
 for(let j of [-1,1]){
 box(car,j<0?ivory:red,j*.255,.88,0,.428,.38,.49,.021)
 box(car,gold,j*.255,.88,0,.092,.4,.499)
 bow(car,j*.255,1.074,0,.097,gold)
 }}
 batch(car)
}
const playmat=group(world,0,.005,8.8)
for(let [r,y,c] of [[5.33,0,green],[5.1,.017,ivory],[5.01,.034,teal],[4.83,.051,green]]){
 let a=cyl(playmat,c,0,y,0,r,.019,r,72);a.scale.z=.481}
for(let i=0;i<26;i++)star(playmat,0xf6ca75,4.49*sin(PI*i/13),.073,2.09*cos(PI*i/13),.114).rotation.x=-PI/2
batch(playmat)
const palette=[0xeb2944,0xf47519,0xffcf26,0x90c935,0x11a793,0x2c91de,0x7951c6,0xe04b9d]
for(let i=0;i<8;i++){
 let key=thing(['Do','Re','Mi','Fa','Sol','La','Si','Do'][i],-3.76+i*.485,8.94)
 notes.push(key)
 let d=2.171-i*.126
 box(key,wood,0,.219,0,.492,.24,d-.18,.042)
 box(key,palette[i],0,.43,0,.455,.257,d,.066)
 for(let s of [-1,1])ball(key,ivory,0,.556,s*(d*.5-.176),.062,.038,.063)
 batch(key)}
const bear=thing('Osito',3.76,8.22,-.471)
let plush=group(bear,0,.11,0),tan=0xb5602a
shade(bear,0,0,2.92,2.16,.109)
ball(plush,tan,0,.782,0,.647,.672,.549)
ball(plush,ivory,0,.774,.335,.466,.502,.29)
ball(plush,tan,0,1.681,0,.78,.696,.685)
for(let s of [-1,1]){
 ball(plush,tan,.57*s,2.132,0,.299)
 ball(plush,0xf5ad75,.57*s,2.132,.136,.197)
 ball(plush,black,.286*s,1.753,.636,.067,.097,.055)
 ball(plush,white,.286*s,1.81,.681,.017)
 ball(plush,tan,.578*s,.971,.233,.257,.503,.281).rotation.z=s*.459
 ball(plush,tan,.449*s,.349,.43,.356,.381,.394)
 ball(plush,0xfac07c,.449*s,.338,.719,.234,.251,.111)}
ball(plush,ivory,0,1.527,.602,.321,.226,.161)
ball(plush,black,0,1.58,.758,.093,.072,.049)
bow(plush,0,1.176,.659,.241)
batch(plush)
for(let j=0;j<4;j++){
 let g=thing('Bloque',.898+(j%2)*1.04,8.11+Math.floor(j/2)*1.114,.15*sin(j))
 cubes.push(g);g.position.y=.092
 box(g,[gold,red,0x2991da,0xe57933][j],0,.418,0,.823,.823,.823,.079)
 star(g,ivory,0,.841,0,.218).rotation.x=-PI/2
 star(g,ivory,0,.41,.418,.224)
 batch(g)
}
let orb=thing('Pelota',3.76,4.225),roller=group(orb,0,.574,0)
for(let j=0;j<8;j++)mesh(roller,new T.SphereGeometry(.532,6,16,j*PI/4,PI/4),[red,ivory,teal,gold][j%4],0,0,0)
roller.rotation.z=.975
let sphereShadow=shade(orb,0,0,1.79,1.42,.16)
orb.userData.v=0
batch(roller)
// Append the two dogs after the existing toys so older clients retain the same IDs.
curlyDog(thing('Perrito blanco',-.78,3.58,-.105),true)
goldenRetriever(thing('Golden retriever',2.14,3.64,-.39))
for(const dog of dogs.values())for(const part of dog.parts||[])batch(part)
const movable=[...cubes,orb,...parcels.map(g=>g.g),bear,...dogs.keys()]
let toyTime=-4
function toyHit(g){
 if(g===rails){trainMode=(trainMode+1)%3;tune([880,740,880],.121,.05,'triangle');return true}
 if(g===bear){toyTime=time;tune([392,494,587,784]);burst(g,2);return true}
 if(g===orb){orb.userData.v=6.85;tune([294,440],.058);return true}
 if(cubes.includes(g)){g.rotation.y+=PI/2;tune([330+66*cubes.indexOf(g)]);return true}
 let i=notes.indexOf(g)
 if(i<0)return false
 g.userData.play=time;tune([[523,587,659,698,784,880,988,1047][i]],.15,.119)
 return true
}
function playTick(dt,t){
 travel+=dt*trainSpeed[trainMode]
 let a=travel
 for(let g of cars){
 let [x,y,z]=railPoint(a);g.position.set(x,0,z)
 g.rotation.y=Math.atan2(3.3*sin(a),6.36*cos(a))
 for(let i=0;i<5;i++)a-=.256/Math.hypot(6.36*cos(a),3.3*sin(a))
 }
 for(let g of notes)g.position.y=.211*sin(PI*clamp((t-(g.userData.play??-5))/.36,0,1))
 plush.rotation.z=.237*sin(12*t)*clamp(2-(t-toyTime),0,1)
 if(drag?.g!==orb){
 let b=orb.userData
 b.v-=dt*15
 roller.position.y+=b.v*dt
 if(roller.position.y<.574){roller.position.y=.574;b.v=b.v< -1?-b.v*.61:0}
 roller.rotation.x+=dt*Math.abs(b.v)*.42
 sphereShadow.material.opacity=.56/roller.position.y
 }
 for(let g of movable)if(g!==drag?.g&&g.userData.base!=null){
 let base=g.userData.base
 g.userData.fall=(g.userData.fall||0)+dt*16
 g.position.y=Math.max(base,g.position.y-dt*g.userData.fall)
 if(g.position.y<=base)g.userData.fall=0
 }
}
function dropAt(g,x,z){
 if(!movable.includes(g))return
 g.position.x=clamp(x,-8.3,8.3);g.position.z=clamp(z,-.3,12)
 let base=dogs.has(g)||g===orb||g===bear?0:.11
 if(cubes.includes(g))for(let c of cubes)if(c!==g&&Math.hypot(c.position.x-g.position.x,c.position.z-g.position.z)<.685){
  g.position.x=c.position.x;g.position.z=c.position.z;base=Math.max(base,(c.userData.base??c.position.y)+.825)
 }
 g.userData.base=Math.min(base,2.59);g.position.y=Math.max(g.position.y,g.userData.base+.4)
 g.userData.fall=0
 if(g===orb)orb.userData.v=3.2
}
function share(g,drop=false){
 if(!online||g===hero||g===table||g===sofa)return
 let i=things.indexOf(g);if(i<0)return
 signalToy=[1+random(999999),i+(drop?200:1),+g.position.x.toFixed(2),+g.position.z.toFixed(2)]
 sendPose()
}
function remoteToy(o,pose){
 let [seq,code,x,z]=pose.slice(13)
 if(seq&&o.seq!=null&&o.seq!==seq){
 if(code>=400&&code<404){feed(code-400,true);o.seq=seq;return}
 let g=things[code>=200?code-200:code-1]
 if(g&&g!==table&&g!==sofa&&drag?.g!==g){if(code>=200)dropAt(g,x,z);else if(!view)use(g,true)}
 }
 o.seq=seq||0
}


// Abuelita sits on the near cushion. Keep her ID after the original room objects.
const gran=thing('Abuelita',-5.28,1.99,.81)
const shawl=0x8d3369,rose=0xce5280,silver=0xf2f1ea,skinGran=0xf6ad79,slate=0x50324a
const gBody=group(gran,0,1.04,0),gHead=group(gBody,0,1.302,0,-.21)
const rightHand=group(gBody,-.47,.791,0)
shade(gran,0,0,1.98,1.34,1.053,.48)
for(let s of [-1,1]){
 box(gBody,0x4e546d,.212*s,.135,.4,.383,.38,.92,.102)
 box(gBody,ivory,.212*s,-.13,.818,.322,.583,.31,.069)
 box(gBody,red,.212*s,-.391,.902,.371,.269,.521,.094)
 box(gBody,white,.212*s,-.284,.826,.383,.11,.393,.053)
 box(gBody,wine,.212*s,-.485,.911,.379,.101,.534,.046)
}
box(gBody,shawl,0,.198,.263,1.01,.428,1.065,.132)
box(gBody,rose,0,.598,0,.924,.869,.627,.19)
box(gBody,ivory,0,.714,.256,.408,.523,.132,.071)
for(let s of [-1,1]){
 ball(gBody,shawl,s*.341,.79,.067,.282,.24,.34)
 ball(gBody,ivory,s*.137,.939,.293,.174,.102,.092)
 box(gBody,rose,s*.254,.566,.664,.445,.073,.024,.012)
}
for(let y of [.553,.697,.841])ball(gBody,gold,0,y,.348,.044)
bar(gBody,rose,[.46,.79,0],[.514,.522,.34],.164)
bar(gBody,rose,[.514,.522,.34],[.309,.465,.547],.157)
ball(gBody,ivory,.323,.469,.524,.158)
ball(gBody,skinGran,.235,.456,.608,.145,.129,.144)
bar(rightHand,rose,[0,0,0],[-.079,-.39,.253],.163)
ball(rightHand,ivory,-.079,-.407,.26,.16)
ball(rightHand,skinGran,-.083,-.506,.277,.152)
ball(rightHand,skinGran,.006,-.493,.348,.079)
box(gHead,skinGran,0,.075,0,1.053,.92,.91,.215)
box(gHead,0xd1c7cb,0,.271,-.151,1.187,.831,.887,.24)
ball(gHead,silver,0,.48,-.027,.613,.259,.505)
ball(gHead,0xdad3da,0,.796,-.144,.327,.282,.312)
cyl(gHead,rose,0,.637,-.144,.319,.079)
bow(gHead,.24,.679,.102,.107,red)
for(let s of [-1,1]){
 ball(gHead,silver,s*.311,.441,.287,.319,.187,.254).rotation.z=-s*.418
 ball(gHead,0xded6d6,s*.506,.254,.156,.11,.213,.212)
 ball(gHead,skinGran,s*.528,.023,0,.104,.141,.14)
 ball(gHead,gold,s*.545,-.101,.027,.064)
 ball(gHead,black,s*.22,.063,.451,.052,.071,.038)
 ball(gHead,white,s*.22-.012,.092,.483,.016)
 ball(gHead,0xed7b69,s*.33,-.092,.44,.091,.048,.021)
 ball(gHead,0xece3dc,s*.224,.278,.456,.103,.031,.025)
 mesh(gHead,geoCache.granRim??=new T.TorusGeometry(.173,.022,8,32),slate,s*.223,.056,.502)
 bar(gHead,slate,[s*.39,.09,.5],[s*.544,.103,.14],.023)
}
bar(gHead,slate,[-.063,.082,.504],[.063,.082,.504],.02)
ball(gHead,0xe88e65,0,-.025,.476,.049,.053,.041)
cord(gHead,0x8b3f40,[[-.114,-.112,.458],[0,-.169,.461],[.114,-.112,.458]],.021)
gBody.scale.setScalar(.96)
for(let m of [gBody,gHead,rightHand])batch(m)
let greetTime=-10
const pets=[...dogs.keys(),ott]
const petFaces=pets.map(p=>p===ott?head:dogs.get(p).face)
const heartShape=new T.Shape()
heartShape.moveTo(0,-.9)
heartShape.bezierCurveTo(-.47,-.42,-1,.038,-.89,.509)
heartShape.bezierCurveTo(-.79,.95,-.2,.97,0,.55)
heartShape.bezierCurveTo(.28,.97,.79,.95,.89,.509)
heartShape.bezierCurveTo(1,.038,.47,-.42,0,-.9)
const heartGeo=new T.ShapeGeometry(heartShape)
const meals=pets.map((pet,i)=>{
 const snack=group(petFaces[i],0,i===3?-.21:-.28,[.69,.69,.93,.495][i])
 if(i===3){
  ball(snack,0x56c9e2,0,0,0,.215,.123,.05)
  for(let s of [-1,1])ball(snack,0x1098af,-.211,s*.052,0,.103,.055,.043).rotation.z=-s*.636
  ball(snack,black,.113,.026,.051,.022)
 }else{
  box(snack,0xffbf63,0,0,0,.441,.131,.108,.037)
  for(let s of [-1,1])for(let d of [-1,1])ball(snack,0xffd38c,s*.218,d*.065,0,.082)
  for(let j=-1;j<=1;j++)ball(snack,0xc2773d,.082*j,0,.061,.016)
 }
 batch(snack)
 const hearts=[0,1,2].map(n=>mesh(pet,heartGeo,lit(n===1?0xffb4cb:0xff3860),0,0,0))
 for(let m of [...hearts,snack])m.visible=false
 return {snack,hearts,start:-10}
})
function familyFrame(t){
 const wave=clamp((t-greetTime)/2.55,0,1)
 const hello=Math.min(1,4*wave,4*(1-wave))
 rightHand.rotation.z=-.33-hello*(1.894+.33*sin(17*t))
 rightHand.rotation.x=-.25-.616*hello
 gHead.rotation.y=-.24+.142*sin(t*1.25)
 gHead.rotation.x=-.113+.043*sin(t*1.97)+hello*.11*sin(t*7.55)
 gHead.rotation.z=.045*sin(t*1.53)
 meals.forEach(({start,snack,hearts},i)=>{
  const d=t-start
  if(d>2.4&&!snack.visible&&!hearts.some(m=>m.visible))return
  snack.visible=d<1.26
  snack.scale.setScalar(Math.max(.001,1-Math.floor(d*3)/4))
  snack.rotation.z=.161*sin(15*d)
  if(d<1.26)petFaces[i].rotation.x+=.245*Math.abs(sin(d*9.93))
  hearts.forEach((m,n)=>{
   const u=clamp((d-.299*n-.253)/1.45,0,1)
   m.visible=u>0&&u<1
   if(!m.visible)return
   m.scale.setScalar((n===1?.218:.151)*sin(PI*u))
   m.position.set((n-1)*.352+.081*sin(5*d)+(i===3?-.29:0),[1.77,1.77,2.23,2.05][i]+1.11*u,.35)
   m.quaternion.copy(cam.quaternion)
  })
 })
}


const hero=group(scene,-2.14,.12,1.95,.22),body=group(hero)
let feet=shade(scene,hero.position.x,hero.position.z,1.93,1.03,.15,.74)
let limbs=[],style=[0,0,0,0,1,0,0,2]
const colors=[[0xffbb85,0xffd8ae,0xdf905c,0xac5b33,0x783f2f,0x48232a],[0x44202a,0x22192a,0x8e4725,0xffbe54,0xd2cedc,0x743e98],[0xe62038,0x009675,0x3479ec,0xffac18,0x9355cd,0xf25289]]
function dress(body=hero.children[0],outfit=style){
const own=body===hero.children[0]
body.clear();let joints=[]
if(own)limbs=joints
let [skin,hair,shirt]=colors.map((a,i)=>a[outfit[i]])
for(let s of [-1,1]){
let leg=group(body,s*.19,.646,0)
box(leg,0x233458,0,-.248,0,.351,.492,.405,.033)
box(leg,wood,0,-.491,.039,.365,.265,.525,.039)
box(leg,black,0,-.591,.039,.376,.102,.544,.019)
box(leg,ivory,0,-.363,0,.376,.099,.438,.021)
let arm=group(body,s*.575,1.198,0)
box(arm,shirt,0,-.215,0,.317,.59,.438,.049);box(arm,ivory,0,-.469,0,.334,.126,.448,.031)
box(arm,skin,0,-.613,0,.296,.254,.36,.061);arm.rotation.z=s*.12
joints.push({leg,arm,s})}
box(body,shirt,0,.965,0,.86,.744,.51,.061)
box(body,ivory,0,.659,0,.876,.119,.532,.028)
for(let i=0;i<4;i++){let m=box(body,ivory,0,.986,.267,.047,.361,.018);m.rotation.z=i*.785}
for(let s of [-1,1])for(let y of [.865,1.079])box(body,ivory,s*.306,y,.267,.065,.065,.017).rotation.z=.784
box(body,green,0,1.326,0,.887,.172,.666,.08)
box(body,green,.319,1.156,.315,.172,.416,.105,.037).rotation.z=.135
let face=group(body,0,1.815,0)
let height=[.71,.825,.96,1.075][outfit[7]??2],width=[.81,1,1.24][outfit[4]??1]
body.scale.set(width*(.55+.45*height),height,.77+.23*height)
face.scale.set(Math.pow(width,-.85),1+(1-height)*.48,1)
box(face,skin,0,0,0,1.082,.943,.923,.14)
for(let s of [-1,1]){
ball(face,skin,s*.522,-.021,0,.111,.145,.131)
ball(face,black,s*.222,-.031,.465,.056,.089,.026)
ball(face,white,s*.222-.014,.003,.488,.016)
ball(face,0xfb7b63,s*.338,-.145,.455,.082,.038,.011)
box(face,hair,s*.494,.194,0,.166,.366,.829,.063)}
cord(face,black,[[-.093,-.166,.467],[0,-.211,.47],[.093,-.166,.467]],.017)
box(face,hair,0,.396,-.036,1.188,.436,1.022,.106)
box(face,hair,0,.107,-.386,1.129,.67,.265,.094)
const hairKind=outfit[5]||0
if(hairKind===0){
 for(let i=-2;i<=2;i++)box(face,hair,i*.207,.294+.046*sin(i*2),.434,.317,.25,.172,.039).rotation.z=.24
}else if(hairKind===1){
 for(let i=-3;i<=3;i++)ball(face,hair,.159*i,.275+.052*cos(2*i),.415,.151,.136,.146)
 for(let s of [-1,1])for(let i=0;i<4;i++)ball(face,hair,s*.532,.39-.126*i,.281-i*.058,.153)
}else if(hairKind===2||hairKind===3){
 box(face,hair,0,-.144,-.423,1.218,1.35,.28,.096)
 for(let s of [-1,1]){
 box(face,hair,s*.544,-.172,.033,.183,1.179,.644,.089)
 box(face,hair,s*.32,.321,.416,.6,.245,.206,.087).rotation.z=-s*.225
 if(hairKind===3){
 ball(face,hair,s*.68,-.109,.077,.241,.346,.27)
 for(let j=0;j<4;j++)ball(face,hair,s*(.697+j*.033),-.26-j*.156,.089+j*.061,.148,.154,.16)
 bow(face,s*.784,-.714,.402,.094,shirt)
 }}
}else if(hairKind===4){
 for(let i=-2;i<=2;i++)box(face,hair,i*.181,.408+cos(i)*.041,.399,.259,.312,.211,.031).rotation.z=-.376
}
if(outfit[6]){
 const frameColor=[black,0x272034,0x9f3026,0x327799][outfit[6]]
 for(let s of [-1,1]){
 
 let m=mesh(face,geoCache.rims??=new T.TorusGeometry(.157,.022,7,24),frameColor,s*.224,-.028,.506)
 if(outfit[6]===3)m.scale.y=.82
 bar(face,frameColor,[s*.383,0,.507],[s*.54,.024,.21],.021)
 }
 bar(face,frameColor,[-.076,-.019,.506],[.076,-.019,.506],.023)
}

let hat=group(face,0,.524,0)
if(outfit[3]===0){
box(hat,red,0,.174,0,1.089,.448,.989,.143)
box(hat,white,0,.037,.018,1.269,.235,1.156,.077)
box(hat,red,.172,.388,0,.724,.303,.769,.114).rotation.z=-.112
box(hat,red,.503,.323,0,.496,.295,.467,.086).rotation.z=-.721
ball(hat,white,.72,.176,.014,.191)
}else if(outfit[3]===1){box(hat,shirt,0,.184,0,1.146,.492,1.03,.173);box(hat,ivory,0,.039,0,1.245,.189,1.112,.057);ball(hat,shirt,0,.533,0,.215)}
else if(outfit[3]===2)for(let s of [-1,1]){bar(hat,oak,[s*.342,-.03,0],[s*.531,.567,0],.062);bar(hat,oak,[s*.459,.307,0],[s*.74,.449,0],.059);ball(hat,red,.562*s,.025,0,.136)}
body.traverse(m=>{m.castShadow=false})
return joints
}
dress()
function batch(g){let map=new Map()
for(let m of [...g.children]){if(!m.isMesh||m.material.transparent||m.material.map||m===shadeLamp||m===topper||spark.includes(m))continue
let key=m.material.isMeshBasicMaterial?'basic':'std'
let geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
m.updateMatrix();geo.applyMatrix4(m.matrix)
let attr=new Float32Array(geo.attributes.position.count*3)
for(let i=0;i<attr.length;i+=3)m.material.color.toArray(attr,i)
geo.setAttribute('color',new T.BufferAttribute(attr,3))
if(!map.has(key))map.set(key,[])
map.get(key).push(geo);g.remove(m)}
for(let [k,arr] of map){let m=k==='basic'?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true})
mesh(g,mergeGeometries(arr),m,0,0,0);arr.forEach(a=>a.dispose())}}
for(let g of [world,hearth,tv,sofa,tree,wreath,table,oven,ott,rug,lamp,head,basket,...rug.children.filter(c=>c.isGroup).flatMap(g=>g.children.filter(m=>m.isGroup))])batch(g)
// Comedor navideño
const centerX=15.6,tableZ=2.1,topY=1.53,dishes=[],steamPuffs=[]
const dining=group(world,centerX,0,tableZ)
const feast=thing('Cena de Navidad',centerX,tableZ)
obstacle(centerX,tableZ,9.05,4.18)
function tag(parent,x,y,z,w,h,line,bg,fg,caption=''){
 const label=paint(512,256,(c,W,H)=>{
  c.fillStyle=bg;c.fillRect(0,0,W,H)
  c.strokeStyle=fg;c.lineWidth=7;c.strokeRect(9,9,W-18,H-18)
  c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle'
  c.font='italic 900 105px Georgia,serif';c.fillText(line,256,caption?96:128,459)
  if(caption){c.font='bold 42px Arial';c.fillText(caption,256,188,448)}
 })
 return plane(parent,new T.MeshBasicMaterial({map:label}),x,y,z,w,h)
}
for(let j=0;j<35;j++)for(let i=4;i<7;i++){
 let x=i*3.8+(j*1.26)%3.8
 box(dining,[0xc07749,0xc97e4e,0xb96943][(i+j)%3],x-centerX,-.09,-4.6+j*.77-tableZ,3.795,.18,.768,.019)
}
for(let i=22;i<39;i++){
 box(dining,i%2?0x235e5c:0x266462,i*.65-centerX,4,-6.52,.649,8,.23,.022)
 box(dining,0x84402a,i*.65-centerX,.8,-6.36,.642,1.27,.18,.022)
}
for(let i=0;i<16;i++)box(dining,i%2?0x86452c:0x753b29,4,6.81+i*.651,-6.5,12,.652,.36,.04)
for(let y of [.19,1.48,6.36])box(dining,wood,4,y,-6.31,12,.23,.22,.025)
for(let i=-3;i<=3;i++) {
 let h=7.4+sin(i)*.56
 bar(dining,gold,[i*1.7,h,-6],[i*1.7,12,-6],.015);star(dining,ivory,i*1.7,h,-6,.32)
 glow(dining,i*1.7,h,-5.9,1.6,0xffad43,.54)
}
for(let k of [-1,0]){
 let pts=[]
 for(let i=0;i<41;i++){
  let u=i/40,x=(k+u)*5.4,y=5.91-.85*sin(u*PI)
  pts.push([x,y,-5.74])
  if(i%3===1)bulb(dining,x,y-.1,-5.74,(i+3*k+3),.084)
 }
 cord(dining,black,pts,.026)
}
box(dining,wood,0,3.64,-6.17,5.7,1.92,.33,.11)
box(dining,gold,0,3.64,-5.96,5.5,1.74,.17,.064)
tag(dining,0,3.64,-5.859,5.34,1.56,'¡Feliz Navidad!','#a11733','#fff3c4','★   P E R Ú   ★')
for(let s of [-1,1]){
 let x=s*4.45
 box(dining,wood,x,.79,-5.16,2.23,1.54,1.15,.09)
 box(dining,oak,x,1.59,-5.16,2.31,.15,1.19,.047)
 for(let side of [-1,1]){
  box(dining,oak,x+side*.514,.87,-4.566,.966,1.142,.091,.04)
  ball(dining,gold,x+side*.16,.86,-4.47,.074)
 }
 cyl(dining,red,x,2,-5.05,.32,.66,.51)
 for(let j=0;j<3;j++)cyl(dining,[pine,green,0x278054][j],x,2.7+j*.55,-5.05,.95-j*.15,1.6,.04,15)
 star(dining,gold,x,4.58,-5.05,.292)
 for(let i=0;i<13;i++){
  let a=i*2.36,r=.89-.037*i
  bulb(dining,x+r*cos(a),2.1+.15*i,-5.05+r*sin(a),i,.069)
 }
 let seat=group(dining,s*2.71,0,-2.44,-s*.14)
 for(let a of [-1,1])for(let b of [-1,1])box(seat,wood,a*.62,.46,b*.54,.15,.92,.15,.028)
 box(seat,oak,0,.91,0,1.48,.22,1.44,.072)
 box(seat,green,0,1.06,0,1.37,.17,1.33,.065)
 box(seat,wood,0,1.795,-.68,1.56,1.916,.22,.11)
 box(seat,green,0,1.881,-.565,1.36,1.52,.177,.08)
 star(seat,gold,0,2.253,-.445,.258)
 batch(seat)
}
for(let [r,c] of [[1,pine],[.97,gold],[.948,0xa91736],[.901,ivory],[.885,wine]]){
 let m=cyl(dining,c,0,.028+(1-r)*.099,0,5.76*r,.04,5.76*r,72);m.scale.z=.668
}
shade(dining,0,.2,12,7,.07,.83)
for(let s of [-1,1])for(let j of [-1,1]){
 let x=s*3.94,z=j*1.58
 box(feast,wood,x,.725,z,.416,1.45,.416,.065)
 box(feast,oak,x,.256,z,.47,.143,.47,.026)
 box(feast,gold,x,.35,z,.43,.052,.43)
}
box(feast,oak,0,1.31,0,8.88,.31,4,.126)
box(feast,0xfff1d3,0,1.444,0,8.944,.127,4.068,.061)
box(feast,0xb11932,0,1.513,0,8.963,.033,2.51)
for(let s of [-1,1]){
 for(let z of [1.07,1.15,1.42])box(feast,z>1.2?red:gold,0,1.532,s*z,8.96,.01,.034)
 box(feast,red,0,1.17,s*2.007,8.956,.645,.09,.044)
 box(feast,gold,0,.941,s*2.06,8.94,.035,.022)
 for(let i=-8;i<=8;i++)box(feast,i%2?ivory:gold,i*.518,1.2,s*2.06,.151,.151,.024,.014).rotation.z=.785
}
for(let i=-4;i<=4;i++)box(feast,i%2?gold:pine,i*.843,1.512,1.775,.169,.016,.169).rotation.y=.784
// Cubiertos de la cena
for(let s of [-1,1]){
 let x=1.143+s*.954
 box(feast,0xb5d6db,x,.038+topY,1.21,.063,.045,.538,.019)
 if(s===1)ball(feast,0xb5d6db,x,topY+.043,.814,.092,.029,.159)
 else{
  box(feast,0xb5d6db,x,topY+.034,.941,.174,.044,.136,.02)
  for(let d=-1;d<=1;d++)box(feast,0xb5d6db,x+d*.071,topY+.038,.787,.03,.033,.201)
 }
}
batch(dining);batch(feast)
function dish(name,x,z){
 const g=thing(name,x+centerX,z+tableZ)
 g.position.y=topY;g.userData.served=-10;dishes.push(g)
 shade(dining,x,z+.07,1.97,1.39,topY+.018,.54)
 return g
}
function porcelain(g,w,d=w){
 const plate=group(g);plate.scale.set(w,1,d)
 cyl(plate,ivory,0,.071,0,.77,.135,1,36)
 cyl(plate,gold,0,.144,0,1,.028,1,36)
 cyl(plate,white,0,.16,0,.954,.025,.954,36)
 batch(plate)
}
function panettone(g,r){
 cyl(g,0x9a4824,0,.468,0,r,.594,r,36)
 cyl(g,0xffca62,0,.316,0,r+.006,.051)
 ball(g,0xe78629,0,.746,0,r,.28,r)
 for(let i=0;i<27;i++){
  let a=i*2.41,u=Math.sqrt(i/28)
  ball(g,[0x6d2d1f,0xdc3425,0x77b736,0xf6af32][i%4],r*u*sin(a),.751+.279*Math.sqrt(1-u*u),r*u*cos(a),.044,.041,.05)
 }
}
for(let i=0;i<2;i++){
 let g=dish(i?'Panetón Gloria':'Panetón D’Onofrio',-3.865+i*1.25,-1.28)
 let c=i?0xf6eee2:0x0777cb
 box(g,c,0,.704,0,1.16,1.398,1.02,.044)
 box(g,i?red:0x024b92,0,1.335,0,1.18,.144,1.035,.02)
 cord(g,gold,[[-.29,1.39,0],[0,1.563,0],[.29,1.39,0]],.034)
 tag(g,0,.996,.519,1.115,.537,i?'Gloria':'D’Onofrio',i?'#e12a34':'#fee052',i?'#fff7ed':'#073688','PANETÓN')
 ball(g,0x924021,0,.336,.514,.366,.21,.055)
 ball(g,0xf4a130,0,.466,.51,.37,.142,.059)
 for(let s of [-1,1])star(g,gold,.425*s,.554,.524,.067)
}
{
 let g=dish('Panetón con frutas',-3.45,.427)
 porcelain(g,.97,.881);panettone(g,.708)
}
function mug(g,x,z,c){
 cyl(g,c,x,.38,z,.267,.496,.292);cyl(g,white,x,.637,z,.302,.043)
 cyl(g,0x632919,x,.659,z,.267,.015)
 for(let j=0;j<3;j++)box(g,ivory,x+sin(j*2)*.125,.682,z+cos(j*2)*.096,.091,.067,.087,.021)
 star(g,gold,x,.397,z+.283,.102)
 mesh(g,new T.TorusGeometry(.169,.048,7,16),c,x+.29,.413,z)
}
{
 const g=dish('Chocolatada caliente',-2.007,.936)
 porcelain(g,.476);mug(g,0,0,red)
 for(let i=0;i<5;i++)steamPuffs.push(ball(g,new T.MeshBasicMaterial({color:white,transparent:true,opacity:.25,depthWrite:false}),0,.8,0,.092))
}
function greens(g,x,y,z,r){
 for(let i=0;i<8;i++){
  let a=i*.785
  ball(g,i%2?0x5ba622:0x8fc636,x+cos(a)*r,y,z+sin(a)*r,.14,.093,.078).rotation.y=-a
 }
}
{
 let g=dish('Pavo al horno',-.97,-.683)
 porcelain(g,1.319,1.02)
 for(let i=0;i<14;i++){
  let x=1.066*cos(i*.449),z=.778*sin(i*.449)
  ball(g,i%2?0x84ba39:0x51922a,x,.225,z,.225,.091,.153)
  if(i%2)ball(g,red,x,.327,z,.113)
 }
 ball(g,0xba541c,0,.635,-.066,.79,.56,.712)
 ball(g,0xd57828,0,.862,-.055,.71,.362,.633)
 for(let s of [-1,1]){
  ball(g,0xa94214,.766*s,.59,-.296,.234,.261,.51).rotation.x=-.46
  bar(g,ivory,[.634*s,.589,.487],[.89*s,.989,.838],.081)
  for(let d of [-1,1])ball(g,white,.89*s+d*.06,1.01,.84,.102)
  ball(g,0xd86f1c,.58*s,.584,.451,.301,.474,.272).rotation.z=-.71*s
 }
 greens(g,0,1.216,-.05,.113)
}
{
 let g=dish('Chancho al horno con piña',1.49,-.751)
 porcelain(g,1.096,.873)
 box(g,0xa54015,0,.462,-.11,1.627,.55,.979,.234)
 for(let j=0;j<6;j++)for(let i=0;i<3;i++)
 box(g,(i+j)%2?0xce5a20:0xe58126,-.654+.262*j,.725,-.418+.311*i,.25,.194,.297,.071)
 for(let i=0;i<3;i++){
  let x=-.565+i*.553
  let m=mesh(g,new T.TorusGeometry(.177,.072,8,22),0xffc428,x,.388,.447)
  m.rotation.x=-.83
  ball(g,red,x,.412,.46,.093)
 }
}
{
 let g=dish('Ensalada navideña',-.646,.973)
 cyl(g,teal,0,.25,0,.408,.47,.729)
 cyl(g,ivory,0,.488,0,.749,.079)
 for(let i=0;i<54;i++){
  let a=i*2.4,r=Math.sqrt(i/54)*.607
  let c=[0x97ce33,0x80b42f,0xe33226,0x75a926,0xff9223,ivory][i%6]
  let m=i%3===2?box(g,c,r*cos(a),.806-r*.341,r*sin(a),.154,.118,.151,.038):ball(g,c,r*cos(a),.749-r*.341,r*sin(a),.184,.084,.123)
  m.rotation.z=a
 }
}
for(let i=0;i<2;i++){
 let g=dish(i?'Kola Real':'Inca Kola',3.091+i*.891,-1.069)
 let c=i?0x531e19:0xffce07
 cyl(g,c,0,.637,0,.344,1.225,.355)
 cyl(g,c,0,1.436,0,.355,.376,.143)
 cyl(g,c,0,1.677,0,.139,.186)
 cyl(g,i?red:0x095aca,0,1.842,0,.16,.187)
 cyl(g,i?red:0x1056ac,0,1.005,0,.364,.642)
 tag(g,0,1.054,.367,.706,.442,i?'Kola Real':'INCA',i?'#d92021':'#0849a0',i?'#ffffff':'#ffe44f',i?'PERÚ':'KOLA')
 ball(g,0xffebae,-.195,1.37,.215,.043,.129,.044).rotation.z=-.45
}
{
 let g=dish('Chicha morada',3.39,.588)
 cyl(g,0x612056,0,.579,0,.421,1.091,.462)
 cyl(g,0x8b3665,0,1.11,0,.462,.092,.487)
 cyl(g,ivory,0,1.189,0,.487,.086,.506)
 cyl(g,0x421236,0,1.239,0,.443,.024)
 mesh(g,new T.TorusGeometry(.313,.075,8,24),0xf3bb8d,.444,.734,0).scale.y=1.174
 tag(g,0,.669,.458,.75,.42,'Chicha','#741d60','#ffe3ae','MORADA')
 for(let i=0;i<3;i++)box(g,0xffda87,sin(i*2)*.248,1.249,cos(i*2)*.24,.113,.119,.113,.021)
 cyl(g,0xb9d333,-.312,1.301,.267,.212,.062).rotation.x=1.19
}
for(let g of dishes)batch(g)
const serving=thing('Tu plato · Toca para comer',centerX+1.163,tableZ+1.074)
serving.position.y=topY
porcelain(serving,.867,.787)
const glass=group(serving,1.344,0,.057)
cyl(glass,ivory,0,.249,0,.227,.49,.278)
cyl(glass,gold,0,.506,0,.279,.045)
batch(glass)
const sip=cyl(glass,white,0,.534,0,.256,.019)
const portions=dishes.map((g,i)=>{
 if([3,7,8,9].includes(i))return null
 const p=group(serving)
 if(i<=2){
  box(p,0xc26923,0,.44,0,.692,.543,.434,.086)
  box(p,0xffd270,0,.438,.189,.641,.461,.095,.051)
  for(let k=0;k<7;k++)ball(p,[green,red,wood][k%3],.237*sin(k*7.3),.428+.145*cos(k*2),.233,.038)
 }else if(i===4){
  bar(p,ivory,[-.19,.29,0],[.475,.345,-.05],.064)
  ball(p,white,.454,.35,-.05,.12)
  ball(p,0xc86319,-.19,.361,0,.383,.232,.261)
 }else if(i===5){
  for(let k=0;k<3;k++)box(p,0xbe5019,-.206+k*.251,.341,0,.233,.282,.565,.06)
 }else{
  greens(p,0,.26,0,.293)
  for(let k=0;k<8;k++)ball(p,k%2?red:gold,.212*sin(k*2.4),.344,.198*cos(k*2.4),.099)
 }
 batch(p);p.visible=false;return p
})
let hasFood=false
function serve(g,remote){
 let i=dishes.indexOf(g)
 g.userData.served=time
 if(remote)return
 share(g)
 if(portions[i])portions.forEach(p=>{if(p)p.visible=p===portions[i]})
 else sip.material=mat(({3:0x632919,7:0xffce07,8:0x531e19,9:0x5b123b})[i])
 hasFood=true;tune([523,784],.091)
 say(g.userData.label+' · Toca tu plato para probarlo')
}
function taste(){
 if(!hasFood){say('Elige una comida o una bebida de la mesa');return}
 portions.forEach(p=>{if(p)p.visible=false});sip.material=mat(white);hasFood=false
 tune([587,698,880],.095)
 burst(serving,2.17,15);say('¡Qué rico! ¡Feliz Navidad!')
}
function dinnerFrame(t){
 if(cam.position.x<4)return
 for(let g of dishes)g.position.y=topY+.215*sin(PI*clamp((t-g.userData.served)*2.1,0,1))
 steamPuffs.forEach((m,i)=>{
 let u=(t*.614+i/5)%1
 m.position.set(.072*sin(t*3+i),.749+u*.739,0)
 m.material.opacity=.38*(1-u);m.scale.setScalar(.049+.075*u)
 })
}
const dinnerButton=$('#dinnerButton')
let atTable=null
function showDinner(here){
 if(atTable===here)return
 atTable=here
 dinnerButton.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="'+(here?'M11 5L4 12l7 7M4 12h16':'M3 18h18M4 15a8 8 0 0 1 16 0zM12 6V4M11 4h2')+'"/></svg><span>'+(here?'Sala':'Cena')+'</span>'
 dinnerButton.ariaLabel=here?'Volver a la sala':'Ir a la cena navideña'
}
function visitTable(here){
 if(feeding)closeFood()
 stand();clearKeys();target=null;walk=[];jumping=0
 const spot=(online?.me||0)%7
 const place=[15.96,13.97,17.63,12.64,18.88,11.13,20.57][spot]
 hero.position.set(here?place:-2.14,.128,here?-1.69:1.95);hero.rotation.y=here?(16-place)*.079:.22
 wide=!here&&(innerWidth<innerHeight||innerHeight<550);setZoom()
 if(here)say('¡La cena está lista! Toca lo que quieras probar.')
 sendPose()
}
dinnerButton.onclick=()=>visitTable(!atTable)


const ticks=[];scene.traverse(m=>{if(m.userData.tick)ticks.push(m.userData.tick)})
const keys={},pointer=new T.Vector2(),ray=new T.Raycaster(),floorPlane=new T.Plane(V(0,1,0),-.1)
let target=null,jumping=0,phase=0,sitting=false,view='',time=0,focus=0,hovered=null
let marker=mesh(scene,new T.RingGeometry(.153,.207,32),new T.MeshBasicMaterial({color:0xffeea8,side:T.DoubleSide}),0,.152,0)
marker.rotation.x=-PI/2;marker.visible=false
function resize(){
lastRendered=false
let a=innerWidth/innerHeight
cam.aspect=a;cam.fov=a<.8?53:a<1.35?45:36
cam.updateProjectionMatrix()
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(2800000/(innerWidth*innerHeight))))
renderer.setSize(innerWidth,innerHeight,false)
}
window.addEventListener('resize',resize)
const zoomBtn=$('#zoom')
function setZoom(){
 zoomBtn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6'+(wide?'M10 7v6':'')+'"/></svg>'
 zoomBtn.title=wide?'Acercar':'Ver toda la sala'
 zoomBtn.ariaLabel=zoomBtn.title
}
wide=innerWidth<innerHeight||innerHeight<550
setZoom()
zoomBtn.onclick=()=>{wide=!wide;setZoom()}
function camera(dt){
 let a=cam.aspect,s=1-Math.exp(-dt*6.5),p=hero.position,portrait=a<=.96
 let x=0,y=8,z=15,pitch=-.411,fov=37
 if(view==='dress'){
 x=p.x+(portrait?0:1.39);z=p.z+(portrait?7.04:6.31)
 y=3.48;pitch=portrait?-.516:-.313;fov=portrait?51:39
  }else if(p.x>5.1){
   const mix=clamp((p.x-5.1)/6.9,0,1)
   const deep=clamp(p.z-4.6,0,8)
   const far=wide
   x=p.x<12?5+(15.6-5)*mix:15.6+clamp(p.x-19,0,2)
   z=(far?15.6:12.7)+deep*.87;y=far?10.6:7.55;pitch=far?-.616:portrait?-.51:-.464
   fov=portrait?clamp(2*Math.atan((far?.439:.45)/a)*180/PI,54,100):Math.max(far?42:36,53/a)
 }else if(portrait){
 if(wide){
  x=0;y=15.4;z=19.3;pitch=-.727;fov=clamp(2*Math.atan(.361/a)*180/PI,51,82)
 }else{
  x=clamp(p.x*.78,-5.51,5.51)
  z=14.68+clamp(p.z-1.8,-1.15,10)*.85;y=9.145;pitch=-.543;fov=57
 }
 }else if(wide){
 x=0;y=13.81;z=19;pitch=-.713;fov=Math.max(47,57/a)
 }else{
 x=clamp(p.x,-8,8)*clamp(1.47-a*.72,.21,.79)
 if(Math.abs(p.x)<2.5)x=0
 z=15+clamp(p.z-2,-1,9)*.86
 y=8.4;pitch=-.428;fov=Math.max(38,51/a)
 }
 showDinner(p.x>8.4)
 cam.fov+=(fov-cam.fov)*s;cam.updateProjectionMatrix()
 cam.position.lerp(V(x,y,z),s)
 cam.rotation.x+=(pitch-cam.rotation.x)*s
 cam.updateMatrixWorld()
 let v=V(1.48,2.73,1.57).project(cam)
 $('#bubble').style.transform='translate('+Math.round((1+v.x)*innerWidth/2)+'px,'+Math.round((1-v.y)*innerHeight/2)+'px) scale('+(portrait&&wide?.69:1)+')'
}

function frame(now){
if(view&&view!=='dress'&&lastRendered){last=now;requestAnimationFrame(frame);return}
let dt=Math.min((now-last)/1000,.068);last=now;time+=dt
let t=time
ticks.forEach(fn=>fn(dt))
if(Math.floor(t*12)!==Math.floor((t-dt)*12)){screen(t);tvTex.needsUpdate=true}
fairy.forEach(([a,r],i)=>a.scale.setScalar(r*(1+.209*sin(3*t+i*1.81))))
flames.forEach((a,i)=>a.scale.y=.85+.2*sin(t*9+i)+.23*sin(t*16+i*2))
firelight.intensity=6.52+.62*sin(t*9)
topper.rotation.y=.341*sin(t*1.9)
spark.forEach((m,i)=>{m.scale.setScalar(.56+.46*sin(i*1.8+3*t));m.rotation.z=t+.56*i})
steam.children.forEach((m,i)=>{let f=(t*.55+i/6)%1;m.position.set(-.58+f*.225*sin(i+t),2.86+1.42*f,0);m.scale.setScalar(.065+f*.165);m.material.opacity=.51*(1-f)})
head.rotation.z=.037*sin(t*1.9)
puppyMove(t);playTick(dt,t);animateThings(dt,t)
move(dt,t);moveGuests(dt);camera(dt);dinnerFrame(t);familyFrame(t);familyHUD()
renderer.render(scene,cam);lastRendered=true
requestAnimationFrame(frame)}
let lastRendered=false,last=performance.now()
resize();camera(10);requestAnimationFrame(frame)

const icons={
sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 5 2.3q-2 1-2 2.4m0 3.3h.01"/>',
avatar:'<path fill="#2bb8a0" d="m3 5 5-2c0 5 8 5 8 0l5 2 2 6-5 1v9H6v-9l-5-1z"/>',
mail:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
jump:'<path d="m5 11 7-7 7 7m-7-7v13M5 21h14"/>',
users:'<circle cx="9" cy="8" r="4"/><path d="M2 20v-2c0-6 14-6 14 0v2M16 4a4 4 0 0 1 0 8m3 3q3 1 3 5"/>',
next:'<path d="m9 5 7 7-7 7"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>',
check:'<path d="m4 13 5 5L20 6"/>',
gift:'<rect x="2" y="8" width="20" height="5" rx="1"/><path d="M4 13v8h16v-8m-8-5v13m0-13C-3 7 7-5 12 8c5-13 15-1 0 0Z"/>',
eye:'<path d="M2 12Q12-3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>'
}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>'
for(let k of ['sound','full','help','jump','mail','avatar'])$('#'+k).innerHTML=icon(k)+(k==='avatar'?'Mi avatar':'')
$('#start').innerHTML=icon('users')+'Jugar en familia'+icon('next')


let ctx,muted=false
function unlock(){try{if(muted)return;ctx??=new (window.AudioContext||window.webkitAudioContext)();if(!muted&&ctx.state==='suspended')ctx.resume()}catch{}}
window.addEventListener('pointerdown',unlock,true)
window.addEventListener('keydown',unlock,true)
function tune(notes,len=.105,vol=.065,type='sine'){
if(!ctx||muted)return
notes.forEach((n,i)=>{if(!n)return
let a=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*len
a.type=type;a.frequency.value=n;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.54)
a.connect(g).connect(ctx.destination);a.start(t);a.stop(t+.56)})}
function ding(){tune([660,880])}
$('#sound').onclick=()=>{muted=!muted;$('#sound').innerHTML=icon(muted?'mute':'sound');$('#sound').ariaLabel=muted?'Activar sonido':'Silenciar';if(muted)ctx?.suspend();else{unlock();ding()}}
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{say('Tu navegador no permite pantalla completa')}}
if(!document.fullscreenEnabled)$('#full').hidden=true
let msgTimer
function say(s){clearTimeout(msgTimer);$('#msg').textContent=s;$('#msg').hidden=false;msgTimer=setTimeout(()=>$('#msg').hidden=true,2200)}
let ovenTime=-9,catTime=-9,songTime=-10,burstTime=-10
const pops=[]
function burst(g,y,n=15){for(let i=0;i<n;i++){
let m=mesh(scene,geoCache.pop??=new T.BoxGeometry(.085,.141,.044),lit(bulbs[i%5]),g.position.x,y,g.position.z+.35)
pops.push({m,v:V((rand()-.5)*4,rand()*3+2,(rand()-.5)*3),t:0})}}
function use(g,remote=false){
if(view)return
if(g===serving){if(!remote)taste();return}
if(dishes.includes(g)){serve(g,remote);return}
if(g===feast){if(!remote)say("Toca un plato o una bebida para servirte");return}
if(g===gran){if(!remote)grannyDialog();return}
if(!remote){
 share(g)
 if(g===oven)markMission(1,0)
 if(g===wreath)markMission(1,1)
 if(notes.includes(g))markMission(2,notes.indexOf(g))
}
if(toyHit(g))return
if(dogs.has(g)){const pet=dogs.get(g);pet.bark=time;tune(pet.notes,.082,.063,'triangle');say(pet.voice);return}
if(g===hero)return customize()
if(g===table)return main()
if(g===tree){
treeLights.visible=!treeLights.visible;topper.material=treeLights.visible?lit(0xffdc42):mat(0xe49527);tune(treeLights.visible?[523,659,784,1047]:[784,523]);burst(tree,4.1,33)
}else if(g===tv){channel=(channel+1)%3;tvlight.visible=channel!==2;tune([494+channel*100,740])}
else if(g===hearth){fire.visible=!fire.visible;tune(fire.visible?[220,330,440]:[245,164],.08,.05,'triangle')}
else if(g===lamp){lampFX.visible=!lampFX.visible;shadeLamp.material=lampFX.visible?lit(0xffdf95):mat(0xc58c56);tune([590])}
else if(g===oven){ovenTime=time;tune([659,831,988,1318],.16);if(remote||!finished(1))say('¡Galletas recién horneadas!');burst(oven,1.35)}
else if(g===ott){catTime=time;tune([690,920,880,670],.075,.041);say('¡Miau!')}
else if(g===wreath){songTime=time;if(!instrument&&radio.hidden)tune([659,659,659,0,659,659,659,0,659,784,523,587,659,0,0,0,698,698,698,698,698,659,659,659,659,587,587,659,587,0,784],.186,.054);burst(wreath,4)}
else if(g===sofa){sitting=!sitting;target=null;jumping=0;hero.position.set(sitting?-4.814:-3.26,.12,sitting?.858:1.86);hero.rotation.y=sitting?1.18:.25;tune([392,523]);if(sitting)say('Muévete para levantarte')}
else {let p=parcels.find(p=>p.g===g);if(p){p.open=time;burst(g,p.h+.14);tune([494,622,740,988].map(x=>x*(1+.085*parcels.indexOf(p))))}}}
function animateThings(dt,t){
let k=Math.max(0,sin(PI*clamp((t-ovenTime)/2.6,0,1)))
heat.scale.setScalar(2.16+k*.9)
cookies.children.forEach((m,i)=>{if(!m.userData.pos)m.userData.pos=m.position.clone();m.position.copy(m.userData.pos);m.position.z+=k*1.31;m.position.y+=k*(.65+.133*sin(5*t+Math.floor(i/5)))})
let n=sin(PI*clamp((t-catTime)/1.72,0,1))
cat.position.y=1.06+n*.34;head.rotation.x=-.47*n;head.rotation.z+=n*.24*sin(8*t)
wreath.rotation.z=.035*sin(t*10)*clamp(6-(t-songTime),0,1)
for(let p of parcels)if(p.open!=null){let a=sin(clamp((t-p.open)/1.45,0,1)*PI);p.lid.position.y=p.h+.74*a;p.lid.rotation.z=.59*a}
for(let i=pops.length-1;i>=0;i--){let p=pops[i];p.t+=dt;p.v.y-=7.1*dt;p.m.position.addScaledVector(p.v,dt);p.m.rotation.x+=dt*7;p.m.rotation.z+=dt*6;p.m.scale.setScalar(clamp(2-p.t*1.45,0,1));if(p.t>1.4){scene.remove(p.m);pops.splice(i,1)}}
}
let joy=[0,0],walk=[],jumpAge=0
function stand(){if(sitting){sitting=false;hero.position.set(-3.26,.12,1.86)}}
function jump(){if(jumping||view)return;stand();jumping=1;jumpAge=0;tune([330,554],.068,.043)}
$('#jump').onclick=jump
function valid(x,z){return x>=-8.5&&x<=21.95&&z>=-2.05&&z<=12.4&&!walls.some(([l,r,b,f])=>x>l-.14&&x<r+.14&&z>b-.14&&z<f+.14)}
function go(x,z){
stand()
let q=[{x:hero.position.x,z:hero.position.z,prev:null}],seen=new Set(),best=q[0]
let dist=p=>Math.hypot(p.x-x,p.z-z)
for(let i=0;i<q.length;i++){let p=q[i];if(dist(p)<dist(best))best=p;if(dist(best)<.146)break
for(let a of [-1,0,1])for(let b of [-1,0,1]){
let X=p.x+.18*a,Z=p.z+.18*b,key=Math.round(X*100)+','+Math.round(Z*100)
if(!seen.has(key)&&valid(X,Z)){seen.add(key);q.push({x:X,z:Z,prev:p})}}}
marker.position.set(best.x,.155,best.z);walk=[]
while(best.prev){walk.unshift(best);best=best.prev}
target=walk.shift()
}
function move(dt,t){
let p=hero.position,dx=0,dz=0
if(!view){
dx=joy[0]+(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)
dz=joy[1]+(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)
if(dx||dz){stand();target=null}else if(target){dx=target.x-p.x;dz=target.z-p.z}
}
let len=Math.hypot(dx,dz),speed=dt*3.48
if(len>.001){
let step=target?Math.min(speed,len):speed
if(valid(p.x+dx/len*step,p.z))p.x+=dx/len*step
if(valid(p.x,p.z+dz/len*step))p.z+=dz/len*step
let a=Math.atan2(dx,dz)-hero.rotation.y;hero.rotation.y+=Math.atan2(sin(a),cos(a))*(1-Math.exp(-dt*15))
phase+=dt*12
}
if(target&&len<=speed+.001)target=walk.shift()
marker.visible=!!target
if(jumping){jumpAge+=dt;if(jumpAge>=.644)jumping=0}
p.y=sitting?.45:.128+(jumping?1.11*sin(PI*jumpAge/.644):len?.064*Math.abs(sin(phase)):0)
feet.visible=!sitting;feet.position.x=p.x;feet.position.z=p.z
body.position.y=.015*sin(t*3.2)
for(let {leg,arm,s} of limbs){leg.rotation.x=sitting?-1.42:jumping?s*.47:len?s*.69*sin(phase):0;arm.rotation.x=-leg.rotation.x*.62;arm.rotation.z=s*(jumping?2.39:.127+.043*sin(t*3))}
}
function hit(e){
pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
ray.setFromCamera(pointer,cam)
let h=ray.intersectObjects([...things,hero],true).find(h=>h.object.isMesh&&!h.object.material.transparent)
if(!h)return
let g=h.object;while(g&&g!==hero&&!things.includes(g))g=g.parent;return g}
canvas.onpointermove=e=>{if(view||e.pointerType!=='mouse')return;let g=hit(e);canvas.style.cursor=g?'pointer':'default';let tip=$('#tip');tip.hidden=!g
if(g){tip.textContent=g===hero?'Mi avatar':g.userData.label;tip.style.left=clamp(e.clientX,86,innerWidth-86)+'px';tip.style.top=Math.max(8,e.clientY-52)+'px'}}
canvas.onpointerleave=()=>$('#tip').hidden=true
function slide(e){
 if(!drag||e.pointerId!==drag.id)return
 if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return
 drag.moved=true
 let g=drag.g
 if(notes.includes(g)){
 let note=hit(e)
 if(notes.includes(note)&&note!==drag.last){use(note);drag.last=note}
 return
 }
 if(!movable.includes(g)&&g!==hero)return
 pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
 ray.setFromCamera(pointer,cam)
 let v=ray.ray.intersectPlane(floorPlane,V())
 if(!v)return
 if(g===hero){stand();target=null;let x=clamp(v.x,-8,21.95),z=clamp(v.z,-2,12);if(valid(x,z))hero.position.set(x,.128,z);return}
 g.position.x=clamp(v.x,-8.26,8.26)
 g.position.z=clamp(v.z,-.3,12.25)
 g.position.y=cubes.includes(g)?1.4:.73
}
let prevMove=canvas.onpointermove
canvas.onpointermove=e=>{if(drag){slide(e);return}prevMove(e)}
canvas.onpointerdown=e=>{
 if(view||drag)return
 if(feeding){const i=locateFood(e);if(i>=0)feed(i);else say('Toca una mascota o arrastra su comida');return}
 let g=hit(e)
 drag={x:e.clientX,y:e.clientY,id:e.pointerId,g,last:g}
 canvas.setPointerCapture(e.pointerId)
 if(notes.includes(g))use(g)
}
canvas.onpointerup=e=>{
 if(view||!drag||e.pointerId!==drag.id)return
 let {g,moved}=drag;drag=null
 if(notes.includes(g))return
 if(moved){
 if(movable.includes(g)){
 pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(pointer,cam)
 let block=cubes.includes(g)&&ray.intersectObjects(cubes.filter(c=>c!==g),true).find(o=>o.object.isMesh)?.object.parent
 if(block){g.position.x=block.position.x;g.position.z=block.position.z}
 dropAt(g,g.position.x,g.position.z);share(g,true);tune([493,659],.067,.04)}
 return
 }
 if(g)use(g)
 else{hit(e);let v=ray.ray.intersectPlane(floorPlane,V());if(v)go(v.x,v.z)}
}
canvas.onlostpointercapture=()=>{if(drag?.moved&&movable.includes(drag.g))dropAt(drag.g,drag.g.position.x,drag.g.position.z);drag=null}

let pad=$('#pad')
function handlePad(e){if(!pad.hasPointerCapture(e.pointerId))return;let r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,l=Math.max(24,Math.hypot(x,y));joy=[x/l,y/l];$('#stick').style.transform='translate('+joy[0]*24+'px,'+joy[1]*24+'px)'}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);handlePad(e)}
pad.onpointermove=handlePad;pad.onlostpointercapture=()=>{joy=[0,0];$('#stick').style.transform=''}
window.onkeydown=e=>{if(feeding&&e.key==='Escape'){closeFood();return}if(view){if(e.key==='Escape')back();return}
if(e.code==='Space'&&(!document.activeElement.matches('button:focus-visible')||document.activeElement===canvas)){e.preventDefault();jump()}
if(e.code==='KeyE'&&!e.repeat)main()
keys[e.code]=true}
window.onkeyup=e=>keys[e.code]=false
function clearKeys(){for(let k in keys)delete keys[k];joy=[0,0];target=null}
window.onblur=()=>{clearKeys();if(view==='reveal')sealed();else if(view==='mine')hide()}

const overlay=$('#overlay'),dialog=$('#dialog'),key='navidad-sala-v1'
let online=null,roomID='',playerKey='',guests=new Map(),retrying=false
let draft='',state=null,canSave=true,oldStyle,oldPose
try{state=JSON.parse(localStorage.getItem(key));if(state?.names?.length<2||state?.v!==1)state=null;localStorage.setItem(key,JSON.stringify(state))}catch{canSave=false}
function save(){try{if(state)localStorage.setItem(key,JSON.stringify(state));else localStorage.removeItem(key)}catch{canSave=false}}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const title=(s,n)=>'<div class="eyebrow">'+s+'</div><h2>'+esc(n)+'</h2>'
const badge=k=>'<div class="icon">'+icon(k)+'</div>'
const btn=(s,id='ok',i='next',cls='primary')=>'<button id="'+id+'" class="'+cls+'">'+s+(i?icon(i):'')+'</button>'
function modal(name,html,close=true){
if(feeding)closeFood();clearKeys();view=name;$('#tip').hidden=$('#msg').hidden=true
overlay.className=name;overlay.hidden=false;$('#hud').setAttribute('inert','')
dialog.innerHTML=(close?btn('','close','close','close'):'')+html
dialog.scrollTop=0
if(close)$('#close').onclick=back
dialog.tabIndex=-1;dialog.focus({preventScroll:true})
}
function update(){
readBook()
if(online)return roomStatus()
let active=state&&state.turn<state.names.length
$('#turn').hidden=!active
$('#turn').textContent=active?state.names[state.turn]+'  ·  Turno '+(state.turn+1)+' de '+state.names.length:''
$('#start').innerHTML=icon(active?'mail':'users')+(active?'Elegir papel':state?'Nuevo sorteo':'Jugar en familia')+icon('next')
}
function hide(){overlay.className='';view='';overlay.hidden=true;$('#hud').removeAttribute('inert');dialog.innerHTML='';update();document.activeElement?.blur()}
function back(){
if(view==='reveal')sealed();else if(view==='mine')hide()
else if(view==='restart')help()
else if(view==='dress'){style=oldStyle;age=ageBefore;endDress()}
else if($('#close'))hide()
}
overlay.onclick=e=>{if(e.target===overlay)back()}
overlay.onkeydown=e=>{if(e.key!=='Tab')return;let a=[...dialog.querySelectorAll('button:not([disabled]),textarea,input')];if(!a.length)return
if(e.shiftKey&&(document.activeElement===a[0]||document.activeElement===dialog)){a.at(-1).focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===a.at(-1)){a[0].focus();e.preventDefault()}}
function help(){
modal('help',badge('help')+'<h2>Cómo jugar</h2><p>Pulsa Cena para ir al comedor y toca las comidas para servirte. Arrastra el título del reproductor para moverlo. Toca el suelo para caminar o usa las flechas. La lupa cambia la vista. Toca tu personaje para vestirlo.</p><p>Toca a la abuelita en el sofá para ver sus misiones. En Comida, toca un alimento y luego una mascota, o arrástralo hasta ella. Arrastra los juguetes y las mascotas. Apila los bloques, desliza el dedo por el xilófono y toca el tren para cambiar su velocidad.</p><p>Para jugar desde varios dispositivos, pulsa <b>Invitar</b>. En <b>Jugar en familia</b>, escribe los nombres. Pásense este dispositivo por turnos. Cada persona elige un papel, mira el nombre a solas y lo oculta.</p>'+btn('Entendido','ok','check')+(state&&!online?btn('Reiniciar sorteo','reset','','link'):''))
$('#ok').onclick=hide
if(state&&!online)$('#reset').onclick=reset}
function reset(){
modal('restart',badge('users')+'<h2>¿Reiniciar el sorteo?</h2><p>Se perderá esta ronda y todos tendrán que sacar un papel nuevo.</p>'+btn('Sí, reiniciar','ok','')+btn('Conservar mi ronda','cancel','','link'),false)
$('#ok').onclick=()=>{draft=state.names.join('\n');state=null;save();update();setup()};$('#cancel').onclick=hide}
$('#help').onclick=help
let page=0,age='',ageBefore='',editLobby=false
function customize(){
 if(view&&view!=='lobby')return
 editLobby=view==='lobby'
 if(editLobby)hide()
 stand();oldStyle=[...style];oldPose=[hero.position.clone(),hero.rotation.y]
 hero.position.set(-.56,.12,2.36);hero.rotation.y=.112
 page=0;ageBefore=age
 wardrobe()
}
function wardrobe(){
 let html='<h2>Mi avatar</h2><div class="tabs">'+['Persona','Cabello','Ropa'].map((label,i)=>'<button data-page="'+i+'" aria-pressed="'+(i===page)+'">'+label+'</button>').join('')+'</div>'
 const choices=[colors[0],colors[1],colors[2],['Navidad','Pompón','Reno','Sin gorro'],['Fina','Media','Ancha'],['Liso','Rizos','Largo','Trenzas','Puntas'],['Sin lentes','Negros','Rojos','Azules']]
 if(page===0)html+='<div class="age"><label for="age">Edad del avatar</label><input type="number" inputmode="numeric" min="1" max="110" id="age" placeholder="Años" value="'+age+'"></div>'
 for(let i of [[0,4,6],[1,5],[2,3]][page]){
 let name=['Piel','Color de cabello','Suéter','Gorro','Contextura','Tipo de cabello','Lentes'][i]
 html+='<div class="field">'+name+'</div><div class="row">'
 choices[i].forEach((v,j)=>{html+='<button data-i="'+i+'" data-j="'+j+'" aria-label="'+name+' '+(i>=3?v:j+1)+'" aria-pressed="'+(style[i]===j)+'" class="'+(style[i]===j?'sel ':'')+(i>=3?'hat">'+v:'swatch" style="background:#'+v.toString(16).padStart(6,'0')+'">')+'</button>'})
 html+='</div>'}
 if(page===1&&style[3]!==3)html+='<button class="link" id="bare">Ver sin gorro</button>'
 modal('dress',html+'<div class="editFoot">'+btn('Al azar','randomize','','hat')+btn('Listo','ok','check')+'</div>')
 if($('#age'))$('#age').oninput=e=>{
 let n=e.target.value
 age=n?clamp(Math.round(Number(n)),1,110):''
 style[7]=!age?2:age<6?0:age<11?1:age<16?2:3
 dress()
 }
 dialog.querySelectorAll('[data-page]').forEach(el=>el.onclick=()=>{page=+el.dataset.page;wardrobe()})
 dialog.querySelectorAll('[data-i]').forEach(el=>el.onclick=()=>{
 let i=+el.dataset.i;style[i]=+el.dataset.j
 if(i===5)style[3]=3
 dress();tune([554]);wardrobe()})
 if($('#bare'))$('#bare').onclick=()=>{style[3]=3;dress();wardrobe()}
 $('#randomize').onclick=()=>{style=[...choices.map(a=>random(a.length)),style[7]];dress();wardrobe();ding()}
 $('#ok').onclick=()=>{ding();endDress()}
}
function endDress(){
 hero.position.copy(oldPose[0]);hero.rotation.y=oldPose[1];dress();hide()
 if(online){try{localStorage.setItem('look-'+roomID,JSON.stringify(style))}catch{};sendPose()}
 if(editLobby&&online&&!online.started)lobby()
 editLobby=false
}

$('#avatar').onclick=customize
function main(){
if(view)return
if(online)return online.started?drawOnline():lobby()
ding()
if(!state||state.turn===state.names.length){
 if(state)draft=state.names.join('\n')
 if(isFile)return setup()
 modal('mode',badge('users')+'<h2>¿Cómo quieren jugar?</h2><p>Invita a tu familia para que cada persona entre con su propio avatar.</p>'+btn('Crear sala con enlace','linkRoom','users')+btn('Compartir este dispositivo','samePhone','','link'))
 $('#linkRoom').onclick=invite;$('#samePhone').onclick=setup
}
else if(state.pending!=null)sealed()
else if(!state.ready)pass()
else papers()}
$('#start').onclick=$('#mail').onclick=main
function namesFrom(s){return s.split(/[,;\n]+/).map(n=>n.trim().replace(/\s+/g,' ')).filter(Boolean)}
function setup(){
modal('setup',title('Amigo secreto','¿Quiénes juegan?')+'<p>Escribe un nombre por línea o sepáralos con comas. Jugarán en ese orden, por turnos, en este dispositivo.</p><textarea aria-label="Nombres de los participantes" id="names" placeholder="Mamá&#10;Papá&#10;Lucía&#10;Andrés" maxlength="4000"></textarea><div id="count" aria-live="polite"></div>'+(!canSave?'<p>El navegador no guarda la partida. Evita recargar.</p>':'')+btn('Empezar sorteo'))
let field=$('#names');field.value=draft
function validate(){
draft=field.value;let a=namesFrom(draft),s=new Set(a.map(n=>n.toLocaleLowerCase('es').normalize('NFC')))
let err=a.length<2?'Agrega al menos 2 participantes.':a.some(n=>n.length>32)?'Usa nombres de hasta 32 caracteres.':s.size!==a.length?'Hay nombres repetidos. Agrega un apellido o apodo.':''
$('#count').textContent=err||a.length+' participantes';$('#count').style.color=err&&a.length>=2?'#b42132':''
$('#ok').disabled=!!err
return !err}
field.oninput=validate;validate()
dialog.insertAdjacentHTML('beforeend',btn('Crear sala con enlace','toRoom','users','link'));$('#toRoom').onclick=invite
$('#ok').onclick=()=>{if(!validate())return
let names=namesFrom(draft);state={names,round:Date.now(),turn:0,remaining:names.map((_,i)=>i),ready:false,pending:null,v:1}
save();ding();pass()}}
function pass(){
update()
let n=state.names[state.turn]
modal('pass',badge('gift')+title('Turno '+(state.turn+1)+' de '+state.names.length,'Le toca a '+n)+'<p>Pásale el dispositivo a <b>'+esc(n)+'</b>. Cuando sea tu turno, entra a la sala y toca la caja de papeles.</p>'+btn('Entrar a la sala')+btn('Reiniciar sorteo','reset','','link'),false)
$('#reset').onclick=reset
$('#ok').onclick=()=>{state.ready=true;save();stand();hero.position.set(-2.14,.12,1.95);hero.rotation.y=.22;jumping=0;hide();ding();say('Toca el sobre de la caja para elegir')}}
function random(n){
let a=new Uint32Array(1),max=4294967296-4294967296%n
do crypto.getRandomValues(a);while(a[0]>=max)
return a[0]%n}
function shuffle(a){for(let j=a.length-1;j>0;j--){let r=random(j+1);[a[r],a[j]]=[a[j],a[r]]}return a}
function choosePaper(turn,deck,index){
for(;;){
if(deck.every((id,j)=>id!==turn+(j+deck.length-index)%deck.length))return deck[index]
shuffle(deck)
}}
function papers(){
let a=shuffle([...state.remaining])
modal('papers',title('Turno de '+esc(state.names[state.turn]),a.length===1?'Tu papel está listo':'Elige un papel')+'<p>Abre tu sobre a solas para descubrir a quién le harás un regalo.</p><div id="papers">'+a.map((_,i)=>'<button class="paper" aria-label="Papel '+(i+1)+'">'+icon('mail')+'</button>').join('')+'</div>')
dialog.querySelectorAll('.paper').forEach((el,i)=>el.onclick=()=>{if(view!=='papers')return
state.pending=choosePaper(state.turn,a,i);save();tune([523,659,784]);sealed()})}
function sealed(){
modal('sealed',badge('mail')+title('Papel de '+esc(state.names[state.turn]),'¿Estás a solas?')+'<p>Asegúrate de que nadie más pueda ver la pantalla. Recuerda el nombre antes de pasar el dispositivo.</p>'+btn('Ver mi amigo secreto','ok','eye'),false)
$('#ok').onclick=reveal}
function reveal(){
tune([523,659,784,1047],.144)
modal('reveal',badge('gift')+title('Solo para '+esc(state.names[state.turn]),'Tu regalo es para…')+'<div id="secret">'+esc(state.names[state.pending])+'</div><p>Memoriza el nombre. Al ocultarlo, ya no podrás volver a verlo.</p>'+btn('Ocultar y continuar','ok','check'),false)
$('#ok').onclick=()=>{state.remaining=state.remaining.filter(id=>id!==state.pending);state.pending=null;state.turn++;state.ready=false;save();ding()
if(state.turn<state.names.length)pass();else finish()}}
function finish(){
update();tune([523,659,784,1047,0,784,1047],.16)
modal('finish',badge('check')+'<h2>¡Todos tienen su papel!</h2><p>Las '+state.names.length+' personas ya saben a quién regalar. Guarden el secreto hasta el intercambio.</p>'+btn('Volver a la sala','ok','gift')+btn('Nuevo sorteo','again','','link'),false)
$('#ok').onclick=()=>{hide();burst(hero,3,42);burst(table,3,42)};$('#again').onclick=()=>{draft=state.names.join('\n');setup()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&view==='reveal')sealed();if(document.hidden&&view==='mine')hide()})
window.addEventListener('pagehide',()=>{if(view==='reveal')sealed();else if(view==='mine')hide()})

const webRoot='https://navidad.example.com/'
const isFile=location.protocol==='file:'
const baseUrl=isFile?webRoot:location.origin+'/'
const inviteButton=$('#invite')
inviteButton.innerHTML=icon('users')+'Invitar'
inviteButton.onclick=invite
const errorBox='<div id="feedback" role="status"></div>'
function invite(){
 if(isFile){location.href=webRoot+'#crear';return}
 if(online)return lobby()
 entry(false)
}
function feedback(s){if($('#feedback'))$('#feedback').textContent=s;else say(s)}
function entry(join){
 modal('entry',badge('users')+title('Amigo secreto',join?'Entrar a la sala':'Crear una sala')+'<p>'+(join?'Elige un apodo que tu familia reconozca.':'Entra con tu apodo y comparte el enlace. Cada persona jugará desde su propio dispositivo.')+'</p><input id="onlineName" maxlength="24" autocomplete="off" placeholder="Tu nombre o apodo" aria-label="Tu nombre o apodo">'+errorBox+btn(join?'Entrar':'Crear y obtener enlace','ok','users')+'<p class="note">Vuelve desde este mismo navegador para recuperar tu papel. La sala dura 14 días.</p>'+btn('Volver al inicio','home','','link'),false)
 $('#home').onclick=leave
 if(!join)try{let prev=localStorage.getItem('ultima-sala');if(prev){dialog.insertAdjacentHTML('beforeend','<br>'+btn('Volver a mi última sala','resume','users','link'));$('#resume').onclick=()=>{location.href=baseUrl+'#sala='+prev}}}catch{}
 $('#onlineName').onkeydown=e=>{if(e.key==='Enter')$('#ok').click()}
 $('#ok').onclick=async()=>{
 let name=$('#onlineName').value.trim()
 if(!name)return feedback('Escribe tu nombre para entrar.')
 if(!join)roomID ||= crypto.randomUUID()
 try{
 playerKey=localStorage.getItem('player-'+roomID)||crypto.randomUUID()
 localStorage.setItem('player-'+roomID,playerKey)
 }catch{return feedback('Activa el almacenamiento del navegador para guardar tu lugar.')}
 await busy(async()=>{
 let data=await requestRoom(join?'join':'create',{name})
 history.replaceState(null,'','#sala='+roomID)
 localStorage.setItem('ultima-sala',roomID)
 enterRoom(data)
 lobby()
 })
 }
}
function leave(){location.replace(baseUrl+'?inicio=1')}
async function busy(fn){
 let old=view
 dialog.querySelectorAll('button').forEach(b=>b.disabled=true)
 try{await fn()}catch(e){feedback(e.message)}
 finally{if(old===view)dialog.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
async function requestRoom(op,extras={}){
 if(!wire.connected)wire.connect()
 let data
 try{data=await wire.timeout(9500).emitWithAck('room',{id:roomID,key:playerKey,op,...extras})}
 catch{throw Error('No hay conexión. Vuelve a intentarlo.')}
 if(data.error){let e=Error(data.error);e.status=data.status;throw e}
 return data
}
function pose(){
 return [+hero.position.x.toFixed(2),+hero.position.z.toFixed(2),+(hero.rotation.y%(2*PI)).toFixed(2),...style.slice(0,4),sitting?.45:jumping?+hero.position.y.toFixed(2):.125,sitting?1:0,...style.slice(4,8),...signalToy]
}
function enterRoom(data){
 online=data;readBook()
 style=[data.me%6,0,data.me%6,data.me%3,1,0,0,2]
 try{style=JSON.parse(localStorage.getItem('look-'+roomID))||style}catch{}
 if(style.length===4)style.push(1,0,0,2)
 dress()
 let spots=[[-2.14,1.95],[.1,-.4],[2.89,2.71],[-.07,3.48],[-2.44,-.85],[3.44,.45],[-1.5,3.69],[1.5,3.61]]
 for(let j=0;j<32;j++){
 let a=j%8*Math.PI/4+.17*Math.floor(j/8),r=1.65+Math.floor(j/8)*.65
 spots.push([-6.45+1.82*(j%8),4.62+1.63*Math.floor(j/8)])
 }
 let [x,z]=spots[data.me%spots.length]
 hero.position.set(x,.12,z)
 ready=true;roomStatus();syncGuests();reconnect()
}
function roomStatus(){
 liveBadge()
 let p=online.players,me=p[online.me],n=p.filter(x=>x.drawn).length
 $('#turn').hidden=false
 $('#turn').textContent=retrying?'Reconectando…':me.name+' · '+(online.started?(n===p.length?'¡Todos listos!':n+' de '+p.length+' papeles'):p.length+(p.length===1?' participante':' participantes'))
 $('#start').innerHTML=icon(online.started?'mail':'users')+(online.started?(me.drawn?'Mi papel':'Elegir papel'):'Ver sala')
 inviteButton.innerHTML=icon('users')+(online.started?'Mi sala':'Invitar')
}
function receive(data){
 if(data.rev<online.rev)return
 let started=!online.started&&data.started,done=online.players.some(p=>!p.drawn)&&data.players.every(p=>p.drawn)
 let change=online.rev!==data.rev
 delete data.secret
 let before=online.players.length
 online=data
 if(change)roomStatus()
 else liveBadge()
 syncGuests()
 if(data.players.length>before&&!view)say(data.players.at(-1).name+' entró a la sala')
 if(change&&view==='lobby')lobby()
 if(started){tune([554,740,880]);say('¡Ya puedes elegir tu papel!')}
 if(done){burst(table,3,32);burst(hero,3,32)}
}
const wire=io({autoConnect:false,transports:['websocket','polling'],tryAllTransports:true,reconnectionDelay:420,reconnectionDelayMax:4000,timeout:7000})
let ready=false,roomGone=false,lastPose='',lastPoseAt=0
function noRoom(){
 if(roomGone)return
 roomGone=true;wire.disconnect()
 modal('gone',badge('users')+'<h2>Sala no disponible</h2><p>Tu lugar ya no está disponible. Pide un nuevo enlace a tu familia.</p>'+btn('Volver al inicio'),false);$('#ok').onclick=leave
}
function sendPose(){
 if(!online||roomGone||!wire.connected||!ready||document.hidden||view==='dress')return
 const a=pose(),s=a.join(','),now=performance.now()
 if(s===lastPose&&now-lastPoseAt<4500)return
 lastPose=s;lastPoseAt=now
 wire.emit('move',a)
}
async function reconnect(){
 if(!online||roomGone||document.hidden)return
 if(!wire.connected){wire.connect();return}
 try{
  if(!ready){const r=await requestRoom('sync');ready=true;retrying=false;receive(r);roomStatus()}
  lastPose='';sendPose()
 }catch(e){
  if([403,404].includes(e.status))return noRoom()
  retrying=true;roomStatus();setTimeout(reconnect,1500)
 }
}
wire.on('disconnect',()=>{ready=false;if(online&&!roomGone){retrying=true;roomStatus()}})
wire.on('connect',()=>{if(online)reconnect()})
wire.on('gone',noRoom)
wire.on('roster',r=>{if(online&&!roomGone)receive(r)})
wire.on('motion',(rev,frames)=>{
 if(!online||rev!==online.rev||roomGone)return
 let changed=false,presence=false
 for(const [i,position] of frames){
  const p=online.players[i]
  if(!p||i===online.me)continue
  if(!!p.pose!==!!position)presence=true
  p.pose=position;changed=true
 }
 if(changed)syncGuests()
 if(presence)liveBadge()
})
setInterval(sendPose,55)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)reconnect()})
window.addEventListener('pagehide',()=>wire.disconnect())
window.addEventListener('pageshow',reconnect)
window.addEventListener('online',reconnect)

function liveBadge(){
 let bar=$('#presence')
 if(bar&&!roomGone){
 let n=online.players.filter((p,i)=>i===online.me||p.pose).length
 bar.textContent=retrying?'Reconectando…':n+' de '+online.players.length+' en línea'
 bar.classList.toggle('offline',retrying)
 online.players.forEach((p,i)=>{
 let indicator=dialog.querySelector('[data-online="'+i+'"]')
 if(!indicator)return
 let active=i===online.me||!!p.pose
 indicator.classList.toggle('idle',!active)
 indicator.title=active?'En línea':'Sin conexión reciente'
 indicator.ariaLabel=indicator.title
 })
 }
}

function lobby(){
 let a=online.players,host=online.me===0,started=online.started
 let url=baseUrl+'#sala='+roomID
 let names=a.map((p,i)=>'<div class="member"><i class="dot" role="img" data-online="'+i+'"></i><span>'+esc(p.name)+(i===online.me?' (tú)':'')+'</span><small>'+(p.drawn?'Papel elegido':i===0?'Anfitrión':started?'Por elegir':'En la sala')+'</small>'+(host&&!started&&i?'<button aria-label="Quitar a '+esc(p.name)+'" data-remove="'+i+'">'+icon('close')+'</button>':'')+'</div>').join('')
 modal('lobby',title('Sala familiar · '+a.length,started?'Sorteo de regalos':'Invita a tu familia')+(started?'<p class="note">El sorteo está cerrado a nuevos participantes.</p>':'<p class="note">Quien tenga el enlace podrá entrar hasta que empiece el sorteo.</p><input id="shareUrl" aria-label="Enlace de invitación" value="'+esc(url)+'" readonly>'+btn('Copiar enlace','copy','users',''))+'<div id="presence" aria-live="polite"></div><div id="members">'+names+'</div>'+errorBox+
 (!started&&host?'<p class="note">'+(a.length<2?'Espera a que entre alguien más.':'Revisa los nombres. Al empezar ya no podrán entrar más personas.')+'</p>'+(a.length>1?btn('Empezar sorteo','begin','gift'):''):!started?'<p class="note">Puedes explorar la sala mientras esperas a que empiece el sorteo.</p>':'')+
 btn('Mi avatar','lobbyAvatar','avatar','')+'<br>'+btn(started?(a[online.me].drawn?'Ver mi papel':'Elegir papel'):'Explorar la sala','ok',started?'mail':'','link')+'<br>'+btn('Salir al inicio','home','','link'))
 liveBadge()
 $('#lobbyAvatar').onclick=customize
 $('#home').onclick=leave
 $('#ok').onclick=()=>{hide();if(started)drawOnline()}
 if($('#copy')){
 $('#shareUrl').onclick=e=>e.target.select()
 $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(url);$('#copy').innerHTML=icon('check')+'¡Enlace copiado!'}catch{$('#shareUrl').select();feedback('Copia el enlace seleccionado para compartirlo.')}}}
 if($('#begin'))$('#begin').onclick=()=>busy(async()=>{let r=await requestRoom('start',{slot:a.length,rev:online.rev});receive(r);hide();say('¡Elige tu papel en la caja!')})
 dialog.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{let i=+b.dataset.remove;modal('remove',title('Revisar lista','¿Quitar a '+a[i].name+'?')+errorBox+btn('Quitar de la sala')+btn('Cancelar','cancel','','link'),false)
 $('#cancel').onclick=lobby;$('#ok').onclick=()=>busy(async()=>{receive(await requestRoom('remove',{remove:i,name:a[i].name}));lobby()})})
}
function drawOnline(){
 let p=online.players[online.me]
 if(p.drawn)return openOnline()
 let count=online.players.filter(x=>!x.drawn).length
 modal('envelopes',title('Para '+esc(p.name),'Elige tu papel')+'<p>Elige un sobre y ábrelo en privado.</p><div id="papers">'+Array.from({length:count},(_,i)=>'<button class="paper" aria-label="Papel '+(i+1)+'">'+icon('mail')+'</button>').join('')+'</div>'+errorBox)
 dialog.querySelectorAll('.paper').forEach((b,slot)=>b.onclick=()=>busy(async()=>{
 receive(await requestRoom('draw',{slot}));ding();openOnline()
 }))
}
function openOnline(){
 modal('openOnline',badge('mail')+title('Papel de '+esc(online.players[online.me].name),'¿Estás a solas?')+'<p>Solo tu dispositivo puede abrir este papel. Evita compartir la pantalla.</p>'+errorBox+btn('Ver mi amigo secreto','ok','eye'))
 $('#ok').onclick=()=>busy(async()=>{
 let r=await requestRoom('open')
 if(view!=='openOnline'||document.hidden||!r.secret)return
 modal('mine',badge('gift')+'<h2>Tu regalo es para…</h2><div id="secret">'+esc(r.secret)+'</div><p>Podrás consultar tu papel en este navegador con el mismo enlace.</p>'+btn('Ocultar','ok','check'))
 $('#ok').onclick=hide;tune([523,659,784,1047])
 })
}
function syncGuests(){
 let keep=new Set()
 online.players.forEach((p,i)=>{
 if(i===online.me||!p.pose)return
 let [x,z,a]=p.pose,outfit=[...p.pose.slice(3,7),...p.pose.slice(9,13)],k=p.name;keep.add(k)
 let obj=guests.get(k)
 if(!obj){
 let root=group(scene,x,.125,z,a),doll=group(root)
 let map=paint(384,72,c=>{c.fillStyle='#3b1926d9';c.beginPath();c.roundRect(0,0,384,72,35);c.fill();c.font='800 39px Nunito,sans-serif';c.textAlign='center';c.fillStyle='#fff5da';c.fillText(k,192,49,345)})
 let tag=add(root,new T.Sprite(new T.SpriteMaterial({map,depthWrite:false})),0,3.34,0)
 tag.scale.set(2.24,.42,1);root.scale.setScalar(.72)
 obj={root,doll,tag};guests.set(k,obj)
 }
 if(obj.fit!==outfit.join()){freeGuest(obj);obj.joints=dress(obj.doll,outfit);obj.doll.traverse(m=>{if(m.isGroup)batch(m)});obj.fit=outfit.join();obj.tag.position.y=3.34*obj.doll.scale.y}
 remoteToy(obj,p.pose);obj.x=x;obj.z=z;obj.a=a;obj.y=p.pose[7]??.125;obj.seated=!!p.pose[8]
 })
 for(let [k,o] of guests)if(!keep.has(k)){scene.remove(o.root);freeGuest(o);o.tag.material.map.dispose();o.tag.material.dispose();guests.delete(k)}
}
function freeGuest(o){
 o.doll.traverse(m=>{if(m.isMesh&&m.material.vertexColors){m.geometry.dispose();m.material.dispose()}})
}
function moveGuests(dt){
 for(let o of guests.values()){
 let p=o.root.position,x=o.x,z=o.z
 o.root.visible=view!=='dress'
 let f=1-Math.exp(-dt*12),d=Math.hypot(p.x-x,p.z-z)
 p.x+=(x-p.x)*f;p.z+=(z-p.z)*f
 let sway=Math.min(1,d*5),step=sin(time*12),high=o.y>.22&&!o.seated
 p.y+=(o.y+.05*sway*Math.abs(step)-p.y)*f
 o.root.rotation.y+=Math.atan2(sin(o.a-o.root.rotation.y),cos(o.a-o.root.rotation.y))*f
 for(let {leg,arm,s} of o.joints){
 leg.rotation.x=o.seated?-1.42:high?s*.47:s*.69*step*sway
 arm.rotation.x=-leg.rotation.x*.62
 arm.rotation.z=s*(high?2.39:.127+.043*sin(time*3))
 }
 }
}
const coinSVG='<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="21" r="17" fill="#df8313" stroke="#9b5215" stroke-width="2"/><circle cx="20" cy="18" r="16" fill="#ffca29" stroke="#ffea7a" stroke-width="3"/><path d="m20 7 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#e27f08"/></svg>'
const petSVG='<svg viewBox="0 0 46 42" aria-hidden="true" fill="currentColor"><ellipse cx="7" cy="17" rx="5" ry="7" transform="rotate(-22 7 17)"/><ellipse cx="17" cy="9" rx="5" ry="7"/><ellipse cx="30" cy="9" rx="5" ry="7"/><ellipse cx="39" cy="17" rx="5" ry="7" transform="rotate(22 39 17)"/><path d="M10 29Q23 6 36 29Q42 43 26 38Q23 36 19 38Q4 43 10 29"/></svg>'
const snacks=[
 '<svg viewBox="0 0 64 50" aria-hidden="true"><g transform="rotate(-22 32 25)" stroke="#884818" stroke-width="3"><path fill="#ffbf65" d="M19 17H45C46 2 68 13 57 25C68 38 46 47 45 33H19C18 47-4 38 7 25C-4 13 18 2 19 17Z"/><path d="M24 25h.2m8 0h.2m8 0h.2" stroke-width="4" stroke-linecap="round"/></g></svg>',
 '<svg viewBox="0 0 64 50" aria-hidden="true"><path fill="#6ad1e8" stroke="#175779" stroke-width="3" stroke-linejoin="round" d="M17 19Q41 -6 61 25Q41 56 17 31L3 40L7 25L3 10Z"/><path d="M35 14Q25 25 35 36" fill="none" stroke="#278fba" stroke-width="4"/><circle fill="#213149" cx="46" cy="22" r="3"/></svg>']
const qIcons=[petSVG,'<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#ffc569" stroke="#995227" stroke-width="2.5"/><path d="M15 11h.1M26 16h.1M11 22h.1M22 28h.1M31 24h.1" stroke="#713726" stroke-width="5" stroke-linecap="round"/></svg>','<svg viewBox="0 0 40 40" aria-hidden="true" fill="currentColor"><path d="M10 8L34 3V29H30V13L14 16V33H10Z"/><ellipse cx="8" cy="32" rx="7" ry="5"/><ellipse cx="28" cy="28" rx="7" ry="5"/></svg>']
const missions=[
 {label:'¡A comer!',desc:'Dale una galleta a cada perrito y un pescado al gato.',goal:4,tip:5},
 {label:'Una tarde de Navidad',desc:'Toca el horno para hacer galletas y la corona para poner música.',goal:2,tip:3},
 {label:'Un concierto para la abuela',desc:'Toca cuatro teclas diferentes del xilófono.',goal:4,tip:4}
]
let bookID='',book,feeding=false,selected=0,foodDrag=null,readyTip=false,coinFlight=0
const records=new Map()
const storageKey=()=> online?'propinas-sala-'+roomID+'-'+playerKey.slice(-8):
 state&&state.turn<state.names.length?'propinas-turno-'+(state.round||'local')+'-'+state.turn:'propinas-casa'
function readBook(){
 const id=storageKey()
 if(id!==bookID){
 bookID=id
 let saved
 try{saved=JSON.parse(localStorage.getItem(id))}catch{}
 book=records.get(id)||saved||{marks:[0,0,0],claimed:0}
 records.set(id,book)
 }
 renderCoins()
}
function saveBook(){
 try{localStorage.setItem(bookID,JSON.stringify(book))}catch{}
 renderCoins()
}
function numDone(i){return Math.min(missions[i].goal,book.marks[i].toString(2).replaceAll('0','').length)}
function finished(i){return numDone(i)===missions[i].goal}
function paid(i){return !!(book.claimed&(1<<i))}
function total(){return missions.reduce((sum,q,i)=>sum+(paid(i)?q.tip:0),0)}
function renderCoins(){
 readyTip=missions.some((q,i)=>finished(i)&&!paid(i))
 $('#balance').textContent=total()
 $('#wallet').classList.toggle('earned',readyTip)
 $('#wallet').ariaLabel='Misiones de la abuelita. '+total()+' monedas'+(readyTip?'. Hay una propina lista.':'')
 $('#grannyMark').innerHTML=readyTip?coinSVG:book.claimed===7?'♥':'!'
 $('#grannyMark').classList.toggle('earned',readyTip)
 $('#grannyMark').title=readyTip?'Recoger la propina':'Hablar con la abuelita'
}
function markMission(i,n){
 if(finished(i)||book.marks[i]&(1<<n))return
 book.marks[i]|=1<<n
 saveBook()
 if(finished(i)){
  greetTime=time
  tune([784,988,1175,1568],.104,.045)
  say('¡Misión cumplida! Ve por tu propina con la abuelita.')
 }else if(i!==0)say(missions[i].label+' · '+numDone(i)+' de '+missions[i].goal)
}
function grannyDialog(){
 readBook()
 greetTime=time
 tune([523,659],.115,.046)
 let all=book.claimed===7
 let hi=all?'¡Gracias, corazón!':readyTip?'¡Qué bien lo hiciste!':'¿Me ayudas, cariño?'
 let text=all?'Completaste mis tres encargos y ganaste '+total()+' monedas. ¡Ven a visitarme cuando quieras!':readyTip?'Te guardé una propina. ¡Te la ganaste!':'Elige una misión. Cuando termines, vuelve por tu propina.'
 const rows=missions.map((q,i)=>{
  let done=finished(i),claimed=paid(i)
  return '<button class="quest '+(claimed?'paid':done?'done':'')+'" data-task="'+i+'" '+(claimed?'disabled':'')+'><span class="questIcon">'+qIcons[i]+'</span><span class="questText"><strong>'+q.label+'</strong><span>'+q.desc+'</span><small>'+(claimed?'Propina recibida':done?'¡Recoger propina!':numDone(i)+' de '+q.goal+' · Jugar')+'</small></span><span class="amount">'+(claimed?icon('check'):'+'+q.tip+coinSVG)+'</span></button>'
 }).join('')
 modal('granny','<div class="eyebrow">La abuelita</div><h2>'+hi+'</h2><p>'+text+'</p><div class="questList">'+rows+'</div><div class="purse">'+coinSVG+'<b>'+total()+'</b> monedas del juego</div>'+btn('Volver a la sala','leaveGran','','link'))
 $('#leaveGran').onclick=hide
 dialog.querySelectorAll('[data-task]').forEach(b=>b.onclick=()=>{
  if(view!=='granny')return
  const i=+b.dataset.task
  if(paid(i))return
  if(finished(i)){
   book.claimed|=1<<i;saveBook();hide();greetTime=time
   celebrate(missions[i].tip)
   return
  }
  hide()
  stand();hero.position.set(-2.14,.12,1.95);hero.rotation.y=.22;jumping=0
  wide=i===2||innerWidth<innerHeight||innerHeight<550;setZoom()
  if(i===0)openFood()
  else if(i===1)say(book.marks[1]===1?'Toca la corona sobre la chimenea':book.marks[1]===2?'Toca el horno rojo':missions[i].desc)
  else say(missions[i].desc)
 })
}
function celebrate(n){
 const dest=$('#wallet').getBoundingClientRect(),from=$('#grannyMark').getBoundingClientRect()
 burst(gran,2.87,20)
 for(let i=0;i<n;i++){
  const m=document.createElement('span');m.className='tipCoin';m.innerHTML=coinSVG;document.body.append(m)
  let x=clamp(from.left,15,innerWidth-40),y=clamp(from.top,80,innerHeight-72)
  const fx=m.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate('+(x+58+24*i)+'px,'+(y-80)+'px) scale(1.24)',offset:.35},{transform:'translate('+dest.left+'px,'+dest.top+'px) scale(.6)'}],{duration:780,delay:i*100,easing:'ease-in-out',fill:'both'})
  fx.onfinish=()=>m.remove()
 }
 tune([659,784,988,1175,1568],.114)
 say('¡La abuelita te dio '+n+' monedas! Ya tienes '+total()+'.')
}
$('#grannyMark').onclick=$('#wallet').onclick=grannyDialog
$('#wallet').innerHTML=coinSVG+'<span id="balance">0</span><span class="taskName">Misiones</span>'
$('#food').innerHTML=petSVG+'<span>Comida</span>'
const petTargets=pets.map((g,i)=>{
 let m=document.createElement('button');m.className='petTarget';m.hidden=true;m.ariaLabel='Alimentar a '+g.userData.label
 m.onclick=()=>feed(i)
 $('#hud').append(m)
 return m
})
function openFood(){
 if(hero.position.x>5.1)visitTable(false)
 if(view)return
 feeding=true
 selected=(book.marks[0]&7)===7&&!finished(0)?1:0
 clearKeys()
 $('#hud').classList.add('feeding')
 $('#menuFood').hidden=false;$('#tip').hidden=true
 if(pets.some(g=>{let v=g.position.clone().project(cam);return Math.abs(v.x)>.92||v.y<-.69})){wide=true;setZoom()}
 snackUI()
}
function closeFood(){
 feeding=false;foodDrag=null
 $('#carried').hidden=true;$('#menuFood').hidden=true
 $('#hud').classList.remove('feeding')
 petTargets.forEach(el=>el.hidden=true)
}
function snackUI(){
 for(let i=0;i<2;i++)$('#snack'+i).setAttribute('aria-pressed',String(i===selected))
 $('#foodHint').textContent=selected?'Pescado para el gatito':'Galletas para los perritos'
 $('#fedCount').textContent=numDone(0)+'/4'
 petTargets.forEach((m,i)=>{
  const fed=book.marks[0]&(1<<i)
  m.innerHTML=fed?icon('check'):snacks[+(i===3)]
  m.classList.toggle('fed',!!fed)
  m.classList.toggle('wanted',!fed&&selected===+(i===3))
  m.hidden=!feeding
 })
}
function feed(i,remote=false){
 if(!remote&&selected!==+(i===3)){
  say(i===3?'El gatito quiere pescado':'El perrito quiere una galleta')
  tune([349,294]);return
 }
 meals[i].start=time
 if(i<3)dogs.get(pets[i]).bark=-8
 else catTime=-8
 tune([392,0,440,0,660,880],.096,.047,'triangle')
 if(remote)return
 if(online){signalToy=[1+random(999999),400+i,0,0];sendPose()}
 const wasDone=finished(0)
 const another=!!(book.marks[0]&(1<<i))
 markMission(0,i)
 if(!wasDone&&finished(0)){snackUI();closeFood();return}
 if(!another&&!wasDone){
  if(i===3)selected=0
  if((book.marks[0]&7)===7)selected=1
 }
 snackUI()
}
function locateFood(e){
 pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
 ray.setFromCamera(pointer,cam)
 const h=ray.intersectObjects(pets,true).find(h=>h.object.isMesh&&!h.object.material.transparent)
 if(h){let g=h.object;while(g&&!pets.includes(g))g=g.parent;if(g)return pets.indexOf(g)}
 let closest=-1,min=innerWidth<740?44:64
 petTargets.forEach((m,i)=>{
  let r=m.getBoundingClientRect(),d=Math.hypot(e.clientX-r.left-r.width*.5,e.clientY-r.top-r.height*.5)
  if(d<min){min=d;closest=i}
 })
 return closest
}
function pin(m,v){
 v.project(cam)
 const x=(1+v.x)*innerWidth/2,y=(1-v.y)*innerHeight/2
 m.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-50%)'
 m.style.visibility=(v.z>1||x<0||y<0||x>innerWidth||y>innerHeight)?'hidden':'visible'
}
function familyHUD(){
 pin($('#grannyMark'),V(-5.05,3.63,1.88))
 if(feeding)petTargets.forEach((m,i)=>{
  const g=pets[i],p=g.position
  pin(m,V(p.x+(i===3?-.35:0),p.y+[2.28,2.28,2.65,2.55][i],p.z+.14))
 })
}
$('#food').onclick=openFood
$('#closeFood').onclick=closeFood
$('#closeFood').innerHTML=icon('close')
for(let i=0;i<2;i++){
 const b=$('#snack'+i)
 b.innerHTML=snacks[i]+(i?'Pescado':'Galleta')
 b.onpointerdown=e=>{
  if(foodDrag)return
  selected=i;snackUI()
  foodDrag={id:e.pointerId,x:e.clientX,y:e.clientY}
  b.setPointerCapture(e.pointerId)
  $('#carried').innerHTML=snacks[i]
 }
 b.onpointermove=e=>{
  if(foodDrag?.id!==e.pointerId)return
  if(Math.hypot(e.clientX-foodDrag.x,e.clientY-foodDrag.y)<6)return
  foodDrag.moved=true
  $('#carried').hidden=false
  $('#carried').style.transform='translate('+e.clientX+'px,'+e.clientY+'px) translate(-50%,-62%)'
 }
 b.onpointerup=e=>{
  if(foodDrag?.id!==e.pointerId)return
  const moved=foodDrag.moved;foodDrag=null;$('#carried').hidden=true
  if(moved){
   const index=locateFood(e)
   if(index!==-1)feed(index)
   else say('Suelta la comida sobre una mascota')
  }
 }
 b.onclick=e=>{if(e.detail===0){selected=i;snackUI()}}
 b.onlostpointercapture=()=>{foodDrag=null;$('#carried').hidden=true}
}


update()
const music=$('#music'),radio=$('#radio'),player=$('#player'),handle=$('#handle')
let instrument=null,playTimer=0,heldRadio
music.innerHTML=qIcons[2]+'<span>Música</span>'
$('#stopRadio').innerHTML=icon('close')
function setRadioPos(x,y){
 radio.style.left=clamp(x,3,innerWidth-radio.offsetWidth-3)+'px'
 radio.style.top=clamp(y,3,innerHeight-radio.offsetHeight-3)+'px'
}
handle.onpointerdown=e=>{
 let b=radio.getBoundingClientRect()
 heldRadio=[e.clientX-b.left,e.clientY-b.top]
 handle.setPointerCapture(e.pointerId)
}
handle.onpointermove=e=>{if(heldRadio)setRadioPos(e.clientX-heldRadio[0],e.clientY-heldRadio[1])}
handle.onlostpointercapture=()=>heldRadio=null
window.addEventListener('resize',()=>{if(!radio.hidden)setRadioPos(radio.offsetLeft,radio.offsetTop)})
function stopMusic(){
 player.replaceChildren();radio.hidden=true
 if(instrument){instrument.disconnect();instrument=null}
 clearInterval(playTimer)
 music.setAttribute('aria-pressed','false')
 music.title='Música · Los Toribianitos'
 music.innerHTML=qIcons[2]+'<span>Música</span>'
}
function playCarol(){
 stopMusic();unlock()
 if(!ctx||muted)return
 music.setAttribute('aria-pressed','true')
 music.innerHTML=qIcons[2]+'<span>Pausar</span>'
 music.title='Detener Noche de paz'
 say('Noche de paz · Instrumental')
 instrument=ctx.createGain();instrument.connect(ctx.destination)
 // Noche de paz, melodía tradicional en compás de 6/8
 const line=[
 [67,69,67,64],[67,69,67,64],[74,74,71],[72,72,67],
 [69,69,72,71,69],[67,69,67,64],[69,69,72,71,69],[67,69,67,64],
 [74,74,77,74,71],[72,76],[72,67,64,67,65,62],[60]]
 const chords=[[48,55,64],[48,55,64],[43,53,62],[48,55,64],[41,53,60],[48,55,64],[41,53,60],[48,55,64],[43,53,62],[48,55,64],[48,55,64],[48,55,64]]
 const durations={1:[12],2:[6,6],3:[4,2,6],4:[3,1,2,6],5:[4,2,3,1,2],6:[3,1,2,3,1,2]}
 function note(n,t,d,v){
  let o=ctx.createOscillator(),a=ctx.createGain()
  o.frequency.value=440*2**((n-69)/12)
  a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+.022);a.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.connect(a);a.connect(instrument);o.start(t);o.stop(t+d+.01)
 }
 let idx=0,at=ctx.currentTime+.1
 function schedule(){
  if(!instrument||at>ctx.currentTime+.6)return
  const row=line[idx],beat=.285
  at=Math.max(at,ctx.currentTime+.03)
  let t=at
  row.forEach((n,i)=>{const d=durations[row.length][i]*beat;note(n,t,d+1,.051);note(n+12,t,.75,.009);t+=d})
  for(let i=0;i<6;i++)note(idx===10&&i>=3?[43,53,62][i%3]:chords[idx][i%3],at+i*beat*2,1.9,.022)
  idx=(idx+1)%line.length;at+=beat*12
 }
 schedule();playTimer=setInterval(schedule,200)
}
music.onclick=()=>{
 if(instrument||!radio.hidden){stopMusic();return}
 if(muted)$('#sound').click()
 if(isFile)return playCarol()
 radio.hidden=false;music.title='Detener la música'
 music.setAttribute('aria-pressed','true')
 const f=document.createElement('iframe')
 f.title='Cholito Jesús · Los Toribianitos'
 f.referrerPolicy='origin'
 f.allow='autoplay; encrypted-media; picture-in-picture'
 f.src='https://www.youtube-nocookie.com/embed/7OkFt1SMPlU?autoplay=1&loop=1&playlist=7OkFt1SMPlU&playsinline=1&rel=0&hl=es'
 player.replaceChildren(f)
 setRadioPos(innerWidth-radio.offsetWidth-15,innerWidth<791||innerHeight<550?117:160)
}
$('#stopRadio').onclick=stopMusic
$('#instrument').onclick=playCarol
$('#sound').addEventListener('click',()=>{if(muted)stopMusic()})

async function boot(){
 if(!isFile&&location.hash==='#crear')return entry(false)
 if(!isFile&&location.hash.startsWith('#sala=')){
 roomID=location.hash.slice(6)
 try{playerKey=localStorage.getItem('player-'+roomID)}catch{}
 if(!playerKey)return entry(true)
 modal('loading',badge('users')+'<h2>Entrando a la sala…</h2>',false)
 try{let data=await requestRoom('sync');enterRoom(data);hide();if(!online.started)lobby()}
 catch(e){if(e.status===403)return entry(true)
 modal('err',badge('users')+'<p>'+esc(e.message)+'</p>'+btn('Reintentar')+btn('Volver al inicio','home','','link'),false);$('#ok').onclick=boot;$('#home').onclick=leave}
 return
 }
 if(state&&state.turn<state.names.length){if(state.pending!=null)sealed();else pass()}
}
window.addEventListener('hashchange',()=>location.reload())
boot()
