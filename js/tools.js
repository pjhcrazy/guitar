/* 弦起：調音器、節拍器、跟拍換和弦、刷法練習器、一分鐘自我測驗 */

/* ---------- 調音器（可以同時顯示在多個地方） ---------- */
const SN=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
function gaugeSVG(){let s='<svg class="gauge" viewBox="0 0 300 170" aria-hidden="true"><path d="M30 150 A120 120 0 0 1 270 150" fill="none" stroke="currentColor" stroke-opacity=".15" stroke-width="18"/><path d="M136 31 A120 120 0 0 1 164 31" fill="none" stroke="#1fa36a" stroke-width="18"/>';
  for(let c=-50;c<=50;c+=10){const a=(c*1.8-90)*Math.PI/180,r1=c%50?100:94;s+=`<line x1="${150+r1*Math.cos(a)}" y1="${150+r1*Math.sin(a)}" x2="${150+108*Math.cos(a)}" y2="${150+108*Math.sin(a)}" stroke="currentColor" stroke-opacity=".5" stroke-width="2"/>`}
  return s+'<text x="30" y="168" font-size="12" fill="currentColor" opacity=".6">偏低</text><text x="270" y="168" font-size="12" fill="currentColor" opacity=".6" text-anchor="end">偏高</text><g class="tnNeedle" style="transition:transform .12s;transform-origin:150px 150px"><line x1="150" y1="150" x2="150" y2="40" stroke="#e5484d" stroke-width="4" stroke-linecap="round"/></g><circle cx="150" cy="150" r="9" fill="currentColor"/></svg>'}
function tunerHTML(){return `<div class="ctrl"><button class="pri micBtn" type="button">開啟麥克風調音</button></div><p class="hint micState" style="margin:8px 0 0">${PRIV_MIC}</p>${gaugeSVG()}<div class="note tnNote">–</div><div class="cents tnCents">彈一條空弦</div><p class="hint tnDone" style="text-align:center">每條弦調準並維持半秒，就會打勾。</p><div class="hint">標準調音（第 6 弦 → 第 1 弦）：E A D G B E。點按鈕聽參考音。</div><div class="strs">${['E','A','D','G','B','E'].map((x,i)=>`<button type="button" data-ref="${i}">${x}<sub>${6-i}</sub></button>`).join('')}</div>`}
function yin(buf,sr){let rms=0;for(let i=0;i<buf.length;i++)rms+=buf[i]*buf[i];if(Math.sqrt(rms/buf.length)<.01)return -1;
  const half=buf.length>>1,maxT=Math.min(half,Math.floor(sr/60)),d=new Float32Array(maxT);
  for(let t=1;t<maxT;t++){let s=0;for(let i=0;i<half;i++){const x=buf[i]-buf[i+t];s+=x*x}d[t]=s}
  d[0]=1;let run=0;for(let t=1;t<maxT;t++){run+=d[t];d[t]=d[t]*t/(run||1)}
  let tau=-1;for(let t=Math.floor(sr/1000);t<maxT;t++){if(d[t]<.15){while(t+1<maxT&&d[t+1]<d[t])t++;tau=t;break}}
  if(tau<0)return -1;const a=d[tau-1],b=d[tau],c=d[tau+1]??b,den=a+c-2*b;return sr/(den?tau+(a-c)/(2*den):tau)}
/* 共用麥克風：調音器、逐弦檢查、節奏測試、和弦判斷都接同一個來源 */
const Mic={src:null,async get(){if(this.src)return this.src;if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('nomic');
  const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});this.src=ctx().createMediaStreamSource(st);return this.src}};
