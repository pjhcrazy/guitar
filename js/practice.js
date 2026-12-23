/* 弦起：今日練習（一鍵帶完 15 分鐘，每段自動計時、自動切換） */
const Sess={on:false,paused:false,i:0,left:0,last:0,timer:null,t0:0,elapsed:0,segs:[],ctl:null};
function sessPlan(){const cur=curLesson(),L=LS[cur],T=target(),R=T?routeOf(T):null;
  const recSong=SONGS.filter(s=>s.lesson<=cur+1).sort((a,b)=>b.lesson-a.lesson)[0];
  return SEGS.map((g,k)=>Object.assign({},g,{min:PREF.durs[k]??g.min})).filter(g=>g.min>0).map(g=>{
    /* 有目標歌時：先補這首歌還不會的和弦 */
    if(g.k==='lesson'){if(R&&R.miss.length){g.tch=R.miss[0];g.t='目標歌的和弦';g.d=`${T.s.t} 需要的 ${R.miss[0].replace(' 簡易','')}`}else g.d=`第 ${cur+1} 課：${L.t}`}
    /* 換和弦：從單字卡挑今天最該複習的 1～3 組，按弱的程度分配時間 */
    if(g.k==='change'){const P=coachPlan(g.min);if(P.length){g.pairs=P;g.d=P.map(p=>`${pkName(p.k)} ${p.min} 分`).join('、')}else g.d=(L.seq||['Em','Am']).join(' → ')}
    if(g.k==='song'){if(T){g.song=T.s.id;g.d=`目標歌：${T.s.t}`+(T.stage<3?`（${TIERS[T.stage].t}）`:'')}else{g.song=recSong&&recSong.id;g.d=recSong?`練習曲：${recSong.t}`:'空弦刷法練習'}}
    return g})}
function renderSessIdle(){
  Sess.segs=sessPlan();const tot=Sess.segs.reduce((a,g)=>a+g.min,0);
  $('#segBar').innerHTML=Sess.segs.map(g=>`<div><b>${esc(g.t)}</b><small>${g.min} 分</small><i></i></div>`).join('');
  $('#sessSide').innerHTML=`<div class="seg-k">今天的練習 · 共 ${tot} 分鐘</div><div class="seg-t">準備好就開始</div>
    <p class="hint">每一段時間到會響一聲${PREF.auto?'，自動進到下一段':''}。練完會自動記到練習紀錄。</p>
    <div class="ctrl"><button class="pri" type="button" id="sessGo" style="min-height:56px;font-size:18px;padding:0 26px">開始今日練習</button></div>
    <p class="hint">練習中可以用 <span class="kbd">空白鍵</span> 暫停、<span class="kbd">→</span> 下一段。藍牙翻頁踏板也可以用。</p>
    <label class="rmt"><input type="checkbox" id="remoteOn" ${PREF.remote?'checked':''}> <span><b>用吉他操作</b>（麥克風）<br><small>只彈第 6 弦空弦讓它響著 → 下一段；只彈第 1 弦空弦 → 暫停／繼續。調音那段調好 6 條弦會自動往下。</small></span></label>`;
  $('#sessBody').innerHTML=`<div class="card"><h3>今天的內容</h3><div class="plan">${Sess.segs.map(g=>`<div><b>${g.min} 分</b><span><strong>${esc(g.t)}</strong>　<span class="hint">${esc(g.d)}</span></span></div>`).join('')}</div>
    <p class="hint" style="margin:0">每段時間可以在「設定」調整。</p></div>`;
  $('#sessGo').addEventListener('click',sessStart);
  $('#remoteOn').addEventListener('change',e=>{PREF.remote=e.target.checked;savePref()});
}
function sessStart(){Audio1.stopAll();Object.assign(Sess,{on:true,paused:false,i:0,elapsed:0});Sess.segs=sessPlan();Wake.add('sess');sessEnter(0);
  if(PREF.remote)Remote.start().then(ok=>{if(!ok){PREF.remote=false;savePref()}});
  Sess.last=performance.now();Sess.timer=setInterval(sessTick,250)}
