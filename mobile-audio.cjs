/**
 * node mobile-audio.cjs
 * Exercises the actual game and mixer via browser events. Synthetic Web Audio
 * clock, source graph and interruptions. No network, device, or speaker test.
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, 'docs', name), 'utf8');
const html = read('index.html');
const files = ['measurements','quantum','core','lines','yoi'].map(name =>
  new vm.Script(read(name+'.js'), {filename:name+'.js'}));
const settle = () => new Promise(resolve => setImmediate(resolve));
const theme = 'music/theme.mp3', stage = 'music/stage.mp3', song = 'music/0-full.mp3';

function browser(settings={}) {
  const nodes = new Map(), stored = new Map([['yoi.settings',JSON.stringify(settings)]]);
  const contexts = [], timers = new Map(), frames = new Map(), sources = [];
  let ms = 10000, serial = 0, gesture = false, focused = true;
  const fault = {block:'',freezeNext:false};
  const later = (fn, delay=0) => {
    timers.set(++serial, {fn,at:ms+delay});
    return serial;
  };
  function events(base) {
    const listeners = new Map();
    base.addEventListener = (k,fn) => {
      if (!listeners.has(k)) listeners.set(k,new Set());
      listeners.get(k).add(fn);
    };
    base.removeEventListener = (k,fn) => listeners.get(k)?.delete(fn);
    base.emit = (type,extra={}) => {
      const ev = {type,target:base,isTrusted:true,preventDefault(){},...extra};
      for (const fn of listeners.get(type)||[]) fn(ev);
      base['on'+type]?.(ev);
    };
    return base;
  }
  class Element {
    constructor(id='',tag='div') {
      Object.assign(this,{id,tagName:tag.toUpperCase(),hidden:false,open:false,disabled:false,
        textContent:'',children:[],style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){}}});
      events(this);
    }
    append(...els){for(const e of els){if(e.id)nodes.set(e.id,e);this.children.push(e)}}
    replaceChildren(){this.children=[]}
    setAttribute(k,v){this[k]=v}
    querySelector(){return this.child??=new Element()}
    querySelectorAll(){return this.children}
    getContext(){return {setTransform(){}}}
    getBoundingClientRect(){return {x:0,y:0,width:120,height:80}}
    closest(s){return this.matches(s)?this:null}
    matches(s){return s.split(',').some(k=>k.trim()==='#'+this.id || k.startsWith('a[')&&this.tagName==='A')}
    blur(){}
    showModal(){this.open=true}
    close(){this.open=false;document.emit('close',{target:this})}
  }
  for(const [,tag,attrs,id] of html.matchAll(/<(\w+)\b([^>]*?\bid="([^"]+)"[^>]*)>/g)) {
    const el = new Element(id,tag);
    el.hidden = /\shidden\b/.test(attrs);
    for(const [,k,v] of attrs.matchAll(/\sdata-([a-z]+)="([^"]*)"/g))el.dataset[k]=v;
    el.href = attrs.match(/href="([^"]+)"/)?.[1];
    nodes.set(id,el);
  }
  const $ = id => { assert(nodes.has(id),'Missing game control #'+id);return nodes.get(id) };
  const document = events({hidden:false,visibilityState:'visible',hasFocus:()=>focused,
    getElementById:$,createElement:tag=>new Element('',tag),
    querySelector:s=>s==='dialog[open]'&&$('sheet').open?$('sheet'):null,
    documentElement:new Element('', 'html'),body:new Element('', 'body')});

  // Model the endpoint of each gain ramp; assertions check settled levels,
  // not the shape of a short crossfade. Time belongs to each audio context.
  const param = () => ({value:1, setValueAtTime(v){this.value=v}, setTargetAtTime(v){this.value=v},
    linearRampToValueAtTime(v){this.value=v},exponentialRampToValueAtTime(v){this.value=v},
    cancelScheduledValues(){}});
  class Node {
    constructor(context){this.context=context}
    connect(next){assert.equal(next.context,this.context,'Cross-context connection');this.next=next;return next}
    disconnect(){this.next=null}
  }
  class Source extends Node {
    start(t=0,offset=0){
      assert.equal(this.startAt,undefined,'Reused AudioBufferSource');
      this.startAt=Math.max(t,this.context.currentTime);this.offset=offset;sources.push(this);
    }
    stop(t=0){this.stopAt=t}
    get position(){return this.offset+this.context.currentTime-this.startAt}
    get finished(){return this.context.currentTime>=this.stopAt || (!this.loop && this.position>=this.buffer?.duration)}
    get audible(){
      const c=this.context;
      if(this.finished||c.state!=='running'||c.frozen||c.currentTime<this.startAt)return false;
      for(let node=this.next;node;node=node.next){
        if(node===c.destination)return true;
        if(node.gain?.value===0)return false;
      }
      return false;
    }
  }
  class AudioContext {
    constructor(){
      events(this); this.destination=new Node(this);this.currentTime=0;
      this.state=fault.block&&!gesture?'suspended':'running';
      this.suspends=0;this.resumes=0;this.frozen=false;contexts.push(this);
    }
    change(state){if(this.state!==state){this.state=state;later(()=>this.emit('statechange'))}}
    async suspend(){this.suspends++;this.change('suspended')}
    async resume(){
      this.resumes++;
      if(this.state==='closed')throw Error('Closed');
      if(fault.block&&!gesture){
        if(fault.block==='pending')return new Promise(()=>{});
        throw new DOMException('User action required','NotAllowedError');
      }
      if(this.state!=='running'){
        this.frozen=fault.permanent||fault.freezeNext;fault.freezeNext=false;this.change('running');
      }
    }
    async close(){this.change('closed')}
    createGain(){return Object.assign(new Node(this),{gain:param()})}
    createBufferSource(){return new Source(this)}
    createOscillator(){return Object.assign(new Source(this),{frequency:param()})}
    createBuffer(n,len,rate){return {duration:len/rate}}
    async decodeAudioData({url}){return {url,duration:url===song?12:url.startsWith('voice/')?2:42}}
  }
  const win = events({
    console,document,innerWidth:393,innerHeight:720,devicePixelRatio:3,
    navigator:{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1',
      maxTouchPoints:5,userActivation:{get isActive(){return gesture}}},
    AudioContext,fetch:async url=>({ok:true,arrayBuffer:async()=>({url})}),
    performance:{now:()=>ms},matchMedia:()=>({matches:true}),
    localStorage:{getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)},
    requestAnimationFrame:fn=>{frames.set(++serial,fn);return serial},cancelAnimationFrame:id=>frames.delete(id),
    setTimeout:later,clearTimeout:id=>timers.delete(id),Photo:{get:()=>null}
  });
  win.window=win;
  const context=vm.createContext(win);
  for(const script of files)script.runInContext(context);
  const audible=()=>sources.filter(s=>s.buffer?.url && s.audible);
  const tracks=()=>audible().map(s=>s.buffer.url);
  async function tick(duration) {
    const until=ms+duration;
    await settle();
    while(ms<until){
      const dt=Math.min(20,until-ms);ms+=dt;
      for(const c of contexts)if(c.state==='running'&&!c.frozen)c.currentTime+=dt/1000;
      for(const s of sources)if(!s.ended&&s.finished){s.ended=true;s.onended?.()}
      for(const [id,{fn,at}] of [...timers])if(at<=ms&&timers.delete(id))fn();
      const batch=[...frames.values()];frames.clear();
      for(const fn of batch)fn(ms);
      await settle();
      const loops=audible().filter(s=>s.loop);
      assert(loops.length<=1,'Overlapping BGM at '+ms+'ms: '+tracks());
    }
  }
  function tap(id) {
    const target=$(id);
    assert(!target.hidden&&!target.disabled,'Cannot tap #'+id);
    gesture=true;
    try {
      for(const type of ['pointerdown','touchend','click']){
        document.emit(type,{target,button:0,detail:1});
        target.emit(type,{button:0,detail:1});
      }
    } finally {gesture=false}
  }
  function visible(value){
    document.hidden=!value;document.visibilityState=value?'visible':'hidden';
    document.emit('visibilitychange');
  }
  function page(value){win.emit(value?'pageshow':'pagehide',{persisted:true})}
  function focus(value=true){focused=value;win.emit(value?'focus':'blur')}
  return {tick,tap,visible,page,focus,$,fault,tracks,audible,contexts,
    get ctx(){return contexts.at(-1)}, get settings(){return JSON.parse(stored.get('yoi.settings'))}};
}

const tests=[];
function test(name,fn){tests.push([name,fn])}
async function title(settings={}){
  const b=browser(settings);
  await b.tick(1400);
  assert.deepEqual(b.tracks(),settings.bgm===0||settings.muted?[]:[theme]);
  assert.match(b.$('creatorX').href,/x\.com\/chihaya_369/);
  b.tap('creatorX');
  return b;
}
function checkTitle(b){
  assert.deepEqual(b.tracks(),[theme],'One audible title BGM expected');
  assert(b.$('enableMusic').hidden,'Recovery prompt should disappear');
  assert.equal(b.$('festival').dataset.scene,'title');
}
for(const event of ['visible','page'])test(event+' only, suspend in background and resume once',async()=>{
  const b=await title();
  b[event](false);await b.tick(700);
  assert.equal(b.ctx.state,'suspended');
  assert.deepEqual(b.tracks(),[]);
  b[event](true);await b.tick(1500);checkTitle(b);
});
test('focus only, Safari interrupted state', async()=>{
  const b=await title();b.focus(false);b.ctx.change('interrupted');await b.tick(180);
  b.focus();await b.tick(2000);checkTitle(b);
});
for(const block of ['reject','pending'])test('resume '+block+' until trusted #enableMusic tap',async()=>{
  const b=await title();b.visible(false);await b.tick(400);
  b.fault.block=block;b.visible(true);await b.tick(2300);
  assert.deepEqual(b.tracks(),[]);
  assert(!b.$('enableMusic').hidden,'Missing recovery prompt');
  b.tap('enableMusic');await b.tick(1400);checkTitle(b);
  assert.equal(b.settings.muted,false);
});
test('running but frozen currentTime after X; restore without tap',async()=>{
  const b=await title();b.visible(false);await b.tick(300);
  b.fault.freezeNext=true;b.visible(true);await b.tick(2500);checkTitle(b);
  const t=b.ctx.currentTime;await b.tick(300);assert(b.ctx.currentTime>t);
});
test('duplicate app return events and rapid background during recovery',async()=>{
  const b=await title();
  for(let i=0;i<3;i++){
    b.focus(false);b.visible(false);b.page(false);await b.tick(300);
    assert.deepEqual(b.tracks(),[]);assert.equal(b.ctx.state,'suspended');
    b.page(true);b.visible(true);b.focus();b.focus();await b.tick(80);
  }
  await b.tick(1900);checkTitle(b);
});
test('manual mute preserved across app switches and taps',async()=>{
  const b=await title({volume:39,bgm:26});b.tap('sound');await b.tick(200);
  assert(b.settings.muted);const before=b.settings;
  b.visible(false);b.page(false);await b.tick(400);
  b.page(true);b.visible(true);b.focus();await b.tick(1600);b.tap('begin');await b.tick(250);
  assert.deepEqual(b.tracks(),[]);assert.deepEqual(b.settings,before);
  assert(b.$('enableMusic').hidden,'Do not prompt a muted player');
  b.tap('sound');await b.tick(300);assert(b.tracks().includes(theme));
});
test('BGM off still permits character voice after app return',async()=>{
  const b=await title({bgm:0});
  b.visible(false);await b.tick(300);b.visible(true);await b.tick(1800);
  b.tap('begin');await b.tick(240);
  assert.equal(b.tracks().length,1);assert.match(b.tracks()[0],/^voice\//);
  assert.equal(b.settings.bgm,0);
});
test('20 seconds hidden mid-song: preserve audio position, round, and stage music',async()=>{
  const b=await title();b.tap('begin');await b.tick(200);b.tap('start');await b.tick(2700);
  assert.deepEqual(b.tracks(),[stage]);
  b.tap('hand0');await b.tick(3000);
  assert.deepEqual(b.tracks(),[song]);const pos=b.audible()[0].position;
  const progress=()=>parseFloat(b.$('fill').style.width);
  const prev=progress();assert(prev>20&&prev<30);
  b.visible(false);b.page(false);await b.tick(20000);
  assert.deepEqual(b.tracks(),[]);assert.equal(progress(),prev);
  assert.equal(b.$('festival').dataset.mode,'sing');
  b.page(true);b.visible(true);b.focus();await b.tick(1000);
  assert.deepEqual(b.tracks(),[song]);
  const now=b.audible()[0].position;
  assert(Math.abs(now-pos-1)<.12,'Song position jumped from '+pos+' to '+now);
  assert(Math.abs(progress()-now/11*100)<1,'Beat chart drifted from audio');
  await b.tick(9250);
  assert.equal(b.$('festival').dataset.mode,'reveal');
  assert(b.tracks().includes(stage),'Stage BGM should fade back in');
});
test('stuck clock after automatic recovery: tap to replace only the failed context',async()=>{
  const b=await title(),old=b.ctx;
  b.visible(false);await b.tick(200);b.fault.permanent=true;
  b.visible(true);await b.tick(1500);
  assert(!b.$('enableMusic').hidden);
  b.fault.permanent=false;b.tap('enableMusic');await b.tick(900);
  assert.equal(old.state,'closed');assert.equal(b.contexts.length,2);checkTitle(b);
});
test('app switches during a song and requires user activation: keep the beat',async()=>{
  const b=await title();b.tap('begin');b.tap('start');await b.tick(2200);
  b.tap('hand0');await b.tick(2400);
  const before=b.audible()[0].position;
  b.visible(false);await b.tick(650);b.fault.block='pending';
  b.visible(true);await b.tick(13000);
  assert.equal(b.$('festival').dataset.mode,'sing');
  b.tap('enableMusic');await b.tick(400);
  assert.deepEqual(b.tracks(),[song]);
  assert(Math.abs(b.audible()[0].position-before-.4)<.1);
  assert(Math.abs(parseFloat(b.$('fill').style.width)-(before+.4)/11*100)<1);
});
test('restarting from settings preserves the paused song and round',async()=>{
  const b=await title();b.tap('begin');b.tap('start');await b.tick(2300);
  b.tap('hand0');await b.tick(2100);
  const old=b.ctx,pos=b.audible()[0].position;
  b.tap('guide');await b.tick(100);b.tap('restartAudio');await b.tick(600);
  assert.equal(old.state,'closed');assert.deepEqual(b.tracks(),[stage]);
  b.tap('close');await b.tick(700);
  assert.equal(b.$('festival').dataset.mode,'sing');assert.deepEqual(b.tracks(),[song]);
  assert(Math.abs(b.audible()[0].position-pos-.7)<.1);
});
(async()=>{
  let passed=0;
  for(const [name,fn] of tests){
    try{await fn();passed++;console.log('PASS',name)}
    catch(e){console.error('FAIL',name,'\n',e.stack);process.exitCode=1}
  }
  console.log(passed+'/'+tests.length+' simulated mobile audio checks passed.');
})();
