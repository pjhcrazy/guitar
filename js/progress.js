/* 弦起：練習紀錄、弱點建議、錄音回放、備份 */
function renderLog(){const days=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);days.push(d)}
  const vals=days.map(d=>LOG[dkey(d)]||0),mx=Math.max(15,...vals),wk='日一二三四五六';
  $('#bars').innerHTML=days.map((d,i)=>`<div class="${i===6?'t':''}"><b>${Math.round(vals[i])}</b><i style="height:${vals[i]/mx*100}%"></i>${i===6?'今天':'週'+wk[d.getDay()]}</div>`).join('');
  $('#stToday').textContent=Math.round(LOG[today()]||0)+' 分';$('#stStreak').textContent=streak()+' 天';renderWeek()}
function renderWeek(){const el=$('#weekGoal');if(!el)return;const d0=new Date(),wd=(d0.getDay()+6)%7,days=[];for(let k=0;k<7;k++){const d=new Date();d.setDate(d0.getDate()-wd+k);days.push(d)}
  const mins=days.map(d=>LOG[dkey(d)]||0),okN=mins.filter(m=>m>=PREF.goalMin).length,met=okN>=PREF.goalDays;
  el.innerHTML=`<div class="wk-h"><b>本週目標</b><span class="${met?'ok':''}">${okN} / ${PREF.goalDays} 天${met?'，達成！':''}</span></div><div class="wk">${days.map((d,k)=>`<span class="${mins[k]>=PREF.goalMin?'ok':mins[k]>0?'part':''} ${k===wd?'td':''}" title="${Math.round(mins[k])} 分鐘"><i></i>${'一二三四五六日'[k]}</span>`).join('')}</div><small class="hint">每天至少 ${PREF.goalMin} 分鐘算一天。可以在設定裡改。</small>`}
function streak(){let s=0;const d=new Date();if(!(LOG[dkey(d)]>0))d.setDate(d.getDate()-1);while(LOG[dkey(d)]>0){s++;d.setDate(d.getDate()-1)}return s}

