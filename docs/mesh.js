const faces=[[[0,3,2,0,2,1],.95],[[4,5,6,4,6,7],.84],[[0,4,7,0,7,3],.78],[[1,2,6,1,6,5],.90],[[3,7,6,3,6,2],1],[[0,1,5,0,5,4],.67]];
const points=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
const colors=new Map();
function rgb(hex){if(!colors.has(hex)){const n=parseInt(hex.slice(1),16);colors.set(hex,[(n>>16)/255,((n>>8)&255)/255,(n&255)/255]);}return colors.get(hex);}
export class Mesh{
  constructor(capacity){this.data=new Float32Array(capacity);this.surface=new Float32Array(Math.ceil(capacity/2));this.bounds=new Float32Array(4*Math.ceil(capacity/216));this.corners=new Float32Array(24);this.size=this.revision=0;}
  reset(){this.size=0;this.revision++;}
  box(x,y,z,w,h,d,hex,angle=0,tilt=0,tile=0,roll=0){
    const color=rgb(hex),c=Math.cos(angle),s=Math.sin(angle);
    if(this.size+216>this.data.length){const a=new Float32Array(this.data.length*2);a.set(this.data);this.data=a;
      const surfaces=new Float32Array(Math.ceil(a.length/2));surfaces.set(this.surface);this.surface=surfaces;
      const b=new Float32Array(4*Math.ceil(a.length/216));b.set(this.bounds);this.bounds=b;}
    const q=this.size/54;this.bounds[q]=x;this.bounds[q+1]=y;this.bounds[q+2]=z;this.bounds[q+3]=.5*Math.hypot(w,h,d);
    const a=this.data,v=this.corners,ct=Math.cos(tilt),st=Math.sin(tilt),cr=roll?Math.cos(roll):1,sr=roll?Math.sin(roll):0;
    for(let i=0;i<8;i++){
      const p=points[i],lz=p[2]*d*.5;
      let lx=p[0]*w*.5,ly=p[1]*h*.5;
      if(roll){const rx=lx*cr-ly*sr;ly=lx*sr+ly*cr;lx=rx;}
      const depth=ly*st+lz*ct,j=i*3;
      v[j]=x+lx*c-depth*s;v[j+1]=y+ly*ct-lz*st;v[j+2]=z+lx*s+depth*c;
    }
    // UVs are expressed in whole tile repeats in local box space, including rotated limbs.
    // Keep surface data separate so the depth/collision geometry is identical in either style.
    const tilesX=Math.max(1,Math.round(w/1.55)),tilesY=Math.max(1,Math.round(h/1.55)),tilesZ=Math.max(1,Math.round(d/1.55));
    let uvIndex=this.size/2;
    for(let face=0;face<faces.length;face++){
      const [idx,shade]=faces[face],r=color[0]*shade,g=color[1]*shade,b=color[2]*shade;
      for(const corner of idx){
        const j=corner*3,p=points[corner];
        a[this.size++]=v[j];a[this.size++]=v[j+1];a[this.size++]=v[j+2];a[this.size++]=r;a[this.size++]=g;a[this.size++]=b;
        this.surface[uvIndex++]=face===2||face===3?(p[2]+1)*.5*tilesZ:(p[0]+1)*.5*tilesX;
        this.surface[uvIndex++]=face>=4?(p[2]+1)*.5*tilesZ:(1-p[1])*.5*tilesY;
        this.surface[uvIndex++]=tile+shade*.25;
      }
    }
  }
}
export function cameraMatrix(e,aspect,fov,near,far,ox=0,oy=0){
  const sy=Math.sin(e.yaw),cy=Math.cos(e.yaw),sp=Math.sin(e.pitch),cp=Math.cos(e.pitch);
  const F=[sy*cp,sp,-cy*cp],U=[-sy*sp,cp,cy*sp],A=[cy,0,sy],t=1/Math.tan(fov*Math.PI/360),k=(far+near)/(far-near),m=new Float32Array(16);
  for(let i=0;i<3;i++){m[i*4]=A[i]*t/aspect+ox*F[i];m[i*4+1]=U[i]*t+oy*F[i];m[i*4+2]=k*F[i];m[i*4+3]=F[i];}
  for(let j=0;j<4;j++)m[12+j]=-(m[j]*e.x+m[j+4]*e.y+m[j+8]*e.z);m[14]-=2*far*near/(far-near);return m;
}
export function lookAt(x,y,z,tx,ty,tz){return {x,y,z,yaw:Math.atan2(tx-x,z-tz),pitch:Math.atan2(ty-y,Math.hypot(tx-x,tz-z))};}
