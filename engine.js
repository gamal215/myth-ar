/* أساطير — محرك صغير للألعاب. WebGL1 فقط، بدون أي مكتبة خارجية. © جمال أيمن */
(function(){
"use strict";

/* ---------- رياضيات ---------- */
function m4(){ return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]); }
function mul(a,b){ var o=new Float32Array(16);
  for(var i=0;i<4;i++) for(var j=0;j<4;j++){ var s=0;
    for(var k=0;k<4;k++) s+=a[k*4+j]*b[i*4+k];
    o[i*4+j]=s; }
  return o; }
function persp(fov,asp,near,far){ var f=1/Math.tan(fov/2), nf=1/(near-far), o=new Float32Array(16);
  o[0]=f/asp; o[5]=f; o[10]=(far+near)*nf; o[11]=-1; o[14]=2*far*near*nf; return o; }
function lookAt(eye,at,up){
  var zx=eye[0]-at[0], zy=eye[1]-at[1], zz=eye[2]-at[2];
  var zl=Math.hypot(zx,zy,zz)||1; zx/=zl; zy/=zl; zz/=zl;
  var xx=up[1]*zz-up[2]*zy, xy=up[2]*zx-up[0]*zz, xz=up[0]*zy-up[1]*zx;
  var xl=Math.hypot(xx,xy,xz)||1; xx/=xl; xy/=xl; xz/=xl;
  var yx=zy*xz-zz*xy, yy=zz*xx-zx*xz, yz=zx*xy-zy*xx;
  var o=new Float32Array(16);
  o[0]=xx; o[1]=yx; o[2]=zx; o[3]=0;
  o[4]=xy; o[5]=yy; o[6]=zy; o[7]=0;
  o[8]=xz; o[9]=yz; o[10]=zz; o[11]=0;
  o[12]=-(xx*eye[0]+xy*eye[1]+xz*eye[2]);
  o[13]=-(yx*eye[0]+yy*eye[1]+yz*eye[2]);
  o[14]=-(zx*eye[0]+zy*eye[1]+zz*eye[2]);
  o[15]=1;
  return o; }
function model(x,y,z,ry,sx,sy,sz){
  var c=Math.cos(ry), s=Math.sin(ry), o=new Float32Array(16);
  o[0]=c*sx; o[1]=0; o[2]=-s*sx; o[3]=0;
  o[4]=0; o[5]=sy; o[6]=0; o[7]=0;
  o[8]=s*sz; o[9]=0; o[10]=c*sz; o[11]=0;
  o[12]=x; o[13]=y; o[14]=z; o[15]=1;
  return o; }
function hex(h){ if(typeof h!=='string') return h; return [parseInt(h.substr(1,2),16)/255, parseInt(h.substr(3,2),16)/255, parseInt(h.substr(5,2),16)/255]; }
function shade(c,k){ return [c[0]*k, c[1]*k, c[2]*k]; }

