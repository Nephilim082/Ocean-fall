import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x79cde5);
scene.fog = new THREE.Fog(0x79cde5, 45, 150);
const camera = new THREE.PerspectiveCamera(72, innerWidth/innerHeight, .1, 300);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xc9f3ff,0x31596b,2.0));
const sun = new THREE.DirectionalLight(0xffedcf,2.5); sun.position.set(-25,35,12); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);

const waterGeo = new THREE.PlaneGeometry(300,300,100,100);
waterGeo.rotateX(-Math.PI/2);
const waterMat = new THREE.MeshStandardMaterial({color:0x087fa5,roughness:.32,metalness:.12});
const water = new THREE.Mesh(waterGeo,waterMat); water.position.y=-.35; scene.add(water);
const waterPos=waterGeo.attributes.position;
const raft = new THREE.Group(); scene.add(raft);
const woodMat = new THREE.MeshStandardMaterial({color:0x9a6337,roughness:.85});
const trimMat = new THREE.MeshStandardMaterial({color:0x53351f});
function floorTile(x,z){const g=new THREE.Group();const base=new THREE.Mesh(new THREE.BoxGeometry(3,.35,3),woodMat);base.position.y=0;base.castShadow=true;base.receiveShadow=true;g.add(base);for(let i=-1;i<=1;i++){const plank=new THREE.Mesh(new THREE.BoxGeometry(.07,.37,2.9),trimMat);plank.position.set(i*.95,.02,0);g.add(plank)}g.position.set(x,.1,z);raft.add(g)}
for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)floorTile(x*3,z*3);
const barrelMat=new THREE.MeshStandardMaterial({color:0x385d68,roughness:.5});
for(let i=0;i<8;i++){const b=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.75,12),barrelMat);b.position.set((i%4-1.5)*2.5,-.35, i<4?-4.9:4.9);raft.add(b)}
const player={x:0,z:0,yaw:0,pitch:0};
camera.position.set(0,2.2,5);
let locked=false, keys={}, ws, myId=null, remotes=new Map(), resources={wood:12,plastic:8,scrap:4}, pieces=[];\nlet joy={x:0,y:0}, lookTouch=null;
const matPlayer=new THREE.MeshStandardMaterial({color:0xf0b36b});
function makeRemote(p){const group=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.8,4,8),new THREE.MeshStandardMaterial({color:p.color||0x55bb99}));body.position.y=.85;group.add(body);scene.add(group);group.position.set(p.x,0,p.z);remotes.set(p.id,group)}
function connect(){const proto=location.protocol==="https:"?"wss":"ws";ws=new WebSocket(`${proto}://${location.host}`);ws.onopen=()=>{document.getElementById("status").textContent="متصل بالسيرفر";};ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.type==="welcome"){myId=m.id;(m.players||[]).forEach(makeRemote);resources=m.resources||resources;(m.raft||[]).forEach(addPiece);updateResources()}if(m.type==="join"){makeRemote(m.player);count()}if(m.type==="leave"){const r=remotes.get(m.id);if(r)scene.remove(r);remotes.delete(m.id);count()}if(m.type==="move"){let r=remotes.get(m.player.id);if(!r){makeRemote(m.player);r=remotes.get(m.player.id)}r.position.set(m.player.x,0,m.player.z)}if(m.type==="chat")addChat(m.name,m.text);if(m.type==="resources"||m.type==="built"){resources=m.resources;updateResources();if(m.piece)addPiece(m.piece)}};ws.onclose=()=>{document.getElementById("status").textContent="انقطع الاتصال";setTimeout(connect,2500)}}
connect();
function count(){document.getElementById("count").textContent=(remotes.size+1)+" / 20"}
function updateResources(){for(const k of ["wood","plastic","scrap"])document.getElementById(k).textContent=resources[k]??0}
function addPiece(p){if(pieces.some(x=>x.id===p.id))return;pieces.push(p);const g=new THREE.Group();if(p.kind==="floor"){const m=new THREE.Mesh(new THREE.BoxGeometry(3,.35,3),woodMat);m.castShadow=true;g.add(m)}else if(p.kind==="lamp"){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,2),trimMat);pole.position.y=1;g.add(pole);const light=new THREE.PointLight(0xffd18a,2,9);light.position.y=2;g.add(light)}else{const crate=new THREE.Mesh(new THREE.BoxGeometry(1.2,1,1.2),new THREE.MeshStandardMaterial({color:0x79502e}));crate.position.y=.5;g.add(crate)}g.position.set(p.x,.35,p.z);raft.add(g)}
const pickups=[];
function pickup(x,z,color,kind){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.42,1),new THREE.MeshStandardMaterial({color,roughness:.5}));m.position.set(x,.55,z);m.userData.kind=kind;scene.add(m);pickups.push(m)}
for(let i=0;i<28;i++){const a=Math.random()*Math.PI*2,r=7+Math.random()*28;pickup(Math.cos(a)*r,Math.sin(a)*r,[0xb68a55,0xd9e6e8,0x78858c][i%3],["wood","plastic","scrap"][i%3])}
const island=new THREE.Group();scene.add(island);const sand=new THREE.Mesh(new THREE.CylinderGeometry(8,10,1.8,32),new THREE.MeshStandardMaterial({color:0xc9b77e}));sand.position.set(32,-.3,-32);island.add(sand);for(let i=0;i<7;i++){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.2,.35,3,7),new THREE.MeshStandardMaterial({color:0x76502c}));trunk.position.set(29+Math.random()*7,1,-35+Math.random()*7);island.add(trunk);const leaves=new THREE.Mesh(new THREE.SphereGeometry(1.7,8,6),new THREE.MeshStandardMaterial({color:0x39875a}));leaves.position.copy(trunk.position).add(new THREE.Vector3(0,2,0));island.add(leaves)}
let lastSend=0;
function notify(t){const n=document.getElementById("notice");n.textContent=t;n.style.opacity=1;clearTimeout(notify.timer);notify.timer=setTimeout(()=>n.style.opacity=0,1700)}
renderer.domElement.addEventListener("click",()=>{if(document.activeElement!==document.getElementById("chatInput"))renderer.domElement.requestPointerLock()});
document.addEventListener("pointerlockchange",()=>locked=document.pointerLockElement===renderer.domElement);
document.addEventListener("mousemove",e=>{if(locked){player.yaw-=e.movementX*.002;player.pitch=Math.max(-1.1,Math.min(1.1,player.pitch-e.movementY*.002))}});
const stickBase=document.getElementById("stickBase"), stickKnob=document.getElementById("stickKnob");
let stickPointer=null;
stickBase.addEventListener("pointerdown",e=>{e.preventDefault();stickPointer=e.pointerId;stickBase.setPointerCapture(e.pointerId);moveStick(e)});
stickBase.addEventListener("pointermove",e=>{if(e.pointerId===stickPointer){e.preventDefault();moveStick(e)}});
function moveStick(e){const r=stickBase.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=42,len=Math.hypot(dx,dy)||1;if(len>max){dx=dx/len*max;dy=dy/len*max}joy.x=dx/max;joy.y=dy/max;stickKnob.style.transform=`translate(${dx}px,${dy}px)`}
function releaseStick(e){if(e.pointerId===stickPointer){stickPointer=null;joy.x=0;joy.y=0;stickKnob.style.transform="translate(0,0)"}}
stickBase.addEventListener("pointerup",releaseStick);stickBase.addEventListener("pointercancel",releaseStick);
renderer.domElement.addEventListener("pointerdown",e=>{if(e.pointerType==="touch"){lookTouch={id:e.pointerId,x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId)}});
renderer.domElement.addEventListener("pointermove",e=>{if(lookTouch&&e.pointerId===lookTouch.id){const dx=e.clientX-lookTouch.x,dy=e.clientY-lookTouch.y;player.yaw-=dx*.006;player.pitch=Math.max(-1.1,Math.min(1.1,player.pitch-dy*.006));lookTouch.x=e.clientX;lookTouch.y=e.clientY}});
renderer.domElement.addEventListener("pointerup",e=>{if(lookTouch&&e.pointerId===lookTouch.id)lookTouch=null});
renderer.domElement.addEventListener("pointercancel",()=>lookTouch=null);
document.getElementById("collectBtn").addEventListener("click",collect);
document.getElementById("buildBtn").addEventListener("click",build);
document.addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="KeyE")collect();if(e.code==="KeyB")build();if(e.code==="Escape")document.exitPointerLock()});
document.addEventListener("keyup",e=>keys[e.code]=false);
function collect(){let nearest=null,dist=3;for(const p of pickups){const d=Math.hypot(p.position.x-player.x,p.position.z-player.z);if(d<dist){dist=d;nearest=p}}if(nearest){const kind=nearest.userData.kind;scene.remove(nearest);pickups.splice(pickups.indexOf(nearest),1);if(ws?.readyState===1)ws.send(JSON.stringify({type:"collect",kind}));notify("جمعت مورد: "+kind)}else notify("اقترب من مورد أولاً")}
function build(){if(resources.wood<3||resources.plastic<1){notify("تحتاج 3 خشب و1 بلاستيك");return}const x=Math.round((player.x+Math.sin(player.yaw)*4)/3)*3,z=Math.round((player.z+Math.cos(player.yaw)*4)/3)*3;if(ws?.readyState===1)ws.send(JSON.stringify({type:"build",kind:"floor",x,z}));notify("تم إرسال طلب البناء")}
function addChat(name,text){const p=document.createElement("p");p.textContent=name+": "+text;document.getElementById("messages").append(p);document.getElementById("messages").scrollTop=99999}
document.getElementById("chatForm").addEventListener("submit",e=>{e.preventDefault();const input=document.getElementById("chatInput"),text=input.value.trim();if(text&&ws?.readyState===1){ws.send(JSON.stringify({type:"chat",name:"Survivor",text}));input.value=""}});
function animate(t){requestAnimationFrame(animate);const dt=Math.min(.04,(t-(animate.last||t))/1000);animate.last=t;
const forward=(keys.KeyW?1:0)-(keys.KeyS?1:0)-joy.y,side=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x;const speed=7;player.x+=(-Math.sin(player.yaw)*forward+Math.cos(player.yaw)*side)*speed*dt;player.z+=(-Math.cos(player.yaw)*forward-Math.sin(player.yaw)*side)*speed*dt;
camera.position.set(player.x,2.0,player.z);camera.rotation.order="YXZ";camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;
const pos=waterGeo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);pos.setY(i,Math.sin(x*.12+t*.0007)*.11+Math.cos(z*.1+t*.0005)*.09)}pos.needsUpdate=true;waterGeo.computeVertexNormals();
for(const p of pickups)p.rotation.y+=dt;
if(t-lastSend>100){lastSend=t;if(ws?.readyState===1)ws.send(JSON.stringify({type:"move",x:player.x,z:player.z,yaw:player.yaw}))}
renderer.render(scene,camera)}
requestAnimationFrame(()=>{document.getElementById("loading").style.display="none";animate(0)});
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
