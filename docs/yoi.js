'use strict';
(()=>{
const $=id=>document.getElementById(id),text=(id,v)=>$(id).textContent=v,show=(id,on)=>$(id).hidden=!on;
const icon=k=>'<svg aria-hidden="true"><use href="#'+k+'"/></svg>';
const root=$('festival'),A=YoiAudio, Q=window.Quantum, info=Q.info, old=(k,d)=>{try{return JSON.parse(localStorage.getItem('yoi.'+k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem('yoi.'+k,JSON.stringify(v))}catch{}};
const defaults=()=>({volume:78,bgm:68,muted:false,motion:matchMedia('(prefers-reduced-motion: reduce)').matches,longSong:false,wait:false});
const settings={...defaults(),...old('settings',{})};
const names=['猫宮キュウ','白狐','赤鬼','月うさぎ','豆狸ポン太','天狗こまち'],shorts=['キュウ','白狐','赤鬼','月うさぎ','ポン太','こまち'];
const desc=['小悪魔な猫耳ゲーマー','眼鏡の奥の策士','甘い低音の祭り男','いたずら大好き','元気な祭り囃子の名人','ちょっぴり生意気な天狗'];
const gear=[['狐面','ヘッドホン','上着'],['狐耳','ファー','羽織'],['鬼面','襟巻き','法被'],['うさ耳','リボン','羽織']];
const colors=['#ff659e','#64dfff','#ff8566','#ed94ff','#65efbe','#ffca59'];
// The two festival mascots keep their full outfits and play for leaf tokens.
const charms={4:'葉っぱ札',5:'もみじ札'};
const itemsOf=(i,n,sep='・')=>charms[i]?charms[i]+' '+n+'枚':gear[i].slice(3-n).join(sep)||'基本の衣装';
const moves=['グー','チョキ','パー'], symbols=['rock','scissors','paper'];
const src=(i,level=3)=>asset('art/'+(!i?'sayo':'p'+(i-1))+level+'.webp');
const keys=old('awards',[]), awards=new Set(Array.isArray(keys)?keys:[]);
const kyuRareChance=.10;
let rareOpening=false;
function rememberSong(key){
 if(awards.has(key))return false;
 awards.add(key);save('awards',[...awards]);return true
}
let saved=old('scores',[]),records=Array.isArray(saved)?saved.filter(x=>x&&Number.isFinite(x.score)&&names[x.foe]):[];
let scene='title',mode='idle',op=names[old('op',0)]?Number(old('op',0)):0,me=names[old('me',1)]?Number(old('me',1)):1;
let custom=false,nick='',hearts=0,pats=0,peeks=1,wins=0,losses=0,draws=0,revived=false,history=[],earned=0,card=null,peeked=false,hand=null,grade=null;
let currentSong='full',target=11,clock=null,elapsed=0,token=0,session='',frozen=false,suspendedAt=0,wall=0,locked=false,lastLine=null,fitStage=3;
let lastTap=-1000,lastReaction=-5000,hushUntil=0,reactTimer,flashTimer,pointer=null,afterConfirm,priorScores=[];
let challenge=null;
const variations={}, front=()=>!document.querySelector('dialog[open]'),selfSrc=l=>custom?Photo.get(l):src(me,l);
const selfName=()=>nick||(custom?'あなた':shorts[me]),left=()=>Math.max(0,3-losses+Number(revived)),format=n=>n.toLocaleString('ja-JP');
const art=name=>'url("'+asset('art/'+name+'.webp')+'")';
root.style.setProperty('--sky',art('hanabi'));root.style.setProperty('--keyart',art('summer'));$('logo').src=asset('art/logo.webp');
$('nick').value=String(old('nick','')).slice(0,10);
text('simBits',info.qubits+'量子ビット');text('simKind',info.hardware?'実機データ':'シミュレーション');
for(let i=0;i<15;i++){
 const flake=document.createElement('i');
 flake.style.cssText='left:'+((i*37)%114-5)+'%;animation-duration:'+(8+i%5*1.4)+'s;animation-delay:-'+(i*4.38)+'s;font-size:'+(10+(i*7)%10)+'px';
 $('petals').append(flake)
}
const measuredAt=new Date(info.measuredAt).toLocaleString('ja-JP',{
 timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
})+' JST';
const rate=info.comparable?(100*info.matchRate).toFixed(1)+'%':'判定なし';
const storedData='保存済みのペアを端末でシャッフルします。プレイ中に量子計算の実行や課金はありません。';
text('guidePlan',info.hardware?'本戦では、blueqatを通じて東京の量子コンピュータ「'+info.source+'」で事前に測定したデータを使います。':'本戦では、blueqatのシミュレーション結果を使います。');
text('origin',measuredAt+' の測定'+info.shots+'回から'+info.count+'組を採用。'+storedData);
const pairCount=info.qubits/2;
const invalidBits='1'.repeat(pairCount);
const basisStory='もつれた２つの量子ビット（ベル状態 Φ⁺）を同じ向き（Z基底）で測ると、理想的には両方とも０か、両方とも１になります。';
const recordURL=$('mainRun');
recordURL.hidden=!(info.hardware?/^hw_[a-z0-9_]+$/:/^sim_[a-z0-9_]+$/).test(info.runId);
if(!recordURL.hidden)recordURL.href='https://mcp.blueqat.app/runs/'+encodeURIComponent(info.runId);
text('hintHelp',info.comparable?'両方の手が出た'+info.comparable+'組のうち、'+info.matches+'組（'+rate+'）で一致しました。'+(info.unknown?'「判定なし」のときも相手の手で勝負します。':''):'今回はすべて判定なしです。');
text('blueOrigin',info.source+'　／　'+info.qubits+'量子ビット');
text('blueStory',(info.hardware?'実機でベルペアを'+pairCount+'組作り、事前に測定しました。':'ベルペアを'+pairCount+'組作る回路をシミュレーションしました。')+'各ペアから１桁ずつ集めて相手の手を、残りの数字で隠し手を決めます。'+(info.qubits===4?'00はグー、01はチョキ、10はパーです。':''));
text('blueStats',info.shots+'回の測定から、相手側が「'+invalidBits+'」の'+(info.shots-info.count)+'組を除き、'+info.count+'組を採用。'+storedData);
text('matchRate','隠し手と相手の一致率　'+rate);
text('matchCounts','両方の手が出た'+info.comparable+'組のうち、一致は'+info.matches+'組、不一致は'+(info.comparable-info.matches)+'組。'+(info.unknown?'隠し手が「'+invalidBits+'」の'+info.unknown+'組は判定なし。勝負には使い、一致率の計算からは除いています。':''));
text('measuredAt','本戦の測定日時　'+measuredAt);
let wasPlaying=false;
function bgAlert(){
 const audible=settings.volume&&!settings.muted;
 const waiting=!!(audible&&A.needsTap());
 if(waiting)text('enableMusic',wasPlaying?'♫ 音を再開':'♫ 音を出す');
 else if(audible&&!document.hidden)wasPlaying=true;
 show('enableMusic',waiting);show('sound',!waiting)
}
A.onState(bgAlert);
function apply(){
 const muted=settings.muted||!settings.volume;
 show('audioHelp',!muted);
 root.classList.toggle('calm',settings.motion);
 $('sound').innerHTML=icon(muted?'mute':'speak');$('sound').setAttribute('aria-label',muted?'音を出す':'音を消す');$('sound').setAttribute('aria-pressed',String(!muted));
 $('guide').setAttribute('aria-label','遊び方と設定');$('level').value=muted?0:settings.volume;['longSong','motion','wait'].forEach(k=>$(k).checked=settings[k]);
 $('bgLevel').value=settings.bgm;
 A.setVolume(muted?0:settings.volume/100);A.setBgm(settings.bgm/100);save('settings',settings);bgAlert()
}
apply();
const wake=(gesture=false)=>{if(!settings.volume||settings.muted)return;A.wake(gesture);A.menu(scene==='game');bgAlert()};
wake();
function unlock(ev){
 if(ev.target.closest?.('#sound,#enableMusic,#restartAudio'))return;
 if(A.needsTap())wake(true)
}
for(const k of ['pointerdown','touchend','keydown','click'])document.addEventListener(k,unlock,{capture:true,passive:true});
$('enableMusic').onclick=()=>wake(true);
$('restartAudio').onclick=()=>{
 if(settings.muted||!settings.volume)return;
 A.wake(true,true);A.menu(scene==='game');A.fx('choose');bgAlert()
};
$('sound').onclick=()=>{if(!settings.muted&&settings.volume&&A.needsTap()){wake(true);return}settings.muted=!(settings.muted||!settings.volume);if(!settings.volume)settings.volume=78;apply();wake(true);A.fx('choose')};
$('level').oninput=e=>{settings.volume=+e.target.value;settings.muted=!settings.volume;apply();wake()};
$('bgLevel').oninput=e=>{settings.bgm=+e.target.value;apply();wake()};
for(const k of ['longSong','motion','wait'])$(k).onchange=()=>{settings[k]=$(k).checked;apply()};
show('wide',!!document.fullscreenEnabled);
$('wide').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{show('wide',false)}};
document.addEventListener('fullscreenchange',()=>{$('wide').innerHTML=icon(document.fullscreenElement?'minimize':'expand');$('wide').setAttribute('aria-label',document.fullscreenElement?'全画面を終了':'全画面')});
function chooseLine(i,k,j,subtitle=true){
 let opts=LINES[i][k],id=i+k;
 if(j==null)j=variations[id]==null?Math.floor(Math.random()*opts.length):(variations[id]+1+Math.floor(Math.random()*Math.max(1,opts.length-1)))%opts.length;
 variations[id]=j;
 if(subtitle){lastLine=[i,k,j];text('speaker',shorts[i]);text('line',opts[j])}
 return j
}
function speak(i,k,j,subtitle=true){
 j=chooseLine(i,k,j,subtitle);
 A.voice(i,k,j);return LINES[i][k][j];
}
function notify(s,duration=1800){
 clearTimeout(flashTimer);text('flash',s);show('flash',true);flashTimer=setTimeout(()=>show('flash',false),duration)
}
function award(...ids){
 const fresh=ids.filter(k=>!awards.has(k));
 if(!fresh.length)return;
 fresh.forEach(k=>awards.add(k));save('awards',[...awards]);notify('✦ お祭り手帳に'+fresh.length+'枚追加！');
}
function navigate(s){
 if(s==='title')challenge=null;
 token++;A.stopForeground();clearTimeout(reactTimer);show('reaction',false);show('flash',false);
 scene=s;mode='idle';root.dataset.scene=s;root.dataset.mode=mode;
 ['title','setup','game'].forEach(k=>show(k,k===s));show('home',s!=='title');text('home',s==='game'?'‹ 相手選び':'‹ タイトル');
 A.menu(s==='game');
 $('home').blur();if(s==='setup'){selectOpponent(op);selectMe(me,custom)}
}
function ask(label,body,action){
 text('ask',body);text('yes',label);afterConfirm=action;sheet('confirmPanel','確認')
}
$('yes').onclick=()=>{let f=afterConfirm;$('sheet').close();f?.()};
$('no').onclick=$('close').onclick=()=>$('sheet').close();
$('home').onclick=()=>{if(scene==='game'&&mode!=='finish')ask('相手選びへ','この試合を終えて相手を選び直しますか？',()=>navigate('setup'));else navigate(scene==='game'?'setup':'title')};
$('begin').onclick=()=>navigate('setup');
const shareAudio=()=>({muted:settings.muted||!settings.volume,volume:settings.volume/100});
$('shareGame').onclick=()=>YoiSocial.open({kind:'invite',op,hardware:info.hardware,...shareAudio()});
$('shareResult').onclick=()=>{
 if(scene!=='game'||mode!=='finish')return;
 A.stopForeground();
 YoiSocial.open({kind:'result',op,opponent:names[op],player:names[me],me:src(me,left()),foe:src(op,3-wins),
   photo:custom?selfSrc(left()):'',nick,wins,losses,draws,score:earned,revived,pats,
   peeks:history.filter(r=>r.peeked).length,perfects:history.filter(r=>r.grade===2).length,
   history:history.map(({mine,hand,result,grade,peeked})=>({mine,hand,result,grade,peeked})),
   hardware:info.hardware,...shareAudio()})
};
function sheet(id,title){
 for(const e of $('sheet').querySelectorAll(':scope > section'))e.hidden=e.id!==id;
 text('caption',title);if(!$('sheet').open)$('sheet').showModal();$('sheet').scrollTop=0;freezeCheck();
}
$('guide').onclick=()=>sheet('guidePanel','遊び方と設定');
// A lesson uses only examples until the player spends a peek. Never draw a fresh game card here.
let lessonIndex=0;
// Three matches, a mismatch, and a no-hint case, all from the stored histogram.
const examples=[];
for(let i=0;i<info.count;i++){
 const pair=Q.example(i);
 const slot=pair.twin===null?4:pair.hand===pair.twin?pair.hand:3;
 examples[slot]??=pair
}
const lessonExamples=examples.filter(Boolean);
function explainPeek(){
 const live=peeked, row=live?card:lessonExamples[lessonIndex];
 text('lessonMode',live?'第'+(history.length+1)+'番の透視':'練習用の例');
 text('lessonSource',info.source);
 text('lessonWhy',basisStory+'「透視」で見るのは事前に測ったペアの片側です。'+(info.hardware?'実機では数字がそろわないこともあります。':''));
 function line(id,bits,move,visible){
   const chars=visible?bits:'?'.repeat(bits.length);
   $(id).innerHTML=[...chars].map(n=>'<i>'+n+'</i>').join('');
   $(id+'Hand').innerHTML=!visible?'？':move===null?'判定なし':icon(symbols[move])+moves[move]
 }
 line('lessonTwin',row.b,row.twin,true);
 line('lessonFoe',row.a,row.hand,!live);
 const value=parseInt(row.b,2);
 const weights=Array.from(row.b,(_,i)=>2**(row.b.length-i-1)),parts=weights.filter((_,i)=>row.b[i]==='1');
 text('lessonWeights','二進数では、左から順に'+weights.join('、')+'の位です。１が立っている位だけを足します。「'+row.b+'」なら'+(parts.length>1?parts.join(' ＋ ')+' ＝ '+value:parts.length?value+'の位だけで、'+value:'１がないので０')+'です。');
 text('lessonMath',row.twin===null?'隠し手が「'+row.b+'」なら判定なし。相手の手はそのまま使います。':'二進数の「'+row.b+'」は十進数で'+value+'。３で割った余りは'+row.twin+'なので、'+moves[row.twin]+'です。');
 text('lessonWin',live?'相手の手は勝負の後に確認しよう。':(row.twin===null?'判定なし。':row.hand===row.twin?'一致！':'不一致。')+'相手は'+moves[row.hand]+'。'+moves[(row.hand+2)%3]+'で一本！');
 text('lessonNote',live?'両方の手が出たときの一致率は'+rate+'。勝敗は相手の手で決まります。':'これは練習用の例です。本番の手や透視の残り回数は変わりません。');
 show('exampleNext',!live&&lessonExamples.length>1);
 $('lessonExtra').open=false;$('lessonBinary').open=false;
}
$('whyPeek').onclick=()=>{
 if(!front()||scene!=='game'||!['ready','sing'].includes(mode))return;
 lessonIndex=0;explainPeek();sheet('peekPanel','量子もつれ透視のしくみ')
};
$('exampleNext').onclick=()=>{lessonIndex=(lessonIndex+1)%lessonExamples.length;explainPeek()};
$('lessonClose').onclick=()=>$('sheet').close();
$('wipe').onclick=()=>ask('消去する','この版の名札・番付・手帳・写真・設定をすべて消し、タイトルへ戻りますか？',()=>{
 for(const k of ['nick','scores','settings','awards','me','op'])try{localStorage.removeItem('yoi.'+k)}catch{}
 records=[];priorScores=[];awards.clear();op=0;me=1;forgetPics();nick='';$('nick').value='';$('rankPanel').replaceChildren();text('me','');Object.assign(settings,defaults());apply();navigate('title');notify('この端末の記録を消去しました')
});
$('sim').onclick=()=>{
 const last=scene==='game'?history.at(-1):null;
 const pair=last||lessonExamples[0];
 text('blueCase',last?'直前の一番':'ペアの例');
 for(const [k,b,h] of [['A',pair.a,pair.hand],['B',pair.b,pair.twin]]){
   text('blueBits'+k,b);
   $('blue'+k).innerHTML=h==null?'判定なし':icon(symbols[h])+moves[h]
 }
 text('blueMatch',(pair.twin===null?'隠し手は判定なしです。':pair.hand===pair.twin?'このペアは両方とも'+moves[pair.hand]+'です。':'このペアは手がそろいませんでした。')+'ペアはあなたが手を選ぶ前に決まり、勝敗には相手の手を使います。');
 show('blueLearn',mode!=='sing');sheet('bluePanel',info.hardware?'blueqatで取得した実機データ':'blueqatのシミュレーション')
};
$('study').onclick=$('proof').onclick=()=>{A.stopForeground();Learn.open(scene==='game'?history:[])};
$('blueLearn').onclick=()=>{$('sheet').close();A.stopForeground();Learn.open(scene==='game'?history:[],'log')};
$('album').onclick=$('book').onclick=()=>{A.stopForeground();Album.open({unlocked:[...awards],opponent:op,volume:settings.muted?0:settings.volume/100,unlockKyu:()=>rememberSong('kyuRare')})};
let pageAway=false,alignSong=false;
function freezeCheck(){
 const background=pageAway||document.hidden;
 const stop=background||($('sheet').open&&scene==='game'&&mode==='sing');
 if(frozen!==stop){
   if(stop)suspendedAt=performance.now();else wall+=performance.now()-suspendedAt;
   frozen=stop
 }
 if(background&&mode==='sing')alignSong=true;
 A.pause(stop,background)
}
function foreground(){
 freezeCheck();
 if(pageAway||document.hidden)return;
 A.recover();
 A.menu(scene==='game');
 bgAlert()
}
document.addEventListener('visibilitychange',foreground);
window.addEventListener('pagehide',()=>{pageAway=true;freezeCheck()});
window.addEventListener('pageshow',()=>{pageAway=false;foreground()});
window.addEventListener('focus',foreground);
document.addEventListener('close',e=>{if(e.target===$('sheet')){freezeCheck();if(!$('mirrorPanel').hidden)A.stop('talk')}
 if(front())A.menu(scene==='game')
},true);
$('ranks').onclick=()=>{
 const box=$('rankPanel');box.replaceChildren();
 for(let revivedClass of [false,true]){
   let h=document.createElement('h3');h.textContent=revivedClass?'復活あり':'三本先取';box.append(h);
   const list=records.filter(s=>!!s.revived===revivedClass);
   if(!list.length){let em=document.createElement('p');em.textContent='この部門の記録はまだありません。';box.append(em)}
   list.forEach((s,j)=>{
     let e=document.createElement('div'),im=new Image(),b=document.createElement('b'),a=document.createElement('span'),v=document.createElement('strong');
     im.src=src(s.foe);im.alt=names[s.foe];b.textContent=j+1;
     a.textContent=s.name+'　対 '+shorts[s.foe]+'　'+s.wins+'勝'+s.losses+'敗'+s.draws+'分';v.textContent=format(s.score)+'点';e.append(b,im,a,v);box.append(e)
   })
 }
 sheet('rankPanel','この端末の番付')
};
function chooseUI(){
 names.forEach((name,i)=>{
   const b=document.createElement('button');b.id='opp'+i;b.className='candidate';b.style.setProperty('--accent',colors[i]);
   b.innerHTML='<img alt="" src="'+src(i)+'"><strong>'+name+'</strong><small>'+desc[i]+'</small>';
   b.onclick=()=>selectOpponent(i);$('candidates').append(b);
   const a=document.createElement('button');a.id='ava'+i;a.setAttribute('aria-label','あなたの姿を'+name+'にする');a.innerHTML='<img alt="" src="'+src(i)+'">';a.onclick=()=>{A.fx('choose');selectMe(i,false)};$('avatars').append(a)
 });
 moves.forEach((s,i)=>{
   const el=document.createElement('button');el.id='hand'+i;el.className='move';el.setAttribute('aria-keyshortcuts',''+(i+1));
   el.innerHTML=icon(symbols[i])+'<span>'+s+'</span>';
   el.onclick=()=>selectHand(i);$('hands').append(el)
 });
}
chooseUI();
function selectOpponent(i){
 if(challenge?.op!==i)challenge=null;
 text('chooseTitle',challenge?(challenge.goal?'挑戦状　'+format(challenge.goal)+'点に挑戦！':'挑戦状　三本先取で勝とう！'):'誰と野球拳する？');
 op=i;names.forEach((_,j)=>$('opp'+j).setAttribute('aria-pressed',String(j===op)));
 root.style.setProperty('--accent',colors[i]);text('previewText',speak(op,'intro',null,false));
 A.load('music/'+op+'-full.mp3')
}
$('preview').onclick=()=>selectOpponent(op);
function selectMe(i,photo){
 me=i;custom=photo&&!!Photo.get(3);
 text('mirror',custom?'写真を確認':charms[me]?'ポーズ集':'試着ミラー');
 names.forEach((_,j)=>$('ava'+j).setAttribute('aria-pressed',String(!custom&&j===me)));
 $('upload').setAttribute('aria-pressed',String(custom));show('erase',!!Photo.get(3));
 $('upload').replaceChildren();if(Photo.get(3)){const im=new Image();im.src=Photo.get(3);im.alt='';$('upload').append(im)}
 $('upload').append(custom?'写真を編集':Photo.get(3)?'写真を使う':'＋ 写真で参加')
}
$('upload').onclick=()=>{if(!custom&&Photo.get(3))selectMe(me,true);else {A.stop('talk');Photo.pick(()=>selectMe(me,true))}};
function forgetPics(){Photo.clear();$('pair').replaceChildren();for(const k of ['fitPic','selfPic'])$(k).removeAttribute('src');selectMe(me,false)}
$('erase').onclick=()=>{forgetPics();notify('写真を消去しました')};
function fit(){
 $('fitPic').src=selfSrc(fitStage);$('fitPic').classList.toggle('pic',custom);
 text('fitPhrase',custom?'':speak(me,'fit',fitStage,false));
 const poses=custom||!!charms[me];
 text('items',custom?['３敗目','２敗目','１敗目','最初の写真'][fitStage]:itemsOf(me,fitStage,' ＋ '));
 text('off',poses?'次の姿':'ひとつ外す');text('on',poses?'前の姿':'着直す');
 $('fitPic').alt=custom?'あなたの写真':names[me]+'　'+$('items').textContent;
 $('off').disabled=!fitStage;$('on').disabled=fitStage===3;show('fitButtons',scene==='setup');
 sheet('mirrorPanel',custom?'あなたの写真':names[me]+(poses?'　ポーズ集':'　試着ミラー'))
}
$('mirror').onclick=$('selfCheck').onclick=()=>{if(mode!=='sing'){fitStage=scene==='game'?left():3;fit()}};
$('off').onclick=()=>{fitStage=Math.max(0,fitStage-1);fit()};
$('on').onclick=()=>{fitStage=3;fit()};
function state(s){
 mode=s;root.dataset.mode=s;
 const choosing=s==='ready'||s==='sing';show('choose',choosing);show('result',!choosing);
 show('drum',s==='sing');show('songStart',s==='ready');$('selfCheck').disabled=s==='sing';
 $('talk').disabled=s==='sing';
}
function start(){
 navigate('game');wins=losses=draws=hearts=pats=earned=0;peeks=1;revived=false;history=[];session=Date.now()+'-'+Math.random();
 // Roll once per match. Retrying the opening without choosing a hand keeps the take.
 rareOpening=op===0&&awards.has('kyuDebut')&&Math.random()<kyuRareChance;
 nick=$('nick').value.trim().slice(0,10);save('nick',nick);save('me',me);save('op',op);text('hearts','♡♡♡');$('pet').classList.remove('full');
 $('sticker').src=asset('art/pat'+op+'.webp');lastTap=lastReaction=-5000;
 [rareOpening?'rare':'full','short','tie'].forEach(k=>A.load('music/'+op+'-'+k+'.mp3'));
 refresh();ready();speak(op,'intro');hushUntil=0;
}
$('start').onclick=start;
function refresh(){
 text('pointTitle',challenge?(challenge.goal?'目標 '+format(challenge.goal):'目標 ３勝'):'得点');$('pointTitle').classList.toggle('hasGoal',!!challenge);
 text('me',selfName());text('foe',shorts[op]);text('points',format(earned));$('star').src=src(op,3-wins);$('star').alt=names[op]+'の現在の姿';
 $('selfPic').src=selfSrc(left());$('rivalPic').src=$('star').src;
 for(const [id,n] of [['myWins',wins],['theirWins',Math.min(3,losses-Number(revived))]]){
  $(id).innerHTML=[0,1,2].map(j=>'<i class="'+(j<n?'lit':'')+'"></i>').join('');$(id).setAttribute('aria-label',n+'本')
 }
 text('myItems',custom?'写真で参加':itemsOf(me,left()));
 text('theirItems',itemsOf(op,3-wins));
 text('retry',custom?'もう一本復活':charms[me]?'札を戻して復活':'装備を戻して復活')
}
function ready(reuse=false){
 state('ready');$('beatText').classList.remove('clash');locked=false;hand=grade=null;
 if(!reuse){card=Q.draw();peeked=false}
 text('round','第 '+(history.length+1)+' 番');text('beatText',reuse?'もう一度！':'どの手でいく？');text('prompt',reuse?'手を選んで、同じ番をもう一度':'選んだ手で歌がスタート');
 text('note','先に３勝！ 歌の途中も変更OK');
 $('fill').style.width='0%';$('drum').disabled=false;$('drum').className='';selection();hint();
}
function selection(){
 moves.forEach((_,i)=>{$('hand'+i).setAttribute('aria-pressed',String(hand===i));$('hand'+i).disabled=locked});
}
function peekCount(){
 $('peek').disabled=peeked||!peeks||locked;
 text('hint',peeked?'隠し手は '+(moves[card.twin]||'判定なし'):peeks?'もつれ透視 '+peeks+'回':'なでて透視＋1');
 text('petBonus',!pats&&peeks?'3回で透視＋1':'透視 残り'+peeks+'回');
 $('pet').setAttribute('aria-label','なでなで。あと'+(3-pats%3)+'回で透視が１回増えます。残り'+peeks+'回')
}
function hint(){
 peekCount();
 text('whyLabel',peeked?'透視の解説':'透視のしくみ');
 if(peeked)text('note',card.twin===null?'今回は勘で勝負！':'全体の一致率 '+rate);
 else if(history.at(-1)?.grade===2){
   // A drum bonus reveals all but the last hidden bit, never the opponent.
   const prefix=card.b.slice(0,-1);
   const possible=[0,1].map(v=>{const bits=prefix+v;return bits.includes('0')?moves[parseInt(bits,2)%3]:'判定なし'});
   text('note','極！ 隠し手は'+possible.join('か'))
 }
}
$('peek').onclick=()=>{
 if(!peeks||peeked||locked||!front()||!['ready','sing'].includes(mode)||mode==='sing'&&songTime()>=target)return;
 peeks--;peeked=true;hint();A.fx('peek');burst(.63,.56,15);
 if(mode==='ready')speak(op,'peek')
};
function selectHand(i){
 if(!front()||scene!=='game'||locked||!['ready','sing'].includes(mode)||mode==='sing'&&songTime()>=target)return;
 hand=i;selection();A.fx('choose');if(mode==='ready')sing()
}
$('songStart').onclick=()=>sing();
function songTime(){
 if(!clock)return elapsed;
 if(frozen)return elapsed;
 if(alignSong&&clock.ctx&&settings.volume&&!settings.muted){
   if(A.needsTap()||clock.ctx.currentTime<=clock.stamp+elapsed)return elapsed;
   wall=performance.now()-(clock.ctx.currentTime-clock.stamp)*1000;
   alignSong=false
 }
 const t=(performance.now()-wall)/1000;
 if(clock.ctx&&clock.ctx.state==='running'&&Math.abs(clock.ctx.currentTime-clock.stamp-t)<.7)return clock.ctx.currentTime-clock.stamp;
 return t;
}
const lyrics=[[0,'やーきゅーうー'],[1.7,'すーるなら'],[4,'こういう具合に'],[5.9,'しやしゃんせ'],[8,'アウト！'],[9,'セーフ！'],[10,'よよいの…'],[11,'よい！']];
async function sing(){
 if(mode!=='ready')return;
 const id=++token;currentSong=history.at(-1)?.result===0?'tie':settings.longSong||!history.length?'full':'short';
 target={full:11,short:3,tie:1.5}[currentSong];state('sing');clock=null;alignSong=false;elapsed=-.01;A.stop('talk');lastLine=null;
 $('drum').style.setProperty('--cueLight','0');
 $('drum').querySelector('small').textContent=currentSong==='tie'?'ほい！で一打':'よい！で一打';
 text('line','♪　'+(currentSong==='tie'?'あいこでほい！':'野球拳'));text('beatText','♪');text('prompt','最後の合図までに手を決めよう');
 if(!peeked&&history.at(-1)?.grade!==2)text('note',settings.motion?'太鼓が金色になったら叩こう':'光の輪が重なったら叩こう');
 // Both performances share the full 12 s chart and the exact 11 s drum cue.
 const rare=rareOpening&&!history.length&&currentSong==='full';
 const audio=await A.music(op,rare?'rare':currentSong);
 if(id!==token)return;
 clock=audio||{};wall=performance.now()+(audio?55:0);if(frozen)suspendedAt=performance.now();
 const cues=currentSong==='tie'?[[0,'あいこ'],[1,'で…'],[1.5,'ほい！']]:currentSong==='short'?lyrics.slice(4).map(([n,s])=>[n-8,s]):lyrics;
 let idx=-1;
 const frame=()=>{
   if(id!==token||mode!=='sing')return;
   elapsed=songTime();
   if(!frozen){
    const p=Math.max(0,elapsed),f=Math.min(1,p/target),last=target-p;
    $('fill').style.width=(f*100)+'%';
    const v=cues.findLastIndex(([t])=>p>=t);
    if(v!==idx){
      idx=v;text('beatText',cues[v][1]);pulse($('beatText'));
      if(rare&&v===1)text('line','♪　キュウの本気！')
    }
    $('beatText').style.setProperty('--progress',Math.min(100,100*(p-cues[idx][0])/((cues[idx+1]?.[0]||target+.43)-cues[idx][0]))+'%');
    if(!locked){
      text('prompt',hand===null?'手を選んで！':moves[hand]+' を選択中　・　まだ変えられるよ');
      if(p>=target){locked=true;selection();$('peek').disabled=true;text('prompt',hand===null?'手が出てないよ！':moves[hand]+' で勝負！');if(hand!==null){$('beatText').append('　'+moves[hand]+' 対 '+moves[card.hand]);$('beatText').classList.add('clash')}}
    }
    if(grade===null){
      const drum=$('drum');
      drum.className=Math.abs(last)<=.155?'now':last<=.7&&last>=-.365?'near':'';
      if(!settings.motion&&last<=1.1){
       drum.style.setProperty('--cueSize',String(1+Math.max(0,last)*.48));
       drum.style.setProperty('--cueLight',String(Math.max(0,Math.min(1,(1.1-last)*3,1+last*5))))
      }
    }
    if(!settings.motion)$('game').style.setProperty('--downbeat',String(Math.max(0,1-(p%.5)*3.5).toFixed(2)));
    if(p>=target+.45){
      $('beatText').classList.remove('clash');
      if(hand===null){ready(true);speak(op,'intro')}else{
        if(op===0&&!history.length)rememberSong('kyuDebut');
        judge()
      }
      if(rare&&rememberSong('kyuRare'))notify('♪ 手帳に「キュウの本気」を追加！',2700);
      return
    }
   }
   requestAnimationFrame(frame)
 };requestAnimationFrame(frame)
}
let strikeEnd,lastWarmup=-Infinity;
function hit(){
 if(!clock||frozen||mode!=='sing'||grade!==null)return;
 // Integer microseconds keep the same inclusive boundaries for all three songs.
 const delta=Math.round((songTime()-target)*1e6);
 // Quietly acknowledge practice hits. They do not spend the scored strike.
 const practice=delta < -720000, t=performance.now();
 if(delta>370000||(practice&&t-lastWarmup<85))return;
 const face=$('taiko');
 if(!settings.motion){
  clearTimeout(strikeEnd);face.classList.remove('strike');void face.offsetWidth;face.classList.add('strike');
  strikeEnd=setTimeout(()=>face.classList.remove('strike'),250)
 }
 if(practice){lastWarmup=t;A.fx('warmup');return}
 grade=Math.abs(delta)<=155000?2:Math.abs(delta)<=365000?1:0;
 $('drum').className='hit';$('drum').disabled=true;$('drum').querySelector('small').textContent=[delta<0?'早い':'遅い','良！','極！'][grade];A.fx('drum');
 if(grade){const r=face.getBoundingClientRect();burst((r.x+r.width*.5)/innerWidth,(r.y+r.height*.39)/innerHeight,grade*11)}
}
$('drum').onpointerdown=e=>{if(e.button===0)hit()};$('drum').onclick=e=>{if(!e.detail)hit()};
function judge(){
 const r=[0,-1,1][(hand-card.hand+3)%3];
 history.push({...card,mine:hand,grade:grade||0,result:r,peeked});
 if(r>0)wins++;else if(r<0)losses++;else draws++;
 const done=wins===3||!left();
 earned=YoiScore(wins,losses,history,revived);state(done?'finish':'reveal');refresh();pulse($('star'));
 const badges=[];if(peeked&&r>0)badges.push('cg0');if(grade===2)badges.push('cg2');if(wins===3)badges.push('cg3');
 if(badges.length)award(...badges);
 text('verdict',done?(r>0?'あなたの勝ち！':shorts[op]+'の勝ち！'):r>0?'一本！':r<0?'取られた！':'あいこ！');
 const side=(photo,move)=>'<div><img alt="" src="'+photo+'"><span>'+icon(symbols[move])+moves[move]+'</span></div>';
 $('pair').innerHTML=side(selfSrc(left()),hand)+'<b>対</b>'+side(src(op,3-wins),card.hand);
 text('tally',wins+'勝 '+losses+'敗 '+draws+'分　'+(grade===null?'':('太鼓 '+(grade===0?$('drum').querySelector('small').textContent:grade===1?'良':'極')))+(revived?'　復活戦':''));
 const loser=r>0?op:me;
 let detail='どちらもそのまま';
 if(r){
   if(r<0&&custom)detail='あなたの残りは'+left()+'本';
   else if(charms[loser])detail=r>0?shorts[op]+'の'+charms[op]+'を取った！':charms[me]+'を１枚取られた！';
   else detail=(r>0?shorts[op]:'あなた')+'の'+gear[loser][r>0?wins-1:2-left()]+'が外れた！'
 }
 text('detail',detail);
 text('proof','隠し手は '+(moves[card.twin]||'判定なし')+'　答え合わせ ›');
 text('next',done?'もう一戦！':r?'次の勝負 ▶':'あいこで ▶');
 show('snap',done);show('shareResult',done);show('endOpts',done);show('retry',done&&r<0&&!revived);
 if(done){
   if(challenge)text('detail',wins!==3?'挑戦状　もう一度、３勝を目指そう！':!challenge.goal?'挑戦成功！ 三本取った！':earned>=challenge.goal?'挑戦成功！ 目標 '+format(challenge.goal)+'点をクリア':'目標まであと '+format(challenge.goal-earned)+'点！');
   priorScores=records.slice();records.push({name:selfName(),foe:op,score:earned,wins,losses,draws,revived,id:session});
   records.sort((a,b)=>b.score-a.score);
   records=[false,true].flatMap(k=>records.filter(v=>!!v.revived===k).slice(0,5));save('scores',records);
 }
 if(r>0){burst(.28,.44,done?65:24);burst(.74,.42,done?64:18)}else if(done)burst(.36,.38,30);
 const what=done?(r>0?'defeat':'victory'):r>0?'lose':r<0?'win':'draw',id=token;
 const lineId=chooseLine(op,what),cue=lastLine,delay=currentSong==='tie'?120:320;
 hushUntil=performance.now()+delay+950;
 setTimeout(()=>{
   if(id!==token||scene!=='game'||document.hidden||!front()||cue!==lastLine)return;
   A.fx(done&&r>0?'victory':r>0?'win':r===0?'draw':'loss');A.voice(op,what,lineId)
 },delay)
}
$('next').onclick=()=>{
 if(mode==='finish'){start();return}
 if(mode!=='reveal')return;
 ++token;A.stop('talk');A.stop('song');text('line','♪　野球拳');lastLine=null;ready();if(!settings.wait)sing();else speak(op,'intro')
};
$('retry').onclick=()=>{if(revived||mode!=='finish'||left())return;
 revived=true;++token;records=priorScores.slice();save('scores',records);
 refresh();ready();notify(custom?'もう一本、復活！':charms[me]?charms[me]+'を１枚戻して、復活！':'装備を１つ着直して、復活！');speak(op,'intro')};
$('reselect').onclick=()=>navigate('setup');
$('snap').onclick=()=>{
 A.stop('song');speak(op,'photo');Photo.open({me:selfSrc(left()),foe:src(op,3-wins),nick,custom,player:custom?'あなた':names[me],opponent:names[op],wins,losses,draws,revived,score:earned,hearts,hardware:info.hardware})
};
window.YoiSocial?.setup(names,entry=>{
 if(scene!=='title')return;
 challenge=entry;op=entry.op;navigate('setup');
 notify(names[op]+(entry.goal?'に勝って '+format(entry.goal)+'点以上を目指そう！':'から三本取れば挑戦成功！'),3200)
},shareAudio());
function pulse(el){if(settings.motion)return;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')}
$('talk').onclick=()=>{if(lastLine)speak(...lastLine)};
function pat(){
 if(scene!=='game'||!front())return;
 const now=performance.now();if(now-lastTap<185)return;lastTap=now;
 pats++;hearts=Math.min(3,pats);
 const fill=(pats-1)%3+1,reward=fill===3;
 text('hearts','♥'.repeat(fill)+'♡'.repeat(3-fill));pulse($('hearts'));
 $('pet').classList.toggle('full',reward);
 if(reward){peeks++;if(pats===3)award('cg1','pat'+op)}
 peekCount();
 text('reactText',reward?'透視 ＋1回！':fill===2?'あと１回！':'♥');show('reaction',true);pulse($('reaction'));clearTimeout(reactTimer);reactTimer=setTimeout(()=>show('reaction',false),reward?1500:1080);
 const r=$('touch').getBoundingClientRect();burst((r.x+r.width*.58)/innerWidth,(r.y+r.height*.8)/innerHeight,7,true);
 if(mode!=='sing'&&now>hushUntil&&now-lastReaction>1750){lastReaction=now;A.fx('heart');speak(op,'pet')}
}
$('pet').onclick=pat;
const touch=$('touch');
touch.onpointerdown=e=>{if(e.button!==0||pointer)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY};touch.setPointerCapture(e.pointerId);pat()};
touch.onpointermove=e=>{if(pointer?.id!==e.pointerId)return;if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>Math.max(18,touch.clientWidth*.1)){pointer.x=e.clientX;pointer.y=e.clientY;pat()}};
touch.onlostpointercapture=touch.onpointercancel=touch.onpointerup=e=>{if(pointer?.id===e.pointerId)pointer=null};
window.addEventListener('keydown',e=>{
 if(!front()||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea,select')||e.target.closest('a[href]'))return;
 const focusButton=e.target.closest('button')&&e.target.matches(':focus-visible');
 if(scene==='game'){
   if(['1','2','3'].includes(e.key))selectHand(+e.key-1);
   else if(e.code==='KeyP')$('peek').click();
   else if(e.code==='KeyN')pat();
   else if(e.code==='Space'&&mode==='sing'){e.preventDefault();hit()}
   else if(e.key==='Enter'&&!focusButton){e.preventDefault();if(mode==='ready')sing();else if(mode==='reveal'||mode==='finish')$('next').click()}
 }else if(e.key==='Enter'&&!focusButton){e.preventDefault();$(scene==='title'?'begin':'start').click()}
 if(e.key==='Escape'&&scene!=='title')$('home').click();
});
const cv=$('confetti'),g=cv.getContext('2d'),sparks=[];let anim=0,prev=0;
// Track in-app browser chrome without resizing the game during pinch zoom or text input.
function fitViewport(){
 const view=window.visualViewport;
 if(!view||Math.abs(view.scale-1)>.01||document.activeElement?.matches('input,textarea'))return;
 document.documentElement.style.setProperty('--visual-height',Math.round(view.height)+'px');
}
fitViewport();
window.visualViewport?.addEventListener('resize',fitViewport);
window.addEventListener('pageshow',fitViewport);
window.addEventListener('resize',fitViewport);
function size(){const d=Math.min(1.6,devicePixelRatio);cv.width=innerWidth*d;cv.height=innerHeight*d;g.setTransform(d,0,0,d,0,0)}
size();addEventListener('resize',size);
function burst(x,y,n,heart=false){
 if(settings.motion)return;
 for(let i=0;i<n&&sparks.length<200;i++){
  let a=Math.random()*Math.PI*2,f=(heart?90:320)*(.25+Math.random());
  sparks.push({x:x*innerWidth,y:y*innerHeight,dx:f*Math.cos(a),dy:f*Math.sin(a)-(heart?100:90),t:0,h:heart,c:(heart?['#ff719c','#fff1d2','#ffb6cc']:['#ffde6d','#ff669d','#6afffd','#fff7da'])[i%(heart?3:4)],z:9+Math.random()*14})
 }
 if(!anim){prev=performance.now();anim=requestAnimationFrame(paint)}
}
function paint(t){
 const dt=Math.min(.045,(t-prev)/1000);prev=t;g.clearRect(0,0,innerWidth,innerHeight);
 for(let i=sparks.length-1;i>=0;i--){
  const p=sparks[i];p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=(p.h?-25:432)*dt;p.t+=dt;
  if(p.t>1.12){sparks.splice(i,1);continue}
  g.save();g.globalAlpha=Math.min(1,1.12-p.t);g.fillStyle=p.c;g.translate(p.x,p.y);
  if(!p.h)g.rotate(p.t*6);g.font='bold '+p.z+'px Georgia';g.fillText(p.h?'♥':'✦',0,0);g.restore()
 }
 anim=sparks.length?requestAnimationFrame(paint):0;
}
})();