/* ---------- أشكال ---------- */
function boxMesh(){
  var p=[], n=[];
  function face(a,b,c,d,nx,ny,nz){
    p.push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2], a[0],a[1],a[2], c[0],c[1],c[2], d[0],d[1],d[2]);
    for(var i=0;i<6;i++) n.push(nx,ny,nz);
  }
  var h=0.5;
  face([-h,-h,h],[h,-h,h],[h,h,h],[-h,h,h], 0,0,1);
  face([h,-h,-h],[-h,-h,-h],[-h,h,-h],[h,h,-h], 0,0,-1);
  face([h,-h,h],[h,-h,-h],[h,h,-h],[h,h,h], 1,0,0);
  face([-h,-h,-h],[-h,-h,h],[-h,h,h],[-h,h,-h], -1,0,0);
  face([-h,h,h],[h,h,h],[h,h,-h],[-h,h,-h], 0,1,0);
  face([-h,-h,-h],[h,-h,-h],[h,-h,h],[-h,-h,h], 0,-1,0);
  return {p:new Float32Array(p), n:new Float32Array(n)};
}
function pyramidMesh(){
  var p=[], n=[], a=[0,1,0];
  var v=[[-0.5,0,0.5],[0.5,0,0.5],[0.5,0,-0.5],[-0.5,0,-0.5],[0,1,0]];
  function tri(i,j,k,ux,uy,uz){ p.push(v[i][0],v[i][1],v[i][2], v[j][0],v[j][1],v[j][2], v[k][0],v[k][1],v[k][2]);
    for(var q=0;q<3;q++) n.push(ux,uy,uz); }
  tri(0,1,4, 0,0.7,1); tri(1,2,4, 1,0.7,0); tri(2,3,4, 0,0.7,-1); tri(3,0,4, -1,0.7,0);
  tri(0,3,2, 0,-1,0); tri(0,2,1, 0,-1,0);
  return {p:new Float32Array(p), n:new Float32Array(n)};
}
function cylMesh(sides){
  var p=[], n=[], S=sides||8, i, a0, a1;
  for(i=0;i<S;i++){
    a0=i/S*Math.PI*2; a1=(i+1)/S*Math.PI*2;
    var x0=Math.cos(a0)*0.5, z0=Math.sin(a0)*0.5, x1=Math.cos(a1)*0.5, z1=Math.sin(a1)*0.5;
    p.push(x0,-0.5,z0, x1,-0.5,z1, x1,0.5,z1); p.push(x0,-0.5,z0, x1,0.5,z1, x0,0.5,z0);
    for(var k=0;k<6;k++) n.push(Math.cos((a0+a1)/2), 0, Math.sin((a0+a1)/2));
  }
  for(i=0;i<S;i++){
    a0=i/S*Math.PI*2; a1=(i+1)/S*Math.PI*2;
    p.push(0,0.5,0, Math.cos(a0)*0.5,0.5,Math.sin(a0)*0.5, Math.cos(a1)*0.5,0.5,Math.sin(a1)*0.5);
    for(var k2=0;k2<3;k2++) n.push(0,1,0);
  }
  return {p:new Float32Array(p), n:new Float32Array(n)};
}
function taperMesh(){
  // a four-sided shaft that narrows toward the top
  var p=[], n=[], top=0.62;
  function quad(a,b,c,d,nx,ny,nz){ p.push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2], a[0],a[1],a[2], c[0],c[1],c[2], d[0],d[1],d[2]);
    for(var i=0;i<6;i++) n.push(nx,ny,nz); }
  var h=0.5, t=top*h;
  quad([-h,-h,h],[h,-h,h],[t,h,t],[-t,h,t], 0,0.25,1);
  quad([h,-h,-h],[-h,-h,-h],[-t,h,-t],[t,h,-t], 0,0.25,-1);
  quad([h,-h,h],[h,-h,-h],[t,h,-t],[t,h,t], 1,0.25,0);
  quad([-h,-h,-h],[-h,-h,h],[-t,h,t],[-t,h,-t], -1,0.25,0);
  return {p:new Float32Array(p), n:new Float32Array(n)};
}
function planeMesh(){
  var p=[-0.5,0,-0.5, 0.5,0,-0.5, 0.5,0,0.5, -0.5,0,-0.5, 0.5,0,0.5, -0.5,0,0.5];
  var n=[]; for(var i=0;i<6;i++) n.push(0,1,0);
  return {p:new Float32Array(p), n:new Float32Array(n)};
}

/* ---------- المحرك ---------- */
var VS = "attribute vec3 aPos; attribute vec3 aNormal;\n"+
"uniform mat4 uModel; uniform mat4 uVP;\n"+
"varying vec3 vN; varying vec3 vW;\n"+
"void main(){ vec4 wp = uModel * vec4(aPos,1.0);\n"+
"  vW = wp.xyz;\n"+
"  vN = normalize((uModel * vec4(aNormal,0.0)).xyz);\n"+
"  gl_Position = uVP * wp; }";
var FS = "precision mediump float;\n"+
"varying vec3 vN; varying vec3 vW;\n"+
"uniform vec3 uColor; uniform vec3 uCam; uniform vec3 uFog;\n"+
"uniform vec3 uRimColor; uniform vec3 uWarmPos; uniform vec3 uWarmColor;\n"+
"uniform float uFogFar; uniform float uAlpha; uniform float uRim; uniform float uWarmR;\n"+
"void main(){\n"+
"  vec3 V = normalize(uCam - vW);\n"+
"  float rim = pow(1.0 - clamp(dot(normalize(vN), V), 0.0, 1.0), 2.6);\n"+
"  float d = length(vW - uWarmPos);\n"+
"  float w = clamp(1.0 - d/uWarmR, 0.0, 1.0); w = w*w*0.55;\n"+
"  vec3 col = uColor + uRimColor*rim*uRim + uWarmColor*w;\n"+
"  float f = clamp(length(uCam - vW)/uFogFar, 0.0, 0.95);\n"+
"  gl_FragColor = vec4(mix(col, uFog, f*0.85), uAlpha); }";

