'use strict';
window.asset=key=>window.localAssets?.[key]||key;
window.YoiAudio=(()=>{
  let ctx,out,vol=.8,paused=false,hidden=!!document.hidden;
  let bed,loop,requested='',bg=.68,preview='',onState=()=>{};
  const cache=new Map(), active={}, version={};
  function wake(){
    try{
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)();
        out=ctx.createGain();out.gain.value=vol;out.connect(ctx.destination);
        bed=ctx.createGain();bed.gain.value=0;bed.connect(out);
        ctx.onstatechange=()=>onState();
        mix();
      }
      if(!hidden&&ctx.state!=='running')ctx.resume().catch(()=>{});
    }catch{}
    return ctx;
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
    const track=active[bus]={buf,g,clock,repeat:loop,s:null,offset:0};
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
    if(visibilityChange)(hidden?ctx.suspend():ctx.resume()).catch(()=>{});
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
  return {wake,load,fx,stop,play,menu,pause,
    voice:(i,k,j)=>play('talk','voice/'+i+'-'+k+'-'+j+'.mp3',.97),
    music:(i,m)=>play('song','music/'+i+'-'+m+'.mp3',.88),
    needsTap:()=>!!ctx&&!hidden&&ctx.state!=='running',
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