const MIC_MSG='這個環境無法使用麥克風。請在你自己的網址（例如 GitHub Pages）開啟，並在瀏覽器允許麥克風。';
let TUNED=new Set();const tunedHold=[0,0,0,0,0,0];let tunedLast=0;
const Tuner={on:false,an:null,buf:null,hist:[],
  async start(){if(this.on)return true;
    try{const src=await Mic.get();const c=ctx();this.an=c.createAnalyser();this.an.fftSize=2048;src.connect(this.an);this.buf=new Float32Array(2048);this.on=true;
      $$('.micBtn').forEach(b=>b.textContent='偵測中');$$('.micState').forEach(e=>e.textContent='');tunedLast=performance.now();this.loop();return true}
    catch(e){$$('.micState').forEach(el=>el.textContent=MIC_MSG+'現在可以先用參考音對音。');return false}},
  loop(){if(!this.on)return;this.an.getFloatTimeDomainData(this.buf);const f=yin(this.buf,ctx().sampleRate),now=performance.now(),dt=now-tunedLast;tunedLast=now;
    if(f>60&&f<1200){this.hist.push(f);if(this.hist.length>5)this.hist.shift();const fs=[...this.hist].sort((a,b)=>a-b)[this.hist.length>>1],m=12*Math.log2(fs/440)+69,k=Math.round(m),cents=Math.round((m-k)*100),ok=Math.abs(cents)<=5;
      $$('.tnNote').forEach(e=>e.innerHTML=SN[k%12]+'<small>'+(Math.floor(k/12)-1)+'</small>');
      $$('.tnCents').forEach(e=>{e.textContent=(ok?'✓ 準了 ':cents<0?'偏低，轉緊一點 ':'偏高，放鬆一點 ')+(cents>0?'+':'')+cents+' 音分 · '+fs.toFixed(1)+' Hz';e.style.color=ok?'var(--ok)':'var(--mut)'});
      $$('.tnNeedle').forEach(e=>e.style.transform='rotate('+Math.max(-90,Math.min(90,cents*1.8))+'deg)');
      const si=OPEN.indexOf(k);if(si>=0&&ok&&!TUNED.has(si)){tunedHold[si]+=dt;if(tunedHold[si]>500){TUNED.add(si);renderTuned();if(TUNED.size===6){store.set('gq-tuned',today());if(window.autoEval)autoEval()}}}}
    requestAnimationFrame(()=>this.loop())}
};
function renderTuned(){$$('.tnDone').forEach(e=>e.innerHTML='已調準：'+['E','A','D','G','B','E'].map((x,i)=>`<b class="${TUNED.has(i)?'ok':''}">${x}<sub>${6-i}</sub></b>`).join(' ')+(TUNED.size===6?'　<span style="color:var(--ok)">六條都準了！</span>':''))}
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
  const sil=+($('#mSilent')||{}).value||0,acc=+($('#mAccel')||{}).value||0,top=Math.min(200,mBpm+40);
  Metro.start('tool',{bpm:mBpm,beats:mBeats,silent:sil?bar=>bar%sil===sil-1:null,
    onBar:acc?(bar,M)=>{if(bar>0&&bar%acc===0&&M.bpm<top){M.setBpm(Math.min(top,M.bpm+5));mBpm=M.bpm;requestAnimationFrame(()=>{$('#bpmVal').textContent=mBpm;$('#bpm').value=mBpm})}}:null,
    onVisual:s=>{const bar=Math.floor(s/mBeats);$('#dots').innerHTML=dotsHTML(mBeats,s%mBeats);$('#dots').classList.toggle('mute',!!(sil&&bar%sil===sil-1))},onStop:()=>{$('#mStart').textContent='開始';$('#dots').innerHTML=dotsHTML(mBeats,-1)}});$('#mStart').textContent='停止'}


/* ---------- 和弦判斷（色度向量比對，只在幾個候選和弦之間選） ---------- */
const Chroma={an:null,fb:null,tb:null,async start(){if(this.an)return true;try{const src=await Mic.get();this.an=ctx().createAnalyser();this.an.fftSize=8192;this.an.smoothingTimeConstant=0;src.connect(this.an);this.fb=new Float32Array(this.an.frequencyBinCount);this.tb=new Float32Array(this.an.fftSize);return true}catch(e){return false}},
  tmpl(n){const fr=CH[n].f,t=new Array(12).fill(0);fr.forEach((f,i)=>{if(f>=0)t[(OPEN[i]+f)%12]+=1});return t},
  classify(cands){const an=this.an;if(!an)return null;an.getFloatTimeDomainData(this.tb);let r=0;for(const x of this.tb)r+=x*x;r=Math.sqrt(r/this.tb.length);if(r<.015*SENS())return null;
    an.getFloatFrequencyData(this.fb);const bw=ctx().sampleRate/an.fftSize,ch=new Array(12).fill(0);
    for(let k=Math.ceil(75/bw);k<Math.min(this.fb.length,900/bw);k++){const m=Math.pow(10,this.fb[k]/20),pc=((Math.round(12*Math.log2(k*bw/440))+69)%12+12)%12;ch[pc]+=m}
    const cos=(a,b)=>{let d=0,na=0,nb=0;for(let i=0;i<12;i++){d+=a[i]*b[i];na+=a[i]*a[i];nb+=b[i]*b[i]}return d/Math.sqrt(na*nb||1)};
    const sc=cands.map(n=>[n,cos(ch,this.tmpl(n))]).sort((a,b)=>b[1]-a[1]);if(sc[0][1]<.5)return null;if(sc[1]&&sc[0][1]-sc[1][1]<.03)return null;return sc[0][0]}};
