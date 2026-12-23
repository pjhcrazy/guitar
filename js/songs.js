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
  const tier=tgtTier(s);
  const st={speed:tier?tier.sp:1,acc:tier?tier.acc:'full',loop:null,pickA:null,prog:false,use3d:false,bpmNow:s.bpm};
  const grid=isTab?s.notes.map((_,i)=>`<div data-bar="${i}">${i+1}</div>`).join(''):s.bars.map((b,i)=>`<div data-bar="${i}">${b.map(c=>`<span>${esc(c.replace(' 簡易',''))}</span>`).join('')}</div>`).join('');
  box.innerHTML=`${o.compact?`<h3>${esc(s.t)}</h3>`:`<h3>${esc(s.t)}</h3><div class="src">${esc(s.en)}　·　${esc(s.src)}</div>`}
   ${mine&&!o.compact?`<div class="ctrl" style="margin-bottom:10px"><button type="button" data-myedit="${esc(s.id)}">編輯</button><button type="button" data-mydel="${esc(s.id)}">刪除</button></div>`:''}
   <div class="chips"><span>${s.lesson?`學完第 ${s.lesson} 課`:'自己加的歌'}</span><span>${isTab?'單音旋律（六線譜）':'和弦伴奏'}</span><span>${s.beats===6?'6/8':s.beats+'/4'} 拍</span><span data-sp="bpmchip">建議 ${s.bpm} BPM</span></div>
   ${isTab?'':`<div class="minich">${songChords(s).filter(resolveChord).map(c=>`<button type="button" data-c3="${esc(resolveChord(c))}" title="在 3D 吉他上看">${chordSVG(resolveChord(c))}<b>${esc(c)}</b></button>`).join('')}</div>${songChords(s).filter(c=>!resolveChord(c)).length?`<p class="hint" style="color:var(--bad)">還沒有指法的和弦：${esc(songChords(s).filter(c=>!resolveChord(c)).join('、'))}（伴奏會先略過這些小節）</p>`:''}`}
   ${o.compact?(tier?`<p class="hint" style="margin:0 0 8px">目標歌，目前這一關：${esc(tier.t)}</p>`:''):`<div class="tgtwrap">${tgtBlock(s)}</div><div class="tip">${s.tip}</div>`}
   <p class="hint" style="margin:0 0 6px">點兩個小節設定 A-B 循環，只練卡住的地方。</p>
   <div class="bgrid" data-sp="grid">${grid}</div>
   <div class="substage" id="${stage}" hidden style="margin-bottom:14px"></div>
   ${isTab?`<pre>${tabText(s)}</pre>`:s.lyr&&!o.compact?`<div class="lyr">${s.lyr.map(cpLine).join('')}</div>`:''}
   <div class="opts">
    <label><input type="checkbox" data-sp="prog"> 每循環一次加速 5 BPM</label>
    ${isTab?'':'<label><input type="checkbox" data-sp="3d"> 3D 吉他同步顯示和弦</label>'}
    <button type="button" data-sp="clear" hidden>清除循環</button></div>
   <div class="ctrl"><button class="pri" type="button" data-sp="play">播放${isTab?'示範':'伴奏'}</button>
    <select data-sp="speed" aria-label="起始速度">${[[.5,'50% 慢速'],[.6,'60%'],[.75,'75%'],[.8,'80%'],[1,'100% 原速']].map(v=>`<option value="${v[0]}" ${v[0]===st.speed?'selected':''}>${v[1]}</option>`).join('')}</select>
    ${isTab?'':`<select data-sp="acc" aria-label="網站幫你彈多少">${[['full','網站：全部伴奏'],['bass','網站：只彈低音'],['click','網站：只給拍子']].map(v=>`<option value="${v[0]}" ${v[0]===st.acc?'selected':''}>${v[1]}</option>`).join('')}</select>`}</div>
   ${isTab?'':'<p class="hint" style="margin:6px 0 0">越熟練，就讓網站彈越少：全部伴奏 → 只彈低音 → 只給拍子，最後整首由你自己彈。</p>'}
   ${o.compact?'':mine?'<p class="hint">自己加的歌只存在這個瀏覽器，請只用於個人練習。</p>':'<p class="hint">公有領域作品，中文曲名為通用譯名。</p>'}`;
  const q=k=>box.querySelector(`[data-sp="${k}"]`),cells=()=>box.querySelectorAll('[data-bar]');
  const paintLoop=()=>{cells().forEach(c=>{const i=+c.dataset.bar;c.classList.toggle('lp',!!st.loop&&i>=st.loop.a&&i<=st.loop.b);c.removeAttribute('data-ab');
      if(st.loop&&i===st.loop.a)c.dataset.ab='A';if(st.loop&&i===st.loop.b)c.dataset.ab=st.loop.a===st.loop.b?'A-B':'B';if(!st.loop&&st.pickA===i)c.dataset.ab='A'});q('clear').hidden=!st.loop};
  q('grid').addEventListener('click',e=>{const c=e.target.closest('[data-bar]');if(!c)return;const i=+c.dataset.bar;
    if(st.pickA===null||st.loop){st.loop=null;st.pickA=i}else{st.loop={a:Math.min(st.pickA,i),b:Math.max(st.pickA,i)};st.pickA=null;toast(`循環第 ${st.loop.a+1}～${st.loop.b+1} 小節`)}paintLoop()});
  q('clear').addEventListener('click',()=>{st.loop=null;st.pickA=null;paintLoop()});
  q('prog').addEventListener('change',e=>st.prog=e.target.checked);
  q('speed').addEventListener('change',e=>st.speed=+e.target.value);
  if(q('acc'))q('acc').addEventListener('change',e=>{st.acc=e.target.value;SP.acc=st.acc});
  if(q('3d'))q('3d').addEventListener('change',e=>{st.use3d=e.target.checked;const h=document.getElementById(stage);h.hidden=!st.use3d;if(st.use3d)use3D(stage,'close',resolveChord(s.bars.flat().find(resolveChord))||'G');else if(G3.ok&&G3.host()===stage)G3.stop()});
  q('play').addEventListener('click',()=>SP.on?stop():start());

  const barEvents=bi=>{const ev=[];if(isTab){let off=0;s.notes[bi].forEach(([str,f,d])=>{ev.push({off,note:mf(OPEN[6-str]+f)});off+=d})}
    else{const bar=s.bars[bi];for(let k=0;k<s.beats;k++)ev.push({off:k,k,ch:bar[Math.floor(k*bar.length/s.beats)]})}return ev};
  function fire(e,t){if(e.note){SP.srcs.push(pluck(e.note,t,1.6,.45));return}
    if(st.acc==='click'){click(t,e.k===0,.45);return}
    const rc=resolveChord(e.ch);if(!rc)return;const fr=CH[rc].f,low=fr.findIndex(x=>x>=0);
    /* 只彈低音：每小節的強拍彈和弦最低的那個音，其餘交給你 */
    if(st.acc==='bass'){if(e.k===0||(s.beats===4&&e.k===2)||(s.beats===6&&e.k===3))SP.srcs.push(pluck(mf(OPEN[low]+Math.max(0,fr[low])),t,1.8,.45));return}
    if(s.style==='arp'){const si=[low,3,4,5,4,3][e.k];SP.srcs.push(pluck(mf(OPEN[si]+Math.max(0,fr[si])),t,2.4,.4));return}
    if(s.style==='waltz'&&e.k===0){SP.srcs.push(pluck(mf(OPEN[low]+fr[low]),t,2,.4));return}
    const bt=60/st.bpmNow;if(s.style==='mute'){strumMuted(fr,t,.22);strumMuted(fr,t+bt/2,.18);return}
    if(s.style==='shuffle'){strum(fr,t,.2,SP.srcs);strum(fr,t+bt*2/3,.15,SP.srcs,true);return}
    strum(fr,t,e.k===0?.24:.16,SP.srcs)}
  let bar=0,barT=0,endAt=0,first=0,last=nb-1;
  function tick(){const c=ctx();if(!endAt&&barT<c.currentTime-.05){barT=c.currentTime+.05;SP.marks=[]}
    while(!endAt&&barT<c.currentTime+.3){const bt=60/st.bpmNow;
      barEvents(bar).forEach(e=>{const t=barT+e.off*bt;fire(e,t);if(e.ch&&(e.k===0||e.ch!==barEvents(bar)[e.k-1].ch)&&resolveChord(e.ch))SP.marks.push({t:t-bt,ch:resolveChord(e.ch)})});
      SP.marks.push({t:barT,bar,bpm:st.bpmNow});barT+=s.beats*bt;bar++;
      if(bar>last){if(st.loop||st.prog){bar=first;if(st.prog)st.bpmNow=Math.min(s.bpm,st.bpmNow+5)}else{endAt=barT}}}
    if(SP.srcs.length>80)SP.srcs.splice(0,SP.srcs.length-80);
    if(endAt&&c.currentTime>endAt+.3)stop(true)}
  function hl(){if(!SP.on)return;const c=ctx();
    while(SP.marks.length&&SP.marks[0].t<=c.currentTime){const m=SP.marks.shift();
      if(m.bar!==undefined){cells().forEach(x=>x.classList.toggle('on',+x.dataset.bar===m.bar));q('bpmchip').textContent=`現在 ${Math.round(m.bpm)} BPM`}
      if(m.ch&&st.use3d&&G3.ok&&G3.chord!==m.ch)G3.setChord(m.ch)}
    requestAnimationFrame(hl)}
  function start(){Audio1.stopAll('song');const c=ctx();first=st.loop?st.loop.a:0;last=st.loop?st.loop.b:nb-1;bar=first;endAt=0;st.bpmNow=s.bpm*st.speed;
    const bt=60/st.bpmNow,t0=c.currentTime+.1;for(let k=0;k<s.beats;k++)click(t0+k*bt,k===0);barT=t0+s.beats*bt;
    Object.assign(SP,{on:true,marks:[],acc:st.acc});SP.timer=setInterval(tick,25);tick();hl();q('play').textContent='停止';Wake.add('song')}
  function stop(natural){if(!SP.on)return;SP.on=false;if(natural===true&&!isTab)tgtAsk(box,s,st);clearInterval(SP.timer);SP.srcs.forEach(x=>{try{x.stop()}catch(e){}});SP.srcs=[];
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
/* 歌詞的音節數：中文一字一音節，英文一個字一音節 */
const sylls=t=>{const s=String(t).replace(/\[[^\]]*\]/g,'');return (s.match(/[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7a3]/g)||[]).length+(s.match(/[A-Za-z']+|\d+/g)||[]).length};
const colW=L=>{let w=0;for(const ch of L)w+=wide(ch)?2:1;return w};
/* 把「和弦＋長度（半小節或整小節）」排成小節；4/4 這類偶數拍可以切半小節 */
function packBars(items,beats){const half=beats%2===0,out=[];let pend=null;
  items.forEach(({c,u})=>{if(!half){for(let k=0;k<Math.max(1,u);k++)out.push([c]);return}let r=Math.max(1,u);if(pend){out.push([pend,c]);pend=null;r--}while(r>=2){out.push([c]);r-=2}if(r===1)pend=c});
  if(pend)out.push([pend]);return out}
/* 自動判斷：中文譜大多是「一個和弦一小節」。底下字特別多的和弦給兩小節；
   相鄰兩個和弦底下都只有一兩個字時，兩個擠在同一小節（快速換和弦）。 */
function autoUnits(ws,s,beats){const half=beats%2===0,n=ws.length,base=half?2:1,srt=[...ws].sort((a,b)=>a-b),med=srt[n>>1]||0;
  const u=ws.map(w=>w>=Math.max(7,med*2)&&n>1?base*2:base);
  /* 相鄰兩個和弦底下都只有一兩個字：兩個擠在同一小節 */
  if(half)for(let i=0;i<n-1;i++)if(ws[i]<=2&&ws[i+1]<=2&&u[i]===2&&u[i+1]===2){u[i]=u[i+1]=1;i++}
  if(n===1&&ws[0]>=9)u[0]=base*2;
  return {u,bl:u.reduce((a,b)=>a+b,0)/(half?2:1)}}
function parseSheet(text,beats,per){
  const lines=text.normalize('NFKC').replace(/\t/g,'  ').split(/\r?\n/),bars=[],lyr=[],info=[],ev=[];
  const isBarLine=t=>t.includes('|')&&t.split('|').map(x=>x.trim()).filter(Boolean).length>0&&t.split('|').map(x=>x.trim()).filter(Boolean).every(seg=>seg.split(/\s+/).every(x=>isChordTok(x)||isSkipTok(x)));
  const isChordLine=t=>{const tk=t.trim().split(/\s+/).filter(Boolean);return tk.some(isChordTok)&&tk.every(x=>isChordTok(x)||isSkipTok(x))};
  const half=beats%2===0;
  /* 一行和弦：cs＝和弦，ws＝每個和弦底下的字數（沒有歌詞時為 null） */
  const emitLine=(cs,ws,label)=>{cs.forEach(c=>ev.push(c));let units;
    if(per==='auto'){if(!ws){units=cs.map(()=>half?2:1)}else{const s=ws.reduce((a,b)=>a+b,0),r=autoUnits(ws,s,beats);units=r.u;info.push(`${label}：${r.bl} 小節`)}}
    else units=cs.map(()=>half?Math.max(1,Math.round(per*2)):Math.max(1,Math.round(per)));
    packBars(cs.map((c,i)=>({c,u:units[i]})),beats).forEach(b=>bars.push(b))};
  const short=t=>{const x=t.replace(/\[[^\]]*\]/g,'').trim();return '「'+(x.length>10?x.slice(0,10)+'…':x)+'」'};
  for(let n=0;n<lines.length;n++){let raw=lines[n],t=raw.trim();if(!t||isJianpu(t))continue;
    if(/^capo\b/i.test(t)){lyr.push(t);continue}
    const lb=t.match(LABEL_RE);if(lb&&!isChordTok(lb[1].replace(/[:\[\]【】]/g,''))){const rest=t.slice(lb[0].length);lyr.push(lb[1].replace(/[:：]$/,''));if(!rest.trim())continue;raw=rest;t=rest.trim()}
    if(isBarLine(t)){const rep=+((t.match(/[x×*]\s*(\d+)\s*\)?\s*$/i)||[])[1]||1),mine=[];t.split('|').map(x=>x.trim()).filter(Boolean).forEach(seg=>{const tk=seg.split(/\s+/);if(tk[0]==='%'){const pv=mine.length?mine[mine.length-1]:bars[bars.length-1];if(pv)mine.push([...pv])}else{const c=tk.filter(isChordTok);if(c.length)mine.push(c)}});
      for(let k=0;k<Math.min(rep,8);k++)mine.forEach(b=>{bars.push([...b]);b.forEach(c=>ev.push(c))});lyr.push('| '+mine.map(b=>b.join(' ')).join(' | ')+' |'+(rep>1?'　×'+rep:''));continue}
    if(isChordLine(raw)){let pos=[];raw.replace(/\S+/g,(m,i)=>{if(isChordTok(m))pos.push([i,m]);return m});const nx=lines[n+1];
      if(nx!==undefined&&nx.trim()&&!isChordLine(nx)&&!isBarLine(nx.trim())&&!isJianpu(nx.trim())&&!LABEL_RE.test(nx.trim())&&!/\[[^\]]+\]/.test(nx)){
        let L=nx.replace(/\s+$/,'');const lw=colW(L),cw=pos.length?pos[pos.length-1][0]+pos[pos.length-1][1].length:0,gaps=pos.slice(1).map((p,k)=>p[0]-(pos[k][0]+pos[k][1].length));
        /* 空白被壓縮了（和弦全擠在前面）：把和弦平均分配到整句歌詞上 */
        if(pos.length>1&&Math.max(...gaps)<=2&&cw<lw*.6)pos=pos.map((p,k)=>[Math.round(k*lw/pos.length),p[1]]);
        /* 對齊到最近的詞句開頭（前面是空白的字） */
        const starts=[0];for(let i=1,w=0;i<L.length;i++){w+=wide(L[i-1])?2:1;if(/\s/.test(L[i-1])&&!/\s/.test(L[i]))starts.push(w)}
        pos=pos.map(([col,c])=>{const s=starts.reduce((a,b)=>Math.abs(b-col)<Math.abs(a-col)?b:a,starts[0]);return [Math.abs(s-col)<=2?s:col,c]});
        const idx=pos.map(([col])=>colIdx(L,col));
        const ws=idx.map((i,k)=>sylls(L.slice(Math.min(i,L.length),k<idx.length-1?idx[k+1]:L.length)));
        pos.slice().reverse().forEach(([col,c],r)=>{const i=idx[idx.length-1-r];if(i>=L.length)L=L.padEnd(i,' ');L=L.slice(0,i)+'['+c+']'+L.slice(i)});
        lyr.push(L.replace(/\s+$/,''));n++;emitLine(pos.map(p=>p[1]),ws.every(w=>w===0)?null:ws,short(L))}
      else{lyr.push(pos.map(p=>'['+p[1]+']').join(' '));emitLine(pos.map(p=>p[1]),null)}
      continue}
    const parts=t.split(/\[([^\]]+)\]/),cs=[],ws=[];
    for(let i=1;i<parts.length;i+=2){if(isChordTok(parts[i].trim())){cs.push(parts[i].trim());ws.push(sylls(parts[i+1]||''))}else if(ws.length)ws[ws.length-1]+=sylls(parts[i+1]||'')}
    if(cs.length){lyr.push(t);emitLine(cs,ws.every(w=>w===0)?null:ws,short(t));continue}
    lyr.push(t)}
  const uq=[...new Set(bars.flat())],unknown=uq.filter(c=>!resolveChord(c)),approx=uq.filter(c=>resolveChord(c)&&resolveChord(c)!==c&&ALIAS[c]!==resolveChord(c)).map(c=>c+' → '+resolveChord(c));
  return {bars,lyr,unknown,approx,info,ev}}
