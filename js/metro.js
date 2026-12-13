/* 弦起：共用節拍引擎。節拍器、爬格子、跟拍換和弦、刷法練習器都用它。 */
const Metro={on:false,owner:'',bpm:60,beats:4,sub:1,step:0,next:0,timer:null,q:[],opt:{},
  start(owner,o){Audio1.stopAll('metro');if(this.on)this.stop();
    Object.assign(this,{owner,bpm:o.bpm||60,beats:o.beats||4,sub:o.sub||1,opt:o,step:0,q:[],on:true});
    const c=ctx();this.next=c.currentTime+.08;this.timer=setInterval(()=>this.sched(),25);this.sched();
    const loop=()=>{if(!this.on)return;const now=ctx().currentTime;let s=null;while(this.q.length&&this.q[0].t<=now)s=this.q.shift().s;if(s!==null&&this.opt.onVisual)this.opt.onVisual(s,this);requestAnimationFrame(loop)};loop();
    Wake.add('metro')},
  sched(){const c=ctx();while(this.next<c.currentTime+.12){const s=this.step,isBeat=s%this.sub===0,beat=Math.floor(s/this.sub)%this.beats,bar=Math.floor(s/this.sub/this.beats);
      if(s%(this.sub*this.beats)===0&&this.opt.onBar)this.opt.onBar(bar,this);
      const sw=this.opt.swing&&this.sub===2&&s%2===1?60/this.bpm/6:0;
      if(isBeat&&this.opt.click!==false&&!(this.opt.silent&&this.opt.silent(bar)))click(this.next,beat===0,this.opt.vol??.6);
      if(this.opt.onSched)this.opt.onSched(s,this.next+sw,this);
      this.q.push({t:this.next,s});this.next+=60/this.bpm/this.sub;this.step++}},
  stop(){if(!this.on)return;this.on=false;clearInterval(this.timer);const o=this.opt;this.opt={};Wake.remove('metro');if(o.onStop)o.onStop(this)},
  setBpm(v){this.bpm=Math.max(30,Math.min(220,Math.round(v)))}
};
Audio1.reg('metro',()=>Metro.stop());
const dotsHTML=(n,a)=>Array.from({length:n},(_,i)=>`<i class="${i===0?'acc':''} ${i===a?'on':''}"></i>`).join('');
