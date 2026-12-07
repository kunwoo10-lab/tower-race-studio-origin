import {ATLAS, TILE_COUNT, TILE_AVERAGE, tileOffset} from './tiles.js';
// Perspective-correct depth is interpolated as 1 / camera-space Z.
const pack=(r,g,b)=>(0xff000000|(b<<16)|(g<<8)|r)>>>0;
const lerp=(a,b,t)=>a+(b-a)*t;
export class SoftwareView{
  constructor(canvas){this.canvas=canvas;this.name='간이 3D';this.palettes=new Map();this.ctx=canvas.getContext('2d',{alpha:true});if(!this.ctx)throw Error('Canvas unavailable');this.v=new Float64Array(9);}
  resize(w,h){this.canvas.width=this.w=w;this.canvas.height=this.h=h;this.img=this.ctx.createImageData(w,h);this.pixels=new Uint32Array(this.img.data.buffer);
    this.z=new Float32Array(w*h);this.staticZ=new Float32Array(w*h);this.staticColor=new Uint32Array(w*h);this.saved=null;}
  // Tint a tile once for a face colour. Bounded keys come from the game's material palette.
  palette(id,r,g,b,lod){
    const key=(id+TILE_COUNT*lod)*16777216+(r<<16)+(g<<8)+b;
    let result=this.palettes.get(key);
    if(result)return result;
    result=new Uint32Array(256);
    const mean=id*3,mix=lod/4;
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      const i=tileOffset(id,x,y);
      result[y*16+x]=pack(r*lerp(ATLAS[i],TILE_AVERAGE[mean],mix)/255,
        g*lerp(ATLAS[i+1],TILE_AVERAGE[mean+1],mix)/255,b*lerp(ATLAS[i+2],TILE_AVERAGE[mean+2],mix)/255);
    }
    this.palettes.set(key,result);return result;
  }
  triangle(ax,ay,az,bx,by,bz,cx,cy,cz,col,tex,au=0,av=0,bu=0,bv=0,cu=0,cv=0){
    const w=this.w,h=this.h;az=1/az;bz=1/bz;cz=1/cz;ax=(1+ax*az)*w*.5;ay=(1-ay*az)*h*.5;bx=(1+bx*bz)*w*.5;by=(1-by*bz)*h*.5;cx=(1+cx*cz)*w*.5;cy=(1-cy*cz)*h*.5;
    const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(area>=-.018)return;
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5)),y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
    const ia=1/area,ua=(by-cy)*ia,ub=(cy-ay)*ia,va=(cx-bx)*ia,vb=(ax-cx)*ia,ad=az-cz,bd=bz-cz;
    const tx0=cu*cz*16,ty0=cv*cz*16,txA=au*az*16-tx0,txB=bu*bz*16-tx0,tyA=av*az*16-ty0,tyB=bv*bz*16-ty0;
    let u0=ua*(x0+.5-cx)+va*(y0+.5-cy),v0=ub*(x0+.5-cx)+vb*(y0+.5-cy);
    for(let y=y0;y<=y1;y++,u0+=va,v0+=vb){let u=u0,v=v0,i=y*w+x0;
      for(let x=x0;x<=x1;x++,i++,u+=ua,v+=ub){
        if(u<-.00001||v<-.00001||u+v>1.00001)continue;
        const d=cz+ad*u+bd*v;
        if(d<=this.z[i])continue;
        this.z[i]=d;
        if(tex){
          const tx=((tx0+txA*u+txB*v)/d)&15,ty=((ty0+tyA*u+tyB*v)/d)&15;
          this.pixels[i]=tex[ty*16+tx];
        }else this.pixels[i]=col;
      }}

  }
  draw(scene,view){const {w,h,v}=this,m=view.matrix,near=view.near,far=view.far;
    const reuse=this.rev===scene.fixed.revision&&this.lastPixel===view.pixel&&this.lastSky===view.hasSky&&this.saved&&m.every((n,i)=>n===this.saved[i]);
    if(reuse){this.pixels.set(this.staticColor);this.z.set(this.staticZ);}
    else{if(view.hasSky)this.pixels.fill(0);else for(let y=0;y<h;y++){const s=Math.max(0,Math.min(1,((h-y)/h-.45)*.95+view.pitch*.8));this.pixels.fill(pack(lerp(209,87,s),lerp(232,166,s),lerp(235,222,s)),y*w,(y+1)*w);}this.z.fill(0);}
    this.lastPixel=view.pixel;this.lastSky=view.hasSky;
    const fogColor=view.horizon||[.82,.91,.92],fr=fogColor[0]*255,fg=fogColor[1]*255,fb=fogColor[2]*255;
    const left=Math.hypot(m[0]+m[3],m[4]+m[7],m[8]+m[11]),right=Math.hypot(m[0]-m[3],m[4]-m[7],m[8]-m[11]);
    const top=Math.hypot(m[1]-m[3],m[5]-m[7],m[9]-m[11]),bottom=Math.hypot(m[1]+m[3],m[5]+m[7],m[9]+m[11]);
    for(const mesh of (reuse?[scene.dynamic]:[scene.fixed,scene.dynamic])){const a=mesh.data,bounds=mesh.bounds;
      for(let i=0;i<mesh.size;i+=18){
        if(i%216===0){const b=i/54,x=bounds[b],y=bounds[b+1],z=bounds[b+2],r=bounds[b+3];
          const d=m[3]*x+m[7]*y+m[11]*z+m[15],cx=m[0]*x+m[4]*y+m[8]*z+m[12],cy=m[1]*x+m[5]*y+m[9]*z+m[13];
          if(d+r<near||d-r>far||cx+d< -r*left||cx-d>r*right||cy+d< -r*bottom||cy-d>r*top){i+=198;continue;}}
        for(let k=0;k<3;k++){const n=i+6*k,x=a[n],y=a[n+1],z=a[n+2],p=k*3;
          v[p]=m[0]*x+m[4]*y+m[8]*z+m[12];v[p+1]=m[1]*x+m[5]*y+m[9]*z+m[13];v[p+2]=m[3]*x+m[7]*y+m[11]*z+m[15];}
        const d0=v[2],d1=v[5],d2=v[8];
        if((d0<near&&d1<near&&d2<near)||(d0>far&&d1>far&&d2>far)||(v[0]<-d0&&v[3]<-d1&&v[6]<-d2)||(v[0]>d0&&v[3]>d1&&v[6]>d2)||(v[1]<-d0&&v[4]<-d1&&v[7]<-d2)||(v[1]>d0&&v[4]>d1&&v[7]>d2))continue;
        const s=Math.max(0,Math.min(1,((d0+d1+d2)/3-view.fogNear)/(view.fogFar-view.fogNear))),fog=s*s*(3-2*s)*.9;
        const uv=mesh.surface,k=i/2,encoded=uv[k+2],tile=view.pixel===false?0:Math.floor(encoded);
        const natural=tile===1||tile===2,shade=natural?Math.round((encoded-tile)*4*255):0;
        let r=natural?shade:Math.round(a[i+3]*255),g=natural?shade:Math.round(a[i+4]*255),bl=natural?shade:Math.round(a[i+5]*255);
        const depth=(d0+d1+d2)/3;
        let tex=null;
        if(tile&&depth<35){
          const lod=Math.min(3,Math.max(0,Math.floor((depth-10)/6)));
          tex=this.palette(tile,r,g,bl,lod);
        }else if(tile){
          r*=TILE_AVERAGE[tile*3]/255;g*=TILE_AVERAGE[tile*3+1]/255;bl*=TILE_AVERAGE[tile*3+2]/255;
        }
        const col=pack(lerp(r,fr,fog),lerp(g,fg,fog),lerp(bl,fb,fog));
        if(d0>=near&&d1>=near&&d2>=near){
          this.triangle(v[0],v[1],d0,v[3],v[4],d1,v[6],v[7],d2,col,tex,uv[k],uv[k+1],uv[k+3],uv[k+4],uv[k+6],uv[k+7]);
          continue;
        }
        const poly=[];
        for(let j=0;j<3;j++){
          const left=(j+2)%3*3,right=j*3,dl=v[left+2],dr=v[right+2];
          if((dl>=near)!==(dr>=near)){
            const t=(near-dl)/(dr-dl);
            poly.push([lerp(v[left],v[right],t),lerp(v[left+1],v[right+1],t),near,
              lerp(uv[k+left],uv[k+right],t),lerp(uv[k+left+1],uv[k+right+1],t)]);
          }
          if(dr>=near)poly.push([v[right],v[right+1],dr,uv[k+right],uv[k+right+1]]);
        }
        for(let j=1;j+1<poly.length;j++){
          const a=poly[0],b=poly[j],c=poly[j+1];
          this.triangle(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2],col,tex,a[3],a[4],b[3],b[4],c[3],c[4]);
        }
      }
      if(mesh===scene.fixed){this.staticColor.set(this.pixels);this.staticZ.set(this.z);this.rev=mesh.revision;this.saved??=new Float32Array(16);this.saved.set(m);}
    }
    this.ctx.putImageData(this.img,0,0);
  }
  dispose(){this.palettes.clear();this.img=this.z=this.pixels=this.staticZ=this.staticColor=this.saved=null;}
}
