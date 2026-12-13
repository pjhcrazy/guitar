/* 弦起：音階檢查與推弦檢查（麥克風） */
let SKP=store.get('gq-skill',{});
const Sk={on:false,mode:null,box:null,seq:[],i:0,st:'arm',base:.01,t0:0,fr:[],tEval:0,buf:null,msg:'',hold:0,last:0,id:null};
const noteName=m=>['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][((m%12)+12)%12]+(Math.floor(m/12)-1);
function skStop(){Sk.on=false;Wake.remove('skill');if(G3.ok)G3.focus(null);skRender()}
async function scaleCheck(box,id){Sk.box=box;if(!await Tuner.start()){box.innerHTML=`<p class="hint">${MIC_MSG}</p>`;return}
  Audio1.stopAll();const S=SCALES[id];Object.assign(Sk,{on:true,mode:'scale',id,seq:S.notes.slice().sort((a,b)=>a[3]-b[3]).map(n=>({i:n[0],f:n[1],m:OPEN[n[0]]+n[1],ord:n[3],ok:false})),i:0,st:'arm',base:.01,msg:'',buf:new Float32Array(2048)});
  if(G3.ok)G3.focus(Sk.seq[0].ord);Wake.add('skill');skRender();skLoop()}
async function bendCheck(box){Sk.box=box;if(!await Tuner.start()){box.innerHTML=`<p class="hint">${MIC_MSG}</p>`;return}
  Audio1.stopAll();Object.assign(Sk,{on:true,mode:'bend',hold:0,last:performance.now(),cents:null,done:false,buf:new Float32Array(2048)});Wake.add('skill');skRender();skLoop()}
function skRender(){const B=Sk.box;if(!B)return;
  if(Sk.mode==='scale'){const done=Sk.seq.length&&Sk.seq.every(n=>n.ok);
    B.innerHTML=`${Sk.on&&!done?`<p class="ck-now">彈第 <b>${Sk.i+1}</b> 個音：第 ${6-Sk.seq[Sk.i].i} 弦${Sk.seq[Sk.i].f?'第 '+Sk.seq[Sk.i].f+' 格':'空弦'}（${noteName(Sk.seq[Sk.i].m)}）</p><p class="hint" style="margin:0">${esc(Sk.msg||'一次彈一個音，讓它響清楚。')}</p>`:done?`<p class="ck-sum ok">全部正確！音階彈得很好。</p>`:''}
      <div class="sk-notes">${Sk.seq.map((n,k)=>`<span class="${n.ok?'ok':k===Sk.i&&Sk.on?'cur':''}">${n.ok?'✓':k+1}</span>`).join('')}</div>
      <div class="ctrl">${Sk.on&&!done?'<button type="button" data-sk="stop">停止</button>':`<button class="pri" type="button" data-sk="scale">${done?'再檢查一次':'麥克風檢查'}</button>`}</div>`}
  else if(Sk.mode==='bend'){const c=Sk.cents,pct=c===null?0:Math.max(0,Math.min(100,c/250*100));
    B.innerHTML=`<p class="ck-now">按第 3 弦第 7 格，撥弦後往上推到 <b>第 9 格的音</b>（${noteName(64)}）</p>
      <div class="bend"><div class="zone"></div><i style="left:${pct}%"></i></div><div class="bend-l"><span>沒推（${noteName(62)}）</span><span>半音</span><span>目標：全音</span></div>
      <p class="hint" style="margin:6px 0">${Sk.done?'<b style="color:var(--ok)">推到了！而且停得很穩。</b>':c===null?'撥弦後開始推。':c<170?`還差 ${Math.round(200-c)} 音分，再推高一點`:c>230?`推過頭了 ${Math.round(c-200)} 音分`:'就是這裡，停住！'}</p>
      <div class="ctrl">${Sk.on?'<button type="button" data-sk="stop">停止</button>':`<button class="pri" type="button" data-sk="bend">${Sk.done?'再試一次':'推弦檢查'}</button>`}</div>`}}
function skLoop(){if(!Sk.on)return;requestAnimationFrame(skLoop);const an=Tuner.an;an.getFloatTimeDomainData(Sk.buf);let r=0;for(const x of Sk.buf)r+=x*x;r=Math.sqrt(r/Sk.buf.length);const now=performance.now();
  if(Sk.mode==='bend'){const dt=now-Sk.last;Sk.last=now;let c=null;if(r>.01*SENS()){const f=yin(Sk.buf,ctx().sampleRate);if(f>200&&f<450)c=1200*Math.log2(f/mf(62))}
    if(c!==null&&c>-80&&c<400){Sk.cents=c;if(Math.abs(c-200)<=30){Sk.hold+=dt;if(Sk.hold>500&&!Sk.done){Sk.done=true;SKP.bend=today();store.set('gq-skill',SKP);chime();if(window.autoEval)autoEval()}}else Sk.hold=0}
    if(now-(Sk.lastPaint||0)>80){Sk.lastPaint=now;skRender()}if(Sk.done&&Sk.hold>900){Sk.on=false;Wake.remove('skill');skRender()}return}
  if(Sk.st==='cool'){if(now-Sk.tEval>350&&r<Math.max(.02,Sk.base*3))Sk.st='arm';return}
  if(Sk.st==='arm'){if(r<.05)Sk.base=Sk.base*.95+r*.05;if(r>Math.max(.025*SENS(),Sk.base*4)){Sk.st='rec';Sk.t0=now;Sk.fr=[]}return}
  const t=now-Sk.t0;if(t>60)Sk.fr.push(yin(Sk.buf,ctx().sampleRate));
  if(t>320){Sk.st='cool';Sk.tEval=now;const fs=Sk.fr.filter(x=>x>60&&x<1400).sort((a,b)=>a-b);if(fs.length<3){Sk.msg='聽不太清楚，再彈一次。';skRender();return}
    const m=12*Math.log2(fs[fs.length>>1]/440)+69,exp=Sk.seq[Sk.i];
    if(Math.abs(m-exp.m)<=.5){exp.ok=true;Sk.msg='';Sk.i++;if(Sk.i>=Sk.seq.length){SKP[Sk.id]=today();store.set('gq-skill',SKP);chime();skStop();if(window.autoEval)autoEval();return}if(G3.ok)G3.focus(Sk.seq[Sk.i].ord)}
    else Sk.msg=`你彈的是 ${noteName(Math.round(m))}，應該是 ${noteName(exp.m)}。`;skRender()}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-sk]');if(!b)return;const a=b.dataset.sk,box=b.closest('.skbox');
  if(a==='stop')skStop();else if(a==='scale')scaleCheck(box,G3.ov);else if(a==='bend')bendCheck(box)});
