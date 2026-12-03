import {ATLAS, ATLAS_SIZE, ATLAS_HEIGHT} from './tiles.js';

export const VERTEX=`
attribute vec3 aPos;
attribute vec3 aColor;
attribute vec3 aSurface;
uniform mat4 uM;
uniform mediump float uSky;
varying mediump vec3 color, surface;
varying mediump float depth;
void main(){
  color=aColor; surface=aSurface;
  if(uSky>.5){gl_Position=vec4(aPos,1.0);depth=0.0;}
  else{gl_Position=uM*vec4(aPos,1.0);depth=gl_Position.w;}
}`;

export const FRAGMENT=`
precision mediump float;
uniform float uSky, uPixel;
uniform vec2 uFog, uHeightPitch;
uniform vec3 uHorizon;
uniform sampler2D uAtlas;
varying mediump vec3 color, surface;
varying mediump float depth;
void main(){
  if(uSky>.5){
    float t=clamp((gl_FragCoord.y/uHeightPitch.x-.45)*.95+uHeightPitch.y*.80,0.0,1.0);
    gl_FragColor=vec4(mix(uHorizon,vec3(.34,.65,.87),t),1.0);
  }else{
    vec3 base=color;
    float id=floor(surface.z);
    if(uPixel>.5 && id>.5){
      vec2 origin=vec2(mod(id,4.0),floor(id*.25))*16.0;
      vec2 uv=(origin+.5+fract(surface.xy)*15.0)/vec2(${ATLAS_SIZE}.0,${ATLAS_HEIGHT}.0);
      vec3 tex=texture2D(uAtlas,uv).rgb;
      bool natural=id<2.5;
      float farMix=smoothstep(13.0,43.0,depth);
      vec3 avg=natural?(id<1.5?vec3(.51,.77,.40):vec3(.62,.48,.32)):vec3(.88);
      tex=mix(tex,avg,farMix);
      base=(natural?vec3(fract(surface.z)*4.0):color)*tex;
    }
    gl_FragColor=vec4(mix(base,uHorizon,smoothstep(uFog.x,uFog.y,depth)*.90),1.0);
  }
}`;
export class WebGLView{
  constructor(canvas){
    this.canvas=canvas;this.name='WebGL';
    const options={alpha:true,antialias:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'};
    const gl=canvas.getContext('webgl',options)||canvas.getContext('experimental-webgl',options);
    if(!gl)throw Error('WebGL unavailable');this.gl=gl;
    const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(message);}return s;};
    const p=gl.createProgram(),v=compile(gl.VERTEX_SHADER,VERTEX),f=compile(gl.FRAGMENT_SHADER,FRAGMENT);
    gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)){gl.deleteProgram(p);throw Error('shader link failed');}
    this.p=p;gl.useProgram(p);this.pos=gl.getAttribLocation(p,'aPos');this.color=gl.getAttribLocation(p,'aColor');this.surface=gl.getAttribLocation(p,'aSurface');
    this.u=Object.fromEntries(['uM','uSky','uPixel','uFog','uHorizon','uHeightPitch','uAtlas'].map(n=>[n,gl.getUniformLocation(p,n)]));
    this.texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,ATLAS_SIZE,ATLAS_HEIGHT,0,gl.RGBA,gl.UNSIGNED_BYTE,ATLAS);
    // Nearest magnification draws square texels; distant faces fade to the tile mean.
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.uniform1i(this.u.uAtlas,0);
    this.sky=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.sky);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),gl.STATIC_DRAW);
    this.buffers=[gl.createBuffer(),gl.createBuffer()];this.uvBuffers=[gl.createBuffer(),gl.createBuffer()];
    this.cap=[0,0];this.rev=[-1,-1];gl.enableVertexAttribArray(this.pos);gl.clearColor(0,0,0,0);
  }
  resize(w,h){this.canvas.width=w;this.canvas.height=h;this.gl.viewport(0,0,w,h);}
  draw(scene,v){
    const gl=this.gl,u=this.u;
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(u.uHorizon,v.horizon||[.82,.91,.92]);
    if(!v.hasSky){
      gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disableVertexAttribArray(this.color);gl.disableVertexAttribArray(this.surface);
      gl.bindBuffer(gl.ARRAY_BUFFER,this.sky);gl.vertexAttribPointer(this.pos,3,gl.FLOAT,false,0,0);
      gl.uniform1f(u.uSky,1);gl.uniform2f(u.uHeightPitch,this.canvas.height,v.pitch);gl.drawArrays(gl.TRIANGLES,0,3);
    }
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.enableVertexAttribArray(this.color);gl.enableVertexAttribArray(this.surface);
    gl.uniform1f(u.uSky,0);gl.uniform1f(u.uPixel,v.pixel===false?0:1);
    gl.uniformMatrix4fv(u.uM,false,v.matrix);gl.uniform2f(u.uFog,v.fogNear,v.fogFar);
    for(let i=0;i<2;i++){
      const mesh=i?scene.dynamic:scene.fixed;if(!mesh.size)continue;
      const changed=this.rev[i]!==mesh.revision,grow=this.cap[i]<mesh.data.byteLength,usage=i?gl.DYNAMIC_DRAW:gl.STATIC_DRAW;
      gl.bindBuffer(gl.ARRAY_BUFFER,this.buffers[i]);
      if(grow)gl.bufferData(gl.ARRAY_BUFFER,mesh.data.byteLength,usage);
      if(changed)gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh.data.subarray(0,mesh.size));
      gl.vertexAttribPointer(this.pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(this.color,3,gl.FLOAT,false,24,12);
      gl.bindBuffer(gl.ARRAY_BUFFER,this.uvBuffers[i]);
      if(grow)gl.bufferData(gl.ARRAY_BUFFER,mesh.surface.byteLength,usage);
      if(changed)gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh.surface.subarray(0,mesh.size/2));
      gl.vertexAttribPointer(this.surface,3,gl.FLOAT,false,12,0);
      this.cap[i]=mesh.data.byteLength;this.rev[i]=mesh.revision;
      gl.drawArrays(gl.TRIANGLES,0,mesh.size/6);
    }
  }
  dispose(){for(const b of [this.sky,...this.buffers,...this.uvBuffers])this.gl.deleteBuffer(b);this.gl.deleteTexture(this.texture);this.gl.deleteProgram(this.p);}
}
