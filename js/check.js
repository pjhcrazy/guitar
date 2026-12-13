/* 弦起：逐弦檢查。按好和弦後一條一條撥，用麥克風判斷每條弦有沒有響對。 */
const Check={on:false,chord:null,i:0,res:[],st:'idle',base:.01,t0:0,frames:[],tEval:0,buf:null,box:null};
function ckExpect(i){const f=CH[Check.chord].f[i];return f<0?'不該響（輕輕撥一下，應該沒聲音）':f===0?'空弦':`按第 ${f} 格`}
function ckRender(msg){const B=Check.box;if(!B)return;const c=Check.chord,done=Check.i>=6;
  const row=i=>{const r=Check.res[i],cur=i===Check.i&&Check.on;return `<li class="${r?r.ok?'ok':'bad':''} ${cur?'cur':''}"><i>${r?r.ok?'✓':'!':cur?'▶':6-i}</i><span><b>第 ${6-i} 弦</b>　${esc(ckExpect(i))}${r?`<br><small>${esc(r.msg)}</small>`:''}</span></li>`};
  const bad=Check.res.filter(r=>r&&!r.ok).length;
  B.innerHTML=`${done?`<p class="ck-sum ${bad?'bad':'ok'}">${bad?`有 ${bad} 條弦要調整，照下面的提示改，再檢查一次。`:'6 條弦都正確，這個和弦按得很乾淨！'}</p>`:Check.on?`<p class="ck-now">撥 <b>第 ${6-Check.i} 弦</b>：${esc(ckExpect(Check.i))}</p><p class="hint" style="margin:0">${esc(msg||'撥一下，讓它響大約 1 秒。')}</p>`:''}
    <ul class="ck">${[0,1,2,3,4,5].map(row).join('')}</ul>
    <div class="ctrl">${Check.on&&!done?'<button type="button" data-ck="redo">重撥上一條</button><button type="button" data-ck="skip">跳過這條</button><button type="button" data-ck="stop">停止</button>':`<button class="pri" type="button" data-ck="start">${done?'再檢查一次':'開始逐弦檢查'}</button>`}</div>`}
async function ckStart(box){
  Check.box=box||Check.box;if(!G3.chord){toast('先選一個和弦');return}
  Audio1.stopAll();
  if(!await Tuner.start()){Check.box.innerHTML=`<p class="hint">這個環境無法使用麥克風。請到你自己的網址（例如 GitHub Pages）開啟，並允許使用麥克風。</p><div class="ctrl"><button class="pri" type="button" data-ck="start">再試一次</button></div>`;return}
  Object.assign(Check,{on:true,chord:G3.chord,i:0,res:[],st:'arm',base:.01,buf:new Float32Array(2048)});
  if(G3.ok){G3.mark();G3.mark(0,'now');if(G3.view!=='close')G3.go('close')}
  ckRender();Wake.add('check');ckLoop()}
let CKP=store.get('gq-ckpass',{});
function ckStop(){Check.on=false;Wake.remove('check');
  if(Check.i>=6&&Check.res.length===6&&Check.res.every(r=>r&&r.ok)){CKP[Check.chord]=today();store.set('gq-ckpass',CKP);if(window.autoEval)autoEval()}
  ckRender()}
function ckNext(){Check.i++;Check.st='cool';Check.tEval=performance.now();if(Check.i>=6){ckStop();return}if(G3.ok)G3.mark(Check.i,'now',true);ckRender()}
function ckLoop(){if(!Check.on)return;requestAnimationFrame(ckLoop);
  if(G3.chord!==Check.chord){ckStop();return}
  const an=Tuner.an;an.getFloatTimeDomainData(Check.buf);let r=0;for(const x of Check.buf)r+=x*x;r=Math.sqrt(r/Check.buf.length);const now=performance.now();
  if(Check.st==='cool'){if(now-Check.tEval>700&&r<Math.max(.02,Check.base*2.5))Check.st='arm';return}
  if(Check.st==='arm'){if(r<.05)Check.base=Check.base*.95+r*.05;if(r>Math.max(.03*SENS(),Check.base*4)){Check.st='rec';Check.t0=now;Check.frames=[]}return}
  const t=now-Check.t0;Check.frames.push({t,r,f:t>70&&t<450?yin(Check.buf,ctx().sampleRate):-1});
  if(t>650)ckEval()}
function ckEval(){const i=Check.i,F=Check.frames,f=CH[Check.chord].f[i];
  const peak=Math.max(...F.filter(x=>x.t<200).map(x=>x.r),1e-6),lateA=F.filter(x=>x.t>450).map(x=>x.r),late=lateA.length?lateA.reduce((a,b)=>a+b,0)/lateA.length:0,sus=late/peak;
  const fs=F.map(x=>x.f).filter(x=>x>60&&x<1400).sort((a,b)=>a-b),fm=fs.length>=3?fs[fs.length>>1]:null;
  let res;
  if(f<0){res=fm&&sus>.25?{ok:false,msg:'這條弦不該響。刷的時候避開它，或讓旁邊按弦的手指輕輕碰住它，讓它不出聲。'}:{ok:true,msg:'沒有響，很好。'}}
  else{const exp=mf(OPEN[i]+f);
    if(!fm||sus<.12)res={ok:false,msg:'悶音：聲音很快就斷了。檢查有沒有其他手指碰到這條弦；有按的話，指尖要立起來、按在靠近琴格金屬條的地方。'};
    else{const cents=1200*Math.log2(fm/exp),c=((cents%1200)+1800)%1200-600;
      if(Math.abs(c)<=60)res={ok:true,msg:'聲音清楚。'};
      else if(f>0&&Math.abs(cents+f*100)<60)res={ok:false,msg:`聽起來是空弦：第 ${f} 格沒按到，或按的力氣不夠。`};
      else if(Math.abs(c)<110)res={ok:false,msg:'音有點偏，可能是吉他還沒調準，先用調音器把這條弦調好。'};
      else if(Math.abs(cents)<=350){const sm=Math.round(cents/100);res={ok:false,msg:`音高差了 ${sm>0?'+':''}${sm} 個半音，可能按到第 ${f+sm} 格，應該是第 ${f} 格。`}}
      else{Check.st='cool';Check.tEval=performance.now();ckRender('聽不太出來，再撥一次這條弦。');return}}}
  Check.res[i]=res;if(G3.ok)G3.mark(i,res.ok?'ok':'bad');ckNext()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ck]');if(!b)return;const a=b.dataset.ck,box=b.closest('.ckbox');
  if(a==='start')ckStart(box);
  else if(a==='stop')ckStop();
  else if(a==='skip'){Check.res[Check.i]=null;if(G3.ok)G3.mark(Check.i,null);ckNext()}
  else if(a==='redo'&&Check.i>0){if(G3.ok)G3.mark(Check.i,null);Check.i--;Check.res[Check.i]=null;if(G3.ok)G3.mark(Check.i,'now');Check.st='cool';Check.tEval=performance.now();ckRender()}});
