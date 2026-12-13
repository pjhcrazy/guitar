/* 弦起：練習曲播放器（伴奏／示範、A-B 循環、漸進加速、3D 同步） */
const songChords=s=>[...new Set(s.bars.flat())];
function tabText(s){const names=['e','B','G','D','A','E'],out=[];
  for(let r=0;r<s.notes.length;r+=4){const Ls=names.map(x=>x+'|');
    s.notes.slice(r,r+4).forEach(bar=>{bar.forEach(([st,f,d])=>{const w=Math.max(String(f).length+1,Math.round(d*3));for(let i=0;i<6;i++)Ls[i]+=(i===st-1?String(f):'-'.repeat(String(f).length)).padEnd(w,'-')});for(let i=0;i<6;i++)Ls[i]+='-|'});
    out.push(Ls.join('\n'))}return out.join('\n\n')}
const cpLine=l=>{const parts=l.split(/\[([^\]]+)\]/);let h=parts[0]?`<span class="cp"><b></b>${esc(parts[0])}</span>`:'';
  for(let i=1;i<parts.length;i+=2)h+=`<span class="cp"><b>${esc(parts[i])}</b>${esc(parts[i+1]||' ')}</span>`;return `<p>${h}</p>`};

let curSong='twinkle',songCtl=null;
const SP={on:false,timer:null,srcs:[],marks:[]};
function stopSongAll(){if(songCtl)songCtl.stop()}
Audio1.reg('song',stopSongAll);

