/* 弦起：節奏準度測試。跟著節拍器每拍刷一下，用麥克風抓刷弦的時間點，算出快了還是慢了。 */
let RHY=store.get('gq-rhy',[]);
const Rhy={on:false,proc:null,onsets:[],clicks:[],sched:[],n:16,bpm:60,box:null};
/* 二階濾波器（RBJ 公式）：低通抓刷弦、帶通抓節拍器的嗶聲 */
function biquad(type,f,Q,sr){const w=2*Math.PI*f/sr,cs=Math.cos(w),al=Math.sin(w)/(2*Q);let b0,b1,b2;
  if(type==='lp'){b0=(1-cs)/2;b1=1-cs;b2=(1-cs)/2}else{b0=al;b1=0;b2=-al}const a0=1+al,a1=-2*cs,a2=1-al;
  const k=[b0/a0,b1/a0,b2/a0,a1/a0,a2/a0];let x1=0,x2=0,y1=0,y2=0;return x=>{const y=k[0]*x+k[1]*x1+k[2]*x2-k[3]*y1-k[4]*y2;x2=x1;x1=x;y2=y1;y1=y;return y}}
function rhyHTML(){return `<div class="ctrl">速度 <button type="button" data-rh="minus">−5</button><b data-rh="bpm">${PREF.rhyBpm||60}</b>BPM<button type="button" data-rh="plus">+5</button>
   <select data-rh="len" aria-label="長度"><option value="16">4 小節（16 拍）</option><option value="32">8 小節（32 拍）</option></select><button class="pri" type="button" data-rh="go">開始測試</button></div>
  <p class="hint" data-rh="stat">先數 4 拍預備，接著每一拍向下刷一次（任何和弦或空弦都可以）。用喇叭放節拍器最準；戴耳機的話，「穩定度」照樣準，「平均快慢」可能有固定誤差。</p>
  <div data-rh="out"></div>`}
function mountRhythm(box){box.innerHTML=rhyHTML();Rhy.box=box;const q=k=>box.querySelector(`[data-rh="${k}"]`);
  const setB=v=>{PREF.rhyBpm=Math.max(40,Math.min(160,v));savePref();q('bpm').textContent=PREF.rhyBpm};
  q('minus').addEventListener('click',()=>setB((PREF.rhyBpm||60)-5));q('plus').addEventListener('click',()=>setB((PREF.rhyBpm||60)+5));
  q('go').addEventListener('click',()=>Rhy.on?rhyStop(true):rhyStart(+q('len').value));
  rhyLast()}
function rhyLast(){const q=k=>Rhy.box.querySelector(`[data-rh="${k}"]`),r=RHY[RHY.length-1];if(r&&!Rhy.on)q('out').innerHTML=`<p class="hint">上一次：${r.bpm} BPM，平均誤差 ${r.mean} 毫秒，${r.miss?`漏了 ${r.miss} 拍`:'沒有漏拍'}（${r.d}）</p>`}
async function rhyStart(n){const q=k=>Rhy.box.querySelector(`[data-rh="${k}"]`);let src;
  try{src=await Mic.get()}catch(e){q('stat').textContent=MIC_MSG;return}
  Audio1.stopAll();const c=ctx(),sr=c.sampleRate;Object.assign(Rhy,{on:true,onsets:[],clicks:[],sched:[],n,bpm:PREF.rhyBpm||60});
  const lp1=biquad('lp',300,.707,sr),lp2=biquad('lp',300,.707,sr),bp=biquad('bp',1300,2,sr);
  const proc=c.createScriptProcessor(512,1,1);Rhy.proc=proc;let frames=0,t0=null;
  /* 快包絡 vs 慢包絡：聲音突然變大的那一刻才算一次刷弦或一聲嗶 */
  const fa=1-Math.exp(-1/(.004*sr)),sa=1-Math.exp(-1/(.12*sr));let fL=0,sL=0,fC=0,sC=0,floor=.003,lastL=-1,lastC=-1;
  proc.onaudioprocess=e=>{if(t0===null)t0=c.currentTime;const x=e.inputBuffer.getChannelData(0);
    for(let i=0;i<x.length;i++){const v=x[i],l=Math.abs(lp2(lp1(v))),b=Math.abs(bp(v)),t=t0+(frames+i)/sr;
      fL+=(l-fL)*fa;sL+=(l-sL)*sa;fC+=(b-fC)*fa;sC+=(b-sC)*sa;
      if(sL<floor*2)floor+=(sL-floor)*.0005;
      if(fL>sL*2.5&&fL>Math.max(.008*SENS(),floor*5)&&t-lastL>.1){Rhy.onsets.push(t);lastL=t}
      if(fC>sC*3&&fC>.004&&t-lastC>.2){Rhy.clicks.push(t);lastC=t}}
    frames+=x.length};
  src.connect(proc);const sink=c.createGain();sink.gain.value=0;proc.connect(sink).connect(c.destination);Rhy.sink=sink;
  Metro.start('rhy',{bpm:Rhy.bpm,beats:4,onSched:(s,t)=>Rhy.sched[s]=t,
    onVisual:s=>{if(s<4){q('stat').textContent='預備… '+(4-s);return}const k=s-4;q('stat').textContent=`刷！第 ${k+1} / ${n} 拍`;if(k>=n)setTimeout(()=>rhyStop(),60000/Rhy.bpm*.6)},
    onStop:()=>{if(Rhy.on)rhyStop(true)}});
  q('go').textContent='停止';q('out').innerHTML='';Wake.add('rhy')}