function Game(cfg){
  var canvas = document.getElementById('cv');
  var gl = canvas.getContext('webgl', {antialias:false, alpha:false, powerPreference:'low-power'})
        || canvas.getContext('experimental-webgl', {antialias:false});
  if(!gl){ document.getElementById('nogl').classList.remove('hide'); return null; }

  function sh(t,src){ var s=gl.createShader(t); gl.shaderSource(s,src); gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  var prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER,VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER,FS));
  gl.linkProgram(prog); gl.useProgram(prog);
  var A = { pos: gl.getAttribLocation(prog,'aPos'), nrm: gl.getAttribLocation(prog,'aNormal') };
  var U = {}; ['uModel','uVP','uColor','uCam','uFog','uFogFar','uAlpha','uRimColor','uWarmPos','uWarmColor','uRim','uWarmR'].forEach(function(k){ U[k]=gl.getUniformLocation(prog,k); });

  var meshes = { box: boxMesh(), pyr: pyramidMesh(), cyl: cylMesh(8), plane: planeMesh(), taper: taperMesh() };
  Object.keys(meshes).forEach(function(k){
    var m=meshes[k];
    m.bp=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,m.bp); gl.bufferData(gl.ARRAY_BUFFER,m.p,gl.STATIC_DRAW);
    m.bn=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,m.bn); gl.bufferData(gl.ARRAY_BUFFER,m.n,gl.STATIC_DRAW);
    m.count=m.p.length/3;
  });

  var BG = hex(cfg.palette.bg || '#121114');
  var ACCENT = hex(cfg.palette.accent || '#D3FD37');
  gl.clearColor(BG[0],BG[1],BG[2],1);
  gl.enable(gl.DEPTH_TEST);
  gl.uniform3fv(U.uFog, BG);
  var RIM = hex(cfg.palette.rim || '#E9E2CE');
  var WARM = hex(cfg.palette.warm || '#F0C46A');
  gl.uniform3fv(U.uRimColor, new Float32Array(RIM));
  gl.uniform3fv(U.uWarmColor, new Float32Array(WARM));
  gl.uniform1f(U.uRim, 1.0);
  gl.uniform1f(U.uWarmR, 9.5);
  gl.uniform3f(U.uWarmPos, 0, 1.2, 0);

  /* حالة */
  var W = cfg.world, T = cfg.texts;
  var S = {
    t:0, running:false, dead:false, won:false, t0:0,
    px:W.start[0], pz:W.start[1], pyaw:0, hp:100, maxhp:100,
    camYaw:Math.PI, camPitch:0.30, attack:0, hurt:0, ring:0,
    shrine:0, found:{}, struck:0, msg:'', msgT:0
  };
  var objs=[], foes=[], shrines=[];
  var quality = 1, scale = 1, fpsAvg = 60, lastT = 0, lowFor = 0;

  var colliders=[];
  var glows=[];
  function addObj(o){ objs.push(o); return o; }
  function addGlow(x,y,z,r,color,alpha){ glows.push({x:x,y:y,z:z,sx:r,sy:1,sz:r,c:hex(color),a:alpha}); }
  function collide(x,z,rad){
    for(var i=0;i<colliders.length;i++){
      var c=colliders[i];
      var nx=Math.max(c.x0, Math.min(x, c.x1)), nz=Math.max(c.z0, Math.min(z, c.z1));
      var dx=x-nx, dz=z-nz, d=Math.hypot(dx,dz);
      if(d < rad){
        if(d < 0.0001){ x = (x < (c.x0+c.x1)/2) ? c.x0-rad : c.x1+rad; }
        else { x = nx + dx/d*rad; z = nz + dz/d*rad; }
      }
    }
    return [x,z];
  }
  function block(x,y,z,sx,sy,sz,color,mesh,ry){ return addObj({mesh:mesh||'box', x:x,y:y,z:z, sx:sx,sy:sy,sz:sz, ry:ry||0, c:hex(color)}); }
  function shadowAt(x,z,r,k){ addObj({mesh:'plane', x:x,y:0.015,z:z, sx:r,sy:1,sz:r, ry:0, c:shade(hex(cfg.palette.ground||'#3A342B'), k||0.55)}); }

  /* ---------- بناء العالم ---------- */
  (function build(){
    var P = cfg.palette;
    // أرض
    addObj({mesh:'plane', x:0,y:0,z:0, sx:W.size*2.2,sy:1,sz:W.size*2.2, ry:0, c:hex(P.ground)});
    // بحر/نهر على حرف
    if(W.river){ addObj({mesh:'plane', x:0,y:-0.05,z:W.river.z, sx:W.size,sy:1,sz:W.river.w, ry:0, c:hex(P.water)}); }
    // سور من الكثبان
    var half=W.size/2;
    for(var i=-half;i<half;i+=4){
      block(i, 0.9, -half, 4.4, 1.8+Math.random()*0.8, 3.2, P.dune, 'box', (Math.random()-0.5)*0.4);
      block(i, 0.9,  half, 4.4, 1.8+Math.random()*0.8, 3.2, P.dune, 'box', (Math.random()-0.5)*0.4);
      block(-half, 0.9, i, 3.2, 1.8+Math.random()*0.8, 4.4, P.dune, 'box', (Math.random()-0.5)*0.4);
      block( half, 0.9, i, 3.2, 1.8+Math.random()*0.8, 4.4, P.dune, 'box', (Math.random()-0.5)*0.4);
    }
    // معالم
    (W.props||[]).forEach(function(p){
      if(p.type!=='fire') shadowAt(p.x, p.z, (p.type==='statue'?5.2:2.6), 0.5);
      if(p.type==='obelisk'){
        colliders.push({x0:p.x-0.9,x1:p.x+0.9,z0:p.z-0.9,z1:p.z+0.9});
        block(p.x, 0.2, p.z, 2.1, 0.4, 2.1, shade(hex(P.stone),1.15));
        addObj({mesh:'taper', x:p.x,y:2.1,z:p.z, sx:1.35,sy:3.4,sz:1.35, ry:0, c:hex(P.stone)});
        addObj({mesh:'pyr', x:p.x,y:4.0,z:p.z, sx:0.84,sy:0.75,sz:0.84, ry:0, c:shade(hex(P.stone),1.25)});
      } else if(p.type==='pillar'){
        colliders.push({x0:p.x-0.6,x1:p.x+0.6,z0:p.z-0.6,z1:p.z+0.6});
        block(p.x, 0.18, p.z, 1.5, 0.36, 1.5, shade(hex(P.stone),1.2));
        addObj({mesh:'cyl', x:p.x,y:1.85,z:p.z, sx:1.0,sy:3.0,sz:1.0, ry:0, c:hex(P.stone)});
        block(p.x, 3.42, p.z, 1.35, 0.28, 1.35, shade(hex(P.stone),1.25));
        block(p.x, 3.72, p.z, 1.6, 0.32, 1.6, shade(hex(P.stone),1.1));
      } else if(p.type==='statue'){
        colliders.push({x0:p.x-1.9,x1:p.x+1.9,z0:p.z-1.4,z1:p.z+1.4});
        block(p.x, 0.25, p.z, 4.0, 0.5, 2.8, shade(hex(P.stone),1.2));   // المصطبة
        block(p.x, 0.95, p.z+0.15, 3.3, 0.9, 1.9, P.stone);              // الجسم
        block(p.x-1.15, 0.62, p.z-0.85, 0.7, 0.55, 1.5, P.stone);        // الرجل اليمين
        block(p.x+1.15, 0.62, p.z-0.85, 0.7, 0.55, 1.5, P.stone);
        block(p.x, 1.75, p.z-0.75, 1.15, 1.1, 1.0, P.stone);             // الرأس
        addObj({mesh:'pyr', x:p.x,y:2.35,z:p.z-0.75, sx:1.6,sy:0.55,sz:1.3, ry:0, c:shade(hex(P.stone),1.3)}); // الغطاء
        block(p.x, 1.55, p.z-0.15, 1.9, 0.5, 0.7, shade(hex(P.stone),0.85)); // الكتفين
      } else if(p.type==='rock'){
        block(p.x, 0.4, p.z, 1.6, 0.8, 1.4, P.dune, 'box', Math.random());
      } else if(p.type==='palm'){
        colliders.push({x0:p.x-0.4,x1:p.x+0.4,z0:p.z-0.4,z1:p.z+0.4});
        block(p.x, 1.9, p.z, 0.34, 3.8, 0.34, P.trunk||P.stone);
        addObj({mesh:'pyr', x:p.x,y:4.0,z:p.z, sx:2.6,sy:1.1,sz:2.6, ry:0.6, c:hex(P.leaf||P.dune)});
        addObj({mesh:'pyr', x:p.x,y:3.7,z:p.z, sx:3.1,sy:0.9,sz:1.4, ry:0.2, c:hex(P.leaf||P.dune)});
      } else if(p.type==='tent'){
        addObj({mesh:'pyr', x:p.x,y:0.9,z:p.z, sx:3.4,sy:1.8,sz:3.4, ry:0.4, c:hex(P.tent||P.dune)});
        block(p.x, 0.9, p.z, 0.16, 2.2, 0.16, P.stone);
      } else if(p.type==='fire'){
        block(p.x, 0.3, p.z, 1.1, 0.6, 1.1, P.stone);
        addObj({mesh:'pyr', x:p.x,y:0.9,z:p.z, sx:0.8,sy:1.1,sz:0.8, ry:0, c:ACCENT});
      }
    });
    // مقامات
    (W.shrines||[]).forEach(function(s,idx){
      colliders.push({x0:s.x-1.7,x1:s.x+1.7,z0:s.z-1.7,z1:s.z+1.7});
      block(s.x, 0.25, s.z, 3.2, 0.5, 3.2, P.stone);
      block(s.x, 1.5, s.z, 0.7, 2.4, 0.7, P.stone);
      addObj({mesh:'plane', x:s.x,y:0.04,z:s.z, sx:4.2,sy:1,sz:4.2, ry:0, c:shade(hex(P.warm||'#F0C46A'),0.55)});
      addObj({mesh:'pyr', x:s.x,y:1.05,z:s.z, sx:0.9,sy:1.3,sz:0.9, ry:0, c:hex(P.warm||'#F0C46A')});
      addGlow(s.x, 1.35, s.z, 1.5, P.warm||'#F0C46A', 0.34);
      addGlow(s.x, 1.35, s.z, 3.2, P.warm||'#F0C46A', 0.14);
      addGlow(s.x, 1.35, s.z, 5.6, P.warm||'#F0C46A', 0.07);
      var beam = addObj({mesh:'box', x:s.x,y:3.4,z:s.z, sx:0.16,sy:5.2,sz:0.16, ry:0, c:shade(hex(P.warm||'#F0C46A'),1.1)});
      shrines.push({x:s.x, z:s.z, idx:idx, beam:beam});
    });
  })();

  /* أعداء */
  function spawnFoes(){
    foes.forEach(function(f){ if(f.obj) f.obj.forEach(function(o){ o.dead=true; }); });
    foes = [];
    (W.foes||[]).forEach(function(f, i){
      var parts = [];
      var body = block(f.x, 0.85, f.z, 0.9, 1.5, 0.7, cfg.palette.foe);
      var head = block(f.x, 1.85, f.z, 0.62, 0.6, 0.62, cfg.palette.foeHead || cfg.palette.foe);
      var shad = addObj({mesh:'plane', x:f.x,y:0.02,z:f.z, sx:1.5,sy:1,sz:1.5, ry:0, c:shade(hex(cfg.palette.ground),0.55)});
      parts.push(body, head, shad);
      foes.push({x:f.x, z:f.z, hp:f.hp||60, max:f.hp||60, cd:0, alive:true, obj:parts, body:body, head:head, shad:shad, phase:i*1.7});
    });
  }
  spawnFoes();

  /* ---------- إدخال ---------- */
  var keys={}, jx=0, jy=0, look={on:false,x:0,y:0}, touchId=null, lookId=null;
  window.addEventListener('keydown', function(e){ keys[e.key.toLowerCase()]=true; });
  window.addEventListener('keyup', function(e){ keys[e.key.toLowerCase()]=false; });
  var stick = document.getElementById('stick'), knob = document.getElementById('knob');
  function stickMove(t){
    var r = stick.getBoundingClientRect();
    var dx = t.clientX - (r.left+r.width/2), dy = t.clientY - (r.top+r.height/2);
    var m = Math.hypot(dx,dy), max = r.width*0.42;
    if(m>max){ dx=dx/m*max; dy=dy/m*max; m=max; }
    knob.style.transform = 'translate('+dx+'px,'+dy+'px)';
    jx = dx/max; jy = dy/max;
  }
  function stickEnd(){ jx=0; jy=0; knob.style.transform='translate(0,0)'; }
  canvas.addEventListener('touchstart', function(e){
    for(var i=0;i<e.changedTouches.length;i++){
      var t=e.changedTouches[i];
      var onStick = stick && (function(){ var r=stick.getBoundingClientRect();
        return t.clientX>=r.left-20 && t.clientX<=r.right+20 && t.clientY>=r.top-20 && t.clientY<=r.bottom+20; })();
      if(onStick && touchId===null){ touchId=t.identifier; stickMove(t); }
      else if(lookId===null){ lookId=t.identifier; look.on=true; look.x=t.clientX; look.y=t.clientY; }
    }
    e.preventDefault();
  }, {passive:false});
  canvas.addEventListener('touchmove', function(e){
    for(var i=0;i<e.changedTouches.length;i++){
      var t=e.changedTouches[i];
      if(t.identifier===touchId) stickMove(t);
      else if(t.identifier===lookId){
        S.camYaw -= (t.clientX-look.x)*0.006;
        S.camPitch = Math.max(0.05, Math.min(0.85, S.camPitch + (t.clientY-look.y)*0.004));
        look.x=t.clientX; look.y=t.clientY;
      }
    }
    e.preventDefault();
  }, {passive:false});
  canvas.addEventListener('touchend', function(e){
    for(var i=0;i<e.changedTouches.length;i++){
      var t=e.changedTouches[i];
      if(t.identifier===touchId){ touchId=null; stickEnd(); }
      if(t.identifier===lookId){ lookId=null; look.on=false; }
    }
  });
  var mouseDown=false, mx=0, my=0;
  canvas.addEventListener('mousedown', function(e){ mouseDown=true; mx=e.clientX; my=e.clientY; });
  window.addEventListener('mouseup', function(){ mouseDown=false; });
  window.addEventListener('mousemove', function(e){
    if(!mouseDown) return;
    S.camYaw -= (e.clientX-mx)*0.006;
    S.camPitch = Math.max(0.05, Math.min(0.85, S.camPitch + (e.clientY-my)*0.004));
    mx=e.clientX; my=e.clientY;
  });
  function strike(){ if(S.attack<=0 && !S.dead && !S.won){ S.attack = 0.42; S.struck = 0; } }
  var atkBtn=document.getElementById('atk');
  atkBtn.addEventListener('touchstart', function(e){ e.preventDefault(); strike(); }, {passive:false});
  atkBtn.addEventListener('click', function(e){ e.preventDefault(); strike(); });

  /* ---------- حفظ ---------- */
  var SAVE = 'myth-' + (cfg.id||'game');
  function save(){ try{ localStorage.setItem(SAVE, JSON.stringify({shrine:S.shrine, found:S.found, won:S.won})); }catch(e){} }
  function load(){ try{ var d=JSON.parse(localStorage.getItem(SAVE)||'null'); if(d){ S.shrine=d.shrine||0; S.found=d.found||{}; S.won=!!d.won; return d; } }catch(e){} return null; }
  function applyLoad(d){
    if(!d) return;
    var s = shrines[S.shrine] || shrines[0];
    if(s){ S.px=s.x; S.pz=s.z+2; }
    if(S.won) finish(true);
  }

  /* ---------- واجهة ---------- */
  var elObj=document.getElementById('obj'), elMsg=document.getElementById('msg'),
      elHp=document.getElementById('hpfill'), elMark=document.getElementById('marker'),
      elWin=document.getElementById('win'), elDead=document.getElementById('dead');
  function say(t){ S.msg=t; S.msgT=2.6; elMsg.textContent=t; elMsg.classList.remove('hide'); }
  function finish(quiet){
    S.won=true; save();
    if(!quiet){ elWin.classList.remove('hide');
      document.getElementById('winTime').textContent = fmt(S.t); }
  }
  function fmt(s){ var m=Math.floor(s/60), r=Math.floor(s%60); return (m<10?'0':'')+m+':'+(r<10?'0':'')+r; }
  function reset(){
    S.dead=false; S.hp=S.maxhp; S.won=false; S.t=0; S.attack=0;
    var s = shrines[S.shrine] || shrines[0];
    S.px=s.x; S.pz=s.z+2.4; S.camYaw=Math.PI;
    spawnFoes(); elDead.classList.add('hide'); elWin.classList.add('hide');
  }

  /* ---------- الحلقة ---------- */
  var VP=new Float32Array(16), cam=[0,0,0];
  function frame(now){
    if(!lastT) lastT=now;
    var dt = Math.min(0.05, (now-lastT)/1000); lastT=now;
    if(S.running && !S.won){
      S.t += dt;
      update(dt);
    }
    draw();
    var inst = dt>0 ? 1/dt : 60;
    fpsAvg = fpsAvg*0.92 + inst*0.08;
    if(S.running && fpsAvg < 34){ lowFor += dt; if(lowFor>1.2 && scale>0.62){ scale-=0.16; lowFor=0; resize(); } }
    else lowFor = 0;
    requestAnimationFrame(frame);
  }

  function update(dt){
    // حركة
    var mx2=0, mz2=0;
    if(keys['w']||keys['arrowup']) mz2+=1;
    if(keys['s']||keys['arrowdown']) mz2-=1;
    if(keys['a']||keys['arrowleft']) mx2-=1;
    if(keys['d']||keys['arrowright']) mx2+=1;
    if(jx||jy){ mx2=jx; mz2=-jy; }
    var len=Math.hypot(mx2,mz2);
    if(len>0.08){
      mx2/=len; mz2/=len;
      var sp = 4.2*dt;
      var ca=Math.cos(S.camYaw), sa=Math.sin(S.camYaw);
      // الكاميرا ورا اللاعب: قدّام = (sin,0,cos)، يمين الشاشة = (-cos,0,sin)
      var wx = sa*mz2 - ca*mx2, wz = ca*mz2 + sa*mx2;
      var nxp = S.px + wx*sp, nzp = S.pz + wz*sp;
      var fixed = collide(nxp, nzp, 0.55);
      S.px = fixed[0]; S.pz = fixed[1];
      S.pyaw = Math.atan2(wx, wz);
      var lim = W.size/2 - 2;
      S.px = Math.max(-lim, Math.min(lim, S.px));
      S.pz = Math.max(-lim, Math.min(lim, S.pz));
    }
    if(S.attack>0){
      S.attack -= dt;
      if(S.struck<=0 && S.attack<0.26){
        S.struck = 1;
        var fx=Math.sin(S.pyaw), fz=Math.cos(S.pyaw);
        foes.forEach(function(f){
          if(!f.alive) return;
          var dx=f.x-S.px, dz=f.z-S.pz, d=Math.hypot(dx,dz);
          if(d<2.6){
            var dot=(dx/d)*fx + (dz/d)*fz;
            if(dot>0.25){
              f.hp -= 34; f.hurtT=0.2;
              if(f.hp<=0){ f.alive=false; f.obj.forEach(function(o){ o.dead=true; }); }
            }
          }
        });
      }
    }
    if(S.hurt>0) S.hurt-=dt;
    // أعداء
    foes.forEach(function(f){
      if(!f.alive) return;
      var dx=S.px-f.x, dz=S.pz-f.z, d=Math.hypot(dx,dz)||1;
      if(d<14){
        var sp2 = 2.3*dt;
        f.x += dx/d*sp2; f.z += dz/d*sp2;
      }
      f.phase += dt*3;
      var bob = Math.sin(f.phase)*0.06;
      f.body.x=f.x; f.body.z=f.z; f.body.y=0.85+bob;
      f.head.x=f.x; f.head.z=f.z; f.head.y=1.85+bob;
      f.shad.x=f.x; f.shad.z=f.z;
      f.body.ry = Math.atan2(dx,dz);
      if(d<1.9){ f.cd-=dt; if(f.cd<=0){ f.cd=1.25; S.hp-=12; S.hurt=0.35; if(S.hp<=0){ die(); } } }
    });
    // مقامات
    shrines.forEach(function(s){
      var d=Math.hypot(S.px-s.x, S.pz-s.z);
      s.beam.sy = 5.2 + Math.sin(S.t*2+s.idx)*0.5;
      if(d<2.6){
        if(!S.found[s.idx]){ S.found[s.idx]=true; save(); }
        S.ring += dt;
        if(S.ring>0.5){
          S.ring=0;
          if(S.hp<S.maxhp){ S.hp=Math.min(S.maxhp, S.hp+35); say(T.healed); }
          if(s.idx>S.shrine){ S.shrine=s.idx; save(); say(T.saved); }
          if(s.idx===shrines.length-1){ finish(false); }
        }
      }
    });
    if(S.px!==undefined && shrines.length){
      var last=shrines[shrines.length-1];
      if(Math.hypot(S.px-last.x, S.pz-last.z)<2.6) finish(false);
    }
    if(S.msgT>0){ S.msgT-=dt; if(S.msgT<=0) elMsg.classList.add('hide'); }
    elHp.style.width = Math.max(0, (S.hp/S.maxhp*100))+'%';
    elHp.style.background = S.hp/S.maxhp>0.35 ? '#D3FD37' : '#FFFFFF';
    updateMarker();
  }

  function die(){
    S.dead=true; S.hp=0;
    elDead.classList.remove('hide');
    setTimeout(function(){ reset(); }, 1100);
  }

  /* علامة الهدف */
  var projTmp=[0,0,0];
  function project(x,y,z){
    var v=[x,y,z,1], o=[0,0,0,0];
    for(var i=0;i<4;i++){ o[i]=VP[i]*v[0]+VP[4+i]*v[1]+VP[8+i]*v[2]+VP[12+i]*v[3]; }
    if(o[3]<=0.001) return null;
    return [(o[0]/o[3]*0.5+0.5), (0.5-o[1]/o[3]*0.5), o[3]];
  }
  function updateMarker(){
    var target = shrines[shrines.length-1];
    if(!target) return;
    var p = project(target.x, 3.4, target.z);
    var w=window.innerWidth, h=window.innerHeight;
    if(p && p[0]>0.06 && p[0]<0.94 && p[1]>0.08 && p[1]<0.92){
      elMark.style.transform='translate('+(p[0]*w-14)+'px,'+(p[1]*h-14)+'px) rotate(45deg)';
      elMark.style.opacity = 1;
    } else {
      var dx = target.x-S.px, dz = target.z-S.pz;
      var ang = Math.atan2(dx,dz) - S.camYaw;
      var cx=w/2, cy=h*0.42, r=Math.min(w,h)*0.33;
      var ax=Math.sin(ang), ay=-Math.cos(ang);
      elMark.style.transform='translate('+(cx+ax*r-14)+'px,'+(cy+ay*r-14)+'px) rotate('+(ang*180/Math.PI)+'deg)';
      elMark.style.opacity = 0.75;
    }
  }

  function draw(){
    resizeIfNeeded();
    var asp = canvas.width/canvas.height;
    var camDist = 6.8, camH = 2.5 + S.camPitch*3.0;
    var cx = S.px - Math.sin(S.camYaw)*camDist, cz = S.pz - Math.cos(S.camYaw)*camDist;
    cam = [cx, camH, cz];
    var P = persp(1.12, asp, 0.1, 95);
    var V = lookAt(cam, [S.px, 1.45, S.pz], [0,1,0]);
    VP = mul(P, V);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(prog);
    gl.uniformMatrix4fv(U.uVP,false,VP);
    gl.uniform3fv(U.uCam, new Float32Array(cam));
    var wp=[0,1.2,0], wd=1e9;
    for(var si=0;si<shrines.length;si++){
      var sd=Math.hypot(shrines[si].x-cam[0], shrines[si].z-cam[2]);
      if(sd<wd){ wd=sd; wp=[shrines[si].x,1.2,shrines[si].z]; }
    }
    gl.uniform3fv(U.uWarmPos, new Float32Array(wp));
    gl.uniform1f(U.uFogFar, 115);

    if(window.__GDBG) window.__GDBG({px:S.px,pz:S.pz,yaw:S.pyaw,camYaw:S.camYaw,cam:cam.slice(),objs:objs.length,shrines:shrines.map(function(s){return [s.x,s.z];})});
    // اللاعب
    var swing = S.attack>0 ? Math.sin((0.42-S.attack)*14)*0.5 : 0;
    var fx2=Math.sin(S.pyaw), fz2=Math.cos(S.pyaw), rx2=Math.cos(S.pyaw), rz2=-Math.sin(S.pyaw);
    var pb = {mesh:'box', x:S.px, y:0.95, z:S.pz, sx:0.5, sy:0.85, sz:0.34, ry:S.pyaw, c:hex(cfg.palette.player)};
    var plegs = {mesh:'box', x:S.px, y:0.3, z:S.pz, sx:0.42, sy:0.6, sz:0.3, ry:S.pyaw, c:shade(hex(cfg.palette.player),0.72)};
    var psh2 = {mesh:'box', x:S.px, y:1.42, z:S.pz, sx:0.66, sy:0.16, sz:0.4, ry:S.pyaw, c:hex(cfg.palette.player)};
    var ph = {mesh:'box', x:S.px, y:1.68, z:S.pz, sx:0.34, sy:0.34, sz:0.34, ry:S.pyaw, c:hex(cfg.palette.playerHead||cfg.palette.player)};
    var arm = {mesh:'box', x:S.px+rx2*0.34+fx2*0.18, y:1.1, z:S.pz+rz2*0.34+fz2*0.18, sx:0.14, sy:0.5, sz:0.14, ry:S.pyaw, c:hex(cfg.palette.player)};
    var staff = {mesh:'box', x:S.px+rx2*0.36+fx2*(0.35+swing*0.5), y:1.0+swing*0.15, z:S.pz+rz2*0.36+fz2*(0.35+swing*0.5), sx:0.1, sy:1.7, sz:0.1, ry:S.pyaw, c:ACCENT};
    var psh = {mesh:'plane', x:S.px, y:0.02, z:S.pz, sx:1.4, sy:1, sz:1.4, ry:0, c:shade(hex(cfg.palette.ground),0.5)};
    if(S.hurt>0){ pb.c=[1,1,1]; ph.c=[1,1,1]; }

    var list = objs.concat(foes.filter(function(f){return f.alive;}).reduce(function(a,f){ return a.concat(f.obj); },[]));
    list.push(psh, plegs, pb, psh2, ph, arm, staff);
    for(var i=0;i<list.length;i++){
      var o=list[i];
      if(o.dead) continue;
      var m = meshes[o.mesh]||meshes.box;
      gl.bindBuffer(gl.ARRAY_BUFFER, m.bp);
      gl.enableVertexAttribArray(A.pos); gl.vertexAttribPointer(A.pos,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.bn);
      gl.enableVertexAttribArray(A.nrm); gl.vertexAttribPointer(A.nrm,3,gl.FLOAT,false,0,0);
      gl.uniformMatrix4fv(U.uModel,false, model(o.x,o.y,o.z,o.ry||0,o.sx,o.sy,o.sz));
      gl.uniform3fv(U.uColor, new Float32Array(o.c));
      gl.drawArrays(gl.TRIANGLES,0,m.count);
    }
    // لمعة المقامات: طبقة مخلوطة فوق المشهد
    if(glows.length){
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
      gl.uniform1f(U.uAlpha, 1.0);
      var pm=meshes.plane;
      gl.bindBuffer(gl.ARRAY_BUFFER, pm.bp); gl.enableVertexAttribArray(A.pos); gl.vertexAttribPointer(A.pos,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ARRAY_BUFFER, pm.bn); gl.enableVertexAttribArray(A.nrm); gl.vertexAttribPointer(A.nrm,3,gl.FLOAT,false,0,0);
      for(var g=0;g<glows.length;g++){
        var go=glows[g];
        gl.uniform1f(U.uAlpha, go.a); gl.uniform1f(U.uRim, 0.0);
        gl.uniformMatrix4fv(U.uModel,false, model(go.x,go.y,go.z,0,go.sx,go.sy,go.sz));
        gl.uniform3fv(U.uColor, new Float32Array(go.c));
        gl.drawArrays(gl.TRIANGLES,0,pm.count);
      }
      gl.uniform1f(U.uAlpha, 1.0); gl.uniform1f(U.uRim, 1.0);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
  }

  var needResize=true;
  function resize(){ needResize=true; }
  function resizeIfNeeded(){
    var dpr = Math.min(window.devicePixelRatio||1, 1.5) * scale;
    var w = Math.floor(canvas.clientWidth*dpr), h = Math.floor(canvas.clientHeight*dpr);
    if(canvas.width!==w || canvas.height!==h){ canvas.width=w; canvas.height=h; }
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', function(){ setTimeout(resize,200); });

  /* بدء */
  var saved = load();
  applyLoad(saved);
  document.getElementById('begin').addEventListener('click', function(){
    document.getElementById('intro').classList.add('hide');
    S.running=true; S.t0=performance.now();
  });
  document.getElementById('again').addEventListener('click', function(){
    try{ localStorage.removeItem(SAVE); }catch(e){}
    S.shrine=0; S.found={}; S.won=false; S.hp=S.maxhp; reset(); S.running=true;
    document.getElementById('intro').classList.add('hide');
  });
  document.getElementById('obj').textContent = T.objective;
  requestAnimationFrame(frame);
  return {state:S};
}

window.MythGame = Game;
})();
