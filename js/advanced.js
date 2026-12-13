/* 弦起：進階工具：指彈練習器、聽音訓練、調性與移調夾 */

/* ---------- 指彈練習器 ---------- */
function pickBass(fr){const b=fr.findIndex(x=>x>=0);return {B:b,B2:b===0?2:Math.min(5,b+1)}}
function mountPick(box,o={}){
  const id='pk'+Math.random().toString(36).slice(2,7);
  const st={pat:PICKS.find(x=>x.id===o.pat)||PICKS[0],bpm:PREF.pickBpm||60,prog:true,chord:'C'};
  const progs=()=>st.prog?st.pat.chords:[st.chord];
  box.innerHTML=`<div class="ctrl"><select data-k="pat" aria-label="指法">${PICKS.map(p=>`<option value="${p.id}" ${p.id===st.pat.id?'selected':''}>${esc(p.t)}</option>`).join('')}</select>
    <select data-k="ch" aria-label="和弦"><option value="__prog">照指法的和弦進行</option>${PICK['入門'].concat(PICK['七和弦']).map(c=>`<option>${c}</option>`).join('')}</select></div>
   <div class="pk-now hint" data-k="now"></div>
   <div class="strum pick" data-k="cells"></div>
   <p class="hint" style="margin:0 0 10px">數字是第幾弦，字母是右手手指：<b>p</b> 拇指、<b>i</b> 食指、<b>m</b> 中指、<b>a</b> 無名指。</p>
   <div class="ctrl">速度 <button type="button" data-k="minus">−5</button><b data-k="bpm">${st.bpm}</b>BPM<button type="button" data-k="plus">+5</button><button class="pri" type="button" data-k="go">開始</button></div>`;
  const q=k=>box.querySelector(`[data-k="${k}"]`);
  const strOf=(step,fr)=>{const s=step[0],b=pickBass(fr);return s==='B'?b.B:s==='B2'?b.B2:6-s};
  const draw=(a,ch)=>{const c=ch||progs()[0],fr=CH[c].f;q('now').textContent=`和弦：${c}　${progs().length>1?'（每小節換一個：'+progs().join(' → ')+'）':''}`;
    q('cells').style.gridTemplateColumns=`repeat(${st.pat.steps.length},minmax(0,1fr))`;
    q('cells').innerHTML=st.pat.steps.map((s,i)=>{const si=strOf(s,fr);return `<div class="${i===a?'on':''}"><b>${6-si}</b><small class="fg-${s[1]}">${s[1]}</small></div>`}).join('')};
  draw(-1);
  q('pat').addEventListener('change',e=>{st.pat=PICKS.find(x=>x.id===e.target.value);draw(-1);if(Metro.on&&Metro.owner===id){stop();start()}});
  q('ch').addEventListener('change',e=>{st.prog=e.target.value==='__prog';if(!st.prog)st.chord=e.target.value;draw(-1)});
  const setB=v=>{st.bpm=Math.max(40,Math.min(160,v));q('bpm').textContent=st.bpm;PREF.pickBpm=st.bpm;savePref();if(Metro.on&&Metro.owner===id)Metro.setBpm(st.bpm)};
  q('minus').addEventListener('click',()=>setB(st.bpm-5));q('plus').addEventListener('click',()=>setB(st.bpm+5));
  function stop(){if(Metro.on&&Metro.owner===id)Metro.stop()}
  function start(){const n=st.pat.steps.length,sub=n/st.pat.beats;
    Metro.start(id,{bpm:st.bpm,beats:st.pat.beats,sub,vol:.35,
      onSched:(s,t)=>{const ch=progs()[Math.floor(s/n)%progs().length],fr=CH[ch].f,si=strOf(st.pat.steps[s%n],fr);pluck(mf(OPEN[si]+Math.max(0,fr[si])),t,2,si<3?.42:.32)},
      onVisual:s=>draw(s%n,progs()[Math.floor(s/n)%progs().length]),onStop:()=>{q('go').textContent='開始';draw(-1)}});q('go').textContent='停止'}
  q('go').addEventListener('click',()=>Metro.on&&Metro.owner===id?stop():start());
  return {stop,toggle:()=>Metro.on&&Metro.owner===id?stop():start(),set:pid=>{st.pat=PICKS.find(x=>x.id===pid)||st.pat;q('pat').value=st.pat.id;draw(-1)}};
}

