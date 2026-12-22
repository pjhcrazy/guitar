/* 弦起：練習曲播放器（伴奏／示範、A-B 循環、漸進加速、3D 同步） */
let MYS=store.get('gq-mysongs',[]);
const allSongs=()=>SONGS.concat(MYS);
const songChords=s=>[...new Set(s.bars.flat())];
function tabText(s){const names=['e','B','G','D','A','E'],out=[];
  for(let r=0;r<s.notes.length;r+=4){const Ls=names.map(x=>x+'|');
    s.notes.slice(r,r+4).forEach(bar=>{bar.forEach(([st,f,d])=>{const w=Math.max(String(f).length+1,Math.round(d*3));for(let i=0;i<6;i++)Ls[i]+=(i===st-1?String(f):'-'.repeat(String(f).length)).padEnd(w,'-')});for(let i=0;i<6;i++)Ls[i]+='-|'});
    out.push(Ls.join('\n'))}return out.join('\n\n')}
const cpLine=l=>{const parts=l.split(/\[([^\]]+)\]/);let h=parts[0]?`<span class="cp"><b></b>${esc(parts[0])}</span>`:'';
  for(let i=1;i<parts.length;i+=2){const tx=parts[i+1]||'';h+=isChordTok(parts[i].trim())?(tx.trim()?`<span class="cp"><b>${esc(parts[i])}</b>${esc(tx)}</span>`:`<b class="cpo">${esc(parts[i])}</b>`):`<span class="cp"><b></b>${esc('['+parts[i]+']'+tx)}</span>`}return `<p>${h}</p>`};

let curSong='twinkle',songCtl=null;
const SP={on:false,timer:null,srcs:[],marks:[]};
function stopSongAll(){if(songCtl)songCtl.stop()}
Audio1.reg('song',stopSongAll);

