/* 弦起：調音器、節拍器、跟拍換和弦、刷法練習器、一分鐘自我測驗 */

/* ---------- 調音器（可以同時顯示在多個地方） ---------- */
const SN=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
function gaugeSVG(){let s='<svg class="gauge" viewBox="0 0 300 170" aria-hidden="true"><path d="M30 150 A120 120 0 0 1 270 150" fill="none" stroke="currentColor" stroke-opacity=".15" stroke-width="18"/><path d="M136 31 A120 120 0 0 1 164 31" fill="none" stroke="#1fa36a" stroke-width="18"/>';
  for(let c=-50;c<=50;c+=10){const a=(c*1.8-90)*Math.PI/180,r1=c%50?100:94;s+=`<line x1="${150+r1*Math.cos(a)}" y1="${150+r1*Math.sin(a)}" x2="${150+108*Math.cos(a)}" y2="${150+108*Math.sin(a)}" stroke="currentColor" stroke-opacity=".5" stroke-width="2"/>`}
  return s+'<text x="30" y="168" font-size="12" fill="currentColor" opacity=".6">偏低</text><text x="270" y="168" font-size="12" fill="currentColor" opacity=".6" text-anchor="end">偏高</text><g class="tnNeedle" style="transition:transform .12s;transform-origin:150px 150px"><line x1="150" y1="150" x2="150" y2="40" stroke="#e5484d" stroke-width="4" stroke-linecap="round"/></g><circle cx="150" cy="150" r="9" fill="currentColor"/></svg>'}
function tunerHTML(){return `<div class="ctrl"><button class="pri micBtn" type="button">開啟麥克風調音</button></div><p class="hint micState" style="margin:8px 0 0"></p>${gaugeSVG()}<div class="note tnNote">–</div><div class="cents tnCents">彈一條空弦</div><div class="hint">標準調音（第 6 弦 → 第 1 弦）：E A D G B E。點按鈕聽參考音。</div><div class="strs">${['E','A','D','G','B','E'].map((x,i)=>`<button type="button" data-ref="${i}">${x}<sub>${6-i}</sub></button>`).join('')}</div>`}
function yin(buf,sr){let rms=0;for(let i=0;i<buf.length;i++)rms+=buf[i]*buf[i];if(Math.sqrt(rms/buf.length)<.01)return -1;
  const half=buf.length>>1,maxT=Math.min(half,Math.floor(sr/60)),d=new Float32Array(maxT);
  for(let t=1;t<maxT;t++){let s=0;for(let i=0;i<half;i++){const x=buf[i]-buf[i+t];s+=x*x}d[t]=s}
  d[0]=1;let run=0;for(let t=1;t<maxT;t++){run+=d[t];d[t]=d[t]*t/(run||1)}
  let tau=-1;for(let t=Math.floor(sr/1000);t<maxT;t++){if(d[t]<.15){while(t+1<maxT&&d[t+1]<d[t])t++;tau=t;break}}
  if(tau<0)return -1;const a=d[tau-1],b=d[tau],c=d[tau+1]??b,den=a+c-2*b;return sr/(den?tau+(a-c)/(2*den):tau)}
const Tuner={on:false,an:null,buf:null,hist:[],stream:null,
  async start(){if(this.on)return true;
    try{if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw 0;
      const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
      const c=ctx();this.an=c.createAnalyser();this.an.fftSize=2048;c.createMediaStreamSource(st).connect(this.an);this.buf=new Float32Array(2048);this.stream=st;this.on=true;
      $$('.micBtn').forEach(b=>b.textContent='偵測中');$$('.micState').forEach(e=>e.textContent='');this.loop();return true}
    catch(e){$$('.micState').forEach(el=>el.textContent='這個環境無法使用麥克風。把網站放到自己的網址（例如 GitHub Pages）或下載後用 Chrome 開啟就能用；現在可以先用參考音對音。');return false}},
  loop(){if(!this.on)return;this.an.getFloatTimeDomainData(this.buf);const f=yin(this.buf,ctx().sampleRate);
    if(f>60&&f<1200){this.hist.push(f);if(this.hist.length>5)this.hist.shift();const fs=[...this.hist].sort((a,b)=>a-b)[this.hist.length>>1],m=12*Math.log2(fs/440)+69,k=Math.round(m),cents=Math.round((m-k)*100),ok=Math.abs(cents)<=5;
      $$('.tnNote').forEach(e=>e.innerHTML=SN[k%12]+'<small>'+(Math.floor(k/12)-1)+'</small>');
      $$('.tnCents').forEach(e=>{e.textContent=(ok?'✓ 準了 ':cents<0?'偏低，轉緊一點 ':'偏高，放鬆一點 ')+(cents>0?'+':'')+cents+' 音分 · '+fs.toFixed(1)+' Hz';e.style.color=ok?'var(--ok)':'var(--mut)'});
      $$('.tnNeedle').forEach(e=>e.style.transform='rotate('+Math.max(-90,Math.min(90,cents*1.8))+'deg)')}
    requestAnimationFrame(()=>this.loop())}
};
document.addEventListener('click',e=>{if(e.target.closest('.micBtn'))Tuner.start();const r=e.target.closest('[data-ref]');if(r)pluck(mf(OPEN[+r.dataset.ref]),ctx().currentTime+.02,3,.5)});

