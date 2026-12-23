/* 弦起：換和弦單字卡（間隔重複）、目標歌路線、用吉他操作今日練習 */

/* ======================================================================
   一、換和弦單字卡
   每一組「兩個和弦之間的換法」是一張卡，0～5 級。
   換得好就升級、隔更久才複習；卡住就降級、很快再出現。
   ====================================================================== */
const INT=[0,1,2,4,7,14];                       /* 各級的複習間隔（天） */
let CARDS=store.get('gq-cards',{});
const pk=(a,b)=>[resolveChord(a)||a,resolveChord(b)||b].sort().join('|');
const pkName=k=>k.split('|').map(c=>c.replace(' 簡易','')).join(' ↔ ');
const addDays=(d,n)=>{const t=new Date(d+'T12:00:00');t.setDate(t.getDate()+n);return dkey(t)};
const dayDiff=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);
const okPair=k=>{const p=k.split('|');return p.length===2&&p[0]!==p[1]&&CH[p[0]]&&CH[p[1]]};

/* q：0 卡住、1 普通、2 很順、3 非常熟。一天最多升一次級，避免同一天狂測就跳到最高級 */
function cardGrade(k,q,src){if(!okPair(k))return;const t=today(),c=CARDS[k]||{b:0,due:t,n:0,h:[]};
  let b=c.b;const raised=c.up===t;
  if(q===0)b=0;else if(q>=2&&!raised)b=Math.min(5,b+(q===3?2:1));
  const gap=q===1?Math.max(1,Math.ceil(INT[b]/2)):INT[b];
  Object.assign(c,{b,due:addDays(t,gap),n:c.n+1,last:t,up:b>(CARDS[k]?CARDS[k].b:0)?t:c.up});
  c.h=(c.h||[]).concat({d:t,q,src}).slice(-20);CARDS[k]=c;store.set('gq-cards',CARDS);
  if(window.renderCards)renderCards()}

/* 和弦序列裡相鄰的組合（頭尾也算） */
function seqPairs(seq){const out=[];for(let i=0;i<seq.length;i++){const k=pk(seq[i],seq[(i+1)%seq.length]);if(okPair(k)&&!out.includes(k))out.push(k)}return out}

/* 一分鐘測驗：次數直接換成等級 */
function coachTR(a,b,n){cardGrade(pk(a,b),n<15?0:n<25?1:n<40?2:3,'test')}

/* 跟拍換和弦：有開麥克風就用每次換和弦的對錯自動評分 */
function coachCA(st){if(!st.mic)return false;const L=st.seq.length,acc={};
  st.res.forEach((r,j)=>{if(j<1)return;const k=pk(st.seq[(j-1)%L],st.seq[j%L]);if(!okPair(k))return;(acc[k]=acc[k]||[]).push(r.ok)});
  let any=false;Object.entries(acc).forEach(([k,v])=>{if(v.length<3)return;const a=v.filter(Boolean).length/v.length;any=true;
    cardGrade(k,a<.5?0:a<.75?1:(a>=.9&&st.bpm>=80&&st.every<=2)?3:2,'mic')});return any}

/* 學過的和弦：完成的課程裡出現的和弦，加上逐弦檢查通過的 */
function learnedChords(){const s=new Set();done.forEach(i=>{const L=LS[i];if(!L)return;[L.chord,...(L.seq||[])].forEach(c=>{const r=c&&resolveChord(c);if(r)s.add(r)})});
  Object.keys(CKP).forEach(c=>{if(CKP[c]&&CH[c])s.add(c)});return s}
/* 卡片池：常見組合與目標歌的組合中，兩個和弦都學過的 */
function cardPool(){const L=learnedChords(),out=new Set(Object.keys(CARDS).filter(okPair));
  const add=k=>{if(okPair(k)&&k.split('|').every(c=>L.has(c)))out.add(k)};
  done.forEach(i=>{const s=LS[i]&&LS[i].seq;if(s)seqPairs(s).forEach(add)});
  PAIRS.forEach(p=>add(pk(p[0],p[1])));PROGS.forEach(p=>seqPairs(p).forEach(add));
  const T=target();if(T)songPairs(T.s).forEach(x=>add(x.k));return [...out]}

