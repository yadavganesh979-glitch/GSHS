import * as THREE from 'three';
import {RedSmile} from './monster.js';

const $=s=>document.querySelector(s), root=$('#game'), obj=$('#objective'), hpLabel=$('#health');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x03050a);scene.fog=new THREE.FogExp2(0x03050a,.031);
const camera=new THREE.PerspectiveCamera(74,innerWidth/innerHeight,.1,100);camera.position.set(0,1.7,11);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;root.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0x7788aa,0x17100b,.48));
const playerLamp=new THREE.SpotLight(0xffe4b2,42,23,Math.PI/7,.45,1.3);playerLamp.position.set(0,0,0);playerLamp.target.position.set(0,0,-1);camera.add(playerLamp,playerLamp.target);scene.add(camera);
const mat=(c,e=0)=>new THREE.MeshStandardMaterial({color:c,roughness:.88,emissive:e});
const wallMat=mat(0x343d4a), floorMat=mat(0x202630), trimMat=mat(0x101722), redMat=mat(0x5b101c,0x300008);
const obstacles=[];
function block(x,y,z,w,h,d,m=wallMat,solid=true){const a=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;scene.add(a);if(solid)obstacles.push({x,z,w,d});return a}
block(0,-.25,0,32,.5,32,floorMat,false);
for(let i=-16;i<=16;i+=2){block(i,2,-16,2,4,.5);block(i,2,16,2,4,.5);block(-16,2,i,.5,4,2);block(16,2,i,.5,4,2)}
// Broken corridors, storage walls and machinery create a maze-like facility.
block(-7,1.5,-5,1,3,13);block(3,1.5,4,1,3,12);block(8,1.5,-7,9,3,1);block(-10,1.5,8,8,3,1);
block(-2,1.5,-11,8,3,.8);block(9,1.5,3,.8,3,8);block(-12,1.5,1,.8,3,7);
for(const [x,z] of [[-12,-11],[11,11],[-2,12],[12,-2],[-12,2],[5,-12],[-10,-2]]){block(x,1.4,z,1.2,2.8,1.2,trimMat);const glow=new THREE.PointLight(0x29466b,.5,4);glow.position.set(x,2.2,z);scene.add(glow)}
// Ceiling lamps flicker over the corridors.
const lamps=[];for(const [x,z] of [[-12,-6],[0,-12],[10,-10],[11,7],[-11,11],[0,5]]){const l=new THREE.PointLight(0x9bb8e8,1.4,8);l.position.set(x,3.5,z);scene.add(l);lamps.push(l);block(x,3.94,z,.65,.12,.65,mat(0x242d3a,0x111827),false)}
const exit=block(13,1.5,-13,1.8,3,.4,mat(0x17603b,0x003c17),false);const exitLight=new THREE.PointLight(0x18ff71,1.5,7);exitLight.position.set(13,2,-12);scene.add(exitLight);
const fusePositions=[[-12,-11],[7,10],[-5,12]],fuses=[];
for(const [x,z] of fusePositions){const mesh=block(x,.65,z,.5,.9,.5,mat(0xffd15a,0x9b5a08),false);const light=new THREE.PointLight(0xffbd42,1.5,4);light.position.set(x,1.3,z);scene.add(light);fuses.push({mesh,light,got:false})}
const monster=new RedSmile(scene,THREE);monster.group.position.set(0,0,-12);
const keys={};let touchLook=null;let hp=3,got=0,active=false,ended=false,yaw=0,pitch=0,flashTime=0,attackCooldown=0,poisonCooldown=0,battery=100,stamina=100,flashOn=true,toastTimer=0,elapsed=0,damageFlash=0;
let audioCtx=null;
function beep(freq=440,duration=.09,type='sine',volume=.035){if(!audioCtx)return;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=freq;g.gain.value=volume;o.connect(g);g.connect(audioCtx.destination);o.start();g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);o.stop(audioCtx.currentTime+duration)}
function notify(message){const t=$('#toast');t.textContent=message;t.style.opacity='1';toastTimer=2.2}
function draw(){hpLabel.textContent='HEALTH: '+'♥ '.repeat(hp)+'♡ '.repeat(3-hp);$('#battery').textContent='FLASH: '+Math.ceil(battery)+'%';$('#stamina').textContent='STAMINA '+ '█'.repeat(Math.ceil(stamina/20))+'░'.repeat(5-Math.ceil(stamina/20));$('#threat').textContent='THREAT: '+(monster.distance<4?'CRITICAL':monster.distance<8?'HUNTING':'LOW');obj.textContent='MISSION: '+(got<3?'Find the 3 power fuses · ':'Exit unlocked · ')+got+'/3'}
function end(win){if(ended)return;ended=true;active=false;document.exitPointerLock?.();$('#end').classList.remove('hidden');$('#endTag').textContent=win?'SURVIVOR FOUND':'SIGNAL LOST';$('#endTitle').textContent=win?'YOU ESCAPED':'THE RED SMILE';$('#endText').textContent=win?'You restored the facility power and escaped the Red Smile. The nightmare is over… for now.':'Your flashlight fades. The Red Smile has claimed another victim.';beep(win?660:75,.6,'sawtooth',.06)}
function hurt(){if(attackCooldown>0||ended)return;hp=Math.max(0,hp-1);attackCooldown=1.15;damageFlash=.22;draw();beep(95,.2,'sawtooth',.07);if(hp<=0)end(false)}
function blocked(x,z){const radius=.42;return obstacles.some(o=>x+radius>o.x-o.w/2&&x-radius<o.x+o.w/2&&z+radius>o.z-o.d/2&&z-radius<o.z+o.d/2)}
function movePlayer(dx,dz){const nx=camera.position.x+dx,nz=camera.position.z+dz;if(!blocked(nx,camera.position.z))camera.position.x=nx;if(!blocked(camera.position.x,nz))camera.position.z=nz}
function toggleFlash(){flashOn=!flashOn;notify(flashOn?'FLASHLIGHT ON':'FLASHLIGHT OFF');beep(flashOn?520:180,.08)}
$('#start').onclick=()=>{audioCtx=new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();$('#intro').classList.add('hidden');active=true;if(matchMedia('(pointer:fine)').matches)renderer.domElement.requestPointerLock?.();notify('Find the three yellow power fuses.');beep(330,.18)};
$('#again').onclick=()=>location.reload();
renderer.domElement.style.touchAction='none';
renderer.domElement.addEventListener('click',()=>{if(active&&!ended&&matchMedia('(pointer:fine)').matches)renderer.domElement.requestPointerLock?.()});
// On phones, drag anywhere on the right half of the game view to rotate the camera.
renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&active&&e.clientX>innerWidth*.38){touchLook={id:e.pointerId,x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId)}});
renderer.domElement.addEventListener('pointermove',e=>{if(touchLook&&e.pointerId===touchLook.id){const dx=e.clientX-touchLook.x,dy=e.clientY-touchLook.y;yaw-=dx*.006;pitch=Math.max(-1.25,Math.min(1.25,pitch-dy*.006));touchLook.x=e.clientX;touchLook.y=e.clientY}});
const stopLook=e=>{if(touchLook&&e.pointerId===touchLook.id)touchLook=null};
renderer.domElement.addEventListener('pointerup',stopLook);renderer.domElement.addEventListener('pointercancel',stopLook);
document.addEventListener('pointerlockchange',()=>$('#hint').style.display=(document.pointerLockElement||matchMedia('(pointer:coarse)').matches)?'none':'block');
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.0021;pitch=Math.max(-1.25,Math.min(1.25,pitch-e.movementY*.0021))}});
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space'&&!e.repeat)flashTime=.45;if(e.code==='KeyF'&&!e.repeat)toggleFlash()});
addEventListener('keyup',e=>keys[e.code]=false);
document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();keys[k]=true;if(k==='Space')flashTime=.45};b.onpointerup=b.onpointerleave=()=>keys[k]=false});
const clock=new THREE.Clock();
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05);elapsed+=dt;
if(active&&!ended){
 camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);
 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),dir=new THREE.Vector3();
 if(keys.KeyW||keys.ArrowUp)dir.add(forward);if(keys.KeyS||keys.ArrowDown)dir.sub(forward);if(keys.KeyD||keys.ArrowRight)dir.add(right);if(keys.KeyA||keys.ArrowLeft)dir.sub(right);
 const running=(keys.ShiftLeft||keys.ShiftRight)&&dir.lengthSq()>0&&stamina>1;
 if(running){stamina=Math.max(0,stamina-28*dt)}else stamina=Math.min(100,stamina+18*dt);
 if(dir.lengthSq()){dir.normalize().multiplyScalar((running?7:4.1)*dt);movePlayer(dir.x,dir.z)}
 if(flashTime>0)flashTime=Math.max(0,flashTime-dt);
 if(flashOn&&battery>0){battery=Math.max(0,battery-(flashTime>0?19:2.4)*dt);playerLamp.intensity=flashTime>0?75:42;playerLamp.distance=flashTime>0?30:23}else{playerLamp.intensity=0}
 if(battery<=0&&flashOn){flashOn=false;notify('FLASHLIGHT BATTERY EMPTY');}
 attackCooldown=Math.max(0,attackCooldown-dt);poisonCooldown=Math.max(0,poisonCooldown-dt);
 monster.setAggression(1+got*.16);monster.update(camera.position,dt,flashTime>0);
 if(monster.poison){for(const p of monster.poison){if(p.orb.position.distanceTo(camera.position)<.85&&poisonCooldown<=0){hurt();poisonCooldown=1.4;scene.remove(p.orb);p.life=0;break}}}
 if(monster.distance<1.45)hurt();
 for(const f of fuses){if(!f.got&&Math.hypot(camera.position.x-f.mesh.position.x,camera.position.z-f.mesh.position.z)<1.35){f.got=true;got++;scene.remove(f.mesh);scene.remove(f.light);beep(760,.16);notify('POWER FUSE FOUND · '+got+'/3');draw();if(got===3){exit.material.emissive.setHex(0x00ff55);exitLight.intensity=4;notify('POWER RESTORED — REACH THE GREEN EXIT');beep(880,.35)}}}
 if(got===3&&Math.hypot(camera.position.x-13,camera.position.z+13)<2)end(true);
 lamps.forEach((l,i)=>{l.intensity=1.15+Math.sin(elapsed*3+i*7)*.18+(Math.random()<.006?-.8:0)});
 if(damageFlash>0){damageFlash-=dt;scene.fog.density=.07}else scene.fog.density=.031;
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('#toast').style.opacity='0'}
 draw();
}
renderer.render(scene,camera)}
draw();loop();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