/* ---------- 節拍器 ---------- */
let mBpm=60,mBeats=4;const taps=[];
function initMetroTool(){
  const set=v=>{mBpm=Math.max(40,Math.min(200,Math.round(v)));$('#bpm').value=mBpm;$('#bpmVal').textContent=mBpm;if(Metro.on&&Metro.owner==='tool')Metro.setBpm(mBpm)};
  $('#dots').innerHTML=dotsHTML(mBeats,-1);
  $('#mStart').addEventListener('click',toggleMetroTool);
  $('#bpm').addEventListener('input',e=>set(+e.target.value));$('#mMinus').addEventListener('click',()=>set(mBpm-5));$('#mPlus').addEventListener('click',()=>set(mBpm+5));
  $('#mBeats').addEventListener('change',e=>{mBeats=+e.target.value;$('#dots').innerHTML=dotsHTML(mBeats,-1);if(Metro.on&&Metro.owner==='tool'){toggleMetroTool();toggleMetroTool()}});
  $('#mTap').addEventListener('click',()=>{const t=performance.now();while(taps.length&&t-taps[0]>3000)taps.shift();taps.push(t);if(taps.length>1)set(60000/((taps[taps.length-1]-taps[0])/(taps.length-1)))});
}
function toggleMetroTool(){if(Metro.on&&Metro.owner==='tool'){Metro.stop();return}
  Metro.start('tool',{bpm:mBpm,beats:mBeats,onVisual:s=>{$('#dots').innerHTML=dotsHTML(mBeats,s%mBeats)},onStop:()=>{$('#mStart').textContent='開始';$('#dots').innerHTML=dotsHTML(mBeats,-1)}});$('#mStart').textContent='停止'}