/* 手動計時 */
let lgOn=false,lgT0=0,lgTimer=null;
function initLogTimer(){
  $('#lgStart').addEventListener('click',()=>{lgOn=!lgOn;
    if(lgOn){lgT0=Date.now();Wake.add('log');lgTimer=setInterval(()=>{const s=Math.floor((Date.now()-lgT0)/1000);$('#clock').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')},500);$('#lgStart').textContent='停止並記錄';$('#lgMsg').textContent='計時中…'}
    else{clearInterval(lgTimer);Wake.remove('log');const m=(Date.now()-lgT0)/60000;addMin(m);$('#lgMsg').textContent='已記錄 '+m.toFixed(1)+' 分鐘到今天。';$('#clock').textContent='00:00';$('#lgStart').textContent='開始練習'}});
}

/* 弱點建議 */
function suggestions(){const out=[],cur=curLesson(),LST=store.get('gq-lstart',{});
  Object.entries(trBest).filter(([k,v])=>v<30).sort((a,b)=>a[1]-b[1]).slice(0,2).forEach(([k,v])=>out.push({t:`${k} 一分鐘最佳只有 ${v} 次（目標 30），今天用「跟拍換和弦」慢速多練幾輪。`,act:'ca',seq:k.split(' ↔ ')}));
  Object.entries(CAH).forEach(([k,a])=>{const l=a[a.length-1];if(l&&l.every>=8&&a.length>=3)out.push({t:`${k} 你已經在每 8 拍換的設定練了 ${a.length} 次，可以試試每 4 拍換。`,act:'ca',seq:k.split(' → ')})});
  const lr=RHY[RHY.length-1];if(lr&&(lr.mean>60||lr.miss))out.push({t:`上次節奏測試平均誤差 ${lr.mean} 毫秒${lr.miss?`、漏了 ${lr.miss} 拍`:''}。先降到 ${Math.max(40,lr.bpm-10)} BPM 練穩，再慢慢加回來。`,act:'rhy'});
  if(LST[cur]){const days=Math.round((new Date(today())-new Date(LST[cur]))/864e5);if(days>=6)out.push({t:`第 ${cur+1} 課已經練了 ${days} 天。卡關很正常：試試把練習曲調到 50% 慢速，或回頭複習上一課。`,act:'learn'})}
  if(!LOG[today()]&&streak()===0)out.push({t:'今天還沒練。就算只有 5 分鐘也好，先從「今日練習」開始。',act:'practice'});
  if(!out.length)out.push({t:Object.keys(trBest).length?'目前沒有明顯的弱點，照「今日練習」繼續就好。':'做一次「一分鐘自我測驗」，就能找出要加強的和弦組合。',act:Object.keys(trBest).length?'practice':'test'});
  return out.slice(0,3)}
function sugHTML(){return suggestions().map((s,i)=>`<div><span>${esc(s.t)}</span><button type="button" data-sug="${i}">${{ca:'去練',learn:'看課程',practice:'開始練習',test:'去測驗',rhy:'去測試'}[s.act]}</button></div>`).join('')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-sug]');if(!b)return;const s=suggestions()[+b.dataset.sug];
  if(s.act==='ca'){location.hash='tools';setTimeout(()=>{toolsCA=mountChangeAlong($('#caTools'),{seq:s.seq});$('#caTools').scrollIntoView()},50)}
  else if(s.act==='test'){location.hash='tools';setTimeout(()=>$('#testCard').scrollIntoView(),50)}
  else if(s.act==='rhy'){location.hash='tools';setTimeout(()=>$('#rhyCard').scrollIntoView(),50)}else location.hash=s.act});

function renderProgress(){if(window.renderCards)renderCards();
  $('#sugProg').innerHTML=sugHTML();if($('#sugHome'))$('#sugHome').innerHTML=sugHTML();
  const rows=[...Object.entries(TRH).map(([k,a])=>[k+'（一分鐘）',a.map(x=>x.n),30]),...Object.entries(CAH).map(([k,a])=>[k+'（跟拍）',a.map(x=>x.bpm),Math.max(...a.map(x=>x.bpm))]),...(RHY.length?[['節奏誤差（毫秒）',RHY.map(x=>x.mean),150]]:[])];
  $('#pairHist').innerHTML=rows.length?rows.map(([k,v,mx])=>{const m=Math.max(mx,...v);return `<div><span>${esc(k)}</span><span class="sp">${v.slice(-14).map(x=>`<i style="height:${x/m*100}%" title="${x}"></i>`).join('')}</span><b>${v[v.length-1]}</b></div>`}).join(''):'<p class="hint">做過一分鐘自我測驗或跟拍換和弦之後，這裡會畫出每組和弦的進步。一分鐘測驗顯示次數，跟拍顯示 BPM。</p>';
}

/* ---------- 錄音回放（存在瀏覽器的 IndexedDB） ---------- */
const RecDB={db:null,open(){return new Promise((res,rej)=>{if(this.db)return res(this.db);let r;try{r=indexedDB.open('xianqi',1)}catch(e){return rej(e)}
    r.onupgradeneeded=()=>r.result.createObjectStore('recs',{keyPath:'id'});r.onsuccess=()=>{this.db=r.result;res(this.db)};r.onerror=()=>rej(r.error)})},
  async all(){const db=await this.open();return new Promise(res=>{const out=[];db.transaction('recs').objectStore('recs').openCursor().onsuccess=e=>{const c=e.target.result;if(c){out.push(c.value);c.continue()}else res(out.sort((a,b)=>b.id-a.id))}})},
  async put(v){const db=await this.open();return new Promise(res=>{const tx=db.transaction('recs','readwrite');tx.objectStore('recs').put(v);tx.oncomplete=res})},
  async del(id){const db=await this.open();return new Promise(res=>{const tx=db.transaction('recs','readwrite');tx.objectStore('recs').delete(id);tx.oncomplete=res})}};
let recMR=null,recChunks=[],recT0=0,recTimer=null,recURLs=[];
async function recToggle(){
  if(recMR){recMR.stop();return}
  try{const st=await navigator.mediaDevices.getUserMedia({audio:true});const mt=['audio/webm','audio/mp4','audio/ogg'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t));
    recMR=new MediaRecorder(st,mt?{mimeType:mt}:undefined);recChunks=[];recMR.ondataavailable=e=>recChunks.push(e.data);
    recMR.onstop=async()=>{st.getTracks().forEach(t=>t.stop());clearInterval(recTimer);Wake.remove('rec');const blob=new Blob(recChunks,{type:recMR.mimeType});const dur=(Date.now()-recT0)/1000;recMR=null;
      $('#recBtn').textContent='開始錄音';$('#recState').textContent='';
      await RecDB.put({id:Date.now(),date:today(),label:$('#recLabel').value.trim()||('第 '+(curLesson()+1)+' 課 '+LS[curLesson()].t),dur,blob});renderRecs();toast('錄音已儲存')};
    recMR.start();recT0=Date.now();Wake.add('rec');$('#recBtn').textContent='停止並儲存';recTimer=setInterval(()=>{const s=Math.floor((Date.now()-recT0)/1000);$('#recState').textContent='錄音中 '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0')},500)}
  catch(e){$('#recState').textContent='這個環境無法使用麥克風。把網站放到自己的網址（例如 GitHub Pages）或下載後用 Chrome 開啟就能錄音。'}}
async function renderRecs(){let list=[];try{list=await RecDB.all()}catch(e){$('#recList').innerHTML='<li>這個瀏覽器無法儲存錄音。</li>';return}
  recURLs.forEach(u=>URL.revokeObjectURL(u));recURLs=[];
  $('#recList').innerHTML=list.length?list.map(r=>{const u=URL.createObjectURL(r.blob);recURLs.push(u);return `<li><div class="rh"><b>${esc(r.label)}</b><span class="hint">${esc(r.date)} · ${Math.round(r.dur)} 秒 <button type="button" data-rdel="${r.id}" style="min-height:34px;padding:0 10px;margin-left:6px">刪除</button></span></div><audio controls preload="none" src="${u}"></audio></li>`}).join(''):'<li class="hint">還沒有錄音。每週錄一次同一首曲子，放在一起聽最有感。</li>'}
let delArm=null;
document.addEventListener('click',async e=>{const b=e.target.closest('[data-rdel]');if(!b)return;const id=+b.dataset.rdel;
  if(delArm!==id){delArm=id;b.textContent='再按一次刪除';setTimeout(()=>{if(delArm===id){delArm=null;b.textContent='刪除'}},3000);return}
  delArm=null;await RecDB.del(id);renderRecs()});

/* ---------- 備份與匯入 ---------- */
const BK=['gq-done2','gq-log','gq-tr','gq-trh','gq-cah','gq-pref','gq-lstart','gq-mysongs','gq-rhy','gq-ckpass','gq-tuned','gq-skill','gq-ear','gq-tour','gq-cards','gq-target'];
function backupText(){const o={app:'xianqi',v:3,date:today()};BK.forEach(k=>o[k]=store.get(k,null));return JSON.stringify(o)}
function markBk(){store.set('gq-lastbk',Date.now());bkState()}
function hasData(){return (store.get('gq-done2',[])||[]).length>0||Object.keys(store.get('gq-log',{})||{}).length>0||(store.get('gq-mysongs',[])||[]).length>0}
async function bkState(){const el=$('#bkState');if(!el)return;let p=null;try{if(navigator.storage&&navigator.storage.persisted)p=await navigator.storage.persisted()}catch(e){}
  const t=store.get('gq-lastbk',0),d=t?Math.floor((Date.now()-t)/864e5):null;
  el.innerHTML=(t?`上次備份：${d===0?'今天':d+' 天前'}`:'還沒備份過')+'　·　'+(p?'瀏覽器已同意長期保存資料':IS_IOS&&!IS_APP?'<b>iPhone 提醒：</b>用 Safari 開、超過 7 天沒打開，資料可能被自動清掉。建議「分享 → 加入主畫面」，從主畫面開就不會被清':'瀏覽器沒有保證長期保存，記得定期備份')}
/* 久沒備份、或 iPhone Safari 沒加到主畫面，溫和提醒一次 */
function nudge(html,key){const n=$('#nudge');if(!n||sessionStorage.getItem('gq-nudged'))return;try{sessionStorage.setItem('gq-nudged','1')}catch(e){}
  n.innerHTML=`<span>${html}</span><span class="ctrl"><button class="pri" type="button" data-nudge="go">去備份</button><button type="button" data-nudge="later">之後再說</button></span>`;n.hidden=false;
  n.onclick=e=>{const b=e.target.closest('[data-nudge]');if(!b)return;n.hidden=true;store.set('gq-nudge-'+key,Date.now());if(b.dataset.nudge==='go'){location.hash='#prefs';setTimeout(()=>{const k=$('#bkState');if(k)k.scrollIntoView({behavior:'smooth',block:'center'})},250)}}}
function backupNudge(){if(!hasData())return;const now=Date.now(),t=store.get('gq-lastbk',0),snooze=k=>now-store.get('gq-nudge-'+k,0)<7*864e5;
  if(IS_IOS&&!IS_APP&&!snooze('ios'))return nudge('用 iPhone Safari 練習時，超過 7 天沒打開網站，紀錄可能被 Safari 自動清掉。建議加到主畫面，並先備份一次。','ios');
  if(now-t>14*864e5&&!snooze('bk'))nudge(t?'已經超過兩週沒備份練習紀錄了。':'你的練習紀錄只存在這個瀏覽器裡，建議備份一次，換手機或清除資料時才不會不見。','bk')}
function initBackup(){askPersist().then(bkState);setTimeout(backupNudge,2500);
  $('#bkDown').addEventListener('click',()=>{try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([backupText()],{type:'application/json'}));a.download='xianqi-backup-'+today()+'.json';document.body.appendChild(a);a.click();a.remove();markBk();toast('已下載備份檔（如果沒反應，請用「複製備份文字」）')}catch(e){toast('無法下載，請用「複製備份文字」')}});
  $('#bkCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(backupText());markBk();toast('備份文字已複製，貼到記事本存起來')}catch(e){$('#bkIn').value=backupText();toast('無法自動複製，已把備份文字放進下面的框框，請手動複製')}});
  let arm=false;
  $('#bkLoad').addEventListener('click',()=>{let o;try{o=JSON.parse($('#bkIn').value)}catch(e){toast('看不懂這段文字，請貼上完整的備份');return}
    if(o.app!=='xianqi'){toast('這不是弦起的備份');return}
    if(!arm){arm=true;$('#bkLoad').textContent='再按一次確認（會覆蓋目前的紀錄）';setTimeout(()=>{arm=false;$('#bkLoad').textContent='匯入備份'},4000);return}
    BK.forEach(k=>{if(o[k]!==null&&o[k]!==undefined)store.set(k,o[k])});toast('已匯入，重新整理頁面中…');setTimeout(()=>location.reload(),900)});
}
