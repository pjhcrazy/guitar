/* 弦起：3D 吉他（three.js r128）。左手指法、右手、視角、點弦發聲。 */
const L=64.8,fx=n=>n<=0?0:L-L/2**(n/12),fmid=n=>(fx(n-1)+fx(n))/2,tipX=n=>fx(n)-(fx(n)-fx(n-1))*.3;
const sY=(i,x)=>{const t=x/L;return (-1.8+i*.72)+((-2.7+i*1.08)-(-1.8+i*.72))*t};
const sZ=x=>1.32+(1.55-1.32)*x/L;
const G3={ok:false,chord:'Em',left:true,right:false,labels:false,view:'hero',active:false,vib:[0,0,0,0,0,0].map(()=>({t:-9,a:0})),strumT:-9};
function initG3(){
  if(G3.ok)return true;if(!window.THREE)return false;
  const T=THREE;let renderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:true})}catch(e){return false}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.outputEncoding=T.sRGBEncoding;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1.5,.5,1200);
  scene.add(new T.HemisphereLight(0xfff2e2,0x2a1d14,.85));
  const d1=new T.DirectionalLight(0xffffff,.95);d1.position.set(-40,70,90);scene.add(d1);
  const d2=new T.DirectionalLight(0xffd2a8,.4);d2.position.set(50,-40,-70);scene.add(d2);
  const root=new T.Group();root.rotation.z=Math.PI;root.scale.x=PREF.lefty?-1:1;scene.add(root);
  const std=(c,o={})=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.55,metalness:0},o));
  function woodTex(base,line,n,w=512,h=512){const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.fillStyle=base;g.fillRect(0,0,w,h);
    for(let i=0;i<n;i++){const y=Math.random()*h;g.strokeStyle=line;g.globalAlpha=.08+Math.random()*.18;g.lineWidth=.6+Math.random()*2.2;g.beginPath();g.moveTo(0,y);for(let x=0;x<=w;x+=32)g.lineTo(x,y+Math.sin(x*.01+i)*2.5);g.stroke()}
    const t=new T.CanvasTexture(cv);t.wrapS=t.wrapT=T.RepeatWrapping;t.encoding=T.sRGBEncoding;return t}
  function rod(a,b,r,mat,seg=8){const d=new T.Vector3().subVectors(b,a),m=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),seg),mat);m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());return m}
  function label(txt,{bg='#000000b0',fg='#fff',size=1.6}={}){const cv=document.createElement('canvas'),g=cv.getContext('2d');g.font='700 44px "Noto Sans TC",sans-serif';const w=Math.ceil(g.measureText(txt).width)+36;cv.width=w;cv.height=64;
    g.font='700 44px "Noto Sans TC",sans-serif';g.fillStyle=bg;const r=30;g.beginPath();g.moveTo(r,2);g.arcTo(w-2,2,w-2,62,r);g.arcTo(w-2,62,2,62,r);g.arcTo(2,62,2,2,r);g.arcTo(2,2,w-2,2,r);g.fill();g.fillStyle=fg;g.textBaseline='middle';g.fillText(txt,18,34);
    const sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cv),depthTest:false,transparent:true}));sp.scale.set(size*w/64,size,1);sp.renderOrder=10;return sp}

  /* body */
  const BL=50.5,BX=35.5,cps=[[0,0],[.015,6.5],[.06,11],[.14,13.6],[.24,13.4],[.36,11.6],[.46,13.6],[.6,17.8],[.74,19.3],[.86,18],[.95,13],[.99,6],[1,0]];
  const curve=new T.SplineCurve(cps.map(p=>new T.Vector2(p[0]*BL,p[1]))),pts=curve.getPoints(90);
  const shape=new T.Shape();shape.moveTo(0,0);pts.forEach(p=>shape.lineTo(p.x,Math.max(0,p.y)));for(let i=pts.length-1;i>=0;i--)shape.lineTo(pts[i].x,-Math.max(0,pts[i].y));
  const topT=woodTex('#dcb67a','#8a5a2b',90);topT.repeat.set(1/50,1/40);
  const bodyG=new T.ExtrudeGeometry(shape,{depth:10,bevelEnabled:true,bevelThickness:.4,bevelSize:.4,bevelSegments:3,curveSegments:8});
  const body=new T.Mesh(bodyG,[std(0xffffff,{map:topT,roughness:.42}),std(0x5a2f1b,{roughness:.4})]);body.position.set(BX,0,-10.4);root.add(body);
  const binding=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.2,bevelEnabled:false}),std(0xf1e7d4));binding.scale.set(1.004,1.012,1);binding.position.set(BX-.1,0,-.25);root.add(binding);
  const hole=new T.Mesh(new T.CircleGeometry(5,64),std(0x0b0604,{roughness:1}));hole.position.set(50,0,.03);root.add(hole);
  const ros=new T.Mesh(new T.RingGeometry(5.4,6.4,64),std(0x3a2416));ros.position.set(50,0,.025);root.add(ros);
  const ros2=new T.Mesh(new T.RingGeometry(5.9,6.05,64),std(0xe9dcc3));ros2.position.set(50,0,.03);root.add(ros2);
  const pgS=new T.Shape();pgS.absellipse(0,0,6.5,4.6,0,Math.PI*2,false,.4);const pg=new T.Mesh(new T.ShapeGeometry(pgS,40),std(0x24140c,{roughness:.3}));pg.position.set(56,8.6,.02);root.add(pg);
  const bridge=new T.Mesh(new T.BoxGeometry(5.6,16,.6),std(0x24140c));bridge.position.set(65.6,0,.3);root.add(bridge);
  const saddle=new T.Mesh(new T.BoxGeometry(.3,8,1.3),std(0xf2ead8));saddle.position.set(L,0,.9);root.add(saddle);
  /* neck */
  const fbT=woodTex('#3b2418','#140a05',70,512,128);fbT.repeat.set(1/45,1/6);
  const fbG=new T.BoxGeometry(45.3,1,.55);const pa=fbG.attributes.position;
  for(let k=0;k<pa.count;k++){const x=pa.getX(k)+22.35,hw=2.3+(2.95-2.3)*x/45;pa.setY(k,Math.sign(pa.getY(k))*hw)}fbG.computeVertexNormals();
  const fb=new T.Mesh(fbG,std(0xffffff,{map:fbT,roughness:.7}));fb.position.set(22.35,0,.875);root.add(fb);
  const neck=new T.Mesh(new T.CylinderGeometry(2.75,2.25,46,28),std(0x6b3a21,{roughness:.45}));neck.rotation.z=-Math.PI/2;neck.scale.z=.65;neck.position.set(22.5,0,-.9);root.add(neck);
  const heel=new T.Mesh(new T.BoxGeometry(4,5.4,8),std(0x5a2f1b));heel.position.set(37.5,0,-5);root.add(heel);
  const nut=new T.Mesh(new T.BoxGeometry(.5,4.9,.5),std(0xf4eee0));nut.position.set(-.25,0,1.2);root.add(nut);
  const fretM=std(0xd8d4cc,{metalness:.8,roughness:.3});
  for(let n=1;n<=19;n++){const x=fx(n),hw=2.3+(2.95-2.3)*x/45;root.add(rod(new T.Vector3(x,-hw,1.17),new T.Vector3(x,hw,1.17),.075,fretM,6))}
  const inl=std(0xeee6d6,{roughness:.3});[3,5,7,9,15,17].forEach(n=>{const m=new T.Mesh(new T.CircleGeometry(.3,24),inl);m.position.set(fmid(n),0,1.16);root.add(m)});
  [-1.1,1.1].forEach(y=>{const m=new T.Mesh(new T.CircleGeometry(.3,24),inl);m.position.set(fmid(12),y,1.16);root.add(m)});
  /* headstock */
  const hs=new T.Group();hs.position.set(-.5,0,.9);hs.rotation.y=-.22;root.add(hs);
  const hsS=new T.Shape();hsS.moveTo(0,-2.5);hsS.lineTo(-17,-4);hsS.quadraticCurveTo(-19,0,-17,4);hsS.lineTo(0,2.5);hsS.lineTo(0,-2.5);
  const hsm=new T.Mesh(new T.ExtrudeGeometry(hsS,{depth:1.4,bevelEnabled:true,bevelThickness:.15,bevelSize:.15,bevelSegments:2}),[std(0x24140c,{roughness:.3}),std(0x5a2f1b)]);hsm.position.z=-1.4;hs.add(hsm);
  const postM=std(0xd9d2c4,{metalness:.85,roughness:.25}),keyM=std(0xe8e0cc,{roughness:.35}),posts=[];
  [[-4,1],[-9,1],[-14,1],[-4,-1],[-9,-1],[-14,-1]].forEach(([x,s])=>{const y=s*2.2;const p=new T.Mesh(new T.CylinderGeometry(.22,.22,1.4,10),postM);p.rotation.x=Math.PI/2;p.position.set(x,y,.6);hs.add(p);posts.push(new T.Vector3(x,y,.9));
    const sh=new T.Mesh(new T.CylinderGeometry(.18,.18,2.4,8),postM);sh.position.set(x,s*4.9,-.6);hs.add(sh);
    const k=new T.Mesh(new T.BoxGeometry(1.4,1.3,.5),keyM);k.position.set(x,s*6.3,-.6);hs.add(k)});
  hs.updateMatrix();
  /* strings */
  const wound=std(0xc99a5c,{metalness:.7,roughness:.35}),plain=std(0xe2e2e2,{metalness:.9,roughness:.2});
  const strings=[],hits=[],hitM=new T.MeshBasicMaterial({visible:false});
  const postFor=[2,1,0,3,4,5];
  for(let i=0;i<6;i++){const a=new T.Vector3(0,sY(i,0),sZ(0)),b=new T.Vector3(L,sY(i,L),sZ(L)),r=[.07,.06,.05,.042,.03,.025][i],m=i<4?wound:plain;
    const s=rod(a,b,r,m,6);root.add(s);strings.push(s);
    const h=rod(a,b,.38,hitM,6);h.userData.i=i;root.add(h);hits.push(h);
    root.add(rod(b,new T.Vector3(67.2,sY(i,L)*.95,.65),r,m,5));
    const pin=new T.Mesh(new T.CylinderGeometry(.22,.22,.4,10),keyM);pin.rotation.x=Math.PI/2;pin.position.set(67.2,sY(i,L)*.95,.75);root.add(pin);
    const pp=posts[postFor[i]].clone().applyMatrix4(hs.matrix);root.add(rod(a,pp,r,m,5))}
  /* fret numbers & part labels */
  const fretNums=new T.Group();[1,2,3,4,5,7,9,12].forEach(n=>{const s=label(String(n),{bg:'#00000000',fg:'#d8c9b8',size:1.3});s.position.set(fmid(n),-4.1,1.3);fretNums.add(s)});root.add(fretNums);
  const parts=new T.Group();[['琴頭',-12,0,4],['上弦枕',-.3,-5.6,2.5],['琴格（品）',fmid(5),-5.8,2.5],['琴頸',fmid(9),5.6,1],['音孔',50,-2.5,3],['琴橋',66,10.5,2],['琴身',76,-12,2],['第 6 弦（最粗）',24,-4.6,4.5],['第 1 弦（最細）',24,4.8,4.5]]
    .forEach(([t,x,y,z])=>{const s=label(t,{bg:'#ff7a3dee',fg:'#1b0d05',size:1.9});s.position.set(x,y,z);parts.add(s)});parts.visible=false;root.add(parts);
  /* hands：先算出手的「版面」，再畫出來；換和弦時在兩個版面之間補間 */
  const skin=new T.MeshStandardMaterial({color:0xf0c4a2,roughness:.6,transparent:true,opacity:.42,depthWrite:false});
  const tipM={},ringM=new T.MeshBasicMaterial({color:0xffffff}),thumbM=new T.MeshStandardMaterial({color:FC.T});
  [1,2,3,4].forEach(j=>tipM[j]=new T.MeshStandardMaterial({color:FC[j],emissive:FC[j],emissiveIntensity:.25}));
  const lblCache={};function clabel(txt,o){const k=txt+'|'+(o&&o.bg);if(!lblCache[k])lblCache[k]=label(txt,o).material;const sp=new T.Sprite(lblCache[k]);const s=o&&o.size||1.6,img=lblCache[k].map.image;sp.scale.set(s*img.width/64,s,1);sp.renderOrder=10;return sp}
  let leftG=new T.Group(),rightG=new T.Group();root.add(leftG);root.add(rightG);
  function tube(points,r){return new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),24,r,10,false),skin)}
  function ball(p,r,mat){const m=new T.Mesh(new T.SphereGeometry(r,20,14),mat);m.position.copy(p);return m}
  function dispose(g){g.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const samp=pts=>new T.CatmullRomCurve3(pts).getPoints(6);
  function layoutFor(name){
    const c=name&&CH[name];
    const used=c?c.f.map((f,i)=>({f,i,g:c.g[i]})).filter(o=>o.f>0):[];
    const hf=used.length?Math.min(...used.map(o=>o.f)):1;
    const kx=j=>fmid(hf+j-1),px=(kx(1)+kx(4))/2;
    const Lo={c,palm:V(px,5.1,-1.6),thumb:samp([V(px-1.5,4.4,-2.2),V(px-1,1.8,-3.1),V(fmid(hf)+.6,-.9,-2.55)]),fingers:[],bar:null};
    for(let j=1;j<=4;j++){const mine=used.filter(o=>o.g===j).sort((a,b)=>a.i-b.i),xk=kx(j);let pts,key=null,show=false;
      if(c&&c.barre&&j===1){const xb=tipX(c.barre),z=sZ(xb)+.32;pts=[V(xk,4.6,-.9),V(xb,3.7,.6),V(xb,2.4,1.9),V(xb,0,z+.05),V(xb,sY(0,xb)-.2,z)];
        Lo.bar=[V(xb,sY(0,xb)-.3,z),V(xb,sY(5,xb)+.3,z)];show=true;key='b'+c.barre}
      else if(mine.length){const o=mine[0],xt=tipX(o.f),yt=sY(o.i,xt),zt=sZ(xt)+.38;pts=[V(xk,4.6,-.9),V(xk,3.7,.7),V((xk+xt)/2,(3.4+yt)/2+.4,zt+2.2),V(xt,yt,zt)];show=true;key=o.i+':'+o.f}
      else pts=[V(xk,4.6,-.9),V(xk,3.8,.9),V(xk,3.1,2.6),V(xk,2.4,3.1)];
      Lo.fingers.push({j,pts:samp(pts),show,key})}
    return Lo}
  function lerpL(a,b,e){const lv=(p,q)=>p.clone().lerp(q,e);
    return {c:e<.5?a.c:b.c,palm:lv(a.palm,b.palm),thumb:a.thumb.map((p,i)=>lv(p,b.thumb[i])),bar:e<.5?a.bar:b.bar,
      fingers:a.fingers.map((f,k)=>({j:f.j,pts:f.pts.map((p,i)=>lv(p,b.fingers[k].pts[i])),show:e<.5?f.show:b.fingers[k].show,key:null}))}}
  let curL=null,leftTw=null,anchors=new Set();
  function drawLeft(Lo,final){
    root.remove(leftG);dispose(leftG);leftG=new T.Group();root.add(leftG);
    const palm=ball(Lo.palm,1,skin);palm.scale.set(3.4,1.6,2.3);leftG.add(palm);
    const tt=Lo.thumb[Lo.thumb.length-1];leftG.add(tube(Lo.thumb,.55));leftG.add(ball(tt,.55,thumbM));
    if(Lo.bar)leftG.add(rod(Lo.bar[0],Lo.bar[1],.36,tipM[1],14));
    Lo.fingers.forEach(f=>{leftG.add(tube(f.pts,.46));const tip=f.pts[f.pts.length-1];
      if(f.show){leftG.add(ball(tip,.5,tipM[f.j]));if(final){const lb=clabel(String(f.j),{bg:FC[f.j],fg:FT[f.j],size:1.5});lb.position.copy(tip).add(V(0,0,1.5));leftG.add(lb)}
        if(final&&anchors.has(f.j)){const r=new T.Mesh(new T.TorusGeometry(.85,.09,8,32),ringM);r.position.copy(tip);leftG.add(r);const a=clabel('不用動',{bg:'#ffffffee',fg:'#1b0d05',size:1.2});a.position.copy(tip).add(V(0,1.6,1.4));leftG.add(a)}}});
    if(final){const tl=clabel('拇指在琴頸後面',{bg:'#000000b0',size:1.3});tl.position.copy(tt).add(V(-4.5,-2.2,-1.6));leftG.add(tl)}
    leftG.visible=G3.left&&!!Lo.c}
  function buildLeft(animate){
    const nl=layoutFor(G3.chord);
    anchors=new Set();if(animate&&curL&&curL.c&&nl.c)nl.fingers.forEach((f,k)=>{if(f.key&&f.key===curL.fingers[k].key)anchors.add(f.j)});
    if(animate&&curL&&curL.c&&nl.c&&G3.active&&!matchMedia('(prefers-reduced-motion: reduce)').matches){leftTw={from:curL,to:nl,t0:performance.now()}}
    else{leftTw=null;drawLeft(nl,true)}
    curL=nl}
  /* 逐弦檢查用的弦線標示 */
  const markM={now:new T.MeshBasicMaterial({color:0xff7a3d,transparent:true,opacity:.7,depthWrite:false}),ok:new T.MeshBasicMaterial({color:0x1fa36a,transparent:true,opacity:.7,depthWrite:false}),bad:new T.MeshBasicMaterial({color:0xe5484d,transparent:true,opacity:.8,depthWrite:false})};
  const marks=[];for(let i=0;i<6;i++){const m=rod(V(0,sY(i,0),sZ(0)),V(L,sY(i,L),sZ(L)),.17,markM.now,8);m.visible=false;root.add(m);marks.push(m)}
  /* 音階／音名標示 */
  let ovG=new T.Group();root.add(ovG);const focusRing=new T.Mesh(new T.TorusGeometry(.9,.12,8,32),new T.MeshBasicMaterial({color:0xffffff}));focusRing.visible=false;root.add(focusRing);
  const posOf=(i,f)=>{const x=f>0?fmid(f):-.9;return V(x,sY(i,Math.max(0,x)),(f>0?sZ(x):sZ(0))+.35)};
  G3.overlay=id=>{root.remove(ovG);dispose(ovG);ovG=new T.Group();root.add(ovG);focusRing.visible=false;G3.ov=id||null;if(!id){if(!G3.tk)leftG.visible=G3.left&&!!G3.chord;return}leftG.visible=false;
    const S=SCALES[id];S.notes.forEach(([i,f,lab,ord])=>{const isRoot=(id==='names'&&lab==='C')||(S.root&&S.root.some(r=>r[0]===i&&r[1]===f))||(id==='cmaj'&&(ord===1||ord===8));
      const sp=clabel(lab,{bg:isRoot?'#ff7a3d':'#2f7cf6',fg:isRoot?'#1b0d05':'#fff',size:1.05});sp.position.copy(posOf(i,f)).add(V(0,0,.5));ovG.add(sp)})};
  G3.focus=k=>{if(k===null||!G3.ov){focusRing.visible=false;return}const n=SCALES[G3.ov].notes.find(x=>x[3]===k);if(!n){focusRing.visible=false;return}focusRing.position.copy(posOf(n[0],n[1]));focusRing.visible=true};
  /* 左手技巧動畫：第 3 弦第 5～7 格 */
  let techG=new T.Group();root.add(techG);let tech=null;const S3=3;
  G3.tech=name=>{root.remove(techG);dispose(techG);techG=new T.Group();root.add(techG);tech=null;G3.tk=name||null;
    if(!name){leftG.visible=G3.left&&!!G3.chord;G3.mark();return}
    leftG.visible=false;G3.mark();
    if(name==='harm'){[12,7,5].forEach(fr=>{for(let i=0;i<6;i++){const r=new T.Mesh(new T.TorusGeometry(.45,.08,8,24),ringM);r.position.set(fx(fr),sY(i,fx(fr)),sZ(fx(fr))+.25);techG.add(r)}
        const lb=clabel('第 '+fr+' 格',{bg:'#000000b0',size:1.3});lb.position.set(fx(fr),-4.8,2.6);techG.add(lb)});
      const fin=ball(V(0,0,0),.5,tipM[1]);techG.add(fin);tech={name,fin,t0:performance.now()};return}
    const mk=j=>{const b=ball(V(0,0,0),.5,tipM[j]),l=clabel(String(j),{bg:FC[j],fg:FT[j],size:1.3});techG.add(b,l);return [b,l]};
    tech={name,t0:performance.now(),f:{1:mk(1),3:mk(3)}};if(name==='bend'||name==='vib')tech.f[2]=mk(2);G3.mark(S3,'now')};
  function techUpdate(now){if(!tech)return;const t=(now-tech.t0)/1000;
    if(tech.name==='harm'){const fr=[12,7,5][Math.floor(t/1.4)%3],c=t%1.4,dz=c<.3?1.4*(1-c/.3):c>1.1?1.4*(c-1.1)/.3:0,x=fx(fr);tech.fin.position.set(x,sY(2,x),sZ(x)+.45+dz);return}
    const P=(f,dz=0,dy=0)=>{const x=tipX(f);return V(x,sY(S3,x)+dy,sZ(x)+.38+dz)};let p={1:P(5),2:null,3:P(7)};
    const ramp=(c,a,b)=>Math.max(0,Math.min(1,(c-a)/(b-a)));
    if(tech.name==='hammer'){const c=t%1.8,up=c<.6?2.4:c<.7?2.4*(1-ramp(c,.6,.7)):c<1.5?0:2.4*ramp(c,1.5,1.7);p[3]=P(7,up)}
    else if(tech.name==='pull'){const c=t%1.8,k=c<.6?0:ramp(c,.6,.78);p[3]=P(7,k*2.2,k*1.8)}
    else if(tech.name==='slide'){const c=t%2.4,k=c<.4?0:c<.9?ramp(c,.4,.9):c<1.6?1:c<2.1?1-ramp(c,1.6,2.1):0,x=tipX(5)+(tipX(7)-tipX(5))*k;p[3]=V(x,sY(S3,x),sZ(x)+.38);p[1]=P(4,2.2)}
    else if(tech.name==='bend'){const c=t%2.4,k=c<.4?0:c<.8?ramp(c,.4,.8):c<1.7?1:c<2?1-ramp(c,1.7,2):0,dy=-1.5*k;p={1:P(5,0,dy),2:P(6,0,dy),3:P(7,0,dy)}}
    else if(tech.name==='vib'){const dy=-.4*(1+Math.sin(t*2*Math.PI*5))/2;p={1:P(5,0,dy),2:P(6,0,dy),3:P(7,0,dy)}}
    Object.entries(tech.f).forEach(([j,[b,l]])=>{if(!p[j])return;b.position.copy(p[j]);l.position.copy(p[j]).add(V(0,0,1.4))})}
  function buildRight(){
    root.remove(rightG);dispose(rightG);rightG=new T.Group();root.add(rightG);
    rightG.add(tube([V(84,-27,3.2),V(70,-17,4.6),V(59,-8,5.4)],1.6));
    const palm=ball(V(56.5,-4.2,4.6),1,skin);palm.scale.set(2.4,3.2,1.5);rightG.add(palm);
    const pkS=new T.Shape();pkS.moveTo(0,1.2);pkS.quadraticCurveTo(1.2,1.2,.9,-.2);pkS.lineTo(0,-1.3);pkS.lineTo(-.9,-.2);pkS.quadraticCurveTo(-1.2,1.2,0,1.2);
    const pick=new T.Mesh(new T.ShapeGeometry(pkS,12),new T.MeshStandardMaterial({color:FC[1],side:T.DoubleSide}));pick.position.set(56,-.8,2.6);pick.rotation.x=.25;rightG.add(pick);
    const lb=label('右手：在音孔和琴橋之間刷弦',{bg:'#000000b0',size:1.5});lb.position.set(57,-8,9);rightG.add(lb);
    rightG.visible=G3.right;
  }
  /* camera control */
  const cs={tg:V(-30,0,0),up:V(0,1,0),r:150,th:0,ph:1.2,a:V(1,0,0),b:V(0,0,1)};
  function basis(){const u=cs.up,ref=Math.abs(u.x)<.9?V(1,0,0):V(0,1,0);cs.a.crossVectors(u,ref).normalize();cs.b.crossVectors(u,cs.a).normalize()}
  function setFrom(pos,tg,up){cs.tg.copy(tg);cs.up.copy(up).normalize();basis();const v=pos.clone().sub(tg);cs.r=v.length();cs.ph=Math.acos(Math.max(-1,Math.min(1,v.dot(cs.up)/cs.r)));cs.th=Math.atan2(v.dot(cs.b),v.dot(cs.a))}
  function applyCam(){const sp=Math.sin(cs.ph);const v=cs.a.clone().multiplyScalar(sp*Math.cos(cs.th)).addScaledVector(cs.b,sp*Math.sin(cs.th)).addScaledVector(cs.up,Math.cos(cs.ph)).multiplyScalar(cs.r);
    cam.position.copy(cs.tg).add(v);cam.up.copy(cs.up);cam.lookAt(cs.tg)}
  let tween=null;
  function presetOf(name){
    let c=G3.chord&&CH[G3.chord],used=c?c.f.filter(f=>f>0):[],hx=-(used.length?fmid((Math.min(...used)+Math.max(...used))/2+.5):fmid(2));
    const asp=cam.aspect,far=asp<1?1.7:1,m=PREF.lefty?-1:1;let r;
    const fc=G3.tk?(G3.tk==='harm'?8.5:6):G3.ov?(G3.ov==='penta'?6.5:2.2):null;if(fc!==null)hx=-fmid(fc);
    switch(name){
      case 'front':r=[V(-33,6,165*far),V(-33,0,0),V(0,1,0)];break;
      case 'player':{const px=fc!==null?hx:-14,k=fc!==null?.62:1;r=[V(px,30*far*k,40*far*k),V(px,0,0),V(0,0,1)];break}
      case 'close':{const f2=asp<1?2.5:1;r=[V(hx,15*f2,20*f2),V(hx,0,1),V(0,0,1)];break}
      case 'thumb':r=[V(-4,16,-34*far),V(-6,0,-1),V(0,1,0)];break;
      case 'right':r=[V(-38,34,88*far),V(-50,-2,0),V(0,1,0)];break;
      default:r=[V(8,30,128*far),V(-33,-2,0),V(0,1,0)];
    }
    r[0].x*=m;r[1].x*=m;return r
  }
  function goView(name,instant){G3.view=name;const [p,t,u]=presetOf(name);document.querySelectorAll('#viewBtns button').forEach(b=>b.classList.toggle('on',b.dataset.view===name));
    if(instant||matchMedia('(prefers-reduced-motion: reduce)').matches){setFrom(p,t,u);applyCam();tween=null;return}
    tween={t0:performance.now(),p0:cam.position.clone(),t0v:cs.tg.clone(),u0:cam.up.clone(),p,t,u}}
  /* interaction */
  const el=renderer.domElement,ptrs=new Map();let down=null,pinch0=0;
  el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});tween=null;
    if(ptrs.size===1)down={x:e.clientX,y:e.clientY,moved:false};else{const [a,b]=[...ptrs.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);down=null}});
  el.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;
    if(ptrs.size===2){p.x=e.clientX;p.y=e.clientY;const [a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch0){cs.r=Math.max(12,Math.min(320,cs.r*pinch0/d));pinch0=d;applyCam()}return}
    const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)down.moved=true;
    if(down&&down.moved){cs.th-=dx*.006;cs.ph=Math.max(.06,Math.min(3.08,cs.ph-dy*.006));applyCam()}});
  const up=e=>{ptrs.delete(e.pointerId);if(down&&!down.moved&&e.type==='pointerup')clickAt(e);if(ptrs.size<2)pinch0=0;if(!ptrs.size)down=null};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('wheel',e=>{e.preventDefault();tween=null;cs.r=Math.max(12,Math.min(320,cs.r*(e.deltaY>0?1.1:.9)));applyCam()},{passive:false});
  const ray=new T.Raycaster();
  function clickAt(e){const r=el.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:-(e.clientY-r.top)/r.height*2+1},cam);
    const h=ray.intersectObjects(hits)[0];if(!h)return;const i=h.object.userData.i,x=root.worldToLocal(h.point.clone()).x;
    let f=0;if(x>0&&x<fx(19)){for(let n=1;n<=19;n++)if(x<fx(n)){f=n;break}}else{const c=G3.chord&&CH[G3.chord];f=c&&c.f[i]>=0?c.f[i]:0}
    pluck(mf(OPEN[i]+f),ctx().currentTime+.01,2.2,.45);G3.vib[i]={t:performance.now(),a:1}}
  el.addEventListener('pointermove',e=>{if(ptrs.size)return;const r=el.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:-(e.clientY-r.top)/r.height*2+1},cam);el.style.cursor=ray.intersectObjects(hits).length?'pointer':'grab'});
  /* loop */
  let host=null;
  function size(){if(!host)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
  const ro=new ResizeObserver(size);
  function frame(now){if(!G3.active)return;requestAnimationFrame(frame);
    if(tween){const k=Math.min(1,(now-tween.t0)/800),e=k<.5?2*k*k:1-((-2*k+2)**2)/2;cam.position.lerpVectors(tween.p0,tween.p,e);cs.tg.lerpVectors(tween.t0v,tween.t,e);cam.up.lerpVectors(tween.u0,tween.u,e).normalize();cam.lookAt(cs.tg);
      if(k>=1){setFrom(tween.p,tween.t,tween.u);applyCam();tween=null}}
    techUpdate(now);
    if(leftTw){const k=Math.min(1,(now-leftTw.t0)/450),e=k<.5?2*k*k:1-((-2*k+2)**2)/2;if(k>=1){drawLeft(leftTw.to,true);leftTw=null}else drawLeft(lerpL(leftTw.from,leftTw.to,e),false)}
    strings.forEach((s,i)=>{const v=G3.vib[i],t=(now-v.t)/1000,env=t<2.5?Math.exp(-t*2.2):0;const k=1+env*(5-i*.4)*(.6+.4*Math.sin(now*.09));s.scale.set(k,1,k)});
    const st=(now-G3.strumT)/1000;rightG.position.y=st>=0&&st<.35?Math.sin(st/.35*Math.PI)*-3.5:0;
    renderer.render(scene,cam)}
  G3.mount=(id,view)=>{const nh=document.getElementById(id),moved=nh!==host;host=nh;host.prepend(el);ro.disconnect();ro.observe(host);size();if(view)goView(view,!G3.active||moved);if(!G3.active){G3.active=true;requestAnimationFrame(frame)}};
  G3.stop=()=>{G3.active=false};
  G3.setChord=(n,o={})=>{const prev=G3.chord;G3.chord=n;if(G3.tk)G3.tech(null);if(G3.ov&&o.keepOverlay!==true)G3.overlay(null);if(o.keepMarks!==true)G3.mark();buildLeft(o.animate!==false&&prev!==n)};
  G3.anchors=()=>[...anchors];
  G3.mark=(i,st)=>{if(i===undefined){marks.forEach(m=>m.visible=false);return}const m=marks[i];if(!st){m.visible=false;return}m.material=markM[st];m.visible=true};
  G3.set=o=>{Object.assign(G3,o);leftG.visible=G3.left&&!!G3.chord;rightG.visible=G3.right;parts.visible=G3.labels};
  G3.go=goView;
  G3.host=()=>host&&host.id;
  G3.setLefty=v=>{root.scale.x=v?-1:1;goView(G3.view,true)};
  G3.strumVis=fr=>{const t=performance.now();G3.strumT=t;fr.forEach((f,i)=>{if(f>=0)G3.vib[i]={t:t+i*30,a:1}})};
  G3.arpVis=(i,delay)=>{G3.vib[i]={t:performance.now()+delay,a:1}};
  buildLeft();buildRight();setFrom(...presetOf('hero'));applyCam();
  G3.ok=true;return true;
}

/* 把 3D 吉他放進某個容器；同一時間只有一個畫面在跑 */
function use3D(hostId,view,chord,opts={}){
  const h=document.getElementById(hostId);if(!h)return false;
  if(!initG3()){if(!h.querySelector('.nogl'))h.insertAdjacentHTML('beforeend','<div class="nogl">3D 吉他需要網路連線來載入 three.js，且瀏覽器要支援 WebGL。</div>');return false}
  if(chord!==undefined)G3.setChord(chord);
  G3.set(Object.assign({left:true,right:false,labels:false},opts));
  G3.mount(hostId,view);return true;
}
