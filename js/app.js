/* 弦起：頁面、課程、3D 面板、路由、快捷鍵、設定、PWA */
let toolsCA=null,toolsStrum=null,toolsPick=null;

/* ---------- 課程 ---------- */
const FIG={
fingers:()=>`<div class="fing">${[['T','拇指'],[1,'食指'],[2,'中指'],[3,'無名指'],[4,'小指']].map(x=>`<div><b style="background:${FC[x[0]]};color:${FT[x[0]]}">${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div><figcaption>左手手指編號和顏色。和弦圖與 3D 吉他上都用同一套顏色。</figcaption>`,
chart:()=>{const Lf=PREF.lefty,X=i=>150+(Lf?5-i:i)*30,Y=f=>70+f*44,c=CH.C;let s='<svg viewBox="0 0 520 330" role="img" aria-label="C 和弦圖的看法">';
  s+=`<line x1="150" y1="70" x2="300" y2="70" stroke="currentColor" stroke-width="7"/>`;
  for(let f=1;f<=4;f++)s+=`<line x1="150" y1="${Y(f)}" x2="300" y2="${Y(f)}" stroke="currentColor" stroke-opacity=".4"/><text x="132" y="${Y(f)-17}" font-size="14" text-anchor="end" fill="currentColor" opacity=".7">第 ${f} 格</text>`;
  for(let i=0;i<6;i++)s+=`<line x1="${X(i)}" y1="70" x2="${X(i)}" y2="${Y(4)}" stroke="currentColor" stroke-opacity=".7" stroke-width="${2.6-i*.3}"/><text x="${X(i)}" y="${Y(4)+24}" font-size="14" text-anchor="middle" fill="currentColor">${6-i}</text>`;
  c.f.forEach((f,i)=>{if(f<0)s+=`<text x="${X(i)}" y="56" font-size="20" text-anchor="middle" fill="#e5484d" font-weight="700">×</text>`;else if(f===0)s+=`<circle cx="${X(i)}" cy="50" r="8" fill="none" stroke="currentColor" stroke-width="2"/>`;else s+=`<circle cx="${X(i)}" cy="${Y(f)-22}" r="13" fill="${FC[c.g[i]]}"/><text x="${X(i)}" y="${Y(f)-16}" font-size="16" font-weight="900" text-anchor="middle" fill="${FT[c.g[i]]}">${c.g[i]}</text>`});
  s+=`<text x="225" y="${Y(4)+46}" font-size="14" text-anchor="middle" fill="currentColor" opacity=".7">${Lf?'← 細（第 1 弦）　弦的編號　粗（第 6 弦）→':'← 粗（第 6 弦）　弦的編號　細（第 1 弦）→'}</text>`;
  const note=(y,t)=>`<text x="326" y="${y}" font-size="14" fill="currentColor">${t}</text>`;
  s+=note(56,'× 不彈 ／ ○ 彈空弦')+note(76,'粗線＝上弦枕（琴頭方向）')+note(Y(1)-18,'食指按第 2 弦第 1 格')+note(Y(2)-18,'中指按第 4 弦第 2 格')+note(Y(3)-18,'無名指按第 5 弦第 3 格');
  return s+'</svg><figcaption>和弦圖＝把吉他立起來、面對你看。這是 C 和弦。</figcaption>'},
tab:()=>`<pre>e|---------0---|  ← 第 1 弦（最細）
B|-------1-----|
G|-----0-------|
D|---2---------|
A|-3-----------|
E|-------------|  ← 第 6 弦（最粗）</pre><figcaption>讀法：第 5 弦第 3 格 → 第 4 弦第 2 格 → 第 3 弦空弦 → 第 2 弦第 1 格 → 第 1 弦空弦，就是一個一個彈出來的 C 和弦。</figcaption><div class="row" style="margin-top:10px"><button type="button" data-tab="1">聽這段</button></div>`
};
let done=store.get('gq-done2',[]);
const LVL=()=>LEVEL[PREF.level]||LEVEL.basic,lvIds=()=>LS.map((l,i)=>LVL().stages.includes(l.s)?i:-1).filter(i=>i>=0);
const curLesson=()=>{const ids=lvIds(),i=ids.find(k=>!done.includes(k));return i===undefined?ids[ids.length-1]:i};
const openSet=new Set();
function markLessonStart(){const LST=store.get('gq-lstart',{}),c=curLesson();if(!LST[c]){LST[c]=today();store.set('gq-lstart',LST)}}
function road(){const cur=curLesson(),cs=LS[cur].s,ids0=lvIds(),allDone=ids0.every(i=>done.includes(i));return ST.map((st,si)=>{if(!LVL().stages.includes(si))return '';const ids=LS.map((l,i)=>l.s===si?i:-1).filter(i=>i>=0),n=ids.filter(i=>done.includes(i)).length;
  return `<a class="stg ${si===cs&&!allDone?'cur':''}" href="#learn" data-stage="${si}"><small>第 ${si} 階段 · ${st[1]}</small><b>${st[0]}</b><div class="bar"><i style="width:${n/ids.length*100}%"></i></div></a>`}).join('')}
const lessonBtn3d=(l,i)=>l.g3?`<button type="button" data-l3="${i}">${l.g3t}</button>`:l.chord?`<button type="button" data-l3="${i}">在 3D 吉他上看 ${esc(l.chord)}</button><button type="button" data-ckl="${esc(l.chord)}">逐弦檢查 ${esc(l.chord)}</button>`:'';
function renderGuide(){
  markLessonStart();const cur=curLesson();
  $('#roadHome').innerHTML=road();$('#roadLearn').innerHTML=road();
  $('#lessonList').innerHTML=(PREF.level==='adv'?'':'')+ST.map((st,si)=>{if(!LVL().stages.includes(si))return '';const ids=LS.map((l,i)=>l.s===si?i:-1).filter(i=>i>=0),n=ids.filter(i=>done.includes(i)).length;
    return `<div class="sblock" id="stage-${si}"><div class="shead"><h3>第 ${si} 階段　${st[0]}</h3><span>${st[1]} · 已完成 ${n} / ${ids.length}</span></div>`+ids.map(i=>{const l=LS[i],d=done.includes(i),isCur=i===cur&&!d;
      return `<details class="ls ${d?'done':''} ${isCur?'cur':''}" id="lesson-${i}" data-i="${i}" ${isCur||openSet.has(i)?'open':''}><summary><span class="num">${d?'✓':i+1}</span><span class="tt">${l.t}</span>${l.chord?`<span class="tag">${esc(l.chord)}</span>`:''}</summary>
      <div class="lb"><p class="why">${l.why}</p>${l.fig?`<figure class="fig">${FIG[l.fig]()}</figure>`:''}
      <div><h4>怎麼做</h4><ol>${l.steps.map(x=>`<li>${x}</li>`).join('')}</ol></div>
      ${l.err.length?`<div><h4>新手常犯的錯</h4><ul class="err">${l.err.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}
      <div class="pass"><b>過關標準：</b>${l.pass}</div>${autoHTML(i)}
      <div class="row">${lessonBtn3d(l,i)}${l.tool?`<button type="button" data-go="${TOOL[l.tool][0]}" data-scroll="${l.tool}" data-pat="${l.strum||l.pick||''}" data-ch="${esc(l.chord||'')}">${TOOL[l.tool][1]}</button>`:''}${l.song?`<button type="button" data-song="${l.song}">練習曲：${SONGS.find(x=>x.id===l.song).t}</button>`:''}<label><input type="checkbox" data-done="${i}" ${d?'checked':''}>我過關了</label></div></div></details>`}).join('')+'</div>'}).join('');
  const ids=lvIds(),dn=ids.filter(i=>done.includes(i)).length,pct=dn/ids.length*100,lt=LVL().t;$('#miniBar').style.width=pct+'%';$('#miniTxt').textContent=lt+' '+dn+' / '+ids.length+' 課';$('#stDone').textContent=dn+' / '+ids.length;
  $$('[data-lvl]').forEach(b=>b.classList.toggle('on',b.dataset.lvl===PREF.level));document.documentElement.dataset.lvl=PREF.level;
  const L0=LS[cur];$('#tdTag').textContent=dn===ids.length?(PREF.level==='basic'?'入門全部完成！到左邊切換成「進階」繼續':'進階全部完成！複習一下'):lt+'模式 · 第 '+(cur+1)+' 課 · '+ST[L0.s][0];$('#tdTitle').textContent=L0.t;$('#tdWhy').textContent=L0.why;
  $('#td3d').style.display=(L0.g3||L0.chord)?'':'none';$('#td3d').textContent=L0.g3?L0.g3t:'在 3D 吉他上看 '+L0.chord;
  $('#homeChip').textContent=L0.chord?'第 '+(cur+1)+' 課 · '+L0.chord+' 和弦':'3D 吉他';
}
function l3(i){const l=LS[i];open3D(l.g3||{chord:l.chord,view:'close'})}

