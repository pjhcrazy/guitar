/* 弦起：共用工具（儲存、聲音、和弦圖、螢幕常亮、提示訊息） */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const dkey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>dkey(new Date());
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const FC={1:'#ff7a3d',2:'#2f7cf6',3:'#1fa36a',4:'#9a5cf0',T:'#8b8178'};
const FT={1:'#1b0d05',2:'#fff',3:'#fff',4:'#fff',T:'#fff'};
const FN={1:'食指',2:'中指',3:'無名指',4:'小指'};
const PREF=Object.assign({remote:false,level:'basic',lefty:false,stand:false,auto:true,sens:'mid',goalDays:5,goalMin:15,crawlBpm:60,durs:SEGS.map(s=>s.min),caBpm:60,caEvery:4,strumBpm:60,demo:true},store.get('gq-pref',{}));
const savePref=()=>store.set('gq-pref',PREF);

/* ---------- 聲音 ---------- */
let AC=null;
const IS_IOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const IS_APP=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
/* iPhone 的靜音開關會把網頁聲音關掉；新版 Safari 可以設定成「播放」類型而不受影響 */
const ctx=()=>{if(!AC){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}AC=new (window.AudioContext||window.webkitAudioContext)();
    if(IS_IOS&&!navigator.audioSession&&!sessionStorage.getItem('gq-mute-hint')){try{sessionStorage.setItem('gq-mute-hint','1')}catch(e){}setTimeout(()=>toast('聽不到聲音的話，檢查 iPhone 側邊的靜音開關'),300)}}
  if(AC.state==='suspended')AC.resume();return AC};
/* 請瀏覽器長期保存這個網站的資料（避免被自動清掉） */
async function askPersist(){try{if(navigator.storage&&navigator.storage.persist&&!(await navigator.storage.persisted()))await navigator.storage.persist()}catch(e){}}
const PRIV_MIC='聲音只在你的裝置上即時分析，不會錄下或上傳。';
const OPEN=[40,45,50,55,59,64];
const mf=m=>440*2**((m-69)/12);
function pluck(freq,t,dur=2,vol=.35){
  const c=ctx(),sr=c.sampleRate,N=Math.max(2,Math.round(sr/freq)),len=Math.floor(sr*dur);
  const b=c.createBuffer(1,len,sr),d=b.getChannelData(0);
  for(let i=0;i<N;i++)d[i]=Math.random()*2-1;
  for(let i=N;i<len;i++)d[i]=.4985*(d[i-N]+d[i-N+1]);
  const s=c.createBufferSource(),g=c.createGain();s.buffer=b;g.gain.value=vol;
  s.connect(g).connect(c.destination);s.start(t);return s;
}
/* 下刷：粗到細；上刷：細到粗、只刷高音 4 條 */
function strum(fr,t0,vol=.22,out,up){const c=ctx();let t=t0??c.currentTime+.02;
  const idx=up?[5,4,3,2]:[0,1,2,3,4,5];
  idx.forEach(i=>{const f=fr[i];if(f>=0){const s=pluck(mf(OPEN[i]+f),t,up?1.4:2.2,up?vol*.75:vol);if(out)out.push(s);t+=up?.022:.03}})}
/* 悶音刷弦：每條弦很快就被手掌止住 */
function strumMuted(fr,t,vol=.2){fr.forEach((f,i)=>{if(f>=0)pluck(mf(OPEN[i]+f),t+i*.008,.16,vol)})}
/* 切音：短促的「恰」（雜訊加低頻敲擊） */
function chuck(t,vol=.5){const c=ctx(),n=Math.floor(c.sampleRate*.06),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(n*.18));
  const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=1800;f.Q.value=.8;g.gain.value=vol;s.connect(f).connect(g).connect(c.destination);s.start(t)}
/* 滑音、推弦、揉弦：用可以連續改變音高的合成聲；pts=[[相對秒數, 頻率], ...] */
function glide(pts,t0,dur=1.8,vol=.18,vib=0){const c=ctx(),o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';f.type='lowpass';f.frequency.value=2200;
  o.frequency.setValueAtTime(pts[0][1],t0);pts.slice(1).forEach(([dt,fr])=>o.frequency.linearRampToValueAtTime(fr,t0+dt));
  if(vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=5.5;lg.gain.value=pts[pts.length-1][1]*.012;l.connect(lg).connect(o.frequency);l.start(t0+vib);l.stop(t0+dur)}
  g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(vol,t0+.01);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);o.connect(f).connect(g).connect(c.destination);o.start(t0);o.stop(t0+dur+.05)}
/* 泛音：像鈴聲一樣的純音 */
function bell(fr,t,vol=.25,dur=2.2){const c=ctx(),o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=fr;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(c.destination);o.start(t);o.stop(t+dur+.05)}
/* 麥克風靈敏度：低＝門檻提高（環境吵時用），高＝門檻降低（聲音小時用） */
const SENS=()=>({low:1.7,mid:1,high:.55}[PREF.sens]||1);
function click(t,acc,vol=.6){const c=ctx(),o=c.createOscillator(),g=c.createGain();o.frequency.value=acc?1600:1000;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+.06);o.connect(g).connect(c.destination);o.start(t);o.stop(t+.07)}
function chime(){const c=ctx(),t=c.currentTime+.02;[[880,0],[1320,.18]].forEach(([f,d])=>{const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(.35,t+d+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d+.6);o.connect(g).connect(c.destination);o.start(t+d);o.stop(t+d+.65)})}