function mountSong(box,id,o={}){
  if(songCtl)songCtl.stop();
  const s=allSongs().find(x=>x.id===id)||SONGS[0],mine=String(s.id).startsWith('my-'),isTab=s.type==='tab',nb=isTab?s.notes.length:s.bars.length,stage='sg-stage-'+Math.random().toString(36).slice(2,6);
  const st={speed:1,loop:null,pickA:null,prog:false,use3d:false,bpmNow:s.bpm};
  const grid=isTab?s.notes.map((_,i)=>`<div data-bar="${i}">${i+1}</div>`).join(''):s.bars.map((b,i)=>`<div data-bar="${i}">${b.map(c=>`<span>${esc(c.replace(' 簡易',''))}</span>`).join('')}</div>`).join('');
  box.innerHTML=`${o.compact?`<h3>${esc(s.t)}</h3>`:`<h3>${esc(s.t)}</h3><div class="src">${esc(s.en)}　·　${esc(s.src)}</div>`}
   ${mine&&!o.compact?`<div class="ctrl" style="margin-bottom:10px"><button type="button" data-myedit="${esc(s.id)}">編輯</button><button type="button" data-mydel="${esc(s.id)}">刪除</button></div>`:''}
   <div class="chips"><span>${s.lesson?`學完第 ${s.lesson} 課`:'自己加的歌'}</span><span>${isTab?'單音旋律（六線譜）':'和弦伴奏'}</span><span>${s.beats===6?'6/8':s.beats+'/4'} 拍</span><span data-sp="bpmchip">建議 ${s.bpm} BPM</span></div>
   ${isTab?'':`<div class="minich">${songChords(s).filter(resolveChord).map(c=>`<button type="button" data-c3="${esc(resolveChord(c))}" title="在 3D 吉他上看">${chordSVG(resolveChord(c))}<b>${esc(c)}</b></button>`).join('')}</div>${songChords(s).filter(c=>!resolveChord(c)).length?`<p class="hint" style="color:var(--bad)">還沒有指法的和弦：${esc(songChords(s).filter(c=>!resolveChord(c)).join('、'))}（伴奏會先略過這些小節）</p>`:''}`}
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
   ${o.compact?'':mine?'<p class="hint">自己加的歌只存在這個瀏覽器，請只用於個人練習。</p>':'<p class="hint">公有領域作品，中文曲名為通用譯名。</p>'}`;
  const q=k=>box.querySelector(`[data-sp="${k}"]`),cells=()=>box.querySelectorAll('[data-bar]');
  const paintLoop=()=>{cells().forEach(c=>{const i=+c.dataset.bar;c.classList.toggle('lp',!!st.loop&&i>=st.loop.a&&i<=st.loop.b);c.removeAttribute('data-ab');
      if(st.loop&&i===st.loop.a)c.dataset.ab='A';if(st.loop&&i===st.loop.b)c.dataset.ab=st.loop.a===st.loop.b?'A-B':'B';if(!st.loop&&st.pickA===i)c.dataset.ab='A'});q('clear').hidden=!st.loop};
  q('grid').addEventListener('click',e=>{const c=e.target.closest('[data-bar]');if(!c)return;const i=+c.dataset.bar;
    if(st.pickA===null||st.loop){st.loop=null;st.pickA=i}else{st.loop={a:Math.min(st.pickA,i),b:Math.max(st.pickA,i)};st.pickA=null;toast(`循環第 ${st.loop.a+1}～${st.loop.b+1} 小節`)}paintLoop()});
  q('clear').addEventListener('click',()=>{st.loop=null;st.pickA=null;paintLoop()});
  q('prog').addEventListener('change',e=>st.prog=e.target.checked);
  q('speed').addEventListener('change',e=>st.speed=+e.target.value);
  if(q('3d'))q('3d').addEventListener('change',e=>{st.use3d=e.target.checked;const h=document.getElementById(stage);h.hidden=!st.use3d;if(st.use3d)use3D(stage,'close',resolveChord(s.bars.flat().find(resolveChord))||'G');else if(G3.ok&&G3.host()===stage)G3.stop()});
  q('play').addEventListener('click',()=>SP.on?stop():start());

  const barEvents=bi=>{const ev=[];if(isTab){let off=0;s.notes[bi].forEach(([str,f,d])=>{ev.push({off,note:mf(OPEN[6-str]+f)});off+=d})}
    else{const bar=s.bars[bi];for(let k=0;k<s.beats;k++)ev.push({off:k,k,ch:bar[Math.floor(k*bar.length/s.beats)]})}return ev};
  function fire(e,t){if(e.note){SP.srcs.push(pluck(e.note,t,1.6,.45));return}
    const rc=resolveChord(e.ch);if(!rc)return;const fr=CH[rc].f,low=fr.findIndex(x=>x>=0);
    if(s.style==='arp'){const si=[low,3,4,5,4,3][e.k];SP.srcs.push(pluck(mf(OPEN[si]+Math.max(0,fr[si])),t,2.4,.4));return}
    if(s.style==='waltz'&&e.k===0){SP.srcs.push(pluck(mf(OPEN[low]+fr[low]),t,2,.4));return}
    const bt=60/st.bpmNow;if(s.style==='mute'){strumMuted(fr,t,.22);strumMuted(fr,t+bt/2,.18);return}
    if(s.style==='shuffle'){strum(fr,t,.2,SP.srcs);strum(fr,t+bt*2/3,.15,SP.srcs,true);return}
    strum(fr,t,e.k===0?.24:.16,SP.srcs)}
  let bar=0,barT=0,endAt=0,first=0,last=nb-1;
  function tick(){const c=ctx();
    while(!endAt&&barT<c.currentTime+.3){const bt=60/st.bpmNow;
      barEvents(bar).forEach(e=>{const t=barT+e.off*bt;fire(e,t);if(e.ch&&(e.k===0||e.ch!==barEvents(bar)[e.k-1].ch)&&resolveChord(e.ch))SP.marks.push({t:t-bt,ch:resolveChord(e.ch)})});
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
  const btn=s=>`<button type="button" class="${s.id===curSong?'on':''}" data-song="${esc(s.id)}"><b>${esc(s.t)}</b><small>${s.lesson?`${esc(s.en)} · 學完第 ${s.lesson} 課`:`自己加的歌 · ${s.bars.length} 小節`}</small></button>`;
  const lvS=SONGS.filter(s=>s.lesson<=(LEVEL[PREF.level]||LEVEL.basic).maxSong);if(!lvS.concat(MYS).some(x=>x.id===curSong))curSong=lvS[0].id;
  $('#songList').innerHTML=`<h4 class="hint" style="margin:0">公有領域練習曲</h4>${lvS.map(btn).join('')}<h4 class="hint" style="margin:10px 0 0">我的歌</h4>${MYS.map(btn).join('')||'<p class="hint" style="margin:0">還沒有。把喜歡的歌的吉他譜貼進來，就能用伴奏、循環和 3D 練。</p>'}<button type="button" class="pri" data-myadd="1">＋ 加入自己的歌</button>`;
  if(!allSongs().some(x=>x.id===curSong))curSong=SONGS[0].id;
  mountSong($('#songPanel'),curSong);
}

/* ---------- 自己加歌：貼上吉他譜，自動整理成小節 ---------- */
const CHORD_RE=/^[A-G](#|b)?(maj7|maj9|maj|M7|M9|m7b5|m7-5|m7\+5|m7|m9|m6|m11|min|m|dim7|dim|°|aug|\+|sus2|sus4|sus|add9|add2|add11|7sus4|7sus2|7b9|7#9|7-9|7\+9|7b5|7-5|7#5|7\+5|-5|\+5|7|9|6|11|13|\((?:add)?[#b+\-]?\d+\))*(\/[A-G](#|b)?)?$/;
const isChordTok=t=>CHORD_RE.test(t);
/* 和弦行裡可以忽略的記號：反覆次數、休止、斜線、N.C. */
const isSkipTok=t=>/^(\(?[x×*]\d+\)?|\d+[x×]|N\.?C\.?|%|-|\/|\.|\|)$/i.test(t);
/* 段落標籤：前奏：、Intro:、【主歌】、[Chorus] */
const SEC='intro|verse|chorus|bridge|outro|interlude|pre-?chorus|solo|ending|前奏|主歌|副歌|間奏|尾奏|橋段|導歌|結尾|尾聲';
const LABEL_RE=new RegExp('^(【[^】]{1,10}】|\\[(?:'+SEC+')[^\\]]{0,6}\\]|[^\\s|:\\[\\]]{1,10}[:]|(?:'+SEC+')\\d*(?=\\s|\\||$))\\s*','i');
/* 簡譜（數字譜）行：只有數字、小節線和記號，網站用不到，直接略過 */
const isJianpu=t=>/\d/.test(t)&&/^[\d\s|.·\-_^#b()（）'’,~·]+$/.test(t);
/* 中日韓全形字在等寬排版裡佔兩格，換算和弦對到歌詞的第幾個字 */
const wide=ch=>/[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]/.test(ch);
function colIdx(L,col){let w=0,i=0;for(;i<L.length;i++){if(w>=col)return i;w+=wide(L[i])?2:1}return col-w+L.length}
function parseSheet(text,beats,per){
  const lines=text.normalize('NFKC').replace(/\t/g,'  ').split(/\r?\n/),bars=[],lyr=[],seq=[];
  const pushChords=cs=>cs.forEach(c=>seq.push(c));
  const flush=()=>{if(!seq.length)return;if(per>=1){seq.forEach(c=>{for(let k=0;k<per;k++)bars.push([c])})}else{for(let k=0;k<seq.length;k+=2)bars.push(seq.slice(k,k+2))}seq.length=0};
  const isBarLine=t=>t.includes('|')&&t.split('|').map(x=>x.trim()).filter(Boolean).length>0&&t.split('|').map(x=>x.trim()).filter(Boolean).every(seg=>seg.split(/\s+/).every(x=>isChordTok(x)||isSkipTok(x)));
  const isChordLine=t=>{const tk=t.trim().split(/\s+/).filter(Boolean);return tk.some(isChordTok)&&tk.every(x=>isChordTok(x)||isSkipTok(x))};
  for(let n=0;n<lines.length;n++){let raw=lines[n],t=raw.trim();if(!t||isJianpu(t))continue;
    if(/^capo\b/i.test(t)){lyr.push(t);continue}
    const lb=t.match(LABEL_RE);if(lb&&!isChordTok(lb[1].replace(/[:\[\]【】]/g,''))){const rest=t.slice(lb[0].length);lyr.push(lb[1].replace(/[:：]$/,''));if(!rest.trim())continue;raw=rest;t=rest.trim()}
    if(isBarLine(t)){flush();const rep=+((t.match(/[x×*]\s*(\d+)\s*\)?\s*$/i)||[])[1]||1),mine=[];t.split('|').map(x=>x.trim()).filter(Boolean).forEach(seg=>{const tk=seg.split(/\s+/);if(tk[0]==='%'){const pv=mine.length?mine[mine.length-1]:bars[bars.length-1];if(pv)mine.push([...pv])}else{const c=tk.filter(isChordTok);if(c.length)mine.push(c)}});
      for(let k=0;k<Math.min(rep,8);k++)mine.forEach(b=>bars.push([...b]));lyr.push('| '+mine.map(b=>b.join(' ')).join(' | ')+' |'+(rep>1?'　×'+rep:''));continue}
    if(isChordLine(raw)){const pos=[];raw.replace(/\S+/g,(m,i)=>{if(isChordTok(m))pos.push([i,m]);return m});const nx=lines[n+1];
      if(nx!==undefined&&nx.trim()&&!isChordLine(nx)&&!isBarLine(nx.trim())&&!isJianpu(nx.trim())&&!LABEL_RE.test(nx.trim())&&!/\[[^\]]+\]/.test(nx)){let L=nx;pos.slice().reverse().forEach(([col,c])=>{const i=colIdx(L,col);if(i>=L.length)L=L.padEnd(i,' ');L=L.slice(0,i)+'['+c+']'+L.slice(i)});lyr.push(L.replace(/\s+$/,''));n++}
      else lyr.push(pos.map(p=>'['+p[1]+']').join(' '));
      pushChords(pos.map(p=>p[1]));continue}
    const inl=[...t.matchAll(/\[([^\]]+)\]/g)].map(m=>m[1].trim()).filter(isChordTok);
    if(inl.length){lyr.push(t);pushChords(inl);continue}
    lyr.push(t)}
  flush();
  const uq=[...new Set(bars.flat())],unknown=uq.filter(c=>!resolveChord(c)),approx=uq.filter(c=>resolveChord(c)&&resolveChord(c)!==c&&ALIAS[c]!==resolveChord(c)).map(c=>c+' → '+resolveChord(c));
  return {bars,lyr,unknown,approx}}
function songEditor(id){
  if(songCtl)songCtl.stop();const ed=MYS.find(x=>x.id===id);
  $('#songPanel').innerHTML=`<h3>${ed?'編輯':'加入'}自己的歌</h3>
   <p class="hint" style="margin-top:0">把網路上的吉他譜整段貼上，三種寫法都可以：和弦寫在歌詞上一行、<code>[C]</code> 夾在歌詞裡、或 <code>| C | G | Am | F |</code> 小節格式。歌只存在你的瀏覽器，請只用於自己練習。</p>
   <div class="edf"><label>歌名 <input id="edT" value="${esc(ed?ed.t:'')}" placeholder="例如：我的第一首歌"></label>
    <label>速度 <input id="edB" type="number" min="40" max="200" value="${ed?ed.bpm:80}"> BPM</label>
    <label>拍號 <select id="edBeats">${[[4,'4/4'],[3,'3/4']].map(v=>`<option value="${v[0]}" ${(ed?ed.beats:4)===v[0]?'selected':''}>${v[1]}</option>`).join('')}</select></label>
    <label>每個和弦 <select id="edPer">${[[1,'彈一小節'],[2,'彈兩小節'],[.5,'彈半小節']].map(v=>`<option value="${v[0]}" ${(ed?ed.per:1)===v[0]?'selected':''}>${v[1]}</option>`).join('')}</select></label></div>
   <p class="hint" style="margin:0 0 6px">用小節格式（有 | 的那種）時，會照你寫的小節來，不看「每個和弦」的設定。</p>
   <textarea id="edTx" rows="12" placeholder="例如：&#10;C        G&#10;我在這裡等你&#10;Am       F&#10;等你回來">${esc(ed?ed.raw:'')}</textarea>
   <div class="ctrl"><button type="button" id="edPrev">預覽</button><button class="pri" type="button" id="edSave">儲存</button><button type="button" id="edCancel">取消</button></div>
   <div id="edOut" style="margin-top:14px"></div>`;
  const read=()=>{const beats=+$('#edBeats').value,per=+$('#edPer').value;return Object.assign({beats,per},parseSheet($('#edTx').value,beats,per))};
  const prev=()=>{const r=read();$('#edOut').innerHTML=r.bars.length?`<p class="hint" style="margin:0 0 6px">整理出 ${r.bars.length} 小節、${r.lyr.length} 行歌詞。</p>${r.unknown.length?`<p class="hint" style="color:var(--bad)">還沒有指法的和弦：${esc(r.unknown.join('、'))}（伴奏會略過）</p>`:''}${r.approx.length?`<p class="hint">以下和弦用相近的和弦伴奏和顯示：${esc(r.approx.join('、'))}</p>`:''}<div class="bgrid">${r.bars.map(b=>`<div>${b.map(c=>`<span>${esc(c)}</span>`).join('')}</div>`).join('')}</div>`:'<p class="hint" style="color:var(--bad)">沒有找到和弦。和弦要用英文寫，例如 C、Am、G7、F#m。</p>';return r};
  $('#edPrev').addEventListener('click',prev);
  $('#edCancel').addEventListener('click',renderSongs);
  $('#edSave').addEventListener('click',()=>{const r=prev();if(!r.bars.length)return;const t=$('#edT').value.trim()||'我的歌';
    const obj={id:ed?ed.id:'my-'+Date.now(),t,en:'自己加的歌',src:'自己加的歌（只存在這個瀏覽器）',lesson:null,type:'chord',bpm:Math.max(40,Math.min(200,+$('#edB').value||80)),beats:r.beats,per:r.per,style:r.beats===3?'waltz':'strum',
      tip:'自己加的歌。不熟的和弦可以點上面的和弦圖，到 3D 吉他上看手指位置；卡住的地方點兩個小節做 A-B 循環。',bars:r.bars,lyr:r.lyr,raw:$('#edTx').value};
    if(ed)MYS[MYS.findIndex(x=>x.id===ed.id)]=obj;else MYS.push(obj);store.set('gq-mysongs',MYS);curSong=obj.id;renderSongs();toast('已儲存「'+t+'」')});
}
let myDelArm=null;
document.addEventListener('click',e=>{let b;
  if(b=e.target.closest('[data-myadd]')){songEditor();return}
  if(b=e.target.closest('[data-myedit]')){songEditor(b.dataset.myedit);return}
  if(b=e.target.closest('[data-mydel]')){const id=b.dataset.mydel;if(myDelArm!==id){myDelArm=id;b.textContent='再按一次刪除';setTimeout(()=>{if(myDelArm===id){myDelArm=null;b.textContent='刪除'}},3000);return}
    myDelArm=null;MYS=MYS.filter(x=>x.id!==id);store.set('gq-mysongs',MYS);curSong=SONGS[0].id;renderSongs();toast('已刪除')}});