/* ---------- 自動過關 ---------- */
function autoOk(i){const a=AUTO[i];if(!a)return false;
  if(a.k==='tune')return !!store.get('gq-tuned',null);
  if(a.k==='check')return a.chords.every(c=>CKP[c]);
  if(a.k==='rhythm')return RHY.some(r=>r.bpm>=a.bpm&&r.mean<=a.ms&&r.miss===0);
  if(a.k==='ca')return a.labels.some(l=>(CAH[l]||[]).some(x=>x.mic&&x.streak>=a.n&&x.every<=a.every&&x.bpm>=a.bpm));
  if(a.k==='bend')return !!SKP.bend;if(a.k==='scale')return !!SKP[a.id];if(a.k==='ear')return (EARS[a.lv]||0)>=a.n;return false}
/* 麥克風判斷可能被環境噪音或喇叭聲誤導，所以達成條件後先問，不直接打勾 */
function autoEval(){const asked=store.get('gq-autoask',[]);const got=Object.keys(AUTO).map(Number).filter(i=>!done.includes(i)&&!asked.includes(i)&&autoOk(i));
  if(!got.length)return;store.set('gq-autoask',asked.concat(got));renderGuide();chime();
  const n=$('#nudge');if(!n)return;n.innerHTML=`<span>第 ${got.map(i=>i+1).join('、')} 課達成自動過關條件。你自己覺得真的會了嗎？</span><span class="ctrl"><button class="pri" type="button" data-autoyes="${got.join(',')}">會了，打勾</button><button type="button" data-autono="1">再練練</button></span>`;n.hidden=false}