/* ---------- 跟拍換和弦 ---------- */
let CAH=store.get('gq-cah',{});
function mountChangeAlong(box,o={}){
  const id='ca'+Math.random().toString(36).slice(2,7),stage=id+'-stage';
  const st={seq:o.seq||['G','C'],every:PREF.caEvery,bpm:PREF.caBpm,sound:false,use3d:false,changes:0,mic:false,votes:{},res:[],streak:0,best:0};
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
    <label><input type="checkbox" data-ca="mic"> 用麥克風判斷有沒有換對（自動計分）</label>
    <div class="ctrl"><button class="pri" type="button" data-ca="go">開始</button></div></div></div>
   <div class="ca-rate" data-ca="rate" hidden></div>
   <div class="ca-res" data-ca="res" hidden></div>
   <div class="substage" id="${stage}" hidden></div>`;
  const q=k=>box.querySelector(`[data-ca="${k}"]`);
  const paintRes=()=>{const R=q('res');R.hidden=!st.mic;R.innerHTML=`<span>連續換對 <b>${st.streak}</b> 次（最佳 ${st.best}）</span>`+st.res.slice(-12).map(r=>`<i class="${r.ok?'ok':'bad'}" title="${esc(r.ch)}">${r.ok?'✓':'✗'} ${esc(r.ch)}</i>`).join('')};
  q('mic').addEventListener('change',async e=>{st.mic=e.target.checked;if(st.mic&&!await Chroma.start()){st.mic=false;e.target.checked=false;toast(MIC_MSG)}
    /* 麥克風判斷時，網站自己不能出和弦聲，不然會聽到自己 */
    q('sound').disabled=st.mic;if(st.mic&&st.sound){st.sound=false;q('sound').checked=false;toast('已關掉「幫我刷和弦」，避免麥克風聽到網站自己的聲音')}paintRes()});
  const show=(i,prep)=>{const cur=st.seq[i%st.seq.length],nx=st.seq[(i+1)%st.seq.length];q('name').textContent=cur;q('diag').innerHTML=chordSVG(cur);q('next').innerHTML=`下一個：${esc(nx)}`;q('next').classList.toggle('prep',!!prep)};
  q('seq').addEventListener('change',e=>{st.seq=opts[+e.target.value];show(0);if(st.use3d&&G3.ok)G3.setChord(st.seq[0]);if(Metro.on&&Metro.owner===id)stop()});
  q('every').addEventListener('change',e=>{st.every=+e.target.value;PREF.caEvery=st.every;savePref();q('dots').innerHTML=dotsHTML(st.every,-1)});
  const setB=v=>{st.bpm=Math.max(40,Math.min(160,v));q('bpm').textContent=st.bpm;PREF.caBpm=st.bpm;savePref();if(Metro.on&&Metro.owner===id)Metro.setBpm(st.bpm)};
  q('minus').addEventListener('click',()=>setB(st.bpm-5));q('plus').addEventListener('click',()=>setB(st.bpm+5));
  q('sound').addEventListener('change',e=>st.sound=e.target.checked);
  q('3d').addEventListener('change',e=>{st.use3d=e.target.checked;const h=document.getElementById(stage);h.hidden=!st.use3d;if(st.use3d)use3D(stage,'close',st.seq[0]);else if(G3.ok&&G3.host()===stage)G3.stop()});
  function stop(){if(Metro.on&&Metro.owner===id)Metro.stop()}
  function start(){st.changes=0;st.votes={};st.res=[];st.streak=0;st.best=0;paintRes();const uniq=[...new Set(st.seq)];
    Metro.start(id,{bpm:st.bpm,beats:4,vol:st.mic?.25:.6,
      onSched:(s,t)=>{const s2=s-4;if(s2>=0&&st.sound&&!st.mic&&s2%st.every===0)strum(CH[st.seq[Math.floor(s2/st.every)%st.seq.length]].f,t,.17)},
      onVisual:s=>{const s2=s-4;if(s2<0){q('stat').textContent='預備… '+(4-s);q('dots').innerHTML=dotsHTML(st.every,-1);return}
        const i=Math.floor(s2/st.every),inb=s2%st.every;st.changes=i;
        if(inb===0){show(i);if(st.use3d&&G3.ok)G3.setChord(st.seq[i%st.seq.length]);
          if(st.mic&&i>0){const ex=st.seq[(i-1)%st.seq.length],v=(st.votes[i-1]||[]).filter(Boolean),ok=v.length>0&&v.filter(x=>x===ex).length/v.length>=.5;st.res.push({ok,ch:ex});st.streak=ok?st.streak+1:0;st.best=Math.max(st.best,st.streak);paintRes()}}
        if(st.mic){const w=i;setTimeout(()=>{const r=Chroma.classify(uniq);(st.votes[w]=st.votes[w]||[]).push(r)},Math.min(160,60000/st.bpm*.4))}
        if(inb===st.every-1){show(i,true);if(st.use3d&&G3.ok)G3.setChord(st.seq[(i+1)%st.seq.length])}
        q('dots').innerHTML=dotsHTML(st.every,inb);q('stat').textContent=`已換 ${i} 次 · ${st.bpm} BPM`},
      onStop:()=>{q('go').textContent='開始';q('dots').innerHTML=dotsHTML(st.every,-1);
        if(st.changes>=4){const k=label(st.seq);(CAH[k]=CAH[k]||[]).push({d:today(),bpm:st.bpm,every:st.every,n:st.changes,mic:st.mic,streak:st.best});CAH[k]=CAH[k].slice(-30);store.set('gq-cah',CAH);
          /* 換和弦單字卡：有麥克風就自動評分，沒有就請你自己按一下 */
          if(!coachCA(st)){const ps=seqPairs(st.seq);if(ps.length){const R=q('rate');R.hidden=false;R.dataset.k=ps.join(',');R.innerHTML=`<span>剛剛 <b>${esc(ps.map(pkName).join('、'))}</b> 換起來：</span><span class="ctrl"><button type="button" data-rate="2">很順</button><button type="button" data-rate="1">普通</button><button type="button" data-rate="0">卡卡</button></span>`}}
          q('stat').textContent=`完成 ${st.changes} 次轉換（${st.bpm} BPM，每 ${st.every} 拍）`+(st.mic?`，連續換對最多 ${st.best} 次`:'');if(window.renderProgress)renderProgress();if(window.autoEval)autoEval()}}});
    q('go').textContent='停止'}
  q('go').addEventListener('click',()=>Metro.on&&Metro.owner===id?stop():start());
  q('rate').addEventListener('click',e=>{const b=e.target.closest('[data-rate]');if(!b)return;const R=q('rate'),v=+b.dataset.rate;R.dataset.k.split(',').forEach(k=>cardGrade(k,v,'self'));R.hidden=true;toast(['記下來了，這組明天再練','記下來了','很好，這組會隔久一點再複習'][v])});
  /* 今日練習換下一組時用：換和弦組合，原本在跑就接著跑 */
  const setSeq=seq=>{const run=Metro.on&&Metro.owner===id;if(run)stop();st.seq=seq;if(!opts.some(p=>label(p)===label(seq))){opts.unshift(seq);const o=document.createElement('option');o.textContent=label(seq);q('seq').prepend(o)}
    [...q('seq').options].forEach((o,i)=>{o.value=i;o.selected=o.textContent===label(seq)});show(0);if(st.use3d&&G3.ok)G3.setChord(seq[0]);if(run)setTimeout(start,150)};
  return {toggle:()=>Metro.on&&Metro.owner===id?stop():start(),stop,id,setSeq,isOn:()=>Metro.on&&Metro.owner===id};
}

/* ---------- 刷法練習器 ---------- */
function mountStrum(box,o={}){
  const id='st'+Math.random().toString(36).slice(2,7);
  const st={pat:STRUMS.find(x=>x.id===o.pat)||STRUMS[0],chord:o.chord||'G',bpm:PREF.strumBpm};const subOf=p=>p.p.length/p.beats;
  const SL=STRUMS.slice(0,(LEVEL[PREF.level]||LEVEL.basic).strums);if(!SL.includes(st.pat))st.pat=SL[0];
  box.innerHTML=`<div class="ctrl"><select data-s="pat" aria-label="刷法">${SL.map(p=>`<option value="${p.id}" ${p.id===st.pat.id?'selected':''}>${esc(p.t)}</option>`).join('')}</select>
    <select data-s="ch" aria-label="和弦">${PICK['入門'].concat(PICK['七和弦'],PICK['強力']).map(c=>`<option ${c===st.chord?'selected':''}>${c}</option>`).join('')}</select></div>
   <div class="strum" data-s="cells"></div>
   <p class="hint" data-s="tip" style="margin:0 0 10px"></p>
   <div class="ctrl">速度 <button type="button" data-s="minus">−5</button><b data-s="bpm">${st.bpm}</b>BPM<button type="button" data-s="plus">+5</button>
    <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-s="demo" ${PREF.demo?'checked':''}> 示範聲音</label><button class="pri" type="button" data-s="go">開始</button></div>`;
  const q=k=>box.querySelector(`[data-s="${k}"]`);
  const draw=a=>{const p=st.pat.p;q('cells').style.gridTemplateColumns=`repeat(${p.length},minmax(0,1fr))`;
    const sub=subOf(st.pat),cnt=sub===4?['','e','&','a']:['','&'];
    q('cells').innerHTML=[...p].map((c,i)=>{const up=i%2===1,ghost=c==='-',sym=c==='D'?'↓':c==='U'?'↑':c==='B'?'低':c==='X'?'✕':c==='M'?'悶':(up?'↑':'↓');return `<div class="${ghost?'ghost':''} ${i===a?'on':''}"><b>${sym}</b><small>${i%sub===0?i/sub+1:cnt[i%sub]}</small></div>`}).join('');
    const tips=[];if(p.includes('-'))tips.push('淡色箭頭是「空刷」：手照樣擺動，但不碰到弦');if(p.includes('X'))tips.push('✕ 是切音：往下刷的同時用手掌外側止住弦，發出「恰」');if(p.includes('M'))tips.push('「悶」是悶音刷弦：手掌靠在琴橋前的弦上再刷');if(st.pat.swing)tips.push('Shuffle：每拍彈成「長－短」');if(sub===4)tips.push('一拍數「1 e & a」');q('tip').textContent=(tips.join('。')||'每一個箭頭都要刷到弦')+'。'};
  draw(-1);
  q('pat').addEventListener('change',e=>{st.pat=STRUMS.find(x=>x.id===e.target.value);draw(-1);if(Metro.on&&Metro.owner===id){stop();start()}});
  q('ch').addEventListener('change',e=>st.chord=e.target.value);
  const setB=v=>{st.bpm=Math.max(40,Math.min(160,v));q('bpm').textContent=st.bpm;PREF.strumBpm=st.bpm;savePref();if(Metro.on&&Metro.owner===id)Metro.setBpm(st.bpm)};
  q('minus').addEventListener('click',()=>setB(st.bpm-5));q('plus').addEventListener('click',()=>setB(st.bpm+5));
  q('demo').addEventListener('change',e=>{PREF.demo=e.target.checked;savePref()});
  function stop(){if(Metro.on&&Metro.owner===id)Metro.stop()}
  function start(){const p=st.pat.p;
    Metro.start(id,{bpm:st.bpm,beats:st.pat.beats,sub:subOf(st.pat),swing:!!st.pat.swing,vol:.45,
      onSched:(s,t)=>{if(!PREF.demo)return;const c=p[s%p.length],fr=CH[st.chord].f;if(c==='D')strum(fr,t,.2);else if(c==='U')strum(fr,t,.2,null,true);else if(c==='X')chuck(t);else if(c==='M')strumMuted(fr,t);else if(c==='B'){const lo=fr.findIndex(x=>x>=0);pluck(mf(OPEN[lo]+fr[lo]),t,1.8,.4)}},
      onVisual:s=>draw(s%p.length),onStop:()=>{q('go').textContent='開始';draw(-1)}});q('go').textContent='停止'}
  q('go').addEventListener('click',()=>Metro.on&&Metro.owner===id?stop():start());
  return {toggle:()=>Metro.on&&Metro.owner===id?stop():start(),stop,isOn:()=>Metro.on&&Metro.owner===id,set:(pid,ch)=>{st.pat=STRUMS.find(x=>x.id===pid)||st.pat;q('pat').value=st.pat.id;if(ch&&CH[ch]){st.chord=ch;q('ch').value=ch}draw(-1)}};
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
        if(!(trBest[k]>=trN))trBest[k]=trN;store.set('gq-tr',trBest);(TRH[k]=TRH[k]||[]).push({d:today(),n:trN});TRH[k]=TRH[k].slice(-30);store.set('gq-trh',TRH);addMin(1);coachTR(pair()[0],pair()[1],trN);
        $('#trTime').innerHTML='60<small>秒 · 這次 '+trN+' 次</small>';click(ctx().currentTime,true);if(window.renderProgress)renderProgress()}},1000)});
  window.rerenderTestPair=rp;
}
function testHit(){if(!trOn)return;trN++;$('#trCount').innerHTML=trN+'<small>次轉換</small>'}