/* 今天要練哪幾組、各幾分鐘：越弱、拖越久、是目標歌的，分到越多時間 */
function coachPlan(min){const T=target(),tp=new Set(T?songPairs(T.s).map(x=>x.k):[]),t=today();
  const P=cardPool().map(k=>{const c=CARDS[k],b=c?c.b:0,od=c?Math.max(0,dayDiff(c.due,t)):0;
    return {k,b,due:!c||c.due<=t,tgt:tp.has(k),w:(6-b)*(1+.3*Math.min(od,10))*(tp.has(k)?2:1)*(c?1:.8)}});
  if(!P.length)return [];
  let pick=P.filter(x=>x.due).sort((a,b)=>b.w-a.w);if(!pick.length)pick=P.sort((a,b)=>b.w-a.w);
  pick=pick.slice(0,Math.max(1,Math.min(3,Math.floor(min))));
  const W=pick.reduce((a,x)=>a+x.w,0),m=pick.map(x=>Math.max(1,Math.round(min*x.w/W*2)/2));
  let sum=()=>m.reduce((a,x)=>a+x,0),g=0;
  while(sum()>min&&g++<40){const i=m.indexOf(Math.max(...m));if(m[i]<=1)break;m[i]-=.5}
  while(sum()<min&&g++<80)m[0]+=.5;
  return pick.map((x,i)=>{const [a,b]=x.k.split('|');return {k:x.k,a,b,box:x.b,min:m[i],tgt:x.tgt}})}