function autoMark(ids){ids.forEach(i=>{if(!done.includes(i))done.push(i)});store.set('gq-done2',done);renderGuide();toast(`第 ${ids.map(i=>i+1).join('、')} 課完成！`)}
document.addEventListener('click',e=>{const y=e.target.closest('[data-autoyes]'),no=e.target.closest('[data-autono]'),one=e.target.closest('[data-automark]');
  if(y){autoMark(y.dataset.autoyes.split(',').map(Number));$('#nudge').hidden=true}else if(no){$('#nudge').hidden=true;toast('好，課程頁上隨時可以自己打勾')}else if(one)autoMark([+one.dataset.automark])});
function autoHTML(i){const a=AUTO[i];if(!a)return '';const ok=autoOk(i);
  const btn=a.k==='check'?a.chords.map(c=>`<button type="button" data-ckl="${esc(c)}">逐弦檢查 ${esc(c)}</button>`).join(''):(a.k==='bend'||a.k==='scale')?`<button type="button" data-l3="${i}">去測試</button>`:`<button type="button" data-go="${a.go}" data-scroll="${a.k}">去測試</button>`;
  const mk=ok&&!done.includes(i)?`<button class="pri" type="button" data-automark="${i}">我會了，打勾</button>`:'';
  return `<div class="auto ${ok?'ok':''}"><span><b>${ok?'✓ 已達成自動過關條件':'自動過關條件'}</b>　${esc(a.t)}${a.k==='check'?'　'+a.chords.map(c=>CKP[c]?`<span class="okc">${esc(c)} ✓</span>`:`<span class="hint">${esc(c)} 還沒通過</span>`).join(' '):''}</span><span class="ctrl">${mk}${btn}</span></div>`}

/* ---------- 3D 指法面板 ---------- */
const PICKFLAT=Object.values(PICK).flat();
/* 換和弦說明：哪些手指不用動、哪些滑過去、哪些要移動 */
let prevChord=null,swapT=null;
function transText(a,b){if(!a||!b||a===b)return '';const A=CH[a],B=CH[b],pos=(c,j)=>{if(c.barre&&j===1)return {bar:c.barre};const i=c.g.findIndex((g,k)=>g===j&&c.f[k]>0&&!(c.barre&&c.f[k]===c.barre));return i<0?null:{i,f:c.f[i]}};
  const stay=[],slide=[],move=[],lift=[];
  [1,2,3,4].forEach(j=>{const p=pos(A,j),q=pos(B,j);if(!q){if(p)lift.push(FN[j]);return}
    if(p&&((p.bar&&p.bar===q.bar)||(p.i!==undefined&&p.i===q.i&&p.f===q.f)))stay.push(FN[j]);
    else if(p&&p.i!==undefined&&p.i===q.i)slide.push(`${FN[j]}在第 ${6-q.i} 弦上滑到第 ${q.f} 格`);
    else move.push(q.bar?`${FN[j]}橫按第 ${q.bar} 格`:`${FN[j]}移到第 ${6-q.i} 弦第 ${q.f} 格`)});
  const out=[];if(stay.length)out.push(`<b>${stay.join('、')}不用動</b>（白圈標示）`);if(slide.length)out.push(slide.join('、')+'（手指貼著弦滑過去，不要抬起來）');if(move.length)out.push(move.join('、'));if(lift.length)out.push(lift.join('、')+'放開');
  return `從 <b>${esc(a)}</b> 換到 <b>${esc(b)}</b>：${out.join('；')}。`}
function renderTrans(){const t=transText(prevChord,G3.chord);$('#gTrans').innerHTML=t?`<p style="margin:0 0 8px">${t}</p><div class="ctrl"><button type="button" id="gSwap">${swapT?'停止來回切換':'來回切換 '+esc(prevChord)+' ↔ '+esc(G3.chord)}</button></div>`:'<p class="hint" style="margin:0">選另一個和弦，會用動畫顯示手指怎麼移動，以及哪幾根手指不用動。</p>';
  const b=$('#gSwap');if(b)b.addEventListener('click',toggleSwap)}
let swapB=null;
function toggleSwap(){if(swapT){clearInterval(swapT);swapT=null;if(G3.chord!==swapB){G3.chord=swapB;if(G3.ok)G3.setChord(swapB)}renderStudio();return}const a=prevChord,b=G3.chord;swapB=b;let k=0;
  swapT=setInterval(()=>{if(curRoute()!=='guitar'){clearInterval(swapT);swapT=null;return}k++;const n=k%2?a:b;G3.chord=n;if(G3.ok)G3.setChord(n);$('#gName').textContent=n;$('#gDiag').innerHTML=chordSVG(n);$('#studioChip').textContent=n+' 和弦'},1700);renderTrans()}
