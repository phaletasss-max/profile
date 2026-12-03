
/* GPU point cloud and a damped, advected cursor wake. No external runtime. */
const canvas = document.getElementById('particle-canvas');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 760px)');
const vertexQuad = '#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}';
const fluidFrag = '#version 300 es\nprecision highp float;\nuniform sampler2D field;uniform vec2 size,mouse,previous,force;uniform float dt,splat;out vec4 outField;\nvoid main(){vec2 uv=gl_FragCoord.xy/size;vec4 old=texture(field,uv);vec2 at=clamp(uv-old.xy*dt*.35,vec2(0.),vec2(1.));vec4 f=texture(field,at);vec2 px=1./size;vec4 average=(texture(field,at+vec2(px.x,0.))+texture(field,at-vec2(px.x,0.))+texture(field,at+vec2(0.,px.y))+texture(field,at-vec2(0.,px.y)))*.25;f=mix(f,average,.13)*vec4(pow(.94,dt*60.),pow(.94,dt*60.),pow(.96,dt*60.),1.);vec2 ab=mouse-previous;float h=clamp(dot(uv-previous,ab)/max(dot(ab,ab),.00001),0.,1.);vec2 delta=uv-previous-ab*h;float w=exp(-dot(delta,delta)/.0018)*splat;f.xy+=force*w*.27;f.z=max(f.z,w);outField=vec4(clamp(f.xy,vec2(-2.),vec2(2.)),clamp(f.z,0.,1.),1.);}';
const pointVert = '#version 300 es\nprecision highp float;\nuniform sampler2D field;uniform vec2 resolution,gaze;uniform float time,dpr,live;out vec3 col;out float light;\nfloat hash(float n){return fract(sin(n*127.1+311.7)*43758.5453);}\nmat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}\nvoid main(){float id=float(gl_VertexID);float a=hash(id+1.)*6.2831853,b=hash(id+47.)*6.2831853,k=hash(id+113.);float radius=.78+.12*sin(3.*a)+.07*cos(5.*a);float tube=(.26+.10*sin(2.*a+.6))*mix(.62,1.05,pow(k,.27));vec3 p=vec3((radius+tube*cos(b))*cos(a),(radius+tube*cos(b))*sin(a),tube*sin(b)+.20*sin(2.*a));p.xy=rot(-.45)*p.xy;p.yz=rot(.64+gaze.y*.18)*p.yz;p.xz=rot(.32+gaze.x*.23)*p.xz;p.z+=.04*sin(time*.65+a*3.)*live;float aspect=resolution.x/resolution.y;float scale=min(.67,aspect*.57);vec2 q=p.xy*scale/vec2(aspect,1.)/(1.+p.z*.17);vec2 uv=q*.5+.5;vec4 f=texture(field,uv);q+=f.xy*f.z*.22*live;float sparkle=pow(hash(id+291.),35.);col=mix(vec3(.38,.39,.43),vec3(.67,.48,1.),sparkle);light=(.19+.32*hash(id+79.))*(.75+.25*sin(time*1.4+id*.31)*live);gl_Position=vec4(q,p.z*.15,1.);gl_PointSize=clamp((.8+hash(id+19.)*1.8)*dpr/(1.+p.z*.25),1.,5.);}';
const pointFrag = '#version 300 es\nprecision mediump float;in vec3 col;in float light;out vec4 color;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=pow(1.-d,1.5)*light;color=vec4(col*a,a);}';
function run() {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power',preserveDrawingBuffer:false});
  if(!gl) return;
  const ext=gl.getExtension('EXT_color_buffer_float');
  if(!ext) return;
  // Use nearest sampling if linear float texture filtering is not supported.
  const filter=gl.getExtension('OES_texture_float_linear')?gl.LINEAR:gl.NEAREST;
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(message);}return s;}
  function program(v,f){const p=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,v),fs=shader(gl.FRAGMENT_SHADER,f);gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;}
  const fluid=program(vertexQuad,fluidFrag),points=program(pointVert,pointFrag);
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const n=mobile.matches?128:256;
  function target(){const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,n,n,0,gl.RGBA,gl.HALF_FLOAT,null);const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Float framebuffer unavailable');gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return {tex,fb};}
  let read=target(),write=target();
  function uniforms(p,names){return Object.fromEntries(names.map(k=>[k,gl.getUniformLocation(p,k)]));}
  const u=uniforms(fluid,['field','size','mouse','previous','force','dt','splat']),v=uniforms(points,['field','resolution','gaze','time','dpr','live']);
  let count=mobile.matches?16384:(new URLSearchParams(location.search).get('graphics')==='ultra'?262144:((navigator.hardwareConcurrency||4)>=8?65536:32768)),dpr=1,raf=0,last=0,frames=0,slow=0,stopped=false;
  let mouse=[.5,.5],previous=[.5,.5],gaze=[0,0],lastMove=0,dirty=false;
  function pointer(e){if(reduced.matches)return;mouse=[e.clientX/Math.max(1,innerWidth),1-e.clientY/Math.max(1,innerHeight)];if(!lastMove)previous=mouse.slice();lastMove=performance.now();dirty=true;}
  function resize(){dpr=Math.min(devicePixelRatio||1,mobile.matches?1.35:1.75);canvas.width=Math.max(1,Math.round(innerWidth*dpr));canvas.height=Math.max(1,Math.round(innerHeight*dpr));if(reduced.matches&&!stopped)draw(performance.now(),true);}
  function draw(now,once=false){
    if(stopped||document.hidden)return;
    const dt=last?Math.min(.04,Math.max(.001,(now-last)/1000)):1/60;last=now;
    const motion=!reduced.matches;
    if(motion){let dx=mouse[0]-previous[0],dy=mouse[1]-previous[1];const magnitude=Math.hypot(dx,dy);const splat=dirty&&magnitude>.0001?1:0;
      gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,write.fb);gl.viewport(0,0,n,n);gl.useProgram(fluid);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,read.tex);gl.uniform1i(u.field,0);gl.uniform2f(u.size,n,n);gl.uniform2fv(u.mouse,mouse);gl.uniform2fv(u.previous,previous);gl.uniform2f(u.force,Math.max(-2,Math.min(2,dx*38)),Math.max(-2,Math.min(2,dy*38)));gl.uniform1f(u.dt,dt);gl.uniform1f(u.splat,splat);gl.drawArrays(gl.TRIANGLES,0,3);[read,write]=[write,read];previous=mouse.slice();dirty=false;gaze[0]+=(mouse[0]*2-1-gaze[0])*.045;gaze[1]+=(mouse[1]*2-1-gaze[1])*.045;
      if(++frames>90){slow=dt>.026?slow+1:Math.max(0,slow-1);if(slow>35&&count>16384){count=Math.max(16384,count/2);slow=0;}}
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(points);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,read.tex);gl.uniform1i(v.field,0);gl.uniform2f(v.resolution,canvas.width,canvas.height);gl.uniform2fv(v.gaze,motion?gaze:[0,0]);gl.uniform1f(v.time,motion?now*.001:0);gl.uniform1f(v.dpr,dpr);gl.uniform1f(v.live,motion?1:0);gl.drawArrays(gl.POINTS,0,count);canvas.dataset.live='true';
    if(motion&&!once)raf=requestAnimationFrame(draw);
  }
  function restart(){cancelAnimationFrame(raf);last=0;if(!document.hidden&&!stopped)draw(performance.now());}
  addEventListener('pointermove',pointer,{passive:true});addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',restart);reduced.addEventListener('change',restart);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stopped=true;cancelAnimationFrame(raf);delete canvas.dataset.live;});canvas.addEventListener('webglcontextrestored',()=>location.reload());
  resize();restart();
}
try {if(canvas)run();} catch(e) {if(canvas)delete canvas.dataset.live; console.warn('Particle renderer unavailable; static fallback active.',e.message);}
