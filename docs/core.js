'use strict';
window.asset=key=>window.localAssets?.[key]||key;
window.YoiAudio=(()=>{
  let ctx,out,vol=.8,paused=false,hidden=!!document.hidden;
  let bed,loop,requested='',bg=.68,preview='',onState=()=>{};
  let probe,stalled=false;
  const cache=new Map(), active={}, version={};
  function openContext(){
    const c=new (window.AudioContext||window.webkitAudioContext)();
    const master=c.createGain(),music=c.createGain();
    master.gain.value=vol;master.connect(c.destination);
    music.gain.value=0;music.connect(master);
    // A closed or persistently stalled audio graph can only be replaced in a tap.
    if(ctx){
      ctx.onstatechange=null;
      out.disconnect();
      if(ctx.state!=='closed')ctx.close().catch(()=>{});
      requested='';loop=null;
    }
    ctx=c;out=master;bed=music;stalled=false;
    c.onstatechange=()=>{if(c===ctx)onState()};
    for(const [bus,t] of Object.entries(active)){
      const offset=t.s?Math.max(0,t.clock.ctx.currentTime-t.clock.stamp):t.offset;
      if(t.s)t.s.onended=null;
      t.s=null;t.offset=offset;t.clock.ctx=c;
      t.g=c.createGain();t.g.gain.value=t.gain;t.g.connect(out);
      if(bus!=='song'||!paused)startBuffer(bus,t,.005,offset);
    }
    mix();
  }
  function wake(gesture=false,restart=false){
    try{
      if(!ctx||(gesture&&!hidden&&(restart||stalled||ctx.state==='closed')))openContext();
      if(!hidden&&ctx.state!=='running'&&ctx.state!=='closed')ctx.resume().catch(()=>onState());
      if(gesture&&!hidden)checkClock();
    }catch{}
    return ctx;
  }
  // On return from another app WebKit can report "running" with a frozen clock.
  // Probe only around a return or unlock. A pending resume must never block the UI.
  function checkClock(retry=true){
    clearTimeout(probe);
    const c=ctx,stamp=c.currentTime;
    probe=setTimeout(()=>{
      if(hidden||c!==ctx)return;
      if(c.state==='running'&&c.currentTime>stamp){stalled=false;onState();return}
      if(retry&&c.state!=='closed'){
        if(c.state==='running'){
          c.suspend().then(()=>{if(!hidden&&ctx===c)return c.resume()}).catch(()=>onState());
        }else wake();
        checkClock(false);
      }else stalled=c.state==='running';
      onState();
    },retry?260:460);
  }
  function recover(){
    if(hidden||!ctx)return;
    wake();checkClock();onState();
  }
  function load(path){
    if(!ctx)return Promise.resolve(null);
    if(!cache.has(path)){
      const promise=fetch(asset(path)).then(r=>r.arrayBuffer()).then(buf=>ctx.decodeAudioData(buf)).catch(()=>{cache.delete(path);return null});
      cache.set(path,promise);
      if(cache.size>25)cache.delete(cache.keys().next().value);
    }
    return cache.get(path);
  }
  // Keep one looping stage underneath the voices. Each sung cue has its own accompaniment.
  function mix(){
    if(!bed)return;
    const song=!!(active.song&&!paused)||preview==='song';
    const speaking=!!active.talk||preview==='voice';
    const level=bg*(song?0:speaking?.25:.48);
    bed.gain.setTargetAtTime(level,ctx.currentTime,song?.017:speaking?.055:.105);
  }
  async function menu(inGame=false){
    const path='music/'+(inGame?'stage':'theme')+'.mp3';
    if(!vol||!bg||!wake())return;
    if(path===requested)return;
    requested=path;
    if(loop?.path===path)return;
    const buf=await load(path);
    if(path!==requested)return;
    if(!buf){requested='';return}
    const s=ctx.createBufferSource(),g=ctx.createGain(),now=ctx.currentTime;
    s.buffer=buf;s.loop=true;s.connect(g);g.connect(bed);
    s.onended=()=>{s.disconnect();g.disconnect()};
    g.gain.setValueAtTime(0,now);
    g.gain.linearRampToValueAtTime(1,now+(loop?.42:.085));
    if(loop){
      const old=loop;
      old.g.gain.cancelScheduledValues(now);old.g.gain.setValueAtTime(old.g.gain.value,now);
      old.g.gain.linearRampToValueAtTime(0,now+.42);old.s.stop(now+.45)
    }
    loop={path,s,g};s.start(now);
  }
  function startBuffer(bus,track,delay,offset=0){
    const s=ctx.createBufferSource(),start=ctx.currentTime+delay;
    track.s=s;track.clock.stamp=start-offset;
    s.buffer=track.buf;s.loop=track.repeat;s.connect(track.g);
    s.onended=()=>{
      s.disconnect();
      if(active[bus]===track&&track.s===s){delete active[bus];mix()}
      if(track.s===s)track.g.disconnect()
    };
    s.start(start,offset);
  }
  function stop(bus,fade=.05){
    version[bus]=(version[bus]||0)+1;
    let old=active[bus];if(!old)return;
    delete active[bus];mix();let now=ctx.currentTime;
    if(!old.s){old.g.disconnect();return}
    old.g.gain.cancelScheduledValues(now);old.g.gain.setValueAtTime(old.g.gain.value,now);
    old.g.gain.linearRampToValueAtTime(0,now+fade);try{old.s.stop(now+fade+.008)}catch{}
  }
  async function play(bus,path,gain,loop=false){
    stop(bus);
    const id=version[bus];if(!wake())return null;
    let buf=await Promise.race([load(path),new Promise(r=>setTimeout(()=>r(null),2500))]);
    if(!buf||id!==version[bus])return null;
    const g=ctx.createGain(),clock={ctx,stamp:ctx.currentTime};
    g.connect(out);g.gain.value=gain;
    const track=active[bus]={buf,g,gain,clock,repeat:loop,s:null,offset:0};
    if(bus!=='song'||!paused)startBuffer(bus,track,bus==='song'?.055:.005);
    mix();return clock;
  }
  function pause(flag,inBackground=false){
    const change=flag!==paused,visibilityChange=hidden!==inBackground;
    paused=flag;hidden=inBackground;
    if(!ctx)return;
    // Only the song and round clock pause in a dialog. Hide the whole mix in a background tab.
    const t=active.song;
    if(change&&t){
      if(flag&&t.s){
        t.offset=Math.max(0,Math.min(t.buf.duration,ctx.currentTime-t.clock.stamp));
        const s=t.s;t.s=null;s.stop();s.disconnect();
      }else if(!flag&&!t.s)startBuffer('song',t,.005,t.offset);
    }
    if(change)mix();
    if(visibilityChange&&hidden){
      clearTimeout(probe);
      if(ctx.state!=='closed')ctx.suspend().catch(()=>{});
    }
  }
  function tone(f,end,length,gain,delay=0,type='sine'){
    if(!ctx||!vol||paused)return;
    const osc=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay;
    osc.type=type;osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(end,t+length*.48);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+length);
    osc.connect(g);g.connect(out);osc.start(t);osc.stop(t+length+.01);
  }
  function fx(k){
    if(k==='warmup'){tone(182,66,.23,.22);tone(555,143,.08,.08);tone(1950,580,.035,.05);return}
    if(k==='drum'){tone(191,49,.4,.68);tone(620,116,.12,.16);tone(2111,530,.04,.1);return}
    const notes=({victory:[523,659,784,988,1047,1318],win:[659,784,1047],loss:[466,349],draw:[784,784],peek:[440,659,988,1320],heart:[932,1397],choose:[784]})[k]||[990];
    notes.forEach((n,i)=>{tone(n,n,.31,.087,i*.082);tone(n*2,n*2,.128,.022,i*.082)});
  }
  return {wake,load,fx,stop,play,menu,pause,recover,
    voice:(i,k,j)=>play('talk','voice/'+i+'-'+k+'-'+j+'.mp3',.97),
    music:(i,m)=>play('song','music/'+i+'-'+m+'.mp3',.88),
    needsTap:()=>!hidden&&(!ctx||stalled||ctx.state!=='running'),
    onState(fn){onState=fn},
    preview(kind){preview=kind;mix()},
    stopForeground(){stop('talk');stop('song')},
    setVolume(v){vol=v;if(out)out.gain.setTargetAtTime(v,ctx.currentTime,.014)},
    setBgm(v){bg=v;mix()}
  };
})();
window.YoiScore=(wins,losses,history,revived)=>{
  const average=history.length?Math.round(history.reduce((v,r)=>v+r.grade*200,0)/history.length):0;
  return 1000*wins+(wins===3?3000+500*Math.max(0,3-losses+Number(revived)):0)+average
};