function ckIdle(){const B=$('#ckStudio');if(Check.on&&Check.chord===G3.chord)return;Check.box=B;
  if(!G3.chord){B.innerHTML='<p class="hint">先選一個和弦。</p>';return}Object.assign(Check,{chord:G3.chord,i:0,res:[],on:false});ckRender()}
let studioMode={};
function techDemo(name){const c=ctx(),t=c.currentTime+.05,f5=mf(60),f7=mf(62),f9=mf(64);if(G3.ok&&G3.tk)G3.tech(G3.tk);
  if(name==='hammer'){pluck(f5,t,1.2,.45);pluck(f7,t+.65,1.4,.3)}else if(name==='pull'){pluck(f7,t,1.2,.45);pluck(f5,t+.68,1.4,.3)}
  else if(name==='slide')glide([[0,f5],[.4,f5],[.9,f7]],t,1.8);else if(name==='bend')glide([[0,f7],[.4,f7],[.8,f9]],t,2.2);else if(name==='vib')glide([[0,f7]],t,2.4,.18,.25);
  else if(name==='harm')[2,3,4].forEach((m,k)=>[0,2,4].forEach((i,j)=>bell(mf(OPEN[i])*m,t+k*1.4+j*.08,.14)))}
function playScale(id){const ns=SCALES[id].notes.filter(n=>n[3]).sort((a,b)=>a[3]-b[3]),c=ctx();ns.forEach((n,k)=>{pluck(mf(OPEN[n[0]]+n[1]),c.currentTime+.05+k*.45,1.2,.45);setTimeout(()=>{if(G3.ok)G3.focus(n[3])},50+k*450)});setTimeout(()=>{if(G3.ok)G3.focus(null)},ns.length*450+400)}
function setStudioMode(m){studioMode=m;if(G3.ok&&G3.host()==='stageStudio'){G3.tech(m.tech||null);G3.overlay(m.ov||null);if(!m.tech&&!m.ov)G3.setChord(G3.chord,{animate:false});G3.go(m.tech==='harm'||m.ov?'player':'close')}renderStudio()}
function renderStudio(){
  const tk=studioMode.tech,ov=studioMode.ov;$('#ckWrap').hidden=!!(tk||ov);
  if(tk||ov){const T0=tk?TECH[tk]:SCALES[ov];$('#gName').textContent=T0.t;$('#studioChip').textContent=T0.t;$('#gDiag').innerHTML='';
    $('#gSteps').innerHTML=(tk?T0.steps:[T0.d]).map((x,k)=>`<li><i>${k+1}</i><span>${esc(x)}</span></li>`).join('');
    const pair=tk==='hammer'||tk==='pull'?['hammer','pull']:tk==='bend'||tk==='vib'?['bend','vib']:null;
    $('#gTrans').innerHTML=`<div class="ctrl">${tk?`<button class="pri" type="button" data-demo="${tk}">聽示範（動畫同步）</button>`:''}${pair?pair.filter(x=>x!==tk).map(x=>`<button type="button" data-tk="${x}">改看${TECH[x].t.replace(/（.*）/,'')}</button>`).join(''):''}${ov&&ov!=='names'?`<button class="pri" type="button" data-playscale="${ov}">播放音階</button>`:''}</div>
      ${tk==='bend'||tk==='vib'||(ov&&ov!=='names')?`<div class="skbox" style="margin-top:12px"><div class="ctrl"><button type="button" class="pri" data-sk="${ov?'scale':'bend'}">${ov?'麥克風檢查：自己彈一次音階':'推弦檢查（麥克風）'}</button></div></div>`:''}`;
  }else{
  const n=G3.chord;$('#gName').textContent=n||'空弦';$('#studioChip').textContent=n?n+' 和弦':'空弦';$('#gDiag').innerHTML=n?chordSVG(n):'';
  $('#gSteps').innerHTML=n?chordSteps(n).map(([k,t])=>`<li><i style="background:${FC[k]||'#8b8178'};color:${FT[k]||'#fff'}">${k}</i><span>${t}</span></li>`).join(''):'<li><span>沒有按任何弦。點琴弦聽聽看六條空弦的聲音。</span></li>';
  renderTrans();ckIdle();}
  const n=G3.chord;
  const adv=PREF.level==='adv';
  $('#gPicker').innerHTML=Object.entries(PICK).filter(([g])=>!LVL().pick||LVL().pick.includes(g)).map(([g,a])=>`<h4>${g}</h4>`+a.map(c=>`<button type="button" class="${c===n&&!tk&&!ov?'on':''}" data-g3="${esc(c)}">${esc(c.replace(' 簡易','簡').replace(' 大橫按','橫'))}</button>`).join('')).join('')
   +(!adv?'':'<h4>左手技巧</h4>'+Object.keys(TECH).map(k=>`<button type="button" class="${k===tk?'on':''}" data-tk="${k}">${esc(TECH[k].t.replace(/（.*）/,''))}</button>`).join('')
   +'<h4>音階與音名</h4>'+Object.keys(SCALES).map(k=>`<button type="button" class="${k===ov?'on':''}" data-ov="${k}">${{names:'音名',cmaj:'C 大調',penta:'五聲音階'}[k]}</button>`).join(''));
}
function setChord3(n,sound){if(swapT){clearInterval(swapT);swapT=null;G3.chord=swapB}if(studioMode.tech||studioMode.ov){studioMode={};if(G3.ok){G3.tech(null);G3.overlay(null)}}if(G3.chord&&G3.chord!==n)prevChord=G3.chord;G3.chord=n;if(G3.ok&&G3.host()==='stageStudio'){G3.setChord(n);if(['close','player'].includes(G3.view))G3.go(G3.view)}renderStudio();if(sound&&n)strum3()}
function strum3(){const fr=G3.chord?CH[G3.chord].f:[0,0,0,0,0,0];strum(fr);if(G3.ok)G3.strumVis(fr)}
function open3D(o){if('chord' in o){if(o.chord&&G3.chord&&o.chord!==G3.chord)prevChord=G3.chord;G3.chord=o.chord}
  const st={left:o.left??true,right:!!o.right,labels:!!o.labels};$('#tLeft').checked=st.left;$('#tRight').checked=st.right;$('#tLabels').checked=st.labels;
  Object.assign(G3,st);G3.view=o.view||'close';studioMode={tech:o.tech,ov:o.overlay};if(location.hash==='#guitar')route(true);else location.hash='guitar'}