const lvDots=b=>`<span class="lvd" title="${b} / 5 級">${[1,2,3,4,5].map(i=>`<i class="${i<=b?'on':''}"></i>`).join('')}</span>`;
function renderCards(){const el=$('#cardTable');if(!el)return;const t=today(),T=target(),tp=new Set(T?songPairs(T.s).map(x=>x.k):[]);
  const rows=cardPool().map(k=>{const c=CARDS[k];return {k,c,b:c?c.b:0,d:c?dayDiff(t,c.due):-1}}).sort((a,b)=>(a.c?a.d:-.5)-(b.c?b.d:-.5)||a.b-b.b);
  if(!rows.length){el.innerHTML='<p class="hint" style="margin:0">學會兩個和弦之後，這裡會列出每一組換法的熟練度，今日練習會自動挑最該複習的來練。</p>';return}
  el.innerHTML=`<table class="cards"><thead><tr><th>換和弦</th><th>熟練度</th><th>下次複習</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(pkName(r.k))}</b>${tp.has(r.k)?' <span class="tg">目標歌</span>':''}</td><td>${lvDots(r.b)}</td><td>${!r.c?'<span class="hint">還沒練過</span>':r.d<=0?`<b class="due">今天${r.d<0?`（拖了 ${-r.d} 天）`:''}</b>`:r.d+' 天後'}</td></tr>`).join('')}</tbody></table>
   <p class="hint" style="margin:8px 0 0">分數來源：一分鐘測驗的次數、跟拍換和弦的麥克風判斷，或你練完自己按的「很順／普通／卡卡」。今日練習的「跟拍換和弦」會自動挑今天該複習的組合。</p>`}

/* ======================================================================
   二、目標歌：從你想彈的歌倒推要練什麼
   ====================================================================== */
const TIERS=[{sp:.6,acc:'full',t:'60% 速度，網站全部伴奏'},{sp:.8,acc:'bass',t:'80% 速度，網站只彈低音'},{sp:1,acc:'click',t:'原速，網站只給拍子'}];
const ACCR={full:0,bass:1,click:2};
let TGT=store.get('gq-target',null);
function target(){if(!TGT)return null;const s=allSongs().find(x=>x.id===TGT.id);if(!s||s.type==='tab')return null;return {s,stage:TGT.stage||0}}
function setTarget(id){TGT=id?{id,stage:0,since:today()}:null;store.set('gq-target',TGT);if(window.renderCards)renderCards()}
/* 歌裡出現的換和弦，照出現次數排序 */
function songPairs(s){const seq=s.bars.flat().map(c=>resolveChord(c)).filter(Boolean),n={};
  for(let i=1;i<seq.length;i++)if(seq[i]!==seq[i-1]){const k=pk(seq[i-1],seq[i]);if(okPair(k))n[k]=(n[k]||0)+1}
  return Object.entries(n).map(([k,c])=>({k,n:c})).sort((a,b)=>b.n-a.n)}
const lessonOf=ch=>LS.findIndex(L=>L.chord===ch||(L.seq||[]).includes(ch));
function routeOf(T){const L=learnedChords(),chords=[...new Set(songChords(T.s).map(resolveChord).filter(Boolean))],miss=chords.filter(c=>!L.has(c));
  const pairs=songPairs(T.s),weak=pairs.filter(x=>!CARDS[x.k]||CARDS[x.k].b<3);
  const step=miss.length?0:weak.length?1:T.stage<3?2:3;return {chords,miss,pairs,weak,step}}

function tgtBlock(s){if(s.type==='tab')return '';const T=target();
  if(!T||T.s.id!==s.id)return `<div class="tgt off"><span><b>想把這首歌練起來？</b>　設成目標歌，網站會倒推出你還要學的和弦和換法，今日練習也會跟著這首歌排。</span><button type="button" data-tgtset="${esc(s.id)}">設為目標歌</button></div>`;
  const R=routeOf(T),cls=i=>R.step>i?'done':R.step===i?'now':'';
  const ch=R.chords.map(c=>{const ok=!R.miss.includes(c),li=lessonOf(c);return `<span class="tc ${ok?'ok':''}">${ok?'✓ ':''}<b>${esc(c.replace(' 簡易',''))}</b>${ok?'':`${li>=0?` <button type="button" data-lessonjump="${li}">第 ${li+1} 課</button>`:''}<button type="button" data-ckl="${esc(c)}">逐弦檢查</button>`}</span>`}).join('');
  const pr=R.pairs.slice(0,8).map(x=>{const b=CARDS[x.k]?CARDS[x.k].b:0;return `<span class="tc ${b>=3?'ok':''}"><b>${esc(pkName(x.k))}</b> ${lvDots(b)}</span>`}).join('');
  const ti=TIERS.map((t,i)=>`<span class="tc ${T.stage>i?'ok':''} ${T.stage===i?'cur':''}">${T.stage>i?'✓ ':''}${esc(t.t)}</span>`).join('');
  return `<div class="tgt"><div class="tgt-h"><b>目標歌路線</b><button type="button" data-tgtclear="1">取消目標</button></div>
   <ol class="route">
    <li class="${cls(0)}"><b>學會歌裡的和弦</b>（${R.chords.length-R.miss.length} / ${R.chords.length}）<div>${ch}</div></li>
    <li class="${cls(1)}"><b>歌裡的換和弦練到 3 級</b>（${R.pairs.length-R.weak.length} / ${R.pairs.length}）<div>${pr}</div><small>今日練習的「跟拍換和弦」會優先排這些組合。</small></li>
    <li class="${cls(2)}"><b>跟著彈</b><div>${ti}</div><small>${R.step>=3?'三關都過了，這首歌你已經會了！':'播放時會自動用目前這一關的速度和伴奏。從頭到尾跟得上，就會問你要不要進下一關。'}</small></li>
   </ol></div>`}
function tgtRefresh(){const T=target();if(location.hash==='#songs'&&window.renderSongs)renderSongs();if(window.renderSessIdle&&!Sess.on&&location.hash==='#practice')renderSessIdle()}
document.addEventListener('click',e=>{const t=e.target;let b;
  if(b=t.closest('[data-tgtset]')){setTarget(b.dataset.tgtset);toast('已設為目標歌，今日練習會跟著這首歌排');tgtRefresh();return}
  if(t.closest('[data-tgtclear]')){setTarget(null);toast('已取消目標歌');tgtRefresh();return}
  if(b=t.closest('[data-tgtpass]')){const ok=b.dataset.tgtpass==='1',box=b.closest('.tgtask');if(box)box.remove();
    if(ok&&TGT){TGT.stage=Math.min(3,(TGT.stage||0)+1);store.set('gq-target',TGT);chime();toast(TGT.stage>=3?'三關都過了，這首歌你會了！':'過關！下一次會用：'+TIERS[TGT.stage].t);if(!Sess.on)tgtRefresh()}
    else toast('沒關係，同一關多練幾次，或用 A-B 循環練卡住的小節');return}
  if(b=t.closest('[data-lessonjump]')){const i=+b.dataset.lessonjump;location.hash='learn';setTimeout(()=>{openSet.add(i);renderGuide();const el=document.getElementById('lesson-'+i);if(el)el.scrollIntoView()},120);return}
});
/* 播放器呼叫：這次播放對應目標歌的哪一關 */
function tgtTier(s){const T=target();return T&&T.s.id===s.id&&T.stage<3?TIERS[T.stage]:null}
function tgtAsk(box,s,st){const tier=tgtTier(s);if(!tier||st.loop||st.speed+1e-9<tier.sp||ACCR[st.acc]<ACCR[tier.acc]||box.querySelector('.tgtask'))return;
  const d=document.createElement('div');d.className='tgtask';d.innerHTML=`<span>這次（${esc(tier.t)}）從頭到尾都跟得上嗎？</span><span class="ctrl"><button class="pri" type="button" data-tgtpass="1">跟得上，下一關</button><button type="button" data-tgtpass="0">還不行</button></span>`;
  const p=box.querySelector('[data-sp="play"]');(p?p.closest('.ctrl'):box).after(d)}

/* ======================================================================
   三、用吉他操作今日練習
   只彈第 6 弦空弦（低音 E）讓它響著 → 下一段
   只彈第 1 弦空弦（高音 e）讓它響著 → 暫停／繼續
   必須是單獨、乾淨的一個音，而且有 1.5 秒倒數，刷和弦就會取消。
   ====================================================================== */
/* 回傳頻率和「不週期程度」：越接近 0 代表越像單獨一個乾淨的音 */
function yinX(buf,sr,th){const half=buf.length>>1,maxT=Math.min(half,Math.floor(sr/60)),d=new Float32Array(maxT);
  for(let t=1;t<maxT;t++){let s=0;for(let i=0;i<half;i++){const x=buf[i]-buf[i+t];s+=x*x}d[t]=s}
  d[0]=1;let run=0;for(let t=1;t<maxT;t++){run+=d[t];d[t]=d[t]*t/(run||1)}
  for(let t=Math.floor(sr/1000);t<maxT;t++){if(d[t]<th){while(t+1<maxT&&d[t+1]<d[t])t++;const a=d[t-1],b=d[t],c=d[t+1]??b,den=a+c-2*b;return {f:sr/(den?t+(a-c)/(2*den):t),ap:b}}}
  return null}
const RCMD=[{k:'next',hz:82.41,t:'下一段'},{k:'pause',hz:329.63,t:'暫停／繼續'}];
const Remote={on:false,bad:0,an:null,buf:null,timer:null,cand:null,since:0,arm:null,armT:0,cool:0,lastR:0,quiet:true,
  async start(){if(this.on)return true;try{const src=await Mic.get();this.an=ctx().createAnalyser();this.an.fftSize=2048;src.connect(this.an);this.buf=new Float32Array(2048)}catch(e){toast(MIC_MSG);return false}
    this.on=true;this.cand=null;this.arm=null;this.timer=setInterval(()=>this.tick(),40);this.paint();return true},
  stop(){this.on=false;clearInterval(this.timer);this.arm=null;this.paint()},
  /* 這些情況不聽指令：調音中（會彈空弦）、逐弦檢查中、網站正在放和弦伴奏（會聽到自己） */
  blocked(){const g=Sess.segs[Sess.i];if(!Sess.on)return '還沒開始';if(g&&g.k==='tune')return '調音中，調好 6 條弦會自動進下一段';if(Check.on)return '逐弦檢查中';
    if(SP.on&&SP.acc!=='click')return '網站正在放伴奏（改成「只給拍子」就能用）';return ''},
  tick(){const an=this.an;an.getFloatTimeDomainData(this.buf);let r=0;for(const x of this.buf)r+=x*x;r=Math.sqrt(r/this.buf.length);
    const now=performance.now();this.lastR=r;
    if(this.blocked()){this.cand=null;if(this.arm)this.cancel();this.paint();return}
    if(this.arm){/* 倒數中：聽到的不再是那一個乾淨的音（例如刷了和弦），連續兩次就取消 */
      if(r>=.015*SENS()){const y=yinX(this.buf,ctx().sampleRate,.12),same=y&&y.ap<.12&&Math.abs(1200*Math.log2(y.f/this.arm.hz))<60;this.bad=same?0:this.bad+1;
        if(this.bad>=2){this.cancel('偵測到你在彈別的，取消');return}}
      if(now-this.armT>=1500)this.fire();else this.paint();return}
    if(now<this.cool){if(r<.012*SENS())this.cool=now;return}
    if(r<.02*SENS()){this.cand=null;return}
    const y=yinX(this.buf,ctx().sampleRate,.1),hit=y&&y.ap<.08?RCMD.find(c=>Math.abs(1200*Math.log2(y.f/c.hz))<45):null;
    if(!hit){this.cand=null;return}
    if(!this.cand||this.cand.k!==hit.k){this.cand=hit;this.since=now;return}
    if(now-this.since>=700){this.arm=hit;this.armT=now;this.bad=0;this.cand=null;this.paint()}},
  fire(){const c=this.arm;this.arm=null;this.cool=performance.now()+2500;this.paint();
    if(c.k==='next'){toast('吉他指令：下一段');sessNext()}else{toast('吉他指令：'+(Sess.paused?'繼續':'暫停'));sessPause()}},
  cancel(msg){this.arm=null;this.cool=performance.now()+1200;if(msg)toast(msg);this.paint()},
  paint(){const el=$('#remoteBar');if(!el)return;if(!this.on){el.hidden=true;return}el.hidden=false;const bl=this.blocked();
    el.innerHTML=this.arm?`<span>即將：<b>${this.arm.t}</b>　<i class="rbar"><i style="width:${Math.min(100,(performance.now()-this.armT)/15)}%"></i></i></span><button type="button" data-remote="cancel">取消</button>`
      :`<span>${bl?`吉他操作暫停：${esc(bl)}`:'吉他操作中：只彈 <b>第 6 弦空弦</b> 讓它響著 → 下一段；只彈 <b>第 1 弦空弦</b> → 暫停／繼續'}</span>`}};
document.addEventListener('click',e=>{if(e.target.closest('[data-remote="cancel"]'))Remote.cancel('已取消')});
