/**
 * Run "node logic.cjs" in the project folder. No dependencies.
 * Executes the real rules against a minimal DOM, simulated clock and silent audio bus.
 * This does not exercise browser rendering, audio playback, or hardware timing.
 */
'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const path=require('node:path');
const dist=path.join(__dirname,'docs');
assert(fs.existsSync(path.join(dist,'yoi.js')),'Place logic.cjs next to docs/');
const read=f=>fs.readFileSync(path.join(dist,f),'utf8');
const html=read('index.html');
const roster=['猫宮キュウ','白狐','赤鬼','月うさぎ','豆狸ポン太','天狗こまち'];
const shortNames=['キュウ','白狐','赤鬼','月うさぎ','ポン太','こまち'];
assert(html.includes('電脳ちはや神社'),'Missing game production credit');
const nodes=new Map(), listeners={}, stored=new Map(), later=new Map();
let now=10000, serial=0, frames=[], song, proof, voice;
class Node {
  constructor(id=''){this.id=id;this.children=[];this.style={setProperty(){}};this.dataset={};this.classList={add(){},remove(){},toggle(){}};this.hidden=false;this.disabled=false;this.textContent='';this.open=false}
  append(...els){for(const el of els){if(el.id)nodes.set(el.id,el);this.children.push(el)}}
  replaceChildren(){this.children=[]}
  setAttribute(k,v){this[k]=v}
  querySelector(){return this.child??=new Node()}
  querySelectorAll(){return this.children}
  getContext(){return {setTransform(){}}}
  getBoundingClientRect(){return {x:0,y:0,width:100,height:100}}
  blur(){}
  showModal(){this.open=true}
  close(){this.open=false;listeners.close?.({target:this})}
  click(){if(!this.disabled)this.onclick?.({detail:0,target:this})}
}
for(const [,id] of html.matchAll(/\bid="([^"]+)"/g))nodes.set(id,new Node(id));
const $=id=>{assert(nodes.has(id),'Missing element '+id);return nodes.get(id)};
const tap=id=>$(id).click();
const game=()=>$('festival').dataset.mode;
const readKey=k=>JSON.parse(stored.get('yoi.'+k)||'null');
const env={
  console,innerWidth:1200,innerHeight:800,devicePixelRatio:1,
  document:{hidden:false,getElementById:$,createElement:()=>new Node(),
    querySelector:s=>s==='dialog[open]'&&$('sheet').open?$('sheet'):null,
    addEventListener:(e,f)=>{listeners[e]=f}},
  localStorage:{getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)},
  matchMedia:()=>({matches:true}),addEventListener(){},
  requestAnimationFrame:f=>frames.push(f),
  setTimeout:(f,delay=0)=>{later.set(++serial,{f,t:now+delay});return serial},
  clearTimeout:id=>later.delete(id),performance:{now:()=>now},
  Photo:{get:()=>null},Learn:{open:h=>{proof=[...h]}},
};
env.window=env;
const context=vm.createContext(env);
function run(name){vm.runInContext(read(name+'.js'),context,{filename:name+'.js'})}
for(const k of ['measurements','quantum','bell-data','bell','core','lines'])run(k);
function checkFile(file){
  const buf=fs.readFileSync(path.join(dist,file));
  assert(buf.length>1000,file+' too small');
  if(file.endsWith('.mp3'))assert(buf.toString('ascii',0,3)==='ID3'||(buf[0]===255&&(buf[1]&224)===224),file);
  if(file.endsWith('.webp'))assert.equal(buf.toString('ascii',8,12),'WEBP',file);
}
let lineCount=0;
assert.equal(env.LINES.length,roster.length);
const clipsPerRole={intro:2,win:2,lose:2,draw:2,victory:1,defeat:1,pet:4,peek:1,photo:1,fit:4};
env.LINES.forEach((lines,i)=>{
  const sizes=Object.fromEntries(Object.entries(lines).map(([key,lines])=>[key,lines.length]));
  assert.deepEqual(sizes,clipsPerRole,roster[i]+' voice inventory');
  for(const [key,arr] of Object.entries(lines))arr.forEach((line,j)=>{
    assert(line.trim());checkFile('voice/'+i+'-'+key+'-'+j+'.mp3');lineCount++;
  });
  for(const k of ['full','short','tie'])checkFile('music/'+i+'-'+k+'.mp3');
  for(let k=0;k<4;k++)checkFile('art/'+(!i?'sayo':'p'+(i-1))+k+'.webp');
  checkFile('art/pat'+i+'.webp');
});
assert.equal(lineCount,120);
checkFile('music/theme.mp3');
checkFile('music/stage.mp3');
checkFile('music/0-rare.mp3');
assert(!fs.readFileSync(path.join(dist,'music/0-rare.mp3')).equals(fs.readFileSync(path.join(dist,'music/0-full.mp3'))));
console.log('Asset references OK:',lineCount,'voices,',env.LINES.length,'characters');
const q=env.Quantum;
const count=[0,0,0];
for(let i=0;i<q.info.count;i++){const r=q.draw();assert.equal(r.hand,r.twin);count[r.hand]++}
assert.deepEqual(count,[85,81,77]);assert.equal(q.info.shots,256);
const B=env.BellLab;
for(let i=0;i<16;i++)assert(B.local([0,1,2,3].map(n=>(i>>n)&1)).filter(Boolean).length<=3);
assert.equal(B.results[0].wins,880);assert.equal(B.results[1].wins,699);
assert(Math.abs(B.theory(45,1).p-(.5+Math.SQRT2/4))<1e-10);
assert.equal(env.YoiScore(3,0,[{grade:2}],false),7900);
assert.equal(env.YoiScore(3,3,[{grade:1},{grade:2}],true),6800);
assert.equal(env.YoiScore(2,3,[{grade:1},{grade:0}],false),2100);
console.log('Quantum deck, CHSH and scores OK');
let foe=0,pulls=0;
const samples=Array.from({length:q.info.count},(_,i)=>q.example(i));
env.Quantum={...q,draw(){pulls++;return samples.find(s=>s.hand===foe)}};
Object.assign(env.YoiAudio,{
  play(){},stopAll(){},wake(){},menu(){},setVolume(){},fx(){},load(){},pause(){},stop(){},
  voice(...args){voice=args},music(i,k){song=k;return null}
});
// Exercise the same pure formatting and parsing code as the browser, without creating a dialog.
const shareScope={window:{LINES:env.LINES,Quantum:env.Quantum},URL};
vm.runInNewContext(read('share.js').replace('Object.freeze({setup,open,openStill})','{makeCode,readCode,publicBase,caption}'),shareScope);
const social=shareScope.window.YoiSocial;
for(const op of roster.keys())for(const goal of [0,200,2100,6667,7750,7900]){
  const code=social.makeCode(op,goal),got=social.readCode('挑戦状\n'+code.toLowerCase()+'\n#量子もつれ野球拳');
  assert.equal(got.goal,goal);assert.equal(got.op,op);
  assert.equal(social.readCode(code.slice(0,-1)+((Number(code.at(-1))+1)%10)),null);
}
for(const op of roster.keys()){
  const invitation={kind:'invite',op};
  for(const style of [0,1,2]){
    const post=social.caption(invitation,style,false);
    assert(post.split('\n')[0].includes('量子もつれ') && post.split('\n')[0].includes('野球拳'));
    assert(post.endsWith('#量子もつれ野球拳'));
  }
  const favorite=social.caption(invitation,2,false);
  assert(favorite.includes(roster[op]) && env.LINES[op].intro.some(line=>favorite.includes(line)));
  assert(social.caption(invitation,1,false).includes('シミュレーション'));
  assert(social.caption({...invitation,hardware:true},1,false).includes('実機'));
}
// Each code has a valid checksum but the leading digit points outside the six-person roster.
for(const code of ['YQ-00000-0','YQ-70000-9','YQ-90000-3'])assert.equal(social.readCode(code),null);
assert.equal(social.readCode('ＹＱ－６７９００－４').op,5);
assert.equal(social.readCode(social.makeCode(2,7901)),null);
assert.equal(social.readCode('ＹＱ－１７７００－１').goal,7700);
for(const s of ['file:///private/game.html','https://localhost/','http://example.com','https://127.0.0.1/','https://you:me@example.com'])assert.equal(social.publicBase(s),'');
assert.equal(social.publicBase('https://example.com/game/?secret=1#key'),'https://example.com/game/');
let shareData,acceptChallenge;
env.YoiSocial={setup(cast,fn){assert.deepEqual([...cast],roster);acceptChallenge=fn},open(data){shareData=data}};
run('yoi');
async function tick(ms){
  await new Promise(resolve=>setImmediate(resolve));
  now+=ms;
  for(const [id,{f,t}] of later)if(t<=now){later.delete(id);f()}
  const next=frames;frames=[];
  for(const f of next)f(now);
}
const hand=n=>tap('hand'+n);
function start(i=0){tap('opp'+i);tap('start');assert.equal(game(),'ready')}
function checkHistory(n){
  tap('proof');assert.equal(proof.length,n);return proof.at(-1)
}
const length=()=>({full:11000,rare:11000,short:3000,tie:1500})[song];
async function play(m,expected,diff=null){
  hand(m);assert.equal(game(),'sing');assert.equal(song,expected);
  await tick(length()+(diff??0));
  if(diff!==null)tap('drum');
  await tick(470-(diff??0));
  assert(['finish','reveal'].includes(game()));
}
(async()=>{
  tap('shareGame');assert.equal(shareData.kind,'invite');assert(!shareData.photo&&!shareData.nick);
  acceptChallenge({op:1,goal:7500});assert.equal($('opp1')['aria-pressed'],'true');
  tap('start');assert.equal($('pointTitle').textContent,'目標 7,500');
  for(let j=0;j<3;j++){if(j)tap('next');await play(2,j?'short':'full')}
  assert($('detail').textContent.includes('挑戦成功'));
  tap('shareResult');assert.equal(shareData.score,7500);assert.equal(shareData.op,1);
  assert.equal(shareData.history.length,3);assert(shareData.history.every(r=>r.hand===0&&r.mine===2&&r.result===1));
  const message=social.caption({...shareData,nick:'PrivateName'},2,true);
  assert.equal(social.readCode(message).goal,7500);assert(!message.includes('PrivateName'));
  assert(!social.caption(shareData,2,false).includes('7,500'));
  tap('home');tap('home');
  for(const op of [4,5]){
    acceptChallenge(social.readCode(social.makeCode(op,7500)));
    assert.equal($('opp'+op)['aria-pressed'],'true');
    tap('start');assert.equal($('pointTitle').textContent,'目標 7,500');
    assert.equal($('foe').textContent,shortNames[op]);
    assert.equal($('sticker').src,'art/pat'+op+'.webp');
    assert.equal(voice[0],op);assert.equal(voice[1],'intro');
    for(let i=0;i<3;i++){tap('pet');await tick(210)}
    assert(readKey('awards').includes('pat'+op));
    for(let j=0;j<3;j++){if(j)tap('next');await play(2,j?'short':'full')}
    assert($('detail').textContent.includes('挑戦成功'));
    tap('shareResult');assert.equal(shareData.op,op);
    assert.equal(shareData.opponent,roster[op]);
    assert.equal(social.readCode(social.caption(shareData,2,true)).op,op);
    tap('home');tap('home')
  }
  console.log('Challenge codes, sanitized links, private names, game goal and score sharing OK');
  tap('begin');
  // Force both sides of the rare-take boundary without sampling the quantum deck again.
  let roll=.099999;
  env.Math=Object.create(Math);env.Math.random=()=>roll;
  foe=0;start(0);await play(2,'full',0);
  assert(readKey('awards').includes('kyuDebut'));assert(!readKey('awards').includes('kyuRare'));
  const regularScore=$('points').textContent;
  roll=.10;start(0);await play(2,'full');
  roll=.099999;start(0);tap('songStart');assert.equal(song,'rare');
  const sameCard=pulls;await tick(1950);assert($('line').textContent.includes('キュウの本気'));
  assert(!readKey('awards').includes('kyuRare'));await tick(9550);
  assert(readKey('awards').includes('kyuRare'));assert.equal(game(),'ready');
  roll=.99;await play(2,'rare',0);assert.equal(pulls,sameCard);
  assert.equal($('points').textContent,regularScore);assert.equal(checkHistory(1).grade,2);
  tap('next');await play(0,'short');tap('next');await play(2,'tie');
  roll=0;$('longSong').checked=true;$('longSong').onchange();
  start(0);await play(2,'rare',155);assert.equal(checkHistory(1).grade,2);
  tap('next');await play(2,'full');start(1);await play(2,'full');
  $('longSong').checked=false;$('longSong').onchange();roll=.5;
  console.log('Kyu debut, rare opening, album unlock, retries, scoring and subsequent song choices OK');
  for(foe=0;foe<3;foe++)for(let m=0;m<3;m++){
    start();await play(m,'full');
    const r=checkHistory(1);
    assert.equal(r.result,[[0,1,-1],[-1,0,1],[1,-1,0]][m][foe]);
  }
  console.log('All nine rock-paper-scissors outcomes OK');
  foe=0;start(1);const before=pulls;
  tap('peek');tap('songStart');await tick(11500);
  assert.equal(game(),'ready');assert.equal(pulls,before);assert($('peek').disabled);
  hand(2);await tick(2000);tap('guide');await tick(30000);
  assert.equal(game(),'sing');tap('close');await tick(8999);hand(0);await tick(2);hand(1);
  await tick(500);const r=checkHistory(1);assert.equal(r.mine,0);assert.equal(r.result,0);assert(r.peeked);
  tap('next');assert.equal(song,'tie');await play(2,'tie',100);
  assert.equal(checkHistory(2).grade,2);tap('next');
  for(let j=0;j<3;j++){tap('pet');await tick(210)}
  assert.equal($('hearts').textContent,'♥♥♥');
  hand(2);await tick(2370);tap('drum');await tick(500);
  assert.equal(checkHistory(3).grade,2);tap('next');
  await play(2,'short',-300);assert.equal(checkHistory(4).grade,1);
  assert.equal(game(),'finish');assert.equal(readKey('scores')[0].score,7750);
  assert(['cg1','cg2','cg3','pat1'].every(k=>readKey('awards').includes(k)));
  await tick(400);assert.equal(voice[1],'defeat');
  console.log('No-hand retry, pause, lock, draw, pet, drum, awards and victory OK');
  tap('next');for(let j=0;j<3;j++){if(j)tap('next');await play(1,j?'short':'full')}
  assert.equal(game(),'finish');assert(!$('retry').hidden);tap('retry');
  assert.equal(game(),'ready');await play(1,'short');assert.equal(game(),'finish');assert($('retry').hidden);
  assert.equal(readKey('scores').filter(r=>r.revived&&r.losses===4).length,1);
  console.log('Defeat and one-time revival OK');
  tap('next');
  const playMusic=env.YoiAudio.music;let release;
  env.YoiAudio.music=()=>new Promise(resolve=>{release=resolve});
  hand(1);assert.equal(game(),'sing');tap('home');tap('yes');
  assert.equal($('festival').dataset.scene,'setup');
  env.YoiAudio.music=playMusic;
  start(2);release(null);await tick(15000);
  assert.equal(game(),'ready');
  $('wait').checked=true;$('wait').onchange();
  $('longSong').checked=true;$('longSong').onchange();
  await play(2,'full');tap('next');assert.equal(game(),'ready');
  await play(2,'full');tap('next');await play(2,'full');
  assert.equal(game(),'finish');
  console.log('Aborted audio loading, manual rounds and full-song setting OK');
  tap('next');assert.equal($('hint').textContent,'もつれ透視 1回');
  tap('peek');assert($('peek').disabled);tap('peek');
  for(let i=0;i<21;i++){tap('pet');tap('pet');await tick(200)}
  assert.equal($('petBonus').textContent,'透視 残り7回');
  assert($('peek').disabled);assert.equal($('hint').textContent,'隠し手は グー');
  tap('songStart');await tick(11500);
  assert.equal(game(),'ready');assert($('peek').disabled);
  await play(0,'full');tap('next');assert.equal($('hint').textContent,'もつれ透視 7回');
  tap('peek');tap('peek');assert.equal($('petBonus').textContent,'透視 残り6回');
  await play(1,'tie');tap('next');assert.equal($('hint').textContent,'もつれ透視 6回');
  await play(1,'full');tap('next');await play(1,'full');tap('retry');
  assert.equal($('hint').textContent,'もつれ透視 6回');
  await play(1,'full');tap('next');
  assert.equal($('hint').textContent,'もつれ透視 1回');
  tap('peek');await play(0,'full');tap('next');assert($('peek').disabled);
  hand(1);for(let i=0;i<3;i++){tap('pet');await tick(220)}
  assert(!$('peek').disabled);tap('peek');assert.equal($('hint').textContent,'隠し手は グー');
  console.log('Unlimited pet rewards, no double spend, empty refill, retry and rematch OK');
  tap('whyPeek');assert.equal($('lessonMode').textContent,'第2番の透視');
  assert($('exampleNext').hidden);assert.equal($('lessonTwin').innerHTML,$('lessonFoe').innerHTML);
  await tick(30000);assert.equal(game(),'sing');tap('lessonClose');
  await tick(11000);assert.equal(game(),'reveal');
  for(foe=0;foe<3;foe++){
    start(0);
    const prev=pulls, label=$('hint').textContent;
    tap('whyPeek');assert.equal($('lessonMode').textContent,'練習用の例');
    const seen=new Set();
    for(let i=0;i<3;i++){seen.add($('lessonMath').textContent);tap('exampleNext')}
    assert.equal(seen.size,3);tap('lessonClose');
    assert.equal(pulls,prev);assert.equal($('hint').textContent,label);
    tap('peek');tap('whyPeek');
    const row=samples.find(r=>r.hand===foe);
    assert($('lessonMath').textContent.includes(row.b));assert($('lessonMath').textContent.includes('余りは'+foe));
    assert($('lessonWin').textContent.includes(['パー','グー','チョキ'][foe]+'で一本'));
    assert.equal(pulls,prev);
    tap('lessonClose');assert.equal($('petBonus').textContent,'透視 残り0回');
    assert(!$('hand'+foe).innerHTML.includes('kbd'));
    assert.equal($('hand'+foe)['aria-keyshortcuts'],String(foe+1));
  }
  console.log('Peek lesson, keyboard legend, practice cards and all three live examples OK');
  tap('home');tap('yes');
  await matchMatrix();
})().catch(e=>{console.error(e);process.exitCode=1});