function initStudio(){
  $('#viewBtns').innerHTML=VIEWS.map(v=>`<button type="button" data-view="${v[0]}">${v[1]}</button>`).join('');
  $('#viewBtns').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(!b||!G3.ok)return;const v=b.dataset.view;if(v==='right'&&!G3.right){$('#tRight').checked=true;G3.set({right:true})}G3.go(v)});
  $('#gPicker').addEventListener('click',e=>{let b=e.target.closest('[data-g3]');if(b){setChord3(b.dataset.g3,true);return}
    if(b=e.target.closest('[data-tk]')){setStudioMode({tech:b.dataset.tk});return}if(b=e.target.closest('[data-ov]'))setStudioMode({ov:b.dataset.ov})});
  $('#gTrans').addEventListener('click',e=>{let b;if(b=e.target.closest('[data-demo]'))techDemo(b.dataset.demo);else if(b=e.target.closest('[data-tk]'))setStudioMode({tech:b.dataset.tk});else if(b=e.target.closest('[data-playscale]'))playScale(b.dataset.playscale)});
  $('#gStrum').addEventListener('click',strum3);
  $('#gArp').addEventListener('click',()=>{const fr=G3.chord?CH[G3.chord].f:[0,0,0,0,0,0],c=ctx();let k=0;fr.forEach((f,i)=>{if(f>=0){pluck(mf(OPEN[i]+f),c.currentTime+.05+k*.35,2.2,.4);if(G3.ok)G3.arpVis(i,50+k*350);k++}})});
  ['tLeft','tRight','tLabels'].forEach(id=>$('#'+id).addEventListener('change',()=>{if(G3.ok)G3.set({left:$('#tLeft').checked,right:$('#tRight').checked,labels:$('#tLabels').checked})}));
  $('#lgHome').innerHTML=legendHTML();$('#lgStudio').innerHTML=legendHTML();
}

/* ---------- 和弦庫、問題、名詞、首頁菜單 ---------- */
const LV=['全部','入門','七和弦','進階','強力','更多'];let lv='全部';
function renderChords(){const okLv=LVL().chordLv;if(okLv&&lv!=='全部'&&!okLv.includes(lv))lv='全部';$('#filt').innerHTML=LV.filter(v=>v==='全部'||!okLv||okLv.includes(v)).map(v=>`<button type="button" class="${v===lv?'on':''}" data-lv="${v}">${v}</button>`).join('');
  $('#chordGrid').innerHTML=Object.keys(CH).filter(k=>(!okLv||okLv.includes(CH[k].lv))&&(lv==='全部'||CH[k].lv===lv)).map(k=>`<div class="ch">${chordSVG(k)}<b>${esc(k)}</b><div class="ctrl"><button type="button" data-play="${esc(k)}">聽</button><button type="button" data-c3="${esc(k)}">3D 看手</button></div></div>`).join('')}
function renderMenu(){const segs=SEGS.map((g,k)=>Object.assign({},g,{min:PREF.durs[k]??g.min})).filter(g=>g.min>0),cols=['#8b8178','#4a3b31','#ff7a3d','#2f7cf6','#1fa36a'];
  $('#menuBar').innerHTML=segs.map(g=>{const c=cols[SEGS.findIndex(x=>x.k===g.k)];return `<div style="flex:${g.min};background:${c};${c==='#ff7a3d'?'color:#1b0d05':''}">${g.min} 分</div>`}).join('');
  $('#menuList').innerHTML=segs.map(g=>`<div><i style="background:${cols[SEGS.findIndex(x=>x.k===g.k)]}"></i><b>${esc(g.t)}</b><small>${g.min} 分鐘 · ${esc(g.d)}</small></div>`).join('')}
