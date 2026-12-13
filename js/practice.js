/* 弦起：今日練習（一鍵帶完 15 分鐘，每段自動計時、自動切換） */
const Sess={on:false,paused:false,i:0,left:0,last:0,timer:null,t0:0,elapsed:0,segs:[],ctl:null};
function sessPlan(){const cur=curLesson(),L=LS[cur];
  const recSong=SONGS.filter(s=>s.lesson<=cur+1).sort((a,b)=>b.lesson-a.lesson)[0];
  return SEGS.map((g,k)=>Object.assign({},g,{min:PREF.durs[k]??g.min})).filter(g=>g.min>0).map(g=>{
    if(g.k==='lesson')g.d=`第 ${cur+1} 課：${L.t}`;
    if(g.k==='change')g.d=(L.seq||['Em','Am']).join(' → ');
    if(g.k==='song')g.d=recSong?`練習曲：${recSong.t}`:'空弦刷法練習';
    g.song=recSong&&recSong.id;return g})}
function renderSessIdle(){
  Sess.segs=sessPlan();const tot=Sess.segs.reduce((a,g)=>a+g.min,0);
  $('#segBar').innerHTML=Sess.segs.map(g=>`<div><b>${esc(g.t)}</b><small>${g.min} 分</small><i></i></div>`).join('');
  $('#sessSide').innerHTML=`<div class="seg-k">今天的練習 · 共 ${tot} 分鐘</div><div class="seg-t">準備好就開始</div>
    <p class="hint">每一段時間到會響一聲${PREF.auto?'，自動進到下一段':''}。練完會自動記到練習紀錄。</p>
    <div class="ctrl"><button class="pri" type="button" id="sessGo" style="min-height:56px;font-size:18px;padding:0 26px">開始今日練習</button></div>
    <p class="hint">練習中可以用 <span class="kbd">空白鍵</span> 暫停、<span class="kbd">→</span> 下一段。藍牙翻頁踏板也可以用。</p>`;
  $('#sessBody').innerHTML=`<div class="card"><h3>今天的內容</h3><div class="plan">${Sess.segs.map(g=>`<div><b>${g.min} 分</b><span><strong>${esc(g.t)}</strong>　<span class="hint">${esc(g.d)}</span></span></div>`).join('')}</div>
    <p class="hint" style="margin:0">每段時間可以在「設定」調整。</p></div>`;
  $('#sessGo').addEventListener('click',sessStart);
}
function sessStart(){Audio1.stopAll();Object.assign(Sess,{on:true,paused:false,i:0,elapsed:0});Sess.segs=sessPlan();Wake.add('sess');sessEnter(0);
  Sess.last=performance.now();Sess.timer=setInterval(sessTick,250)}
function sessTick(){const now=performance.now(),dt=(now-Sess.last)/1000;Sess.last=now;if(Sess.paused||!Sess.on)return;
  Sess.left-=dt;Sess.elapsed+=dt;
  if(Sess.left<=0){chime();if(PREF.auto)sessNext();else{Sess.left=0;Sess.paused=true;$('#sessTime').textContent='時間到';$('#sessPause').textContent='繼續下一段'}}
  sessPaint()}
function sessPaint(){const g=Sess.segs[Sess.i];if(!g)return;const L=Math.max(0,Math.ceil(Sess.left));
  if(!(Sess.paused&&Sess.left<=0))$('#sessTime').textContent=String(Math.floor(L/60)).padStart(2,'0')+':'+String(L%60).padStart(2,'0');
  $('#sessTime').classList.toggle('warn',L<=10);
  $$('#segBar>div').forEach((d,k)=>{d.classList.toggle('on',k===Sess.i);d.classList.toggle('done',k<Sess.i);const bar=d.querySelector('i');if(k===Sess.i)bar.style.width=(100-Sess.left/(g.min*60)*100)+'%';else if(k>Sess.i)bar.style.width='0'})}