// Independent running count, art stage and score for each possible match configuration.
async function matchMatrix(){
  let games=0,rounds=0;
  const both=[false,true];
  for(const opponent of roster.keys())for(const avatar of roster.keys())
  for(const revive of both)for(const win of both)for(const ties of both)
  for(const wait of both)for(const long of both){
    tap('ava'+avatar);
    $('wait').checked=wait;$('wait').onchange();
    $('longSong').checked=long;$('longSong').onchange();
    foe=(opponent+avatar)%3;start(opponent);
    assert.equal($('me').textContent,shortNames[avatar]);
    assert.equal($('foe').textContent,shortNames[opponent]);
    assert.equal(readKey('me'),avatar);assert.equal(readKey('op'),opponent);
    const path=revive?(win?'LLLWWW':'LLLWWL'):(win?'LLWWW':'WWLLL');
    const steps=ties?[...path].join('D'):path;
    let wins=0,losses=0,draws=0,drums=0,revived=false;
    for(let j=0;j<steps.length;j++){
      if(j&&game()==='finish'){assert(revive&&!revived);tap('retry');revived=true}
      else if(j)tap('next');
      const r=steps[j],mine=(foe+{W:2,L:1,D:0}[r])%3;
      if(r==='W')wins++;
      if(r==='L')losses++;
      if(r==='D')draws++;
      const grade=j%3;
      drums+=grade*200;
      await play(mine,steps[j-1]==='D'?'tie':!j||long?'full':'short',[-500,180,64][grade]);
      const item=checkHistory(j+1);
      assert.equal(item.hand,foe);assert.equal(item.mine,mine);assert.equal(item.grade,grade);
      const remaining=3-losses+Number(revived);
      const total=1000*wins+(wins===3?3000+remaining*500:0)+Math.round(drums/(j+1));
      assert.equal($('points').textContent,total.toLocaleString('ja-JP'));
      assert.equal($('theirWins')['aria-label'],(3-remaining)+'本');
      assert.equal($('myWins')['aria-label'],wins+'本');
      assert.equal($('selfPic').src,'art/'+(avatar?'p'+(avatar-1):'sayo')+remaining+'.webp');
      assert.equal($('star').src,'art/'+(opponent?'p'+(opponent-1):'sayo')+(3-wins)+'.webp');
      if(j===steps.length-1){
        assert.equal(game(),'finish');tap('shareResult');
        assert.equal(shareData.opponent,roster[opponent]);
        assert.equal(shareData.player,roster[avatar]);
        assert.equal(shareData.score,total);assert.equal(shareData.draws,draws);
        assert.equal(shareData.revived,revive);
        const msg=social.caption(shareData,2,true),challenge=social.readCode(msg);
        assert.equal(challenge.op,opponent);assert.equal(challenge.goal,win?total:0);
        if(!win)assert(!msg.includes('点以上'));
      }
      foe=(foe+1)%3;rounds++;
    }
    tap('reselect');games++;
  }
  const final=readKey('scores');assert.equal(final.length,10);
  assert.equal(games,1152);assert.equal(rounds,8928);
  for(const rev of both){
    const rank=final.filter(r=>r.revived===rev);
    assert.equal(rank.length,5);assert(rank.every((r,i)=>!i||rank[i-1].score>=r.score))
  }
  console.log(games,'matches,',rounds,'rounds, challenge goals and both rankings OK');
  foe=0;tap('opp0');$('wait').checked=true;$('wait').onchange();
  $('longSong').checked=false;$('longSong').onchange();
  for(const offset of [-366,-365,-156,-155,155,156,365,366]){
    const grade=Math.abs(offset)<=155?2:Math.abs(offset)<=365?1:0;
    start(0);await play(0,'full',offset);assert.equal(checkHistory(1).grade,grade);
    tap('next');await play(1,'tie',offset);assert.equal(checkHistory(2).grade,grade);
    tap('next');await play(2,'short',offset);assert.equal(checkHistory(3).grade,grade);
  }
  console.log('Drum timing at and just beyond 155/365ms, all tracks OK');
    start(0);hand(2);await tick(500);tap('drum');assert(!$('drum').disabled);
    await tick(300);tap('drum');assert(!$('drum').disabled);
    await tick(10200);tap('drum');assert($('drum').disabled);
    await tick(470);assert.equal(checkHistory(1).grade,2);
    console.log('Practice drum hits preserve the timed strike OK');
}