function renderHelp(){$('#faqList').innerHTML=FAQ.map(f=>`<details><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join('');$('#wordList').innerHTML=WD.map(w=>`<div><dt>${w[0]}</dt><dd>${w[1]}</dd></div>`).join('')}

/* ---------- 設定 ---------- */
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;const b=$('#pwaBtn');if(b)b.hidden=false});
function renderPrefs(){
  $('#prefSw').innerHTML=[['lefty','左撇子模式','3D 吉他和所有和弦圖左右翻轉。'],['stand','譜架模式','字和按鈕放大，手機放在譜架上也看得清楚。'],['auto','今日練習自動換段','每段時間到響一聲後，自動進到下一段。']]
    .map(([k,t,d])=>`<label class="sw"><span><b>${t}</b><small>${d}</small></span><input type="checkbox" data-pref="${k}" ${PREF[k]?'checked':''}></label>`).join('');
  $('#prefMore').innerHTML=`<label class="sw"><span><b>麥克風靈敏度</b><small>逐弦檢查、節奏測試、和弦判斷、音階檢查都適用。環境吵或常誤判就調低；聲音小、常抓不到就調高。</small></span><select data-psel="sens">${[['low','低'],['mid','中'],['high','高']].map(o=>`<option value="${o[0]}" ${PREF.sens===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></label>
   <label class="sw"><span><b>每週目標</b><small>一週要練幾天、每天至少幾分鐘，首頁會顯示達成進度。</small></span><span class="ctrl"><select data-psel="goalDays">${[3,4,5,6,7].map(v=>`<option ${PREF.goalDays==v?'selected':''}>${v}</option>`).join('')}</select>天 <select data-psel="goalMin">${[5,10,15,20,30].map(v=>`<option ${PREF.goalMin==v?'selected':''}>${v}</option>`).join('')}</select>分</span></label>`;
  $('#durs').innerHTML=SEGS.map((g,k)=>`<label>${esc(g.t)}<span><input type="number" min="0" max="30" value="${PREF.durs[k]??g.min}" data-dur="${k}" aria-label="${esc(g.t)}分鐘"> 分</span></label>`).join('');
}
function initPrefs(){renderPrefs();
  $('#prefMore').addEventListener('change',e=>{const k=e.target.dataset.psel;if(!k)return;PREF[k]=k==='sens'?e.target.value:+e.target.value;savePref();renderLog();toast('已儲存')});
  $('#tourBtn').addEventListener('click',()=>tourStart());
  $('#prefSw').addEventListener('change',e=>{const k=e.target.dataset.pref;if(!k)return;PREF[k]=e.target.checked;savePref();
    if(k==='stand')document.documentElement.classList.toggle('stand',PREF.stand);
    if(k==='lefty'){if(G3.ok)G3.setLefty(PREF.lefty);renderAll();toast(PREF.lefty?'已切換成左手吉他':'已切換成右手吉他')}});
  $('#durs').addEventListener('change',e=>{const k=e.target.dataset.dur;if(k===undefined)return;PREF.durs[+k]=Math.max(0,Math.min(30,Math.round(+e.target.value||0)));savePref();renderMenu();if(!Sess.on)renderSessIdle()});
  $('#pwaBtn').addEventListener('click',async()=>{if(!installEvt)return;installEvt.prompt();await installEvt.userChoice;installEvt=null;$('#pwaBtn').hidden=true});
  $('#keyBtn').addEventListener('click',()=>$('#keyHelp').classList.add('on'));
  let arm=false;$('#resetAll').addEventListener('click',()=>{if(!arm){arm=true;$('#resetAll').textContent='再按一次，清除所有紀錄與課程進度';setTimeout(()=>{arm=false;$('#resetAll').textContent='清除所有紀錄'},4000);return}
    ['gq-done2','gq-log','gq-tr','gq-trh','gq-cah','gq-lstart','gq-cards','gq-target'].forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});location.reload()});
  initBackup();
}

/* ---------- 快捷鍵與翻頁踏板 ---------- */
function curRoute(){const r=location.hash.replace('#','');return ROUTES.includes(r)?r:'home'}
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;const tg=e.target;if(tg&&(tg.matches('input,textarea,select')||tg.isContentEditable))return;
  const k=e.key,r=curRoute();
  if(k==='?'||k==='h'||k==='H'){$('#keyHelp').classList.toggle('on');return}
  if(k==='Escape'){$('#keyHelp').classList.remove('on');return}
  if(k==='m'||k==='M'){if(r!=='tools')location.hash='tools';toggleMetroTool();return}
  const next=k==='ArrowRight'||k==='PageDown',prev=k==='ArrowLeft'||k==='PageUp',space=k===' '||k==='Spacebar';
  if(!next&&!prev&&!space)return;
  if(space&&tg&&tg.closest&&tg.closest('button,summary,a')&&!tg.closest('.side'))return; /* 讓按鈕自己處理空白鍵 */
  e.preventDefault();
  if(space){
    if(trOn){testHit();return}
    if(r==='practice'){Sess.on?sessPause():sessStart();return}
    if(r==='songs'&&songCtl){songCtl.toggle();return}
    if(r==='guitar'){strum3();return}
    if(r==='tools'){if(Metro.on)Metro.stop();else toggleMetroTool();return}
    if(r==='home'){location.hash='practice';return}
    Audio1.stopAll();return}
  const d=next?1:-1;
  if(r==='practice'&&Sess.on){d>0?sessNext():sessGo(-1);return}
  if(r==='songs'){const A=allSongs(),i=A.findIndex(s=>s.id===curSong);curSong=A[(i+d+A.length)%A.length].id;renderSongs();return}
  if(r==='guitar'){const i=PICKFLAT.indexOf(G3.chord);setChord3(PICKFLAT[(i+d+PICKFLAT.length)%PICKFLAT.length],true);return}
  if(r==='learn'){const i=curLesson();openSet.add(i);renderGuide();document.getElementById('lesson-'+i).scrollIntoView()}
});