/* ---------- 跟拍換和弦 ---------- */
let CAH=store.get('gq-cah',{});
function mountChangeAlong(box,o={}){
  const id='ca'+Math.random().toString(36).slice(2,7),stage=id+'-stage';
  const st={seq:o.seq||['G','C'],every:PREF.caEvery,bpm:PREF.caBpm,sound:false,use3d:false,changes:0};
  const label=s=>s.join(' → ');
  const opts=[...PROGS];if(!opts.some(p=>label(p)===label(st.seq)))opts.unshift(st.seq);
  box.innerHTML=`<div class="ca"><div>
    <div class="ca-now"><div class="big-ch" data-ca="name">${esc(st.seq[0])}</div><div data-ca="diag">${chordSVG(st.seq[0])}</div></div>
    <div class="ca-next" data-ca="next">下一個：${esc(st.seq[1%st.seq.length])}</div>
    <div class="dots" data-ca="dots">${dotsHTML(st.every,-1)}</div>
    <div class="hint" data-ca="stat" style="text-align:center">按開始，會先數 4 拍預備，再跟著節拍換和弦。</div></div>
   <div class="ca-set">
    <label>和弦組合 <select data-ca="seq">${opts.map((p,i)=>`<option value="${i}" ${label(p)===label(st.seq)?'selected':''}>${esc(label(p))}</option>`).join('')}</select></label>
    <label>每幾拍換一次 <select data-ca="every">${[8,4,2].map(v=>`<option ${v===st.every?'selected':''}>${v}</option>`).join('')}</select></label>
    <div class="ctrl">速度 <button type="button" data-ca="minus">−5</button><b data-ca="bpm">${st.bpm}</b>BPM<button type="button" data-ca="plus">+5</button></div>
    <label><input type="checkbox" data-ca="sound"> 每個和弦第一拍幫我刷一下（對照聲音）</label>
    <label><input type="checkbox" data-ca="3d"> 顯示 3D 手指位置（提前一拍換好）</label>
    <div class="ctrl"><button class="pri" type="button" data-ca="go">開始</button></div></div></div>
   <div class="substage" id="${stage}" hidden></div>`;
  const q=k=>box.querySelector(`[data-ca="${k}"]`);
  const show=(i,prep)=>{const cur=st.seq[i%st.seq.length],nx=st.seq[(i+1)%st.seq.length];q('name').textContent=cur;q('diag').innerHTML=chordSVG(cur);q('next').innerHTML=`下一個：${esc(nx)}`;q('next').classList.toggle('prep',!!prep)};
  q('seq').addEventListener('change',e=>{st.seq=opts[+e.target.value];show(0);if(st.use3d&&G3.ok)G3.setChord(st.seq[0]);if(Metro.on&&Metro.owner===id)stop()});
  q('every').addEventListener('change',e=>{st.every=+e.target.value;PREF.caEvery=st.every;savePref();q('dots').innerHTML=dotsHTML(st.every,-1)});
  const setB=v=>{st.bpm=Math.max(40,Math.min(160,v));q('bpm').textContent=st.bpm;PREF.caBpm=st.bpm;savePref();if(Metro.on&&Metro.owner===id)Metro.setBpm(st.bpm)};
  q('minus').addEventListener('click',()=>setB(st.bpm-5));q('plus').addEventListener('click',()=>setB(st.bpm+5));
  q('sound').addEventListener('change',e=>st.sound=e.target.checked);
  q('3d').addEventListener('change',e=>{st.use3d=e.target.checked;const h=document.getElementById(stage);h.hidden=!st.use3d;if(st.use3d)use3D(stage,'close',st.seq[0]);else if(G3.ok&&G3.host()===stage)G3.stop()});
  function stop(){if(Metro.on&&Metro.owner===id)Metro.stop()}
  function start(){st.changes=0;
    Metro.start(id,{bpm:st.bpm,beats:4,
      onSched:(s,t)=>{const s2=s-4;if(s2>=0&&st.sound&&s2%st.every===0)strum(CH[st.seq[Math.floor(s2/st.every)%st.seq.length]].f,t,.17)},
      onVisual:s=>{const s2=s-4;if(s2<0){q('stat').textContent='預備… '+(4-s);q('dots').innerHTML=dotsHTML(st.every,-1);return}
        const i=Math.floor(s2/st.every),inb=s2%st.every;st.changes=i;
        if(inb===0){show(i);if(st.use3d&&G3.ok)G3.setChord(st.seq[i%st.seq.length])}
        if(inb===st.every-1){show(i,true);if(st.use3d&&G3.ok)G3.setChord(st.seq[(i+1)%st.seq.length])}
        q('dots').innerHTML=dotsHTML(st.every,inb);q('stat').textContent=`已換 ${i} 次 · ${st.bpm} BPM`},
      onStop:()=>{q('go').textContent='開始';q('dots').innerHTML=dotsHTML(st.every,-1);
        if(st.changes>=4){const k=label(st.seq);(CAH[k]=CAH[k]||[]).push({d:today(),bpm:st.bpm,every:st.every,n:st.changes});CAH[k]=CAH[k].slice(-30);store.set('gq-cah',CAH);q('stat').textContent=`完成 ${st.changes} 次轉換（${st.bpm} BPM，每 ${st.every} 拍）`;if(window.renderProgress)renderProgress()}}});
    q('go').textContent='停止'}
  q('go').addEventListener('click',()=>Metro.on&&Metro.owner===id?stop():start());
  return {toggle:()=>Metro.on&&Metro.owner===id?stop():start(),stop,id,isOn:()=>Metro.on&&Metro.owner===id};
}

