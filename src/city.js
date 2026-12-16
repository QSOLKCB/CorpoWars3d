// SPDX-License-Identifier: Apache-2.0
// The static batch uses negative emissive values as material IDs. Zero and
// positive values keep the original solid / emissive contract for actors.
import {SCALE} from './fps.js';
import {seededRandom} from './math.js';
export const PALETTE={road:[.055,.077,.085],kerb:[.14,.18,.19],steel:[.065,.105,.13],
  teal:[.28,.72,.65],gold:[1,.62,.23],red:[.95,.25,.20]};
const CYAN=[.13,.89,1],ROSE=[1,.16,.42],AMBER=[1,.51,.14],ICE=[.46,.68,1],MINT=[.12,1,.69],IRIS=[.63,.36,1];
const districts={
  2091:[CYAN,ROSE,AMBER],3187:[AMBER,ROSE,MINT],5407:[ICE,IRIS,CYAN],
  7229:[AMBER,CYAN,AMBER],8317:[ICE,MINT,CYAN],9613:[MINT,AMBER,ROSE],
  10711:[IRIS,ROSE,ICE],11891:[ROSE,AMBER,ROSE]
};
export function buildCity(world) {
  const boxes=[],signs=[],lamps=[],rand=seededRandom(world.seed),size=world.size*SCALE;
  const palette=districts[world.seed]??[CYAN,AMBER,IRIS];
  const box=(x,y,z,w,h,d,color,glow=0)=>boxes.push([x,y,z,w,h,d,...color,1,0,glow]);
  box(size/2,-.15,size/2,size,.3,size,PALETTE.road,-1);
  for(const [i,b] of world.buildings.entries()){
    const x=(b.x+b.w/2)*SCALE,z=(b.y+b.d/2)*SCALE,w=b.w*SCALE,d=b.d*SCALE,h=4+b.height*3.8;
    const light=palette[(i+Math.floor(b.tone*4))%3],steel=PALETTE.steel;
    box(x,h/2,z,w,h,d,light,-2);
    box(x,.06,z,w+.55,.12,d+.55,PALETTE.kerb);
    box(x,h,z,w+.18,.16,d+.18,steel);
    box(x,h+.62,z,w*.53,1.14,d*.55,[.10,.145,.20]);
    box(x,h+1.2,z,w*.53,.06,d*.55,light,.92);
    if(i%2===0){
      box(x,h+2.6,z,.09,3,.09,steel);
      box(x,h+4.13,z,.14,.18,.14,ROSE,1);
    }
    // Panel seams, recessed loading shutters and cornices stay against the
    // solid faces. No freestanding props in navigable cells.
    for(let side=0;side<4;side++){
      const across=side<2,sign=side%2?1:-1,span=across?w:d;
      const face=(u,y,out,width,height,depth,color,glow=0)=>{
        const offset=sign*((across?d:w)/2+out);
        box(x+(across?u:offset),y,z+(across?offset:u),across?width:depth,height,across?depth:width,color,glow);
      };
      face(0,1.57,.016,span,2.9,.04,[.12,.15,.22],-3);
      face(0,3.05,.08,span,.22,.20,steel);
      face(0,2.94,.17,span-.1,.065,.04,light,1);
      for(const k of [-1,1]){
        face((span/2-.15)*k,h/2,.06,.26,h,.15,steel);
        face((span/2-.15)*k,1.69,.145,.063,2.41,.026,light,.94);
      }
      if(span<4)continue;
      const offset=sign*((across?d:w)/2+.11);
      signs.push({x:x+(across?0:offset),y:3.98,z:z+(across?offset:0),w:Math.min(span-.65,6.4),h:1.48,
        angle:across?(sign>0?0:Math.PI):sign*Math.PI/2,tile:(i+side*3)%8});
      lamps.push([x+(across?0:offset),z+(across?offset:0),light,across]);
      face(0,1.35,.055,2.25,2.48,.06,[.045,.072,.105]);
      for(const k of [-1,1]){
        face(.52*k,1.32,.096,.99,2.22,.035,[.18,.235,.31],-3);
        face(.52*k,1.79,.123,.72,.18,.028,light,.76);
      }
      face(0,2.59,.12,2.48,.08,.08,[.72,.90,1],1);
      if(span>6)face(-span*.33,h*.58,.05,.1,h*.71,.12,light,.88);
    }
  }
  for(const [x,z,w,d] of [[size/2,-.15,size,.3],[size/2,size+.15,size,.3],[-.15,size/2,.3,size], [size+.15,size/2,.3,size]]){
    box(x,1.5,z,w,3,d,[.13,.17,.23],-3);
    box(x,3,z,w,.07,d,AMBER,1);
  }
  // Two staggered layers outside the playable footprint.
  for(let i=0;i<80;i++){
    const side=i%4,t=(Math.floor(i/4)%10+rand()*.6)*size/9;
    const h=13+rand()*26+(i>=40?26:0),r=(i>=40?36:13)+rand()*6;
    const x=side===0?-r:side===1?size+r:t,z=side===2?-r:side===3?size+r:t;
    const light=palette[i%3],w=5+rand()*7;
    box(x,h/2,z,w,h,w,light,-2);
    box(x,h,z,w+.08,.21,w+.08,light,1);
    box(x,h+2,z,w*.65,4,w*.65,[.095,.12,.19]);
    box(x,h+4,z,w*.66,.1,w*.66,light,.9);
  }
  // Draw the sky last so opaque surfaces reject most of its fragments.
  box(size/2,0,size/2,-304,304,304,palette[1],-4);
  return {boxes,signs,lamps,size};
}