/* ---------- 全域點擊 ---------- */
document.addEventListener('click',e=>{const t=e.target;let b;
  if(b=t.closest('[data-play]')){strum(CH[b.dataset.play].f);return}
  if(b=t.closest('[data-l3]')){l3(+b.dataset.l3);return}
  if(b=t.closest('[data-c3]')){open3D({chord:b.dataset.c3,view:'close'});return}
  if(b=t.closest('[data-ckl]')){open3D({chord:b.dataset.ckl,view:'close'});setTimeout(()=>ckStart($('#ckStudio')),500);return}
  if(b=t.closest('[data-go]')){location.hash=b.dataset.go.slice(1);const sc={rhythm:'rhyCard',ca:'caCard',tune:'tunerCard',tuner:'tunerCard',strum:'strumCard',trainer:'caCard',pick:'pickCard',keys:'keysCard',ear:'earCard'}[b.dataset.scroll];if(b.dataset.pat){if(b.dataset.scroll==='strum'&&toolsStrum)toolsStrum.set(b.dataset.pat,b.dataset.ch);if(b.dataset.scroll==='pick'&&toolsPick)toolsPick.set(b.dataset.pat)}if(sc)setTimeout(()=>{const el=document.getElementById(sc);if(el)el.scrollIntoView()},80);return}
  if(b=t.closest('[data-stage]')){e.preventDefault();if(location.hash!=='#learn')location.hash='learn';requestAnimationFrame(()=>document.getElementById('stage-'+b.dataset.stage).scrollIntoView());return}
  if(t.closest('[data-tab]')){const c=ctx();[[1,3],[2,2],[3,0],[4,1],[5,0]].forEach((p,k)=>pluck(mf(OPEN[p[0]]+p[1]),c.currentTime+.05+k*.4,2,.35));return}
  if(b=t.closest('[data-song]')){curSong=b.dataset.song;if(location.hash!=='#songs')location.hash='songs';else renderSongs();return}
  if(t.closest('#keyHelp')&&!t.closest('.card'))$('#keyHelp').classList.remove('on');
  if(t.closest('[data-closekey]'))$('#keyHelp').classList.remove('on');
});

/* ---------- 路由 ---------- */
const ROUTES=['home','practice','learn','guitar','songs','chords','tools','progress','prefs','help'];
let lastRoute='';
function route(keep){const r=curRoute();
  $$('.view').forEach(v=>v.classList.toggle('on',v.id==='v-'+r));
  $$('.side a[data-r]').forEach(a=>a.classList.toggle('on',a.dataset.r===r));
  if(r!==lastRoute&&!(r==='practice'&&Sess.on)&&lastRoute!=='')Audio1.stopAll();
  if(r==='songs'&&lastRoute!=='songs')renderSongs();
  if(r==='practice'&&!Sess.on&&lastRoute!=='practice')renderSessIdle();
  if(r==='progress'){renderProgress();renderRecs()}
  if(r==='home'){$('#sugHome').innerHTML=sugHTML();const L0=LS[curLesson()];use3D('stageHome','hero',L0.chord||'Em')}
  else if(r==='guitar'){if(use3D('stageStudio',(!G3.view||G3.view==='hero')?'close':G3.view,G3.chord,{left:$('#tLeft').checked,right:$('#tRight').checked,labels:$('#tLabels').checked})){G3.tech(studioMode.tech||null);G3.overlay(studioMode.ov||null);if(studioMode.tech||studioMode.ov)G3.go(G3.view||'close',true)}renderStudio()}
  else if(G3.ok){const h=document.getElementById(G3.host()||'');if(!h||h.hidden||!h.closest('.view.on'))G3.stop()}
  lastRoute=r;if(keep!==true)window.scrollTo(0,0)}
addEventListener('hashchange',()=>route());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G3.ok)G3.stop();else if(!document.hidden&&['home','guitar'].includes(curRoute()))route(true)});