function sessEnter(k){
  if(Sess.ctl&&Sess.ctl.stop)Sess.ctl.stop();Audio1.stopAll();Sess.ctl=null;if(G3.ok&&G3.host()==='sessStage')G3.stop();
  Sess.i=k;const g=Sess.segs[k];Sess.left=g.min*60;Sess.paused=false;
  $('#sessSide').innerHTML=`<div class="seg-k">第 ${k+1} / ${Sess.segs.length} 段</div><div class="seg-t">${esc(g.t)}</div><div class="hint">${esc(g.d)}</div>
   <div class="timer" id="sessTime">00:00</div>
   <div class="ctrl"><button type="button" id="sessPrev" ${k===0?'disabled':''}>上一段</button><button class="pri" type="button" id="sessPause">暫停</button><button type="button" id="sessNext">${k===Sess.segs.length-1?'完成':'下一段'}</button></div>
   <div class="ctrl" style="margin-top:10px"><button type="button" id="sessEnd">結束練習</button></div>`;
  $('#sessPrev').addEventListener('click',()=>sessGo(-1));$('#sessNext').addEventListener('click',sessNext);$('#sessPause').addEventListener('click',sessPause);$('#sessEnd').addEventListener('click',()=>sessFinish(false));
  const B=$('#sessBody'),cur=curLesson(),L=LS[cur];
  if(g.k==='tune'){B.innerHTML=`<div class="card"><h3>調音</h3>${tunerHTML()}</div>`}
  else if(g.k==='crawl'){const tab=['e','B','G','D','A','E'].map((n,i)=>n+'|'+(i===5?'-1-2-3-4-':'---------')+'|'+(i===4?'-1-2-3-4-':'---------')+'|...').join('\n');
    B.innerHTML=`<div class="card crawl"><h3>爬格子 1-2-3-4</h3><p class="hint" style="margin-top:0">從第 6 弦開始，食指到小指依序按第 1～4 格，一拍一個音；再換第 5 弦，一路到第 1 弦，然後倒回來。</p><pre>${tab}</pre>
      <div class="dots" id="crDots">${dotsHTML(4,-1)}</div><div class="ctrl">速度 <button type="button" id="crM">−5</button><b id="crB">${PREF.crawlBpm}</b>BPM<button type="button" id="crP">+5</button></div>
      <p class="hint">速度會記住；能一個音都不糊地爬完，下次再加 5。</p></div>`;
    const go=()=>Metro.start('crawl',{bpm:PREF.crawlBpm,beats:4,onVisual:s=>{const d=$('#crDots');if(d)d.innerHTML=dotsHTML(4,s%4)}});
    const setB=v=>{PREF.crawlBpm=Math.max(40,Math.min(160,v));savePref();$('#crB').textContent=PREF.crawlBpm;Metro.setBpm(PREF.crawlBpm)};
    $('#crM').addEventListener('click',()=>setB(PREF.crawlBpm-5));$('#crP').addEventListener('click',()=>setB(PREF.crawlBpm+5));go();
    Sess.ctl={stop:()=>{if(Metro.owner==='crawl')Metro.stop()},toggle:()=>Metro.on?Metro.stop():go()}}
  else if(g.k==='lesson'){B.innerHTML=`<div class="card"><h3>第 ${cur+1} 課　${esc(L.t)}</h3><p style="margin-top:0">${esc(L.why)}</p><ol>${L.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><div class="pass" style="margin-top:12px"><b>過關標準：</b>${esc(L.pass)}</div></div>`+((L.chord||L.g3)?`<div class="substage" id="sessStage"></div>`:'');
    if(L.g3)use3D('sessStage',L.g3.view||'close',L.g3.chord??null,{left:L.g3.left??true,right:!!L.g3.right,labels:!!L.g3.labels});else if(L.chord)use3D('sessStage','close',L.chord)}
  else if(g.k==='change'){B.innerHTML='<div class="card"><h3>跟拍換和弦</h3><div id="sessCA"></div></div>';Sess.ctl=mountChangeAlong($('#sessCA'),{seq:L.seq||['Em','Am']})}
  else if(g.k==='song'){if(g.song){B.innerHTML='<div class="card spn" id="sessSong"></div>';Sess.ctl=mountSong($('#sessSong'),g.song,{compact:true})}
    else{B.innerHTML='<div class="card"><h3>刷法練習（空弦也可以）</h3><div id="sessStrum"></div></div>';Sess.ctl=mountStrum($('#sessStrum'),{chord:'Em'})}}
  sessPaint();window.scrollTo(0,0)}
function sessNext(){if(Sess.i>=Sess.segs.length-1){sessFinish(true);return}sessEnter(Sess.i+1)}
function sessGo(d){const k=Sess.i+d;if(k>=0&&k<Sess.segs.length)sessEnter(k)}
function sessPause(){if(!Sess.on)return;if(Sess.left<=0){sessNext();return}Sess.paused=!Sess.paused;$('#sessPause').textContent=Sess.paused?'繼續':'暫停';if(Sess.paused)Audio1.stopAll();else if(Sess.segs[Sess.i].k==='crawl'&&Sess.ctl)Sess.ctl.toggle()}
function sessFinish(full){if(!Sess.on)return;clearInterval(Sess.timer);if(Sess.ctl&&Sess.ctl.stop)Sess.ctl.stop();Audio1.stopAll();if(G3.ok&&G3.host()==='sessStage')G3.stop();
  Sess.on=false;Wake.remove('sess');const m=Sess.elapsed/60;addMin(m);
  $$('#segBar>div').forEach(d=>d.classList.add('done'));
  $('#sessSide').innerHTML=`<div class="seg-k">${full?'今天完成了':'提早結束也沒關係'}</div><div class="seg-t">練了 ${m.toFixed(1)} 分鐘</div><p class="hint">已經記到練習紀錄。明天繼續！</p><div class="ctrl"><button class="pri" type="button" id="sessAgain">再練一次</button><a href="#progress"><button type="button" tabindex="-1">看練習紀錄</button></a></div>`;
  $('#sessBody').innerHTML='';$('#sessAgain').addEventListener('click',renderSessIdle)}
