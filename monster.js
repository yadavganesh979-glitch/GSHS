export class RedSmile {
  constructor(scene, T) {
    this.T = T;
    this.scene = scene;
    this.group = new T.Group();
    this.group.position.set(0, 0, -12);
    scene.add(this.group);
    this.legs = [];
    this.tailSegments = [];
    this.poison = [];
    this.cooldown = 2.5;
    this.animTime = 0;
    this.aggression = 1;

    const metal = new T.MeshStandardMaterial({color:0x11151d,metalness:.8,roughness:.32});
    const steel = new T.MeshStandardMaterial({color:0x596575,metalness:.85,roughness:.3});
    const red = new T.MeshStandardMaterial({color:0xff092d,emissive:0xff001e,emissiveIntensity:3});
    const cube = (parent,x,y,z,w,h,d,mat) => {
      const mesh = new T.Mesh(new T.BoxGeometry(w,h,d),mat);
      mesh.position.set(x,y,z);
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };

    cube(this.group,0,1.3,0,1.15,1.2,.8,metal);
    cube(this.group,0,2.15,-.02,.95,.65,.7,metal);
    cube(this.group,-.23,2.2,-.39,.14,.14,.08,red);
    cube(this.group,.23,2.2,-.39,.14,.14,.08,red);
    cube(this.group,0,1.96,-.42,.55,.07,.07,red);

    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      const leg=new T.Group();
      leg.position.set(0,1.35,0);
      leg.rotation.y=angle;
      this.group.add(leg);
      cube(leg,.55,0,0,.12,.12,.8,steel);
      cube(leg,.9,-.28,0,.12,.65,.12,metal);
      this.legs.push(leg);
    }

    for(const side of [-1,1]){
      const arm=cube(this.group,side*.78,1.15,-.12,.15,.9,.15,steel);
      arm.rotation.z=side*.5;
      for(let j=0;j<3;j++){
        const claw=cube(this.group,side*(.9+j*.12),.65,-.2+j*.13,.07,.4,.07,metal);
        claw.rotation.z=side*-.3;
      }
    }

    // Five articulated tail sections with glowing poison spikes.
    this.tail = new T.Group();
    this.tail.position.set(0,1.2,.4);
    this.group.add(this.tail);
    for(let i=0;i<5;i++){
      const joint=new T.Group();
      joint.position.set(0,0,i===0?0:.25);
      if(i>0)this.tailSegments[i-1].add(joint);
      else this.tail.add(joint);
      cube(joint,0,0,.12,.22,.22,.3,steel);
      cube(joint,0,.17,.12,.09,.32,.09,red);
      this.tailSegments.push(joint);
    }
    this.tailTip = new T.Object3D();
    this.tailTip.position.set(0,0,.25);
    this.tailSegments[this.tailSegments.length-1].add(this.tailTip);
    this.group.scale.setScalar(.85);
  }

  setAggression(level) { this.aggression = Math.max(1, Math.min(1.65, level)); }

  update(target,dt,flash) {
    const T=this.T;
    this.animTime += dt;
    const dx=target.x-this.group.position.x;
    const dz=target.z-this.group.position.z;
    this.distance=Math.hypot(dx,dz);
    if(this.distance>1.2){
      this.group.position.x += dx/this.distance*(2.1*this.aggression)*dt;
      this.group.position.z += dz/this.distance*(2.1*this.aggression)*dt;
    }
    this.group.rotation.y=Math.atan2(dx,dz);
    this.legs.forEach((leg,i)=>{
      leg.rotation.z=Math.sin(this.animTime*7+i)*.17;
      leg.rotation.x=Math.cos(this.animTime*5+i)*.08;
    });

    // Tail sways segment by segment and releases a lingering toxic cloud.
    this.tailSegments.forEach((segment,i)=>{
      segment.rotation.x=Math.sin(this.animTime*3-i*.55)*.16;
      segment.rotation.y=Math.cos(this.animTime*2.5-i*.4)*.12;
    });

    this.cooldown -= dt;
    if(this.cooldown<=0 && this.distance<11){
      const tip=new T.Vector3();
      this.tailTip.getWorldPosition(tip);
      const orb=new T.Mesh(
        new T.SphereGeometry(.16,10,10),
        new T.MeshBasicMaterial({color:0x80ff20})
      );
      orb.position.copy(tip);
      this.scene.add(orb);
      const direction=new T.Vector3(dx,0,dz).normalize();
      this.poison.push({orb,v:direction.multiplyScalar(4),life:3,cloud:false});
      this.cooldown= Math.max(2.1, 3.5 / this.aggression);
    }

    this.poison=this.poison.filter(p=>{
      p.orb.position.addScaledVector(p.v,dt);
      p.life-=dt;
      if(p.life<=0){
        this.scene.remove(p.orb);
        return false;
      }
      return true;
    });

    if(flash && this.distance<5 && this.distance>0){
      this.group.position.add(new T.Vector3(-dx,0,-dz).normalize().multiplyScalar(dt*2));
    }
  }
}