/* ---------- 聽音訓練 ---------- */
let EARS=store.get('gq-ear',{});
function mountEar(box){
  const st={lv:0,ans:null,streak:0,tries:0,right:0,locked:false};
  box.innerHTML=`<div class="ctrl"><select data-e="lv" aria-label="級數">${EAR.map((l,i)=>`<option value="${i}">${esc(l.t)}</option>`).join('')}</select><button class="pri" type="button" data-e="play">播放題目</button><button type="button" data-e="again">再聽一次</button><button type="button" data-e="arp">一條一條聽</button></div>
   <div class="ear-opts" data-e="opts"></div><p class="ear-msg" data-e="msg">按「播放題目」，聽完再選答案。</p>
   <p class="hint" data-e="score"></p>`;
  const q=k=>box.querySelector(`[data-e="${k}"]`),L=()=>EAR[st.lv];
  const opts=()=>L().mm?['大和弦','小和弦']:L().set;
  const paintScore=()=>{const b=EARS[st.lv]||0;q('score').textContent=`連續答對 ${st.streak} 題（這一級最佳 ${b}）　本次 ${st.right} / ${st.tries}`};
  const paintOpts=()=>{q('opts').innerHTML=opts().map(o=>`<button type="button" data-ans="${esc(o)}">${esc(o.replace(' 簡易',''))}</button>`).join('')};
  paintOpts();paintScore();
  const play=arp=>{if(!st.ans)return;const fr=CH[st.ans].f;if(arp){const c=ctx();let k=0;fr.forEach((f,i)=>{if(f>=0){pluck(mf(OPEN[i]+f),c.currentTime+.05+k*.28,2,.4);k++}})}else strum(fr)};
  q('lv').addEventListener('change',e=>{st.lv=+e.target.value;st.ans=null;st.streak=0;paintOpts();paintScore();q('msg').textContent='按「播放題目」，聽完再選答案。'});
  q('play').addEventListener('click',()=>{const set=L().set;let n;do{n=set[Math.floor(Math.random()*set.length)]}while(set.length>1&&n===st.ans);st.ans=n;st.locked=false;
    box.querySelectorAll('[data-ans]').forEach(b=>b.className='');q('msg').textContent='這是哪一個？';play()});
  q('again').addEventListener('click',()=>play());q('arp').addEventListener('click',()=>play(true));
  q('opts').addEventListener('click',e=>{const b=e.target.closest('[data-ans]');if(!b||!st.ans||st.locked)return;st.locked=true;st.tries++;
    const right=L().mm?(/m(?!aj)/.test(st.ans)?'小和弦':'大和弦'):st.ans,ok=b.dataset.ans===right;
    b.className=ok?'ok':'bad';if(!ok)box.querySelector(`[data-ans="${CSS.escape(right)}"]`).className='ok';
    if(ok){st.right++;st.streak++;if(st.streak>(EARS[st.lv]||0)){EARS[st.lv]=st.streak;store.set('gq-ear',EARS);if(window.autoEval)autoEval()}}else st.streak=0;
    q('msg').innerHTML=ok?`答對了！是 <b>${esc(st.ans)}</b>。按「播放題目」繼續。`:`答案是 <b>${esc(st.ans)}</b>${L().mm?`（${right}）`:''}。再聽一次比較看看。`;paintScore()});
}

/* ---------- 調性與移調夾 ---------- */
const NN=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const PCI={C:0,'B#':0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,Fb:4,F:5,'E#':5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11,Cb:11};
function transposeChord(ch,n){const m=String(ch).match(/^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/);if(!m||PCI[m[1]]===undefined)return ch;
  const r=NN[(PCI[m[1]]+n+120)%12];return r+m[2]+(m[3]&&PCI[m[3]]!==undefined?'/'+NN[(PCI[m[3]]+n+120)%12]:'')}
