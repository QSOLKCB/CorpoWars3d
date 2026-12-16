// SPDX-License-Identifier: Apache-2.0
// Pure geometry emitters shared by the two renderers. All movement uses the
// accepted simulation pose. The open sight leaves the centre ray clear.
import {SCALE,COLORS} from './fps.js';
import {mix} from './math.js';
const ink=[.055,.074,.115],plate=[.19,.23,.31],edge=[.35,.405,.48],glove=[.12,.155,.20],
  amber=[1,.64,.17],mint=[.24,1,.57],blue=[.43,.63,1],white=[.86,.93,1];
const styles={
  issued:{shell:plate,length:.34,vents:5},
  owen:{shell:[.15,.32,.31],length:.43,vents:7},
  aug:{shell:[.55,.59,.63],length:.51,vents:4},
  shotgun:{shell:[.52,.25,.105],length:.55,vents:2}
};
export function viewModel(batch,a,g,reduced,aspect){
  const {shell,length,vents}=styles[a.weapon]??styles.issued;
  const ads=g.ads,reload=a.reload>0?Math.sin(Math.PI*a.reload/a.reloadTime):0;
  const step=!reduced&&a.directMoving&&!a.elevation?(1-ads)*.009:0;
  const x=mix(Math.min(.195,aspect*.113),0,ads)+step*Math.sin(g.time*7)+reload*.09;
  const y=mix(-.209,-.112,ads)+step*Math.sin(g.time*14)-reload*.21;
  const z=-.61+(reduced?0:g.recoil*.052),accent=COLORS[a.id];
  const part=(u,v,t,w,h,d,c,lit=0)=>batch.box(x+u,y+v,z+t,w,h,d,c,lit);
  // Layered casing, seam rails, front shroud and charge readout.
  part(0,0,0,.112,.105,.47,ink);
  part(0,-.008,.02,.123,.072,.39,shell);
  part(0,.043,-.04,.09,.032,.45,plate);
  part(0,0,-.21-length/2,.065,.064,length,ink);
  part(0,0,-.18-length*.32,.092,.085,length*.64,shell);
  if(a.weapon==='shotgun')part(0,-.052,-.21-length/2,.055,.045,length,plate);
  for(let j=0;j<vents;j++)part(0,.041,-.22-j*length*.52/vents,.097,.014,.013,ink);
  for(const side of [-1,1]){
    part(side*.056,.025,.052,.017,.02,.325,edge);
    part(side*.061,.009,.035,.008,.009,.29,accent,.9);
    for(let j=0;j<6;j++)part(side*.062,-.022,.188-j*.019,.009,.031,.009,ink);
    part(side*.042,.04,.229,.015,.014,.021,edge);
  }
  part(0,0,.24,.102,.083,.018,plate);
  part(0,0,.252,.086,.06,.011,ink);
  for(let i=0;i<6;i++)part((i-2.5)*.011,0,.259,.007,.025,.004,
    i<Math.ceil(6*a.ammo/a.magazine)?accent:plate,1);
  // Sight frame, flanked by luminous tabs.
  const span=a.weapon==='aug'?.044:.034;
  for(const s of [-1,1]){
    part(s*span,.107,.054,.012,.091,.058,ink);
    part(s*span,.112,.085,.009,.009,.006,accent,1);
  }
  part(0,.154,.054,span*2,.012,.058,plate);
  part(0,.071,.054,span*2,.021,.083,ink);
  part(0,.082,.099,.013,.006,.01,white,1);
  // Cuffs, palms and segmented fingers.
  part(.045,-.113,.182,.109,.13,.127,glove);
  part(.106,-.156,.248,.139,.132,.175,ink);
  part(.105,-.105,.257,.135,.047,.128,plate);
  part(.105,-.081,.25,.103,.008,.021,accent,.87);
  part(-.104,-.166,-.108,.131,.14,.284,ink);
  part(-.074,-.104,-.221,.127,.094,.137,glove);
  for(let j=0;j<4;j++)part(-.064,-.057,-.277+j*.035,.05,.073,.03,plate);
  if(g.recoil>.7&&!reduced){
    part(0,0,-.24-length,.082,.082,.15,amber,1);
    part(0,0,-.24-length,.15,.03,.08,white,1);
  }
}
export function ring(batch,x,z,r,c,count=24){
  for(let j=0;j<count;j++){
    const t=j*Math.PI*2/count;
    batch.box(x+r*Math.sin(t),.042,z+r*Math.cos(t),r*4.6/count,.028,.085,c,.93,t);
  }
}
export function supplies(batch,g,visible){
  for(const p of g.supplies??[]){
    if(p.taken||!visible(p))continue;
    const x=p.x*SCALE,z=p.y*SCALE,c=p.kind==='emp'?blue:mint;
    batch.box(x,.19,z,.75,.36,.55,ink);
    batch.box(x,.39,z,.78,.063,.58,c,.83);
    batch.box(x,.88,z,.36,.095,.095,c,1);
    batch.box(x,.88,z,.095,.36,.095,c,1);
    batch.box(x,.88,z,.095,.095,.36,c,1);
  }
}
export function trailMarkers(batch,trail,visible){
  if(!trail)return;
  for(let j=0;j<Math.min(9,trail.length);j++){
    const p=trail[j],next=trail[j+1];
    if(!next||!visible(p))break;
    const angle=Math.atan2(next.x-p.x,p.y-next.y);
    for(const s of [-1,1])batch.box(p.x*SCALE+s*.10*Math.cos(angle),.048,
      p.y*SCALE+s*.10*Math.sin(angle),.065,.022,.31,amber,1,-angle+s*.75);
  }
}
export function effects(batch,g){
  for(const e of g.effects){
    const t=1-e.life/e.maxLife;
    if(e.type==='impact'){
      const [x,y,z]=e.point;
      for(let j=0;j<9;j++){
        const angle=j*2.4,r=.035+t*(.2+j*.049);
        batch.box(x+Math.sin(angle)*r,y+t*(.28+.1*(j%4))-.4*t*t,z+Math.cos(angle)*r,
          .024,.065*(1-t),.024,j%2?white:amber,1);
      }
    }else if(e.type==='pulse'||e.type==='panic'){
      ring(batch,e.x*SCALE,e.y*SCALE,t*SCALE*(e.type==='pulse'?7:g.panicRange),e.type==='pulse'?blue:amber,42);
    }
  }
}