function sessTick(){const now=performance.now(),dt=(now-Sess.last)/1000;Sess.last=now;if(Sess.paused||!Sess.on)return;
  Sess.left-=dt;Sess.elapsed+=dt;const g0=Sess.segs[Sess.i];if(Sess.ctl&&Sess.ctl.tick&&g0)Sess.ctl.tick(g0.min*60-Sess.left);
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
  if(g.k==='tune'){B.innerHTML=`<div class="card"><h3>調音</h3>${tunerHTML()}</div>`;
    /* 6 條弦都調準就自動進下一段 */
    TUNED.clear();tunedHold.fill(0);renderTuned();let went=false;if(PREF.remote)Tuner.start();
    Sess.ctl={tick:()=>{if(!went&&TUNED.size===6){went=true;chime();toast('6 條弦都調準了，進下一段');setTimeout(()=>{if(Sess.on&&Sess.segs[Sess.i]===g)sessNext()},1200)}}}}
  else if(g.k==='crawl'){const tab=['e','B','G','D','A','E'].map((n,i)=>n+'|'+(i===5?'-1-2-3-4-':'---------')+'|'+(i===4?'-1-2-3-4-':'---------')+'|...').join('\n');
    B.innerHTML=`<div class="card crawl"><h3>爬格子 1-2-3-4</h3><p class="hint" style="margin-top:0">從第 6 弦開始，食指到小指依序按第 1～4 格，一拍一個音；再換第 5 弦，一路到第 1 弦，然後倒回來。</p><pre>${tab}</pre>
      <div class="dots" id="crDots">${dotsHTML(4,-1)}</div><div class="ctrl">速度 <button type="button" id="crM">−5</button><b id="crB">${PREF.crawlBpm}</b>BPM<button type="button" id="crP">+5</button></div>
      <p class="hint">速度會記住；能一個音都不糊地爬完，下次再加 5。</p></div>`;
    const go=()=>Metro.start('crawl',{bpm:PREF.crawlBpm,beats:4,onVisual:s=>{const d=$('#crDots');if(d)d.innerHTML=dotsHTML(4,s%4)}});
    const setB=v=>{PREF.crawlBpm=Math.max(40,Math.min(160,v));savePref();$('#crB').textContent=PREF.crawlBpm;Metro.setBpm(PREF.crawlBpm)};
    $('#crM').addEventListener('click',()=>setB(PREF.crawlBpm-5));$('#crP').addEventListener('click',()=>setB(PREF.crawlBpm+5));go();
    Sess.ctl={stop:()=>{if(Metro.owner==='crawl')Metro.stop()},toggle:()=>Metro.on?Metro.stop():go()}}
  else if(g.k==='lesson'&&g.tch){const c=g.tch,li=lessonOf(c);
    B.innerHTML=`<div class="card"><h3>目標歌需要的和弦：${esc(c.replace(' 簡易',''))}</h3><ol><li>照下面 3D 吉他的手指位置按好</li><li>一條一條撥，每條都要響、不能有雜音</li><li>按「逐弦檢查」讓網站聽聽看，6 條都對就算學會，目標歌路線會自動打勾</li></ol>${li>=0?`<p class="hint">完整教學在第 ${li+1} 課。</p>`:''}
      <div class="ctrl"><button class="pri" type="button" id="sessCkGo">逐弦檢查</button></div><div id="sessCk"></div></div><div class="substage" id="sessStage"></div>`;
    use3D('sessStage','close',c);$('#sessCkGo').addEventListener('click',()=>{if(G3.chord!==c&&G3.ok)G3.setChord(c);ckStart($('#sessCk'))})}
  else if(g.k==='lesson'){B.innerHTML=`<div class="card"><h3>第 ${cur+1} 課　${esc(L.t)}</h3><p style="margin-top:0">${esc(L.why)}</p><ol>${L.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><div class="pass" style="margin-top:12px"><b>過關標準：</b>${esc(L.pass)}</div></div>`+((L.chord||L.g3)?`<div class="substage" id="sessStage"></div>`:'');
    if(L.g3)use3D('sessStage',L.g3.view||'close',L.g3.chord??null,{left:L.g3.left??true,right:!!L.g3.right,labels:!!L.g3.labels});else if(L.chord)use3D('sessStage','close',L.chord)}
  else if(g.k==='change'&&g.pairs){const P=g.pairs;let pi=0;
    B.innerHTML='<div class="card"><h3>跟拍換和弦</h3><div class="cpl" id="sessPairs"></div><div id="sessCA"></div></div>';
    const paintP=()=>{$('#sessPairs').innerHTML=P.map((p,i)=>`<span class="${i<pi?'done':i===pi?'on':''}"><b>${esc(pkName(p.k))}</b> ${p.min} 分 ${lvDots(p.box)}${p.tgt?' <small>目標歌</small>':''}</span>`).join('')+'<p class="hint">今天最該複習的組合，越弱的分到越多時間，時間到會自動換下一組。練完記得按「很順／普通／卡卡」，或開麥克風讓網站自動判斷。</p>'};paintP();
    const ca=mountChangeAlong($('#sessCA'),{seq:[P[0].a,P[0].b]}),ends=P.map((p,i)=>P.slice(0,i+1).reduce((a,x)=>a+x.min*60,0));
    Sess.ctl={stop:ca.stop,toggle:ca.toggle,tick:el=>{if(pi<P.length-1&&el>=ends[pi]){pi++;ca.setSeq([P[pi].a,P[pi].b]);paintP();toast('換下一組：'+pkName(P[pi].k))}}};
    if(PREF.remote)setTimeout(()=>{if(Sess.on&&Sess.segs[Sess.i]===g&&!ca.isOn())ca.toggle()},600)}
  else if(g.k==='change'){B.innerHTML='<div class="card"><h3>跟拍換和弦</h3><div id="sessCA"></div></div>';Sess.ctl=mountChangeAlong($('#sessCA'),{seq:L.seq||['Em','Am']})}
  else if(g.k==='song'){if(g.song){B.innerHTML='<div class="card spn" id="sessSong"></div>';Sess.ctl=mountSong($('#sessSong'),g.song,{compact:true})}
    else{B.innerHTML='<div class="card"><h3>刷法練習（空弦也可以）</h3><div id="sessStrum"></div></div>';Sess.ctl=mountStrum($('#sessStrum'),{chord:'Em'})}}
  sessPaint();Remote.paint();window.scrollTo(0,0)}