/* ---------- 啟動 ---------- */
function setLevel(v){if(PREF.level===v)return;PREF.level=v;savePref();if(v==='basic'&&(studioMode.tech||studioMode.ov)){studioMode={};if(G3.ok){G3.tech(null);G3.overlay(null)}}
  renderAll();if(curRoute()==='practice'&&!Sess.on)renderSessIdle();route(true);
  const left=lvIds().filter(i=>!done.includes(i)).length,bl=LS.map((l,i)=>LEVEL.basic.stages.includes(l.s)?i:-1).filter(i=>i>=0&&!done.includes(i)).length;
  toast(v==='adv'?(bl?`已切換到進階。入門還有 ${bl} 課沒完成，隨時可以切回來`:'已切換到進階模式'):'已切換到入門模式')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-lvl]');if(b)setLevel(b.dataset.lvl)});
function renderAll(){renderGuide();renderChords();renderStudio();renderMenu();if(window.rerenderTestPair)rerenderTestPair();
  if(curRoute()==='songs')renderSongs();
  renderSongs();
  toolsCA=mountChangeAlong($('#caTools'),{seq:LS[curLesson()].seq||['G','C']});toolsStrum=mountStrum($('#strumTools'))}
$('#lessonList').addEventListener('toggle',e=>{const i=+e.target.dataset.i;if(e.target.open)openSet.add(i);else openSet.delete(i)},true);
$('#lessonList').addEventListener('change',e=>{if(e.target.dataset.done===undefined)return;const i=+e.target.dataset.done;
  done=e.target.checked?[...new Set([...done,i])]:done.filter(x=>x!==i);store.set('gq-done2',done);openSet.delete(i);renderGuide()});
$('#tdGo').addEventListener('click',()=>{const i=curLesson();openSet.add(i);renderGuide();location.hash='learn';requestAnimationFrame(()=>document.getElementById('lesson-'+i).scrollIntoView())});
$('#td3d').addEventListener('click',()=>l3(curLesson()));
$('#filt').addEventListener('click',e=>{const b=e.target.closest('[data-lv]');if(b){lv=b.dataset.lv;renderChords()}});
document.documentElement.classList.toggle('stand',PREF.stand);
$('#tunerCard').insertAdjacentHTML('beforeend',tunerHTML());
initStudio();initMetroTool();initTest();mountRhythm($('#rhyTools'));toolsPick=mountPick($('#pickTools'));mountEar($('#earTools'));mountKeys($('#keysTools'));initLogTimer();initPrefs();renderHelp();renderAll();renderLog();route(true);autoEval();
if('serviceWorker' in navigator&&location.protocol==='https:'&&window.top===window){navigator.serviceWorker.register('sw.js').catch(()=>{})}

/* ---------- 第一次使用的導覽 ---------- */
const TOUR=[['home','歡迎來到弦起','這是一個給完全零基礎的人的吉他自學網站。首頁會顯示你目前學到哪一課，右邊的 3D 吉他可以拖曳旋轉。'],
 ['practice','每天從這裡開始','「今日練習」會帶你練完 15 分鐘：調音、暖身、目前這一課、換和弦、練習曲。雙手不用離開吉他，空白鍵暫停、→ 下一段。'],
 ['learn','學習路線','入門 18 課＋進階 22 課。每一課都有「怎麼做」和「過關標準」，很多課可以用麥克風自動過關。'],
 ['guitar','3D 吉他指法','選一個和弦，就能看到每根手指放哪裡；也有左手技巧動畫和音階位置。點琴弦可以聽聲音。'],
 ['tools','練習工具','調音器、節拍器、節奏測試、跟拍換和弦、刷法、指彈、聽音訓練、移調夾，都在這裡。'],
 ['prefs','最後一步','用麥克風的功能需要允許麥克風權限。這裡可以設定每週目標、麥克風靈敏度，記得偶爾備份紀錄。']];
let tourI=0;
function tourStart(){tourI=0;tourShow()}
function tourShow(){const [r,t,d]=TOUR[tourI];location.hash=r;$('#tour').classList.add('on');
  $('#tour').innerHTML=`<div class="card"><small class="hint">${tourI+1} / ${TOUR.length}</small><h3>${t}</h3><p>${d}</p><div class="ctrl"><button type="button" data-tour="skip">略過</button>${tourI?'<button type="button" data-tour="prev">上一步</button>':''}<button class="pri" type="button" data-tour="next">${tourI===TOUR.length-1?'開始學吉他':'下一步'}</button></div></div>`}
$('#tour').addEventListener('click',e=>{const b=e.target.closest('[data-tour]');if(!b)return;const a=b.dataset.tour;
  if(a==='next'&&tourI<TOUR.length-1){tourI++;tourShow();return}if(a==='prev'){tourI--;tourShow();return}
  $('#tour').classList.remove('on');store.set('gq-tour',1);location.hash='home'});
if(!store.get('gq-tour',0)&&!store.get('gq-done2',[]).length&&['','#home'].includes(location.hash))setTimeout(tourStart,600);