/* ---------- 和弦圖（左撇子模式會左右翻轉） ---------- */
function chordSVG(name){
  const c=CH[name],fr=c.f,pos=fr.filter(x=>x>0),maxF=Math.max(4,...pos),L=PREF.lefty;
  const X=i=>22+(L?5-i:i)*17,Y=f=>34+f*22;let s=`<svg viewBox="0 0 129 ${Y(maxF)+10}" role="img" aria-label="${esc(name)} 和弦圖">`;
  s+=`<line x1="22" y1="34" x2="107" y2="34" stroke="currentColor" stroke-width="5"/>`;
  for(let f=1;f<=maxF;f++)s+=`<line x1="22" y1="${Y(f)}" x2="107" y2="${Y(f)}" stroke="currentColor" stroke-opacity=".35"/>`;
  for(let i=0;i<6;i++)s+=`<line x1="${X(i)}" y1="34" x2="${X(i)}" y2="${Y(maxF)}" stroke="currentColor" stroke-opacity=".6"/>`;
  if(c.barre)s+=`<rect x="15" y="${Y(c.barre)-18}" width="99" height="14" rx="7" fill="${FC[1]}"/><text x="${L?107:22}" y="${Y(c.barre)-7.5}" font-size="10" font-weight="700" text-anchor="middle" fill="${FT[1]}">1</text>`;
  fr.forEach((f,i)=>{
    if(f<0)s+=`<text x="${X(i)}" y="24" font-size="13" text-anchor="middle" fill="currentColor">×</text>`;
    else if(f===0)s+=`<circle cx="${X(i)}" cy="19" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/>`;
    else if(!(c.barre&&f===c.barre))s+=`<circle cx="${X(i)}" cy="${Y(f)-11}" r="7.5" fill="${FC[c.g[i]]}"/><text x="${X(i)}" y="${Y(f)-7.5}" font-size="10" font-weight="700" text-anchor="middle" fill="${FT[c.g[i]]}">${c.g[i]}</text>`;
  });
  return s+'</svg>';
}
function chordSteps(name){
  const c=CH[name],out=[];
  if(c.barre)out.push([1,`食指平放，橫按第 ${c.barre} 格的所有弦`]);
  c.f.map((f,i)=>({f,i,g:c.g[i]})).filter(o=>o.f>0&&!(c.barre&&o.f===c.barre)).sort((a,b)=>a.g-b.g).forEach(o=>out.push([o.g,`${FN[o.g]}按第 ${6-o.i} 弦第 ${o.f} 格`]));
  const op=c.f.map((f,i)=>f===0?6-i:0).filter(Boolean),mu=c.f.map((f,i)=>f<0?6-i:0).filter(Boolean);
  if(op.length)out.push(['○',`第 ${op.join('、')} 弦彈空弦，手指不要碰到`]);
  if(mu.length)out.push(['×',`第 ${mu.join('、')} 弦不彈`]);
  out.push(['T','拇指放在琴頸後面中間，大約在中指的正後方']);
  return out;
}
const legendHTML=()=>[1,2,3,4].map(k=>`<span><i style="background:${FC[k]}"></i>${k} ${FN[k]}</span>`).join('')+`<span><i style="background:${FC.T}"></i>拇指</span>`;

/* ---------- 螢幕常亮（練習中不讓手機螢幕變暗） ---------- */
const Wake={lock:null,why:new Set(),
  async add(r){this.why.add(r);if(this.lock||!('wakeLock' in navigator))return;try{this.lock=await navigator.wakeLock.request('screen');this.lock.addEventListener('release',()=>{this.lock=null})}catch(e){}},
  remove(r){this.why.delete(r);if(!this.why.size&&this.lock){this.lock.release().catch(()=>{});this.lock=null}}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Wake.why.size&&!Wake.lock){const r=[...Wake.why][0];Wake.why.delete(r);Wake.add(r)}});

/* ---------- 提示訊息 ---------- */
let toastT=null;
function toast(msg){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)}
  t.textContent=msg;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2200)}

/* ---------- 所有會出聲的東西一次只開一個 ---------- */
const Audio1={stoppers:{},reg(k,fn){this.stoppers[k]=fn},stopAll(except){Object.entries(this.stoppers).forEach(([k,fn])=>{if(k!==except)fn()})}};

/* ---------- 練習時間紀錄 ---------- */
let LOG=store.get('gq-log',{});
function addMin(m){if(!(m>0))return;const k=today();LOG[k]=(LOG[k]||0)+m;store.set('gq-log',LOG);if(window.renderLog)renderLog()}

/* 譜上的和弦名稱 → 和弦庫裡的和弦；找不到回傳 null */
function resolveChord(n){if(!n)return null;n=String(n).trim();if(CH[n])return n;if(ALIAS[n])return ALIAS[n];
  const base=n.split('/')[0];if(CH[base])return base;if(ALIAS[base])return ALIAS[base];
  const m=base.match(/^([A-G][#b]?)(m(?!aj))?/);if(m){const t=m[1]+(m[2]||'');if(CH[t])return t;if(ALIAS[t])return ALIAS[t]}
  return null}