function mountSong(box,id,o={}){
  if(songCtl)songCtl.stop();
  const s=SONGS.find(x=>x.id===id),isTab=s.type==='tab',nb=isTab?s.notes.length:s.bars.length,stage='sg-stage-'+Math.random().toString(36).slice(2,6);
  const st={speed:1,loop:null,pickA:null,prog:false,use3d:false,bpmNow:s.bpm};
  const grid=isTab?s.notes.map((_,i)=>`<div data-bar="${i}">${i+1}</div>`).join(''):s.bars.map((b,i)=>`<div data-bar="${i}">${b.map(c=>`<span>${esc(c.replace(' 簡易',''))}</span>`).join('')}</div>`).join('');
  box.innerHTML=`${o.compact?`<h3>${esc(s.t)}</h3>`:`<h3>${esc(s.t)}</h3><div class="src">${esc(s.en)}　·　${esc(s.src)}</div>`}
   <div class="chips"><span>學完第 ${s.lesson} 課</span><span>${isTab?'單音旋律（六線譜）':'和弦伴奏'}</span><span>${s.beats===6?'6/8':s.beats+'/4'} 拍</span><span data-sp="bpmchip">建議 ${s.bpm} BPM</span></div>
   ${isTab?'':`<div class="minich">${songChords(s).map(c=>`<button type="button" data-c3="${esc(c)}" title="在 3D 吉他上看">${chordSVG(c)}<b>${esc(c)}</b></button>`).join('')}</div>`}
   ${o.compact?'':`<div class="tip">${s.tip}</div>`}
   <p class="hint" style="margin:0 0 6px">點兩個小節設定 A-B 循環，只練卡住的地方。</p>
   <div class="bgrid" data-sp="grid">${grid}</div>
   <div class="substage" id="${stage}" hidden style="margin-bottom:14px"></div>
   ${isTab?`<pre>${tabText(s)}</pre>`:s.lyr&&!o.compact?`<div class="lyr">${s.lyr.map(cpLine).join('')}</div>`:''}
   <div class="opts">
    <label><input type="checkbox" data-sp="prog"> 每循環一次加速 5 BPM</label>
    ${isTab?'':'<label><input type="checkbox" data-sp="3d"> 3D 吉他同步顯示和弦</label>'}
    <button type="button" data-sp="clear" hidden>清除循環</button></div>
   <div class="ctrl"><button class="pri" type="button" data-sp="play">播放${isTab?'示範':'伴奏'}</button>
    <select data-sp="speed" aria-label="起始速度">${[[.5,'50% 慢速'],[.75,'75%'],[1,'100% 原速']].map(v=>`<option value="${v[0]}" ${v[0]===1?'selected':''}>${v[1]}</option>`).join('')}</select></div>
   ${o.compact?'':'<p class="hint">公有領域作品，中文曲名為通用譯名。</p>'}`;
  const q=k=>box.querySelector(`[data-sp="${k}"]`),cells=()=>box.querySelectorAll('[data-bar]');
  const paintLoop=()=>{cells().forEach(c=>{const i=+c.dataset.bar;c.classList.toggle('lp',!!st.loop&&i>=st.loop.a&&i<=st.loop.b);c.removeAttribute('data-ab');
      if(st.loop&&i===st.loop.a)c.dataset.ab='A';if(st.loop&&i===st.loop.b)c.dataset.ab=st.loop.a===st.loop.b?'A-B':'B';if(!st.loop&&st.pickA===i)c.dataset.ab='A'});q('clear').hidden=!st.loop};
  q('grid').addEventListener('click',e=>{const c=e.target.closest('[data-bar]');if(!c)return;const i=+c.dataset.bar;
    if(st.pickA===null||st.loop){st.loop=null;st.pickA=i}else{st.loop={a:Math.min(st.pickA,i),b:Math.max(st.pickA,i)};st.pickA=null;toast(`循環第 ${st.loop.a+1}～${st.loop.b+1} 小節`)}paintLoop()});
  q('clear').addEventListener('click',()=>{st.loop=null;st.pickA=null;paintLoop()});
  q('prog').addEventListener('change',e=>st.prog=e.target.checked);
  q('speed').addEventListener('change',e=>st.speed=+e.target.value);
  if(q('3d'))q('3d').addEventListener('change',e=>{st.use3d=e.target.checked;const h=document.getElementById(stage);h.hidden=!st.use3d;if(st.use3d)use3D(stage,'close',s.bars[0][0]);else if(G3.ok&&G3.host()===stage)G3.stop()});
  q('play').addEventListener('click',()=>SP.on?stop():start());

  const barEvents=bi=>{const ev=[];if(isTab){let off=0;s.notes[bi].forEach(([str,f,d])=>{ev.push({off,note:mf(OPEN[6-str]+f)});off+=d})}
    else{const bar=s.bars[bi];for(let k=0;k<s.beats;k++)ev.push({off:k,k,ch:bar[Math.floor(k*bar.length/s.beats)]})}return ev};
  function fire(e,t){if(e.note){SP.srcs.push(pluck(e.note,t,1.6,.45));return}
    const fr=CH[e.ch].f,low=fr.findIndex(x=>x>=0);
    if(s.style==='arp'){const si=[low,3,4,5,4,3][e.k];SP.srcs.push(pluck(mf(OPEN[si]+Math.max(0,fr[si])),t,2.4,.4));return}
    if(s.style==='waltz'&&e.k===0){SP.srcs.push(pluck(mf(OPEN[low]+fr[low]),t,2,.4));return}
    strum(fr,t,e.k===0?.24:.16,SP.srcs)}
  let bar=0,barT=0,endAt=0,first=0,last=nb-1;
  function tick(){const c=ctx();
    while(!endAt&&barT<c.currentTime+.3){const bt=60/st.bpmNow;
      barEvents(bar).forEach(e=>{const t=barT+e.off*bt;fire(e,t);if(e.ch&&(e.k===0||e.ch!==barEvents(bar)[e.k-1].ch))SP.marks.push({t:t-bt,ch:e.ch})});
      SP.marks.push({t:barT,bar,bpm:st.bpmNow});barT+=s.beats*bt;bar++;
      if(bar>last){if(st.loop||st.prog){bar=first;if(st.prog)st.bpmNow=Math.min(s.bpm,st.bpmNow+5)}else{endAt=barT}}}
    if(SP.srcs.length>80)SP.srcs.splice(0,SP.srcs.length-80);
    if(endAt&&c.currentTime>endAt+.3)stop()}
  function hl(){if(!SP.on)return;const c=ctx();
    while(SP.marks.length&&SP.marks[0].t<=c.currentTime){const m=SP.marks.shift();
      if(m.bar!==undefined){cells().forEach(x=>x.classList.toggle('on',+x.dataset.bar===m.bar));q('bpmchip').textContent=`現在 ${Math.round(m.bpm)} BPM`}
      if(m.ch&&st.use3d&&G3.ok&&G3.chord!==m.ch)G3.setChord(m.ch)}
    requestAnimationFrame(hl)}
  function start(){Audio1.stopAll('song');const c=ctx();first=st.loop?st.loop.a:0;last=st.loop?st.loop.b:nb-1;bar=first;endAt=0;st.bpmNow=s.bpm*st.speed;
    const bt=60/st.bpmNow,t0=c.currentTime+.1;for(let k=0;k<s.beats;k++)click(t0+k*bt,k===0);barT=t0+s.beats*bt;
    Object.assign(SP,{on:true,marks:[]});SP.timer=setInterval(tick,25);tick();hl();q('play').textContent='停止';Wake.add('song')}
  function stop(){if(!SP.on)return;SP.on=false;clearInterval(SP.timer);SP.srcs.forEach(x=>{try{x.stop()}catch(e){}});SP.srcs=[];
    cells().forEach(x=>x.classList.remove('on'));const b=q('play');if(b)b.textContent='播放'+(isTab?'示範':'伴奏');const ch=q('bpmchip');if(ch)ch.textContent=`建議 ${s.bpm} BPM`;Wake.remove('song')}
  songCtl={stop,toggle:()=>SP.on?stop():start(),isOn:()=>SP.on};
  return songCtl;
}
function renderSongs(){
  $('#songList').innerHTML=SONGS.map(s=>`<button type="button" class="${s.id===curSong?'on':''}" data-song="${s.id}"><b>${esc(s.t)}</b><small>${esc(s.en)} · 學完第 ${s.lesson} 課</small></button>`).join('');
  mountSong($('#songPanel'),curSong);
}
