import * as THREE from 'three';
import {RedSmile} from './monster.js';
const root=document.querySelector('#game'),obj=document.querySelector('#objective'),health=document.querySelector('#health');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x05070d);scene.fog=new THREE.FogExp2(0x05070d,.035);
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.1,100);camera.position.set(0,1.7,10);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;root.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0x8290ad,0x17100b,.55));const lamp=new THREE.PointLight(0xffdfad,2.4,14);camera.add(lamp);scene.add(camera);
const material=c=>new THREE.MeshStandardMaterial({color:c,roughness:.9});
const floor=new THREE.Mesh(new THREE.BoxGeometry(32,.5,32),material(0x252b35));floor.position.y=-.25;scene.add(floor);
function block(x,y,z,w,h,d,m=material(0x39414d)){const a=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;scene.add(a);return a}
for(let i=-16;i<=16;i+=2){block(i,2,-16,2,4,.5);block(i,2,16,2,4,.5);block(-16,2,i,.5,4,2);block(16,2,i,.5,4,2)}
block(-7,1.5,-5,1,3,13);block(3,1.5,4,1,3,12);block(8,1.5,-7,9,3,1);block(-10,1.5,8,8,3,1);
for(const [x,z] of [[-12,-11],[11,11],[-2,12],[12,-2],[-12,2]])block(x,1.4,z,1.2,2.8,1.2,material(0x151b25));
const exit=block(13,1.5,-13,1.8,3,.4,material(0x17603b));exit.material.emissive=new THREE.Color(0x087c3a);
const fuses=[];for(const [x,z] of [[-12,-11],[7,10],[-5,12]]){const m=block(x,.55,z,.55,.8,.55,material(0xffd15a));m.material.emissive=new THREE.Color(0x9b5a08);const l=new THREE.PointLight(0xffbd42,1.2,4);l.position.set(x,1,z);scene.add(l);fuses.push({mesh:m,got:false})}
const monster=new RedSmile(scene,THREE),keys={};let hp=3,got=0,active=false,ended=false,flash=0,cool=0,poisonCool=0,yaw=0,pitch=0;
function healthDraw(){health.textContent='HEALTH: '+'♥ '.repeat(hp)+'♡ '.repeat(3-hp)}
function finish(win){ended=true;active=false;document.exitPointerLock?.();document.querySelector('#end').classList.remove('hidden');document.querySelector('#endTitle').textContent=win?'YOU ESCAPED':'THE MACHINE GOT YOU';document.querySelector('#endText').textContent=win?'You restored the power and escaped.':'The Red Smile found you in the dark.'}
document.querySelector('#start').onclick=()=>{document.querySelector('#intro').classList.add('hidden');active=true;renderer.domElement.requestPointerLock?.()};
document.querySelector('#again').onclick=()=>location.reload();
document.addEventListener('pointerlockchange',()=>document.querySelector('#hint').style.display=document.pointerLockElement?'none':'block');
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.002;pitch=Math.max(-1.2,Math.min(1.2,pitch-e.movementY*.002))}});
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space'&&!e.repeat)flash=1});
addEventListener('keyup',e=>keys[e.code]=false);
document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();keys[k]=true;if(k==='Space')flash=1};b.onpointerup=b.onpointerleave=()=>keys[k]=false});
const clock=new THREE.Clock();
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.04);if(active&&!ended){camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);const f=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),r=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),v=new THREE.Vector3();if(keys.KeyW||keys.ArrowUp)v.add(f);if(keys.KeyS||keys.ArrowDown)v.sub(f);if(keys.KeyD||keys.ArrowRight)v.add(r);if(keys.KeyA||keys.ArrowLeft)v.sub(r);if(v.lengthSq()){v.normalize().multiplyScalar((keys.ShiftLeft?7:4.2)*dt);const nx=camera.position.x+v.x,nz=camera.position.z+v.z;if(Math.abs(nx)<14.7&&Math.abs(nz)<14.7){camera.position.x=nx;camera.position.z=nz}}
if(flash>0){flash-=dt;lamp.intensity=8;lamp.distance=24}else{lamp.intensity=2.4;lamp.distance=14}
cool=Math.max(0,cool-dt);monster.update(camera.position,dt,flash>0);
if(monster.poison&&poisonCool<=0){for(const p of monster.poison){if(p.orb.position.distanceTo(camera.position)<.85){hp--;poisonCool=1.25;scene.remove(p.orb);p.life=0;healthDraw();if(hp<=0)finish(false);break}}}poisonCool=Math.max(0,poisonCool-dt);
if(monster.distance<1.4&&cool===0){hp--;cool=1.1;healthDraw();if(hp<=0)finish(false)}
for(const f of fuses)if(!f.got&&Math.hypot(camera.position.x-f.mesh.position.x,camera.position.z-f.mesh.position.z)<1.25){f.got=true;got++;scene.remove(f.mesh);obj.textContent='Fuses: '+got+' / 3'}
if(got===3&&Math.hypot(camera.position.x-13,camera.position.z+13)<2)finish(true)}
renderer.render(scene,camera)}
healthDraw();loop();addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});