function rhyStop(cancel){if(!Rhy.on)return;Rhy.on=false;Wake.remove('rhy');try{Rhy.proc.disconnect();Rhy.sink.disconnect()}catch(e){}if(Metro.owner==='rhy')Metro.stop();
  const q=k=>Rhy.box.querySelector(`[data-rh="${k}"]`);q('go').textContent='開始測試';
  if(cancel){q('stat').textContent='已停止。';return}
  const bd=60/Rhy.bpm,S=Rhy.sched;
  /* 用預備拍時麥克風聽到的嗶聲，算出「節拍器聲音 → 麥克風」的延遲 */
  const lat=[];for(let s=0;s<4;s++){const t=S[s];const m=Rhy.clicks.filter(c=>c>t&&c<t+.25).sort((a,b)=>a-b)[0];if(m!==undefined)lat.push(m-t)}
  lat.sort((a,b)=>a-b);const heard=lat.length>=2,L=heard?lat[lat.length>>1]:.06;
  const offs=[];for(let k=0;k<Rhy.n;k++){const t=S[k+4]+L;const near=Rhy.onsets.filter(o=>Math.abs(o-t)<bd*.45).sort((a,b)=>a-b)[0];offs.push(near===undefined?null:Math.round((near-t)*1000))}
  const got=offs.filter(x=>x!==null),miss=offs.length-got.length;
  if(got.length<4){q('stat').textContent='幾乎沒有聽到刷弦聲。靠近麥克風一點、刷大聲一點再試一次。';return}
  const mean=Math.round(got.reduce((a,b)=>a+Math.abs(b),0)/got.length),bias=Math.round(got.reduce((a,b)=>a+b,0)/got.length),sd=Math.round(Math.sqrt(got.reduce((a,b)=>a+(b-bias)**2,0)/got.length));
  const grade=mean<=30?'非常穩':mean<=60?'不錯':mean<=100?'還可以，再多練':'還不穩，先放慢速度';
  const tend=!heard?'':bias>20?`整體偏慢（拖拍）約 ${bias} 毫秒，試著刷早一點。`:bias<-20?`整體偏快（搶拍）約 ${-bias} 毫秒，放鬆、等節拍器。`:'沒有明顯偏快或偏慢。';
  RHY.push({d:today(),bpm:Rhy.bpm,mean,sd,miss,n:Rhy.n});RHY=RHY.slice(-60);store.set('gq-rhy',RHY);
  const W=600,H=170,mid=H/2,sc=v=>mid-Math.max(-150,Math.min(150,v))/150*(mid-14),x=k=>24+k*(W-48)/(Rhy.n-1);
  const svg=`<svg viewBox="0 0 ${W} ${H}" class="rhy" role="img" aria-label="每一拍的快慢"><rect x="0" y="${sc(40)}" width="${W}" height="${sc(-40)-sc(40)}" fill="var(--ok)" opacity=".12"/><line x1="0" x2="${W}" y1="${mid}" y2="${mid}" stroke="currentColor" opacity=".35"/>
    <text x="4" y="14" font-size="12" fill="currentColor" opacity=".6">慢 150ms</text><text x="4" y="${H-4}" font-size="12" fill="currentColor" opacity=".6">快 150ms</text>
    ${offs.map((v,k)=>v===null?`<text x="${x(k)}" y="${mid+5}" font-size="16" text-anchor="middle" fill="var(--bad)">×</text>`:`<circle cx="${x(k)}" cy="${sc(v)}" r="6" fill="${Math.abs(v)<=40?'var(--ok)':Math.abs(v)<=80?'var(--acc)':'var(--bad)'}"><title>第 ${k+1} 拍 ${v>0?'+':''}${v} ms</title></circle>`).join('')}</svg>`;
  q('stat').textContent='';
  q('out').innerHTML=`<div class="rhy-sum"><div><b>${mean}</b><small>平均誤差（毫秒）</small></div><div><b>${sd}</b><small>穩定度（越小越穩）</small></div><div><b>${miss}</b><small>漏拍</small></div></div>
    <p style="margin:8px 0"><b>${grade}。</b>${tend}${heard?'':'沒聽到節拍器的聲音（可能戴著耳機），所以快慢可能有固定誤差，看穩定度就好。'}</p>${svg}
    <p class="hint">綠色帶是 ±40 毫秒，點在帶子裡就很準。上面是太慢、下面是太快，× 是那一拍沒聽到刷弦。</p>`;
  addMin(Rhy.n*bd/60);if(window.renderProgress)renderProgress();if(window.autoEval)autoEval()}