/* ---------- 刷法練習器 ---------- */
function mountStrum(box,o={}){
  const id='st'+Math.random().toString(36).slice(2,7);
  const st={pat:STRUMS.find(x=>x.id===o.pat)||STRUMS[0],chord:o.chord||'G',bpm:PREF.strumBpm};
  box.innerHTML=`<div class="ctrl"><select data-s="pat" aria-label="刷法">${STRUMS.map(p=>`<option value="${p.id}" ${p.id===st.pat.id?'selected':''}>${esc(p.t)}</option>`).join('')}</select>
    <select data-s="ch" aria-label="和弦">${PICK['入門'].concat(PICK['七和弦']).map(c=>`<option ${c===st.chord?'selected':''}>${c}</option>`).join('')}</select></div>
   <div class="strum" data-s="cells"></div>
   <p class="hint" data-s="tip" style="margin:0 0 10px"></p>
   <div class="ctrl">速度 <button type="button" data-s="minus">−5</button><b data-s="bpm">${st.bpm}</b>BPM<button type="button" data-s="plus">+5</button>
    <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-s="demo" ${PREF.demo?'checked':''}> 示範聲音</label><button class="pri" type="button" data-s="go">開始</button></div>`;
  const q=k=>box.querySelector(`[data-s="${k}"]`);
  const draw=a=>{const p=st.pat.p;q('cells').style.gridTemplateColumns=`repeat(${p.length},minmax(0,1fr))`;
    q('cells').innerHTML=[...p].map((c,i)=>{const ghost=c==='-',sym=c==='D'?'↓':c==='U'?'↑':c==='B'?'低':(i%2?'↑':'↓');return `<div class="${ghost?'ghost':''} ${i===a?'on':''}"><b>${sym}</b><small>${i%2?'&':i/2+1}</small></div>`}).join('');
    q('tip').textContent=st.pat.p.includes('-')?'淡色箭頭是「空刷」：手照樣擺動，但不碰到弦。':'每一個箭頭都要刷到弦。'};
  draw(-1);
  q('pat').addEventListener('change',e=>{st.pat=STRUMS.find(x=>x.id===e.target.value);draw(-1);if(Metro.on&&Metro.owner===id){stop();start()}});
  q('ch').addEventListener('change',e=>st.chord=e.target.value);
  const setB=v=>{st.bpm=Math.max(40,Math.min(160,v));q('bpm').textContent=st.bpm;PREF.strumBpm=st.bpm;savePref();if(Metro.on&&Metro.owner===id)Metro.setBpm(st.bpm)};
  q('minus').addEventListener('click',()=>setB(st.bpm-5));q('plus').addEventListener('click',()=>setB(st.bpm+5));
  q('demo').addEventListener('change',e=>{PREF.demo=e.target.checked;savePref()});
  function stop(){if(Metro.on&&Metro.owner===id)Metro.stop()}
  function start(){const p=st.pat.p;
    Metro.start(id,{bpm:st.bpm,beats:st.pat.beats,sub:2,vol:.45,
      onSched:(s,t)=>{if(!PREF.demo)return;const c=p[s%p.length],fr=CH[st.chord].f;if(c==='D')strum(fr,t,.2);else if(c==='U')strum(fr,t,.2,null,true);else if(c==='B'){const lo=fr.findIndex(x=>x>=0);pluck(mf(OPEN[lo]+fr[lo]),t,1.8,.4)}},
      onVisual:s=>draw(s%p.length),onStop:()=>{q('go').textContent='開始';draw(-1)}});q('go').textContent='停止'}
  q('go').addEventListener('click',()=>Metro.on&&Metro.owner===id?stop():start());
  return {toggle:()=>Metro.on&&Metro.owner===id?stop():start(),stop,isOn:()=>Metro.on&&Metro.owner===id};
}

/* ---------- 一分鐘自我測驗 ---------- */
let trBest=store.get('gq-tr',{}),TRH=store.get('gq-trh',{}),trOn=false,trN=0,trT=null,trLeft=60;
function initTest(){
  $('#pairSel').innerHTML=PAIRS.map((p,i)=>`<option value="${i}">${p[0]} ↔ ${p[1]}</option>`).join('');
  const pair=()=>PAIRS[+$('#pairSel').value];
  const rp=()=>{const p=pair();$('#pairView').innerHTML=`<div class="ch">${chordSVG(p[0])}<b>${p[0]}</b></div><em>⇄</em><div class="ch">${chordSVG(p[1])}<b>${p[1]}</b></div>`};rp();
  $('#pairSel').addEventListener('change',rp);
  $('#trHit').addEventListener('click',testHit);
  $('#trStart').addEventListener('click',()=>{if(trOn)return;Audio1.stopAll();trOn=true;trN=0;trLeft=60;$('#trHit').disabled=false;$('#trCount').innerHTML='0<small>次轉換</small>';$('#trStart').disabled=true;
    trT=setInterval(()=>{trLeft--;$('#trTime').innerHTML=trLeft+'<small>秒</small>';
      if(trLeft<=0){clearInterval(trT);trOn=false;$('#trHit').disabled=true;$('#trStart').disabled=false;const k=pair().join(' ↔ ');
        if(!(trBest[k]>=trN))trBest[k]=trN;store.set('gq-tr',trBest);(TRH[k]=TRH[k]||[]).push({d:today(),n:trN});TRH[k]=TRH[k].slice(-30);store.set('gq-trh',TRH);addMin(1);
        $('#trTime').innerHTML='60<small>秒 · 這次 '+trN+' 次</small>';click(ctx().currentTime,true);if(window.renderProgress)renderProgress()}},1000)});
  window.rerenderTestPair=rp;
}
function testHit(){if(!trOn)return;trN++;$('#trCount').innerHTML=trN+'<small>次轉換</small>'}
