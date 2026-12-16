// SPDX-License-Identifier: Apache-2.0
// Paint once, then sample mipmapped materials with world-space coordinates.
import {seededRandom} from './math.js';
function surface(size){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  return canvas.getContext('2d');
}
export function windows(){
  const ctx=surface(512),rand=seededRandom(8103);
  ctx.fillStyle='#0d1019';ctx.fillRect(0,0,512,512);
  for(let y=0;y<512;y+=64){
    const floor=rand();
    ctx.fillStyle='#242733';ctx.fillRect(0,y,512,5);
    for(let x=0;x<512;x+=32){
      const lit=rand()>.52,bright=lit?Math.floor(100+rand()*139):18;
      ctx.fillStyle='#343947';ctx.fillRect(x+1,y+9,31,43);
      ctx.fillStyle='#080f1b';ctx.fillRect(x+1,y+10,31,42);
      const glass=ctx.createLinearGradient(0,y+12,0,y+50);
      glass.addColorStop(0,'rgb('+bright+',0,0)');
      glass.addColorStop(1,'rgb('+bright*.28+',0,0)');
      ctx.fillStyle=glass;ctx.fillRect(x+2,y+12,28,37);
      ctx.fillStyle='rgba(0,3,10,.54)';
      if(floor>.38)for(let k=0;k<4;k++)ctx.fillRect(x+2,y+16+k*4,28,1);
      if(rand()<.65)ctx.fillRect(x+3,y+39,12+rand()*12,10);
      if(lit){ctx.fillStyle='#ff5544';ctx.fillRect(x+4,y+13,23,2);}
    }
  }
  return ctx.canvas;
}
export function grit(){
  const ctx=surface(256),pixels=ctx.createImageData(256,256),rand=seededRandom(2096);
  for(let i=0;i<pixels.data.length;i+=4){
    pixels.data[i]=rand()*255;pixels.data[i+1]=rand()*255;
    pixels.data[i+2]=rand()*255;pixels.data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);return ctx.canvas;
}
export function pavement({size,lamps}){
  const ctx=surface(1024),scale=1024/size,rand=seededRandom(1983);
  ctx.scale(scale,scale);ctx.fillStyle='#202838';ctx.fillRect(0,0,size,size);
  const rect=(x,z,w,d,color)=>{ctx.fillStyle=color;ctx.fillRect(x,z,w,d);};
  for(let i=5;i<size;i+=22.5){
    for(const k of [-1,1]){
      rect(i+k*3.42,0,.095,size,'#ae733e');rect(0,i+k*3.42,size,.095,'#ae733e');
      rect(i+k*3.66,0,.11,size,'#101929');rect(0,i+k*3.66,size,.11,'#101929');
    }
    for(let j=5;j<size;j+=22.5){
      for(let a=6;a<17;a+=3){
        rect(i-.06,j+a,.12,1.5,'#90948f');rect(j+a,i-.06,1.5,.12,'#90948f');
      }
      for(let k=-3;k<=3;k++){
        rect(i+k*.84-.24,j+4,.48,1.4,'#868d91');
        rect(j+4,i+k*.84-.24,1.4,.48,'#868d91');
      }
      for(let k=0;k<9;k++){
        rect(i+3.8,j+6+k*.16,.65,.09,'#060c15');
        rect(j+6+k*.16,i+3.8,.09,.65,'#060c15');
      }
    }
  }
  for(let i=0;i<35000;i++)rect(rand()*size,rand()*size,.09+rand()*.34,.085,'#02061444');
  // Ground lightmap. Elongate the spill parallel to each shopfront.
  ctx.globalCompositeOperation='lighter';
  for(const [x,z,color,alongX] of lamps){
    ctx.save();ctx.translate(x,z);ctx.scale(alongX?8:5,alongX?5:8);
    const light=ctx.createRadialGradient(0,0,0,0,0,1);
    const rgb=color.map(v=>Math.round(255*v)).join(',');
    light.addColorStop(0,'rgba('+rgb+',.68)');light.addColorStop(.38,'rgba('+rgb+',.23)');
    light.addColorStop(1,'rgba('+rgb+',0)');ctx.fillStyle=light;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  return ctx.canvas;
}

export const fragment=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vColor;varying vec3 vWorld;varying vec3 vNormal;varying float vGlow;
uniform vec3 eye;
uniform float fog,citySize;
uniform sampler2D road,glass,noiseMap;
void main(){
 vec3 n=normalize(vNormal),dir=normalize(vWorld-eye);
 float d=length(vWorld-eye);
 vec3 haze=vec3(.155,.20,.31);
 if(vGlow < -3.5){
   float t=max(dir.y,0.);
   vec3 sky=mix(vec3(.52,.28,.39),vec3(.055,.078,.19),smoothstep(0.,.69,t));
   vec2 uv=dir.xz/(t+.11);
   float cloud=texture2D(noiseMap,uv*.015).r;
   sky+=vec3(.087,.076,.095)*cloud;
   gl_FragColor=vec4(sky,1.);return;
 }
 float sun=max(dot(n,vec3(-.45,.8,.38)),0.);
 float lamp=max(0.,1.-d/14.);
 vec3 lit=vColor*(.59+sun*.57+lamp*.36);
 vec2 wall=vec2(abs(n.x)>.5?vWorld.z:vWorld.x,vWorld.y);
 if(vGlow < -2.5){
   float seam=step(.948,fract(wall.y*3.5));
   float rib=step(.946,fract(wall.x*.8));
   lit*=1.-.28*seam-.32*rib;
   lit+=texture2D(road,vWorld.xz/citySize).rgb*(.08+.42*smoothstep(1.,3.,wall.y));
 }else if(vGlow < -1.5){
   vec3 tex=texture2D(glass,wall/vec2(19.2,15.6)+vec2((vWorld.x+vWorld.z-wall.x)*.083,0.)).rgb;
   lit=vec3(.053,.073,.122)+tex.g*vec3(.42,.51,.65)+vColor*max(0.,tex.r-tex.g)*1.24;
   lit*=.83+.25*sun;
   if(abs(n.y)>.5)lit=vec3(.095,.145,.20);
 }else if(vGlow < -.5){
   vec2 uv=vWorld.xz/citySize;
   vec3 grain=texture2D(noiseMap,vWorld.xz*.038).rgb;
   vec3 ripple=texture2D(noiseMap,vWorld.xz*.006).rgb;
   vec2 shift=(grain.xy-.5)*.009;
   vec3 base=texture2D(road,uv).rgb;
   vec3 spill=texture2D(road,uv+dir.xz*(.038+.024*ripple.x)+shift).rgb;
   float wet=smoothstep(.16,.72,ripple.g+grain.z*.24)*pow(1.-abs(dir.y),2.);
   lit=base*(.49+.46*grain.x+.12*lamp)+wet*(max(spill-vec3(.11),vec3(0.))*1.22+haze*.36);
 }else{
   lit=mix(lit,vColor*1.26,clamp(vGlow,0.,1.));
   if(fog<.5)lit+=vec3(.08,.14,.20)*max(0.,n.y)+vec3(.12,.05,.04)*max(0.,-n.x);
 }
 float mist=1.-exp(-d*.014*fog);
 gl_FragColor=vec4(mix(lit,haze,min(.94,mist)),1.);
}`;
