(()=>{
'use strict';
const canvas=document.getElementById('game'),gl=canvas.getContext('webgl',{antialias:true,alpha:false});
if(!gl){document.getElementById('status').textContent='WebGL is not supported on this browser.';return;}
const vs=`attribute vec3 p;attribute vec3 n;uniform mat4 mvp;uniform mat4 model;varying vec3 N;varying vec3 W;void main(){vec4 w=model*vec4(p,1.);W=w.xyz;N=mat3(model)*n;gl_Position=mvp*vec4(p,1.);}`;
const fs=`precision mediump float;varying vec3 N;varying vec3 W;uniform vec3 color;uniform vec3 lightDir;void main(){float l=max(dot(normalize(N),normalize(-lightDir)),0.0);float shade=.42+.58*l;float fog=smoothstep(55.0,145.0,length(W.xz));vec3 c=color*shade;vec3 sky=vec3(.48,.59,.66);gl_FragColor=vec4(mix(c,sky,fog),1.);}`;
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(s);return s;}
const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);gl.useProgram(prog);
const loc={p:gl.getAttribLocation(prog,'p'),n:gl.getAttribLocation(prog,'n'),mvp:gl.getUniformLocation(prog,'mvp'),model:gl.getUniformLocation(prog,'model'),color:gl.getUniformLocation(prog,'color'),light:gl.getUniformLocation(prog,'lightDir')};
function mesh(v,idx){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);return{b,ib,count:idx.length};}
function box(w,h,d){const x=w/2,y=h/2,z=d/2,faces=[[-x,-y,z,x,-y,z,x,y,z,-x,y,z,0,0,1],[x,-y,-z,-x,-y,-z,-x,y,-z,x,y,-z,0,0,-1],[-x,-y,-z,-x,-y,z,-x,y,z,-x,y,-z,-1,0,0],[x,-y,z,x,-y,-z,x,y,-z,x,y,z,1,0,0],[-x,y,z,x,y,z,x,y,-z,-x,y,-z,0,1,0],[-x,-y,-z,x,-y,-z,x,-y,z,-x,-y,z,0,-1,0]],v=[],idx=[];faces.forEach(f=>{let base=v.length/6;for(let i=0;i<4;i++)v.push(f[i*3],f[i*3+1],f[i*3+2],f[12],f[13],f[14]);idx.push(base,base+1,base+2,base,base+2,base+3)});return mesh(v,idx);}
function cylinderX(r,len){let v=[],idx=[],steps=12;for(let i=0;i<=steps;i++){let a=i/steps*Math.PI*2,y=Math.cos(a)*r,z=Math.sin(a)*r;v.push(-len/2,y,z,0,y/r,z/r,len/2,y,z,0,y/r,z/r);}for(let i=0;i<steps;i++){let a=i*2,b=a+2;idx.push(a,b,a+1,a+1,b,b+1);}return mesh(v,idx);}
function plane(w,d){return mesh([-w/2,0,-d/2,0,1,0,w/2,0,-d/2,0,1,0,w/2,0,d/2,0,1,0,-w/2,0,d/2,0,1,0],[0,2,1,0,3,2]);}
const cube=box(1,1,1),road=plane(13,190),ground=plane(190,190),wheelMesh=cylinderX(.36,.25);let objects=[];
function add(m,x,y,z,sx,sy,sz,c){objects.push({m,pos:[x,y,z],s:[sx,sy,sz],c});}
add(ground,0,-.14,-60,1,1,1,[.20,.25,.20]);add(road,0,0,-60,1,1,1,[.105,.115,.12]);
// Road edges, lane separators and dashed centre markings.
for(let z=10;z>-175;z-=10){add(cube,-6.35,.025,z,.13,.04,4.5,[.88,.78,.54]);add(cube,6.35,.025,z,.13,.04,4.5,[.88,.78,.54]);}
for(let z=8;z>-175;z-=13){add(cube,0,.025,z,.12,.035,6,[.88,.86,.72]);add(cube,-3.15,.025,z,.07,.025,5,[.54,.55,.53]);add(cube,3.15,.025,z,.07,.025,5,[.54,.55,.53]);}
// Harare-inspired low-rise shops, boundary walls, poles and trees.
for(let side of [-1,1]){for(let z=0;z>-175;z-=10){let h=4.3+(Math.abs(z*7+side*11)%4),w=5+(Math.abs(z*3)%4),x=side*(10+w/2),tone=.34+(Math.abs(z)%4)*.025;add(cube,x,h/2,z,w,h,7,[tone,.34,.29]);add(cube,x,h+.22,z,w+.18,.32,7.2,[.18,.20,.21]);add(cube,x,.8,z+3.56,w*.7,1.5,.08,[.12,.19,.20]);for(let k=-1;k<=1;k++)add(cube,x+k*w*.22,.95,z+3.49,.65,1.05,.08,[.23,.34,.36]);
// Utility pole and crossbar
add(cube,side*7.7,3.0,z, .13,6,.13,[.22,.20,.17]);add(cube,side*7.7,5.8,z,.10,.10,1.7,[.20,.19,.17]);
// Small roadside tree canopy and trunk at alternating blocks
if(Math.abs(Math.round(z/10))%2===0){add(cube,side*8.1,1.05,z-4,.22,2.1,.22,[.25,.18,.12]);add(cube,side*8.1,2.65,z-4,1.6,1.7,1.6,[.16,.29,.17]);}
}}
// Player car: body, cabin, bumpers, lamps and four rotating tyres.
const car=[];function cp(x,y,z,sx,sy,sz,c,m=cube,spin=false){car.push({m,pos:[x,y,z],s:[sx,sy,sz],c,spin});}
cp(0,.70,0,1.95,.55,3.85,[.60,.18,.075]);cp(0,1.20,-.20,1.62,.62,1.90,[.12,.19,.22]);cp(0,.42,0,2.02,.20,3.92,[.075,.08,.085]);cp(0,.72,-1.98,1.9,.22,.16,[.09,.09,.09]);
cp(-.67,1.20,.72,.48,.42,.035,[.055,.10,.13]);cp(.67,1.20,.72,.48,.42,.035,[.055,.10,.13]);cp(-.72,.72,-1.96,.35,.20,.06,[.85,.08,.035]);cp(.72,.72,-1.96,.35,.20,.06,[.85,.08,.035]);cp(-.72,.72,1.96,.30,.18,.06,[.92,.83,.58]);cp(.72,.72,1.96,.30,.18,.06,[.92,.83,.58]);
for(let x of [-1,1])for(let z of [-1.25,1.25])cp(x,.42,z,1,1,1,[.035,.04,.045],wheelMesh,true);
// Traffic cars approach the player through the scrolling world.
const traffic=[];const trafficColors=[[.12,.24,.43],[.68,.65,.57],[.12,.32,.22],[.52,.12,.08],[.72,.72,.68]];
for(let i=0;i<5;i++){let lane=[-4.5,-1.5,1.5,4.5][i%4],z=-32-i*27,col=trafficColors[i%trafficColors.length],parts=[];parts.push({m:cube,pos:[0,.68,0],s:[1.8,.52,3.5],c:col});parts.push({m:cube,pos:[0,1.12,-.15],s:[1.45,.48,1.7],c:[.13,.17,.19]});for(let x of [-1,1])for(let zz of [-1.1,1.1])parts.push({m:wheelMesh,pos:[x,.40,zz],s:[1,1,1],c:[.025,.03,.035],spin:true});traffic.push({lane,z,parts,speed:8+(i%3)*2,hit:false});}
const I=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function matMul(a,b){let o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;}
function perspective(fovy,aspect,near,far){let f=1/Math.tan(fovy/2),nf=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);}
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{let l=Math.hypot(...a)||1;return a.map(v=>v/l);};
function look(eye,center){let z=norm(sub(eye,center)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);}
function transform(o,yaw=0,spin=0){let c=Math.cos(yaw),s=Math.sin(yaw),cs=Math.cos(spin),ss=Math.sin(spin),[a,b,d]=o.s,[x,y,z]=o.pos;let S=new Float32Array([a,0,0,0,0,b,0,0,0,0,d,0,0,0,0,1]),Rx=new Float32Array([1,0,0,0,0,cs,ss,0,0,-ss,cs,0,0,0,0,1]),Ry=new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]),T=I();T[12]=x;T[13]=y;T[14]=z;return matMul(T,matMul(Ry,matMul(Rx,S)));}
function draw(o,vp,yaw=0,spin=0){let mo=transform(o,yaw,spin),mvp=matMul(vp,mo);gl.bindBuffer(gl.ARRAY_BUFFER,o.m.b);gl.enableVertexAttribArray(loc.p);gl.vertexAttribPointer(loc.p,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(loc.n);gl.vertexAttribPointer(loc.n,3,gl.FLOAT,false,24,12);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.m.ib);gl.uniformMatrix4fv(loc.model,false,mo);gl.uniformMatrix4fv(loc.mvp,false,mvp);gl.uniform3fv(loc.color,o.c);gl.drawElements(gl.TRIANGLES,o.m.count,gl.UNSIGNED_SHORT,0);}
let speed=0,carX=0,travel=0,lastT=performance.now(),yaw=0,crashes=0,hitFlash=0;const keys={};function bind(id,key){const el=document.getElementById(id);el.addEventListener('pointerdown',e=>{e.preventDefault();keys[key]=true;el.setPointerCapture(e.pointerId);});['pointerup','pointercancel','lostpointercapture'].forEach(t=>el.addEventListener(t,()=>keys[key]=false));}bind('left','left');bind('right','right');bind('gas','gas');bind('brake','brake');window.addEventListener('keydown',e=>{let k={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'gas',ArrowDown:'brake'}[e.key];if(k){keys[k]=true;e.preventDefault();}});window.addEventListener('keyup',e=>{let k={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'gas',ArrowDown:'brake'}[e.key];if(k)keys[k]=false;});
function resize(){let d=Math.min(devicePixelRatio||1,1.5);canvas.width=innerWidth*d;canvas.height=innerHeight*d;gl.viewport(0,0,canvas.width,canvas.height);}addEventListener('resize',resize);resize();gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.clearColor(.48,.59,.66,1);gl.uniform3f(loc.light,-.4,-1,-.3);
function frame(t){let dt=Math.min((t-lastT)/1000,.04);lastT=t;let throttle=keys.gas?1:0;if(throttle)speed=Math.min(46,speed+19*dt);else speed=Math.max(0,speed-3.8*dt);if(keys.brake)speed=Math.max(0,speed-32*dt);let turn=(keys.left?-1:0)+(keys.right?1:0);let steerPower=(.8+speed*.055)*dt;carX=Math.max(-5.0,Math.min(5.0,carX+turn*steerPower));yaw+=(turn*.24-yaw)*Math.min(1,dt*5);travel+=speed*dt;hitFlash=Math.max(0,hitFlash-dt);
// Collision checks against approaching traffic.
for(const v of traffic){let z=((v.z+travel*.72+185)%185)-185;let x=v.lane;if(Math.abs(z)<3.2&&Math.abs(x-carX)<1.65&&speed>2){speed*=.48;crashes++;hitFlash=.65;v.z=-150-(Math.random()*20);}}
// Update HUD.
const kmh=Math.round(speed*3.6);document.getElementById('speed').innerHTML=String(kmh).padStart(3,'0')+' <small>KM/H</small>';document.getElementById('hint').textContent='BUILD 02 · TRAFFIC & DRIVING';document.getElementById('status').textContent=hitFlash>0?'COLLISION! · CRASHES '+crashes:'TRAFFIC ACTIVE · CRASHES '+crashes;
let eye=[carX*.48,5.1,10.0],center=[carX*.35,1,-9],view=look(eye,center),proj=perspective(.96,canvas.width/canvas.height,.1,240),vp=matMul(proj,view);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
for(const o of objects){let z=((o.pos[2]+travel+185)%190)-185;draw({...o,pos:[o.pos[0],o.pos[1],z]},vp);}
for(const v of traffic){let z=((v.z+travel*.72+185)%185)-185;for(const p of v.parts){draw({...p,pos:[p.pos[0]+v.lane,p.pos[1],p.pos[2]+z]},vp,0,p.spin?travel*.8:0);}}
for(const p of car)draw({...p,pos:[p.pos[0]+carX,p.pos[1],p.pos[2]]},vp,yaw,p.spin?travel*.9:0);
requestAnimationFrame(frame);}requestAnimationFrame(frame);
})();
