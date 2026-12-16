// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createCampaign,MISSIONS,WEAPONS} from '../src/campaign.js';
import {command,createOperation,objective,setTactical,shoot,switchAgent,update} from '../src/fps.js';
import {findPath,walkable,lineOfSight} from '../src/simulation.js';
import {deployStreet,StreetRoute,turnPoint,placement} from '../src/street.js';
import {viewModel} from '../src/field-view.js';
import {buildCity} from '../src/city.js';
const operation=(index=0,c=createCampaign())=>deployStreet(createOperation(c,index));

test('each insertion is clear and all street supplies are reachable',()=>{
  for(const difficulty of ['relaxed','hostile'])for(const i of MISSIONS.keys()){
    const c=createCampaign();c.difficulty=difficulty;
    const g=operation(i,c),pilot=g.agents[0];
    assert.deepEqual([pilot.x,pilot.y],g.mission.spawn);
    const cells=new Set();
    for(const p of [...g.agents,...g.supplies]){
      assert.ok(walkable(g.world,p.x,p.y));
      assert.ok(!cells.has(p.x+','+p.y));cells.add(p.x+','+p.y);
      if(p!==pilot)assert.ok(findPath(g.world,pilot,p).length);
    }
    assert.equal(cells.size,6);
    assert.ok(shoot(g));assert.ok(!g.agents.some(a=>a.id===g.lastShot.target));
  }
});

test('guidance is cached and follows contract progression without issuing orders',()=>{
  const guide=new StreetRoute();
  for(const i of MISSIONS.keys()){
    const g=operation(i),a=g.agents[0];
    for(let j=0;j<8;j++){
      const goal=objective(g),path=guide.path(g);
      assert.equal(path,guide.path(g));
      assert.ok(lineOfSight(g.world,a,turnPoint(g,path)));
      assert.deepEqual(path.at(-1),{x:goal.point.x,y:goal.point.y});
      assert.deepEqual(a.path,[]);
      if(goal.key==='exit')break;
      goal.point.done=true;
    }
    const old=guide.path(g);
    switchAgent(g,2);assert.notEqual(guide.path(g),old);
  }
});

test('rally respects recipients and direct control, including paused planning',()=>{
  const g=operation();g.selected=new Set([0,1,2]);g.agents[2].hp=0;
  command(g,'follow');assert.equal(command(g,'rally'),true);
  assert.deepEqual(g.agents.map(a=>a.command),['HOLD','RALLY','HOLD','HOLD']);
  assert.equal(g.follow.size,0);
  setTactical(g,true);g.paused=true;assert.ok(command(g,'rally'));
  assert.equal(g.agents[0].command,'RALLY');
  const path=structuredClone(g.agents[0].path);
  update(g);assert.deepEqual(g.agents[0].path,path);
  assert.equal(g.time,0);assert.ok(command(g,'hold'));assert.equal(g.agents[0].path.length,0);
});

test('rally, field medicine and EMP can complete all eight live relaxed contracts',()=>{
  for(const i of MISSIONS.keys()){
    const g=operation(i);setTactical(g,true);
    let last='';
    for(let k=0;k<7200&&g.phase==='active';k++){
      const {key}=objective(g);
      if(last!==key){last=key;assert.ok(command(g,'rally'));}
      if(g.medkits&&g.agents.some(a=>a.hp>0&&a.hp<a.maxHp*.45))command(g,'heal');
      if(g.pulses&&g.guards.filter(e=>!e.stun&&e.hp&&e.focus!=null).length>=3)command(g,'emp');
      update(g);g.events.length=0;
    }
    assert.equal(g.phase,'won',g.mission.id);
  }
});

test('field drops are shared, once per run and consumed before paid reserves',()=>{
  const c=createCampaign();c.patchesBought=1;
  const g=operation(0,c);g.guards=[];g.medkits=1;
  const [patch,cell]=g.supplies;
  for(const a of g.agents)Object.assign(a,{x:patch.x,y:patch.y,hp:60});
  g.paused=true;update(g);assert.equal(g.medkits,1);
  g.paused=false;update(g);update(g);assert.equal(g.medkits,2);
  assert.ok(command(g,'heal'));assert.equal(g.reserveMedkits,1);
  const ai=g.agents[2];Object.assign(ai,{x:cell.x,y:cell.y,hp:0});update(g);assert.equal(g.pulses,2);
  ai.hp=70;update(g);update(g);assert.equal(g.pulses,3);
  assert.equal(operation(0,c).supplies[0].taken,false);assert.equal(c.patchesUsed,0);
});

test('camera-relative sound placement follows yaw and attenuates with distance',()=>{
  const a={x:0,y:0,yaw:0},target={x:1,y:0};
  const right=placement(a,target);
  assert.ok(right.pan>.9);assert.ok(right.gain>placement(a,{x:8,y:0}).gain);
  a.yaw=Math.PI;assert.ok(placement(a,target).pan<-.9);
  a.yaw=Math.PI/2;assert.ok(Math.abs(placement(a,target).pan)<1e-12);
});

test('ground impacts stop at pavement and expire on accepted ticks',()=>{
  const g=operation();g.agents[0].pitch=-1;assert.ok(shoot(g));
  const impact=g.effects.find(e=>e.type==='impact');
  assert.ok(Math.abs(impact.point[1])<1e-9);
  g.paused=true;update(g);assert.equal(impact.life,impact.maxLife);
  g.paused=false;for(let j=0;j<20;j++)update(g);
  assert.ok(!g.effects.includes(impact));
});

test('each loadout has a distinct bounded model with a clear centre sight',()=>{
  const g=operation(),a=g.agents[0],models=new Set();g.ads=1;
  for(const weapon of Object.keys(WEAPONS)){
    a.weapon=weapon;
    const parts=[];
    viewModel({box:(...p)=>parts.push(p)},a,g,true,16/9);
    assert.ok(parts.length>0&&parts.length<=64);
    for(const [x,y,z,w,h,d] of parts){
      assert.ok(z+d/2<0);assert.ok(Math.abs(x)>w/2||Math.abs(y)>h/2);
    }
    models.add(JSON.stringify(parts));
  }
  assert.equal(models.size,Object.keys(WEAPONS).length);
});

test('static batch is finite, with one facade per footprint and bounded detail',()=>{
  for(const i of MISSIONS.keys()){
    const {world}=operation(i),city=buildCity(world);
    assert.ok(city.boxes.length<=5000);
    for(const b of city.boxes)assert.ok(b.length===12&&b.every(Number.isFinite));
    const facades=city.boxes.filter(b=>b[11]===-2).slice(0,world.buildings.length);
    for(const [j,b] of world.buildings.entries()){
      const [x,,z,w,,d]=facades[j];
      assert.deepEqual([x-w/2,z-d/2,w,d],[b.x*2.5,b.y*2.5,b.w*2.5,b.d*2.5]);
    }
  }
});