/* 從網頁複製時，剪貼簿的 HTML 版通常保留了對齊用的空白；把它轉成純文字 */
function htmlToText(html){const doc=new DOMParser().parseFromString(html,'text/html'),out=[];
  const walk=n=>{if(n.nodeType===3){out.push(n.nodeValue.replace(/\u00a0/g,' ').replace(/\r?\n/g,n.parentElement&&n.parentElement.closest('pre')?'\n':' '));return}
    if(n.nodeType!==1)return;const tg=n.tagName;if(/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|HEAD)$/.test(tg))return;if(tg==='BR'){out.push('\n');return}
    const blk=/^(P|DIV|LI|TR|PRE|H[1-6]|SECTION|ARTICLE|TABLE|UL|OL|BLOCKQUOTE)$/.test(tg);if(blk)out.push('\n');n.childNodes.forEach(walk);if(blk)out.push('\n')};
  walk(doc.body);return out.join('').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').replace(/^\n+|\n+$/g,'')}
function songEditor(id){
  if(songCtl)songCtl.stop();const ed=MYS.find(x=>x.id===id);let tapped=ed&&ed.tapped?ed.tapped:null;
  const perV=ed?String(ed.per??1):'auto';
  $('#songPanel').innerHTML=`<h3>${ed?'編輯':'加入'}自己的歌</h3>
   <p class="hint" style="margin-top:0">把網路上的吉他譜整段貼上，三種寫法都可以：和弦寫在歌詞上一行、<code>[C]</code> 夾在歌詞裡、或 <code>| C | G | Am | F |</code> 小節格式。歌只存在你的瀏覽器，請只用於自己練習。</p>
   <div class="edf"><label>歌名 <input id="edT" value="${esc(ed?ed.t:'')}" placeholder="例如：我的第一首歌"></label>
    <label>速度 <input id="edB" type="number" min="40" max="200" value="${ed?ed.bpm:80}"> BPM</label>
    <label>拍號 <select id="edBeats">${[[4,'4/4'],[3,'3/4']].map(v=>`<option value="${v[0]}" ${(ed?ed.beats:4)===v[0]?'selected':''}>${v[1]}</option>`).join('')}</select></label>
    <label>每個和弦 <select id="edPer">${[['auto','自動判斷'],['1','彈一小節'],['2','彈兩小節'],['0.5','彈半小節']].map(v=>`<option value="${v[0]}" ${perV===v[0]?'selected':''}>${v[1]}</option>`).join('')}</select></label></div>
   <p class="hint" style="margin:0 0 6px">「自動判斷」會看每個和弦底下有幾個字來決定長度；有 | 小節線的地方照你寫的來。想要完全準，可以在預覽後用「跟著原曲點和弦」校正。</p>
   <textarea id="edTx" rows="12" placeholder="例如：&#10;C        G&#10;我在這裡等你&#10;Am       F&#10;等你回來">${esc(ed?ed.raw:'')}</textarea>
   <div class="ctrl"><button type="button" id="edPrev">預覽</button><button class="pri" type="button" id="edSave">儲存</button><button type="button" id="edCancel">取消</button></div>
   <div id="edOut" style="margin-top:14px"></div><div id="edTap"></div>`;
  const tx=$('#edTx');
  tx.addEventListener('paste',e=>{const h=e.clipboardData&&e.clipboardData.getData('text/html'),p=e.clipboardData&&e.clipboardData.getData('text/plain');if(!h)return;
    const t=htmlToText(h),runs=x=>(x.match(/ {2,}/g)||[]).length;if(!t||runs(t)<=runs(p||''))return;
    e.preventDefault();const a=tx.selectionStart,b=tx.selectionEnd;tx.value=tx.value.slice(0,a)+t+tx.value.slice(b);tx.selectionStart=tx.selectionEnd=a+t.length;toast('已保留原網頁的對齊空白');prev()});
  tx.addEventListener('input',()=>{if(tapped&&tapped.raw!==tx.value)tapped=null});
  const readPer=()=>{const v=$('#edPer').value;return v==='auto'?'auto':+v};
  const read=()=>{const beats=+$('#edBeats').value,per=readPer(),r=Object.assign({beats,per},parseSheet(tx.value,beats,per));
    if(tapped&&tapped.raw===tx.value&&tapped.beats===beats){r.bars=tapped.bars;r.tap=true}return r};
  const prev=()=>{const r=read();
    $('#edOut').innerHTML=r.bars.length?`<p class="hint" style="margin:0 0 6px">整理出 ${r.bars.length} 小節、${r.lyr.length} 行歌詞。${r.tap?'<b style="color:var(--ok)">小節長度已用原曲校正。</b>':''}</p>${r.unknown.length?`<p class="hint" style="color:var(--bad)">還沒有指法的和弦：${esc(r.unknown.join('、'))}（伴奏會略過）</p>`:''}${r.approx.length?`<p class="hint">以下和弦用相近的和弦伴奏和顯示：${esc(r.approx.join('、'))}</p>`:''}
      ${!r.tap&&r.per==='auto'&&r.info.length?`<details class="hint" style="margin:0 0 8px"><summary>自動判斷的結果（每一句幾小節）</summary>${r.info.map(x=>`<div>${esc(x)}</div>`).join('')}</details>`:''}
      <div class="bgrid">${r.bars.map(b=>`<div>${b.map(c=>`<span>${esc(c)}</span>`).join('')}</div>`).join('')}</div>
      <div class="ctrl"><button type="button" id="edTapGo">${r.tap?'重新用原曲校正':'跟著原曲點和弦（校正小節）'}</button>${r.tap?'<button type="button" id="edTapClr">取消校正，改回自動</button>':''}</div>`:'<p class="hint" style="color:var(--bad)">沒有找到和弦。和弦要用英文寫，例如 C、Am、G7、F#m。</p>';
    const g=$('#edTapGo');if(g)g.addEventListener('click',()=>tapStart(r));const c=$('#edTapClr');if(c)c.addEventListener('click',()=>{tapped=null;prev()});return r};
  /* 跟著原曲點和弦：先點拍子測速度，再每換一次和弦點一下 */
  function tapStart(r){if(!r.ev.length)return;Audio1.stopAll();const T={beats:[],times:[],i:0,stage:1,bpm:0};const box=$('#edTap');
    const paint=()=>{if(T.stage===1){box.innerHTML=`<div class="tapbox"><h4>第 1 步：測速度</h4><p class="hint">用另一個裝置或分頁播放原曲，跟著拍子點下面的按鈕（也可以按空白鍵），至少 8 下。</p>
        <button type="button" class="pri tapbtn" id="tapB">點拍子${T.beats.length?`（${T.beats.length} 下）`:''}</button><p class="tapbpm">${T.bpm?`約 <b>${T.bpm}</b> BPM`:'—'}</p>
        <div class="ctrl"><button type="button" id="tapNext" ${T.beats.length>=8?'':'disabled'}>下一步</button><button type="button" id="tapX">取消</button></div></div>`}
      else{const cur=r.ev[T.i],nx=r.ev[T.i+1];box.innerHTML=`<div class="tapbox"><h4>第 2 步：每換一次和弦點一下（${T.i}/${r.ev.length}）</h4><p class="hint">從頭播放原曲，唱到第一個和弦的那一刻點第一下，之後每次換和弦都點一下。點錯了可以按「重來」。</p>
        <button type="button" class="pri tapbtn" id="tapB">${T.i<r.ev.length?`<small>${T.i?'換到':'開始'}</small>${esc(cur)}`:'完成'}</button><p class="tapbpm">${nx?`下一個：${esc(nx)}`:T.i<r.ev.length?'這是最後一個和弦':''}</p>
        <div class="ctrl"><button type="button" id="tapRe">重來</button><button type="button" id="tapDone" ${T.i>=2?'':'disabled'}>${T.i<r.ev.length?'先做到這裡':'套用'}</button><button type="button" id="tapX">取消</button></div></div>`}
      $('#tapB').focus();
      $('#tapB').addEventListener('click',hit);$('#tapX').addEventListener('click',()=>{box.innerHTML=''});
      if(T.stage===1)$('#tapNext').addEventListener('click',()=>{T.stage=2;paint()});
      else{$('#tapRe').addEventListener('click',()=>{T.i=0;T.times=[];paint()});$('#tapDone').addEventListener('click',apply)}};
    function hit(){const t=performance.now();
      if(T.stage===1){T.beats.push(t);if(T.beats.length>16)T.beats.shift();if(T.beats.length>=2){const d=[];for(let k=1;k<T.beats.length;k++)d.push(T.beats[k]-T.beats[k-1]);d.sort((a,b)=>a-b);T.bpm=Math.round(60000/d[d.length>>1])}paint();return}
      if(T.i<r.ev.length){T.times.push(t);T.i++;paint()}else apply()}
    function apply(){if(T.times.length<2||!T.bpm)return;const beats=r.beats,half=beats%2===0,bd=60000/T.bpm,unit=half?bd*2:bd*beats;
      const items=T.times.map((t,k)=>{const d=k<T.times.length-1?T.times[k+1]-t:(half?bd*4:bd*beats);return {c:r.ev[k],u:Math.max(1,Math.round(d/unit))}});
      r.ev.slice(T.times.length).forEach(c=>items.push({c,u:half?2:1}));
      tapped={raw:tx.value,beats,bars:packBars(items,beats)};$('#edB').value=T.bpm;box.innerHTML='';prev();toast('已用原曲校正小節長度')}
    paint()}
  $('#edPrev').addEventListener('click',prev);
  $('#edPer').addEventListener('change',()=>{tapped=null;prev()});$('#edBeats').addEventListener('change',()=>{tapped=null;prev()});
  $('#edCancel').addEventListener('click',renderSongs);
  $('#edSave').addEventListener('click',()=>{const r=prev();if(!r.bars.length)return;const t=$('#edT').value.trim()||'我的歌';
    const obj={id:ed?ed.id:'my-'+Date.now(),t,en:'自己加的歌',src:'自己加的歌（只存在這個瀏覽器）',lesson:null,type:'chord',bpm:Math.max(40,Math.min(200,+$('#edB').value||80)),beats:r.beats,per:r.per,style:r.beats===3?'waltz':'strum',
      tip:'自己加的歌。不熟的和弦可以點上面的和弦圖，到 3D 吉他上看手指位置；卡住的地方點兩個小節做 A-B 循環。',bars:r.bars,lyr:r.lyr,raw:tx.value,tapped:r.tap?tapped:null};
    if(ed)MYS[MYS.findIndex(x=>x.id===ed.id)]=obj;else MYS.push(obj);store.set('gq-mysongs',MYS);curSong=obj.id;renderSongs();toast('已儲存「'+t+'」')});
  if(ed)prev();
}
let myDelArm=null;
document.addEventListener('click',e=>{let b;
  if(b=e.target.closest('[data-myadd]')){songEditor();return}
  if(b=e.target.closest('[data-myedit]')){songEditor(b.dataset.myedit);return}
  if(b=e.target.closest('[data-mydel]')){const id=b.dataset.mydel;if(myDelArm!==id){myDelArm=id;b.textContent='再按一次刪除';setTimeout(()=>{if(myDelArm===id){myDelArm=null;b.textContent='刪除'}},3000);return}
    myDelArm=null;MYS=MYS.filter(x=>x.id!==id);store.set('gq-mysongs',MYS);curSong=SONGS[0].id;renderSongs();toast('已刪除')}});
