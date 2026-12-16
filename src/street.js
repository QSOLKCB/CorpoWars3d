// SPDX-License-Identifier: Apache-2.0
import {nearestWalkable,findPath,lineOfSight,message,distance} from './simulation.js';
import {currentObjectiveKey} from './objectives.js';

// Side streets, independent of the encounter RNG. In each row the patch is
// first, then the EMP cell. Only the eight outdoor contracts use these.
const caches=[
  [[9.5,23.5],[26.5,9.5]], [[11.5,5.5],[24.5,28.5]],
  [[30.5,12.5],[7.5,19.5]], [[10.5,25.5],[24.5,19.5]],
  [[21.5,24.5],[10.5,6.5]], [[9.5,22.5],[28.5,17.5]],
  [[10.5,26.5],[18.5,14.5]], [[6.5,28.5],[25.5,10.5]]
];
export function deployStreet(g){
  g.supplies=caches[g.missionIndex].map(([x,y],i)=>({x,y,kind:i?'emp':'patch',taken:false}));
  // Keep the designated insertion tile. Stagger the other three on the
  // sidewalks so the initial view opens down the street.
  const leader=g.agents[0],side=Math.sign(g.relay.x-leader.x)||1;
  const slots=[[0,0],[2,-1],[2,1],[-1,0]];
  const occupied=new Set(g.guards.map(u=>Math.floor(u.y)*g.world.size+Math.floor(u.x)));
  for(const a of g.agents){
    const [dx,dy]=slots[a.id];
    const p=a.id?nearestWalkable(g.world,leader.x+dx*side,leader.y+dy,occupied):leader;
    occupied.add(Math.floor(p.y)*g.world.size+Math.floor(p.x));
    a.x=a.prevX=p.x;a.y=a.prevY=p.y;
    a.yaw=side*(Math.PI/2+Math.sign(g.relay.y-a.y||-1)*.12);
  }
  return g;
}
export function collectSupplies(g){
  if(!g.supplies||g.paused||g.phase!=='active')return;
  for(const p of g.supplies){
    if(p.taken)continue;
    const collector=g.agents.find(a=>a.hp>0&&distance(a,p)<.85&&lineOfSight(g.world,a,p));
    if(!collector)continue;
    p.taken=true;
    if(p.kind==='emp')g.pulses++;else g.medkits++;
    message(g,collector.name+' recovered '+(p.kind==='emp'?'an EMP cell':'a field patch')+'.','supply');
  }
}

// Replan only on a tile, pilot, contract or objective change.
export class StreetRoute {
  path(g){
    const a=g.agents[g.viewId],key=currentObjectiveKey(g),x=Math.floor(a.x),y=Math.floor(a.y);
    if(this.world!==g.world||this.actor!==a||this.key!==key||x!==this.x||y!==this.y){
      this.world=g.world;this.actor=a;this.key=key;this.x=x;this.y=y;
      this.cells=findPath(g.world,{x:x+.5,y:y+.5},g[key]);
    }
    return this.cells;
  }
}
export function turnPoint(g,path){
  const a=g.agents[g.viewId],goal=g[currentObjectiveKey(g)];
  if(lineOfSight(g.world,a,goal))return goal;
  for(let i=Math.min(5,path.length-1);i>=0;i--)if(lineOfSight(g.world,a,path[i]))return path[i];
  return null;
}
export function relativeAngle(a,p){
  const angle=Math.atan2(p.x-a.x,a.y-p.y)-a.yaw;
  return Math.atan2(Math.sin(angle),Math.cos(angle));
}
export function placement(a,p){
  const angle=relativeAngle(a,p);
  return {pan:Math.sin(angle)*.95,gain:(.8+.2*Math.cos(angle))/(1+distance(a,p)*.13)};
}