function sessNext(){if(Sess.i>=Sess.segs.length-1){sessFinish(true);return}sessEnter(Sess.i+1)}
function sessGo(d){const k=Sess.i+d;if(k>=0&&k<Sess.segs.length)sessEnter(k)}
function sessPause(){if(!Sess.on)return;if(Sess.left<=0){sessNext();return}Sess.paused=!Sess.paused;$('#sessPause').textContent=Sess.paused?'繼續':'暫停';if(Sess.paused)Audio1.stopAll();else if(Sess.segs[Sess.i].k==='crawl'&&Sess.ctl)Sess.ctl.toggle()}
function sessFinish(full){if(!Sess.on)return;clearInterval(Sess.timer);if(Sess.ctl&&Sess.ctl.stop)Sess.ctl.stop();Audio1.stopAll();if(G3.ok&&G3.host()==='sessStage')G3.stop();
  Sess.on=false;Wake.remove('sess');Remote.stop();const m=Sess.elapsed/60;addMin(m);
  $$('#segBar>div').forEach(d=>d.classList.add('done'));
  $('#sessSide').innerHTML=`<div class="seg-k">${full?'今天完成了':'提早結束也沒關係'}</div><div class="seg-t">練了 ${m.toFixed(1)} 分鐘</div><p class="hint">已經記到練習紀錄。明天繼續！</p><div class="ctrl"><button class="pri" type="button" id="sessAgain">再練一次</button><a href="#progress"><button type="button" tabindex="-1">看練習紀錄</button></a></div>`;
  $('#sessBody').innerHTML='';$('#sessAgain').addEventListener('click',renderSessIdle)}