const EASY=new Set(['C','G','D','A','E','Am','Em','Dm','G7','C7','D7','A7','E7','B7','Am7','Em7','Dm7','Cmaj7','Fmaj7','Dsus2','Dsus4','Asus2','Asus4','Cadd9','G/B']);
const DEG=[[0,''],[2,'m'],[4,'m'],[5,''],[7,''],[9,'m']];
const PROG_DEG=[['1–5–6–4',[0,4,5,3]],['1–4–5',[0,3,4,4]],['1–6–4–5',[0,5,3,4]],['6–4–1–5',[5,3,0,4]],['2–5–1',[1,4,0,0]]];
function mountKeys(box){
  const st={key:'C'};
  box.innerHTML=`<div class="kx"><div><h4>調性與和弦級數</h4>
    <div class="ctrl"><label>調 <select data-y="key">${['C','G','D','A','E','F','Bb','Eb'].map(k=>`<option>${k}</option>`).join('')}</select></label></div>
    <div class="deg" data-y="deg"></div><div data-y="progs"></div></div>
   <div><h4>移調夾換算</h4><p class="hint" style="margin-top:0">輸入原曲的和弦（空白或逗號隔開），或從「我的歌」選一首。會列出每個夾法要按的和弦，並推薦最好按的。</p>
    <div class="ctrl"><select data-y="my" aria-label="從我的歌選"><option value="">從我的歌選…</option></select></div>
    <input data-y="in" class="kin" value="F Bb C Dm" aria-label="原曲和弦">
    <div data-y="out"></div></div></div>`;
  const q=k=>box.querySelector(`[data-y="${k}"]`);
  const keyChords=k=>DEG.map(([o,qq])=>NN[(PCI[k]+o)%12]+qq);
  const paintKey=()=>{const cs=keyChords(st.key);
    q('deg').innerHTML=cs.map((c,i)=>`<button type="button" data-y-play="${esc(c)}"><small>${i+1} 級</small><b>${esc(c)}</b></button>`).join('');
    q('progs').innerHTML=`<p class="hint" style="margin:10px 0 6px">常見進行（點一下播放）：</p><div class="ctrl">${PROG_DEG.map(([n,d])=>`<button type="button" data-y-prog="${d.join(',')}">${n}：${d.map(i=>cs[i]).filter((c,j,a)=>j===0||c!==a[j-1]).join(' → ')}</button>`).join('')}</div>`};
  const paintCapo=()=>{const cs=q('in').value.split(/[\s,，、|]+/).filter(x=>/^[A-G]/.test(x));if(!cs.length){q('out').innerHTML='';return}
    const rows=[];for(let k=0;k<=7;k++){const sh=cs.map(c=>transposeChord(c,-k)),hard=sh.filter(c=>!EASY.has(c)).length;rows.push({k,sh,hard})}
    const best=Math.min(...rows.map(r=>r.hard));
    q('out').innerHTML=`<table class="capo"><thead><tr><th>移調夾</th><th>要按的和弦</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr class="${r.hard===best?'best':''}"><td>${r.k?'第 '+r.k+' 格':'不夾'}</td><td>${r.sh.map(c=>`<span class="${EASY.has(c)?'':'hard'}">${esc(c)}</span>`).join(' ')}</td><td>${r.hard===best?'推薦':r.hard?r.hard+' 個難按':''}</td></tr>`).join('')}</tbody></table><p class="hint">紅字是封閉和弦或比較難按的和弦。</p>`};
  q('key').addEventListener('change',e=>{st.key=e.target.value;paintKey()});
  q('in').addEventListener('input',paintCapo);
  q('my').innerHTML='<option value="">從我的歌選…</option>'+MYS.map(s=>`<option value="${esc(s.id)}">${esc(s.t)}</option>`).join('');
  q('my').addEventListener('change',e=>{const s=MYS.find(x=>x.id===e.target.value);if(s){q('in').value=[...new Set(s.bars.flat())].join(' ');paintCapo()}});
  box.addEventListener('click',e=>{let b;
    if(b=e.target.closest('[data-y-play]')){const r=resolveChord(b.dataset.yPlay);if(r)strum(CH[r].f);else toast('這個和弦還沒有指法');return}
    if(b=e.target.closest('[data-y-prog]')){const cs=keyChords(st.key),c=ctx();b.dataset.yProg.split(',').map(i=>cs[+i]).forEach((ch,j)=>{const r=resolveChord(ch);if(r)strum(CH[r].f,c.currentTime+.05+j*1.1,.22)})}});
  paintKey();paintCapo();
}
