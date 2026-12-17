/* Local share studio. No network requests, third-party SDKs or stored drafts. */
(() => {
'use strict';
const num=n=>Number(n).toLocaleString('ja-JP');
const title='量子もつれ野球拳 〜宵の華〜', hash='#量子もつれ野球拳';
// No remote icons, tracking pixels or automatic redirects. A platform button
// prepares the post locally. Only the separate Open button visits its service.
const services={
 instagram:{name:'Instagram',home:'https://www.instagram.com/',icon:'<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="4.3" fill="none" stroke="currentColor" stroke-width="2.1"/><circle cx="17.6" cy="6.6" r="1.3"/>'},
 facebook:{name:'Facebook',home:'https://www.facebook.com/',link:'https://www.facebook.com/sharer/sharer.php?u=',icon:'<path d="M13.6 23v-9h3.1l.5-3.7h-3.6V8c0-1.1.3-1.8 1.9-1.8h2V2.8c-.4-.1-1.6-.3-3-.3-3 0-5.1 1.9-5.1 5.3v2.5H6.2V14h3.2v9z"/>'},
 x:{name:'X',text:'https://twitter.com/intent/tweet?text=',icon:'<path d="M3 3h5.9l12.2 18h-5.9z" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M3 22l7.8-9.1M13.4 10L20.3 2" stroke="currentColor" stroke-width="1.9"/>'},
 line:{name:'LINE',text:'https://line.me/R/share?text=',icon:'<path d="M1 10.7c0-5 5-8.4 11-8.4s11 3.4 11 8.4c0 4.7-6.3 9.2-10.6 11-.8.3-1-.1-.8-1.1.2-1.4.4-1.8-1.2-2C5.2 18 1 15 1 10.7Z"/><text x="12" y="12.8" text-anchor="middle" fill="#076537" font-family="Arial,sans-serif" font-size="6.7" font-weight="900">LINE</text>'},
 threads:{name:'Threads',text:'https://www.threads.com/intent/post?text=',icon:'<path d="M20.3 8.4C19.1 3.9 15.7 2 12 2 6.4 2 3.2 5.7 3.2 12.1S6.3 22 12 22c4.5 0 8.1-2.2 8.1-6.1 0-3.3-3.2-5.1-7.5-5.1-3.2 0-4.6 1.5-4.6 3 0 1.6 1.3 2.9 3.4 2.9 2.7 0 4.2-1.9 4.2-5.5 0-3-1.2-4.5-3.7-4.5-1.5 0-2.7.6-3.4 1.7" fill="none" stroke="currentColor" stroke-width="2.05"/>'},
 bsky:{name:'Bluesky',text:'https://bsky.app/intent/compose?text=',icon:'<path d="M12 11C10 7.3 5 3 2.4 3-.4 3 1 12 3 12.7Q4 13.2 7.6 13C.5 14 5.3 21.5 8.3 21.5Q10.4 21.5 12 16Q13.6 21.5 15.7 21.5C18.7 21.5 23.5 14 16.4 13Q20 13.2 21 12.7C23 12 24.4 3 21.6 3 19 3 14 7.3 12 11Z"/>'},
 tiktok:{name:'TikTok',home:'https://www.tiktok.com/',icon:'<path d="M13 2h3.7c.2 3.3 2.2 5.4 5.3 5.8v3.7c-2.2-.4-3.7-1-5.2-2.1v6.3A6.7 6.7 0 1 1 9 9.1v4a2.8 2.8 0 1 0 4 2.6Z"/>'},
 youtube:{name:'YouTube Shorts',home:'https://www.youtube.com/upload',icon:'<path fill-rule="evenodd" d="M22.9 7Q22.6 4.7 20 4.6a96 96 0 0 0-16 0Q1.4 4.7 1.1 7a35 35 0 0 0 0 10Q1.4 19.3 4 19.4a96 96 0 0 0 16 0q2.6-.1 2.9-2.4a35 35 0 0 0 0-10ZM10 8.5v7l6-3.5Z"/>'},
 discord:{name:'Discord',home:'https://discord.com/app',icon:'<path fill-rule="evenodd" d="M5 5.4Q7 4 9 4l.6 1.4q2.4-.5 4.8 0L15 4q2.3.3 4.2 1.5Q23 11.7 22.5 17q-2 2-5.6 3l-1.2-1.9 2-.9-.5-.5q-5.2 2.3-10.4 0l-.5.5 2 .9L7.1 20q-3.6-1-5.6-3Q1 11.7 5 5.4Zm3.4 9.2a1.9 2.2 0 1 0 0-4.4 1.9 2.2 0 1 0 0 4.4Zm7.2 0a1.9 2.2 0 1 0 0-4.4 1.9 2.2 0 1 0 0 4.4Z"/>'},
 whatsapp:{name:'WhatsApp',text:'https://wa.me/?text=',icon:'<path d="m2 22 1.5-5.1A9.7 9.7 0 1 1 7 20.5Z" stroke="currentColor" fill="none" stroke-width="1.8"/><path d="M7 7.8q1.5-1.7 2.1-.4l1.2 2.5-1 1.5q1.5 2.6 3.6 3.1l1.3-1.3 3.1 1.5q.6 1.6-1.7 2.6C12.1 18.6 4.1 11.2 7 7.8Z"/>'},
 misskey:{name:'Misskey',text:'https://misskey-hub.net/share/?text=',icon:'<path d="M3 19V6l8.8 9.4L21 6v13" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="4"/>'},
 telegram:{name:'Telegram',home:'https://web.telegram.org/',link:'https://t.me/share/url?url=',icon:'<path d="M21.9 4.9 18.8 20q-.2 1.2-1.5.7l-7.6-5.6 8.2-7.4q.8-.8-.4-.3L7 13.9l-5.1-1.7q-1.6-.6.1-1.3l18.7-7.4q1.6-.6 1.2 1.4Z"/>'}
};
const networkButtons=keys=>keys.map(id=>{
 const {name,icon}=services[id];
 return '<button data-app="'+id+'" aria-controls="ssPlatform" aria-pressed="false"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'+icon+'</svg><span>'+name+'</span></button>'
}).join('');
const size={wide:'16:9',square:'1:1',feed:'4:5',story:'9:16'};
const names=['猫宮キュウ','白狐','赤鬼','月うさぎ','豆狸ポン太','天狗こまち'];
const count=s=>Array.from(s).length;
let takeChallenge;
const checksum=n=>[...n].reduce((a,b,i)=>a+Number(b)*[7,3,9,7,3][i],0)%10;
function makeCode(op,goal){
 const body=String(op+1)+String(goal).padStart(4,'0');
 return 'YQ-'+body+'-'+checksum(body)
}
// Zero denotes a win-only challenge. A loss cannot set a meaningful winning score.
const challengeCode=d=>makeCode(d.op,d.wins===3?d.score:0);
function readCode(s){
 const m=String(s||'').normalize('NFKC').toUpperCase().match(/YQ[-\s]?([1-9]\d{4})[-\s]?(\d)(?!\d)/);
 if(!m||+m[1][0]>names.length||+m[2]!==checksum(m[1])||+m[1].slice(1)>7900)return null;
 return {op:+m[1][0]-1,goal:+m[1].slice(1)}
}
function publicBase(s){
 try{
  const u=new URL(s);
  if(u.protocol!=='https:'||u.username||u.password||!u.hostname.includes('.')||/(?:\.local|\.localhost|\.internal|\.lan|\.test|\.\d+)$/i.test(u.hostname))return '';
  return u.origin+u.pathname
 }catch{return ''}
}
function caption(d,type,stats){
 const a=d.opponent||names[d.op];
 if(d.kind==='invite'||!stats){
  if(type===2){
   const introIndex=[0,1,0,1,1,1][d.op];
   const line=window.LINES[d.op].intro[introIndex];
   const quip=['その手、読んだのは猫の勘？ それとも量子もつれ？','化かされる前に「もつれ透視」で先手を取るぞ。','その低音、じゃんけんに必要ですか。','あいこになると、もう一回あの声が聞けるんです。','太鼓を叩く手と、じゃんけんする手。もう一本ほしい。','くっ、まだグーも出してないのに…！'];
   return '量子もつれ野球拳、今夜の推しは'+a+'！\n「'+line+'」\n'+quip[d.op]+'\n'+hash
  }
  if(type===1){
   const q=window.Quantum.info;
   const source=d.hardware?'東京の量子コンピュータ実機「'+q.source+'」で測ったデータをblueqat経由で取得。':'blueqatで'+q.qubits+'量子ビットをシミュレーション。';
   const hint=d.hardware&&q.comparable?'相手と隠し手、両方の手が出た'+q.comparable+'組のうち'+q.matches+'組が一致！':'ペアの片側から相手の手を、もう片側からヒントを作る仕掛けです。';
   return '量子もつれで相手の手を読めるか、野球拳で試してみよう👀\n'+source+'\n'+hint+'\n'+hash
  }
  const intro=d.hardware?'本物の量子コンピュータで、まさかの量子もつれ野球拳🤣\n相手の手は実測データから。隠し手を信じる？ 裏をかく？':'量子もつれの使い道、まさかの野球拳🤣\n「もつれ透視」で相手の手を読めるかな？';
  return (d.kind==='invite'?intro+'\nなでなで3回で透視を1回チャージ！\nよよいの、よい！✊✌️✋':'量子もつれで野球拳！？🏮\n'+a+'とよよいの、よい！ 勝負のあとは記念に一枚📸')+'\n'+hash
 }
 const tally=d.wins+'勝'+d.losses+'敗'+d.draws+'分',score=num(d.score)+'点',win=d.wins===3;
 if(type===2)return '📣 量子もつれ野球拳からの挑戦状！\n'+(win?a+'に勝って、'+score+'以上を出せる？':a+'に負けた…！ 代わりに三本取ってくれる人、求む！')+'\n'+challengeCode(d)+'\nタイトルの「シェア」でコードを入力してね。\n'+hash;
 if(type===1){
  const log=d.history.slice(-10).map(r=>r.result===1?'🟢':r.result===0?'⚪':'🔴').join('');
  return '量子もつれ野球拳 vs '+a+'🥁\n'+(d.revived?'復活戦　':'')+tally+' ／ '+score+'\n'+(d.history.length>10?'直近10番 ':'')+log+'\nなでなで '+num(d.pats)+'回・透視 '+num(d.peeks)+'回・太鼓「極」 '+num(d.perfects)+'回\n'+hash
 }
 const hook=win?(d.revived?'一度負けても、ここから逆転！':d.peeks?'「もつれ透視」を使って三本取った！👀':'もつれ透視を使わずに三本取った！🎉'):(d.peeks?'透視まで使ったのに負けるって、どういうこと🤣':'次はなでなでで透視を増やしてリベンジだ！');
 const drum=d.perfects?'　太鼓「極」'+num(d.perfects)+'回🥁':'';
 return '量子もつれ野球拳で'+a+(win?'に勝った！':'に負けた…！')+'\n'+(d.hardware?'相手の手は本物の量子コンピュータの測定結果から。\n':'')+hook+'\n'+(d.revived?'復活戦　':'')+tally+' ／ '+score+drum+'\n'+hash
}
const markup=`
<header class="ssHeader">
  <span class="ssMark"><svg aria-hidden="true"><use href="#shareMark"/></svg></span>
  <h2 id="ssHeading">SNSシェア</h2><span id="ssSubject"></span>
  <button id="ssClose" aria-label="シェア画面を閉じる" autofocus>×</button>
</header>
<div class="ssBody">
 <section class="ssMedia" aria-label="画像と動画">
  <div class="ssMode">
   <div class="ssBox" id="ssMode"><button data-view="image">画像</button><button data-view="movie">ショート動画</button></div>
   <span id="ssResolution"></span>
  </div>
  <div class="ssPreview">
   <img id="ssArt" alt="共有する画像のプレビュー" hidden>
   <video id="ssVideo" playsinline controls preload="metadata" hidden></video>
   <span id="ssBusy">画像を作成中…</span>
   <div id="ssProgress" hidden><span id="ssPercent"></span><progress id="ssMeter" max="1" value="0"></progress><small>このタブを開いたままお待ちください</small><button id="ssStop">中止</button></div>
  </div>
  <div id="ssMovieRow" hidden>
   <label><input type="checkbox" id="ssAudio">歌・ボイス入り</label>
   <button id="ssMake">▶　動画を作る</button>
  </div>
  <div id="ssFormats" class="ssPicks" aria-label="画像の比率">
   <button data-format="wide"><i></i>横長<small>16:9</small></button>
   <button data-format="square"><i></i>正方形<small>1:1</small></button>
   <button data-format="feed"><i></i>縦長<small>4:5</small></button>
   <button data-format="story"><i></i>ストーリー<small>9:16</small></button>
  </div>
  <div class="ssPicks" id="ssThemes" aria-label="背景と飾り枠">
   <button data-theme="0"><i></i>花火</button><button data-theme="1"><i></i>夜桜</button>
   <button data-theme="2"><i></i>青海波</button><button data-theme="3"><i></i>猫耳</button>
  </div>
  <div class="ssOptions" id="ssOptions">
   <label><input type="checkbox" id="ssStats" checked>戦績</label>
   <label id="ssStampRow" title="画像と動画の最後に挑戦コードを載せる"><input type="checkbox" id="ssStamp">挑戦コード</label>
   <label id="ssNickRow"><input type="checkbox" id="ssNick">名札</label>
   <label id="ssPhotoRow"><input type="checkbox" id="ssPhoto">自分の写真</label>
   <small id="ssCat">♥３つで猫耳を解放</small>
  </div>
  <div class="ssPrivacy" id="ssPrivacy" hidden></div>
 </section>
 <section class="ssEditor" aria-label="投稿文と共有先">
  <details id="ssReceive" hidden>
   <summary>挑戦状を受け取る</summary>
   <div class="ssTake"><input id="ssCode" type="text" autocomplete="off" placeholder="コードか投稿文を貼り付け" aria-label="挑戦コード"><button id="ssJoin" disabled>挑戦</button></div>
   <small id="ssOpponent" role="status"></small>
  </details>
  <div class="ssLine"><label for="ssText">投稿文</label><span id="ssCount"></span><button id="ssUndo" hidden>書き戻す</button><button id="ssCopyText">文章をコピー</button></div>
  <div class="ssBox" id="ssStyles"><button data-style="0">ひとこと</button><button data-style="1">戦績</button><button data-style="2">挑戦状</button></div>
  <textarea rows="5" id="ssText" spellcheck="false" maxlength="1500" aria-label="投稿文" autocomplete="off"></textarea>
  <div class="ssLine ssTools"><label><input id="ssLink" type="checkbox">ゲームのURLを追加</label><button id="ssAlt" title="画像の説明文を表示する">画像の説明文</button></div>
  <div id="ssUrlRow" hidden><div class="ssTake"><input type="url" autocomplete="off" id="ssUrl" placeholder="https://…" aria-label="公開済みゲームのURL"><button id="ssCopyUrl">URLをコピー</button></div><small id="ssUrlNote"></small></div>
  <div id="ssAltRow" hidden><textarea rows="3" readonly id="ssAltText" aria-label="画像の説明文"></textarea><button id="ssCopyAlt">説明文をコピー</button></div>
  <div class="ssDestinations">
   <div class="ssRoute"><strong>シェア先</strong><button id="ssMore" aria-expanded="false" aria-controls="ssOthers">＋ ほかのSNS</button></div>
   <div class="ssNetwork" role="group" aria-label="シェア先を選ぶ">${networkButtons(['instagram','facebook','x','line','threads','bsky'])}</div>
   <div class="ssNetwork" id="ssOthers" role="group" aria-label="ほかのSNS" hidden>${networkButtons(['tiktok','youtube','discord','whatsapp','misskey','telegram'])}</div>
   <div id="ssPlatform" hidden>
    <div class="ssRoute"><strong id="ssService"></strong><button id="ssResetApp" aria-label="シェア先の選択を解除">×</button></div>
    <p id="ssMethod" role="status"></p>
    <div class="ssRoute ssTargets">
     <button id="ssFeed">投稿用 4:5</button><button id="ssStory">縦長 9:16</button><button id="ssUseUrl">URLを追加</button>
     <button id="ssOpen"></button>
    </div>
   </div>
  </div>
 </section>
 <section class="ssSave" aria-label="端末に保存・共有">
  <div class="ssActions">
    <button class="ssGold" id="ssNative"><svg aria-hidden="true"><use href="#shareMark"/></svg><span id="ssNativeLabel">共有</span></button>
    <button id="ssDownload">画像を保存</button><button id="ssCopyImg">画像コピー</button>
  </div>
  <p id="ssHelp"></p>
  <a id="ssOriginal" target="_blank" rel="noopener noreferrer" hidden></a>
 </section>
</div>
<div id="ssStatus" role="status" hidden></div>
`;
function setup(cast,fn,audio={}){
 names.splice(0,names.length,...cast); takeChallenge=fn;
 const code=new URLSearchParams(location.hash.slice(1)).get('yq');
 if(code&&readCode(code))open({kind:'invite',op:readCode(code).op,challenge:code,hardware:window.Quantum.info.hardware,...audio})
}
function openStill(img,meta){open({...meta,still:img.src})}
function open(input){
 if(document.getElementById('shareStudio'))return;
 const dialog=document.createElement('dialog');dialog.id='shareStudio';
 dialog.setAttribute('aria-labelledby','ssHeading');dialog.innerHTML=markup;document.body.append(dialog);
 const $=k=>dialog.querySelector('#ss'+k),all=s=>Array.from(dialog.querySelectorAll(s)),show=(k,on)=>$(k).hidden=!on;
 const text=(k,v)=>$(k).textContent=v;
 const buttonSet=(key,v)=>all('[data-'+key+']').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset[key]===String(v))));
 const still=!!input.still,invite=input.kind==='invite',result=input.kind==='result',canVideo=!still&&window.YoiMovie?.supported();
 let fmt='wide',theme=result&&input.pats>=3?3:0,style=0,movieMode=false,noticeTimer,revision=0,disposed=false,previous='',job=null;
 let canvas,png,picSrc,clip,clipSrc,videoTab,muting=false,busy=false,app='';
 const personal=()=>!!(input.personal||result&&(input.photo&&$('Photo').checked||input.nick&&$('Nick').checked));
 function cleanData(){
   const {nick,photo,challenge,...safe}=input;
   if(result){
     if($('Stats').checked&&$('Stamp').checked)safe.code=challengeCode(input);
     safe.custom=!!(photo&&$('Photo').checked);
     if(safe.custom)safe.me=photo;
     safe.player=nick&&$('Nick').checked?nick:safe.custom?'あなた':input.player;
   }
   return {...safe,stats:result&&$('Stats').checked}
 }
 function status(s,error=false){
   if(disposed)return;
   clearTimeout(noticeTimer);show('Status',!!s);text('Status',s);
   $('Status').classList.toggle('ssError',error);
   if(s)noticeTimer=setTimeout(()=>show('Status',false),error?6000:3200)
 }
 function dropVideo(){
   job?.abort();job=null;
   $('Video').pause();$('Video').removeAttribute('src');$('Video').removeAttribute('poster');$('Video').load();
   if(clipSrc)URL.revokeObjectURL(clipSrc);
   if(videoTab)URL.revokeObjectURL(videoTab);
   videoTab=null;
   clipSrc=clip=null;unmute()
 }
 function unmute(){if(muting){window.YoiAudio.preview('');muting=false}}
 function dispose(){
   if(disposed)return;
   document.removeEventListener('visibilitychange',pausePreview);
   disposed=true;revision++;clearTimeout(noticeTimer);dropVideo();
   if(picSrc)URL.revokeObjectURL(picSrc);$('Art').removeAttribute('src');canvas=png=null;
   dialog.remove()
 }
 function close(){if(dialog.open)dialog.close();dispose()}
 $('Close').onclick=close;dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.addEventListener('close',dispose,{once:true});
 function pausePreview(){if(document.hidden)$('Video').pause()}
 document.addEventListener('visibilitychange',pausePreview);
 $('Video').volume=Number.isFinite(input.volume)?Math.max(0,Math.min(1,input.volume)):.78;
 $('Video').muted=!!input.muted;
 $('Video').onplay=()=>{if(!disposed){muting=true;window.YoiAudio.preview('song')}};
 $('Video').onpause=$('Video').onended=unmute;
 function alt(){
   const d=cleanData();
   if(still)return d.alt;
   if(invite)return title+'。夜空に花火があがる夏祭りで、'+names.join('、')+'がじゃんけんに誘っている。';
   return title+'。'+d.player+'と'+d.opponent+'の'+(d.stats?'対戦記録。'+(d.revived?'復活戦。':'')+d.wins+'勝'+d.losses+'敗'+d.draws+'分、'+num(d.score)+'点。':'記念写真。')+(d.code?'挑戦コード '+d.code+'。':'')
 }
 function publicLink(){
   if(!$('Link').checked)return '';
   const base=publicBase($('Url').value.trim());if(!base)return '';
   const code=result&&$('Stats').checked?challengeCode(input):'';
   return base+(code&&($('Stamp').checked||$('Text').value.includes(code))?'#yq='+code:'')
 }
 const streamText=()=>[$('Text').value.trim(),publicLink()].filter(Boolean).join('\n');
 function validLink(){return !$('Link').checked||!!publicLink()}
 function refreshText(){
   const s=streamText();
   text('Count',count(s)+'字');
   const base=publicLink();
   text('UrlNote',base?'追加するリンク　'+base:'公開済みのゲームのHTTPSアドレスを入力してください。');
   $('UrlNote').classList.toggle('ssInvalid',!base);
   $('CopyUrl').disabled=!base;
   $('CopyText').disabled=!s||!validLink();
   all('[data-app]').forEach(b=>b.disabled=!!services[b.dataset.app].text&&(!s||!validLink()));
   $('AltText').value=alt();$('Art').alt=$('AltText').value;
   updateActions()
 }
 let edited=false;
 function generate(s,remember=true){
   if(remember)previous=$('Text').value;
   style=s;buttonSet('style',style);
   const d=cleanData();
   const labels=result&&d.stats?['ひとこと','戦績','挑戦状']:['お誘い','量子の話','推し紹介'];
   all('[data-style]').forEach((b,i)=>b.textContent=labels[i]);
   $('Text').value=still?input.caption:caption(d,style,d.stats);edited=false;
   show('Undo',!!previous&&previous!==$('Text').value);refreshText()
 }
 $('Undo').onclick=()=>{$('Text').value=previous;previous='';edited=true;show('Undo',false);refreshText()};
 $('Text').oninput=()=>{edited=true;refreshText()};$('Link').onchange=()=>{
  show('UrlRow',$('Link').checked);if($('Link').checked&&!$('Url').value)$('Url').focus();refreshText()
 };
 $('Url').oninput=refreshText;
 $('Url').value=publicBase(location.href);
 if(invite && $('Url').value==='https://chihaya369.github.io/quantum-yakyuken/'){
   $('Link').checked=true;show('UrlRow',true)
 }
 $('Alt').onclick=()=>{show('AltRow',$('AltRow').hidden);$('Alt').setAttribute('aria-expanded',String(!$('AltRow').hidden))};
 all('[data-style]').forEach(b=>b.onclick=()=>generate(+b.dataset.style));
 function receive(){
   const target=readCode($('Code').value);
   $('Join').disabled=!target;
   text('Opponent',target?names[target.op]+(target.goal?'に勝って '+num(target.goal)+'点以上で達成！':'から三本取れば達成！'): $('Code').value?'コードを確認してください。':'友だちの投稿にある YQ- から始まるコードを使います。')
 }
 $('Code').oninput=receive;
 $('Join').onclick=()=>{const target=readCode($('Code').value);if(target){close();takeChallenge(target)}};

 $('Code').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('Join').click()};
 const activeFile=()=>movieMode?clip:png;
 const canFiles=f=>{try{return !!f&&!!navigator.canShare?.({files:[f]})}catch{return false}};
 const native=typeof navigator.share==='function';
 const copyImg=!!(window.ClipboardItem&&navigator.clipboard?.write);
 function updateActions(){
   const f=activeFile(),withFile=canFiles(f),hasText=!!streamText();
   if(!f||$('Original').getAttribute('href')!==(movieMode?videoTab:picSrc)){
     show('Original',false);$('Original').removeAttribute('href')
   }
   const dimensions=movieMode?$('Video').videoWidth?[$('Video').videoWidth,$('Video').videoHeight]:null:canvas?[canvas.width,canvas.height]:null;
   text('Resolution',f?[f.name.split('.').pop().toUpperCase(),dimensions?.join('×'),(f.size/1048576).toFixed(1)+' MB'].filter(Boolean).join('  '):movieMode?'約11秒':'');
   show('Native',native);
   text('NativeLabel',withFile?'端末で共有':'文章を共有');
   $('Native').disabled=busy||!validLink()||(!withFile&&!hasText)||!f;
   $('Download').disabled=!f;
   $('Download').classList.toggle('ssGold',!native||!withFile);
   $('Native').classList.toggle('ssGold',withFile);
   text('Download',movieMode?'動画を保存':'画像を保存');
   show('CopyImg',!movieMode&&copyImg);$('CopyImg').disabled=!png;
   text('Help',movieMode&&!clip?'比率と音声を選び、「動画を作る」を押してください。':withFile?'「端末で共有」で対応アプリに添付できます。投稿の確定はアプリで。':'保存したファイルを添付し、各アプリで投稿を確定してください。');
   updatePlatform();
   $('Make').disabled=!png||busy;show('MovieRow',movieMode&&!busy);text('Make',clip?'動画を作り直す':'▶　動画を作る');
   show('Progress',busy);show('Video',movieMode&&!!clip);
   show('Art',!!png&&(!movieMode||!clip));
   all('[data-format],[data-theme],#ssAudio,#ssStats,#ssStamp,#ssNick,#ssPhoto').forEach(b=>b.disabled=busy||(b.dataset.theme==='3'&&!(input.pats>=3)));
   show('StampRow',$('Stats').checked);
   $('Privacy').dataset.personal=String(personal());
   text('Privacy',personal()?'自分の写真または名札が入っています。共有前にプレビューを確認してください。':'写真と名札は含めていません。');
   show('Privacy',personal()||result&&!!(input.photo||input.nick));
 }
 const asPNG=c=>new Promise((resolve,reject)=>c.toBlob(blob=>blob?resolve(blob):reject(Error()),'image/png'));
 async function render(){
   const epoch=++revision;
   dropVideo();busy=false;
   if(picSrc)URL.revokeObjectURL(picSrc);
   picSrc=canvas=png=null;$('Art').removeAttribute('src');
   show('Busy',true);text('Busy','画像を作成中…');refreshText();
   buttonSet('format',fmt);buttonSet('theme',theme);
   try{
     const d=cleanData();let c;
     if(still){
       const im=new Image();im.src=d.still;await im.decode();
       c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
       c.getContext('2d').drawImage(im,0,0)
     }else c=await window.YoiCard.draw(d,{format:fmt,theme,stats:d.stats});
     if(epoch!==revision)return;
     const blob=await asPNG(c);if(epoch!==revision)return;
     canvas=c;png=new File([blob],'Yakyuken-Yoi-'+input.kind+(still?'':'-'+fmt)+'.png',{type:'image/png'});
     picSrc=URL.createObjectURL(png);$('Art').src=picSrc;show('Busy',false);updateActions()
   }catch{
     if(epoch===revision)text('Busy','画像を作れませんでした。投稿文だけでも共有できます。')
   }
 }
 all('[data-format]').forEach(b=>b.onclick=()=>{if(fmt!==b.dataset.format){fmt=b.dataset.format;render()}});
 all('[data-theme]').forEach(b=>b.onclick=()=>{if(theme!==+b.dataset.theme){theme=+b.dataset.theme;render()}});
 $('Stamp').onchange=$('Photo').onchange=$('Nick').onchange=render;
 $('Stats').onchange=()=>{
   previous=edited?$('Text').value:'';
   $('Stamp').checked=false;generate(0,false);render();
   if(!$('Undo').hidden)status('「書き戻す」で編集した文章を復元できます。戦績の記載にご注意ください。')
 };
 all('[data-view]').forEach(b=>b.onclick=()=>{
   movieMode=b.dataset.view==='movie';
   if(!movieMode){job?.abort();$('Video').pause()}
   buttonSet('view',b.dataset.view);updateActions()
 });
 $('Video').onloadedmetadata=()=>{if(!disposed)updateActions()};
 $('Video').onerror=()=>{if(!disposed&&clip)status('この端末で試聴できません。保存して確認してください。',true)};
 $('Stop').onclick=()=>job?.abort();
 $('Audio').onchange=()=>{dropVideo();updateActions()};
 $('Make').onclick=async()=>{
   if(job||!canvas||!movieMode)return;
   dropVideo();const task=job=new AbortController();busy=true;status('');updateActions();
   const onProgress=v=>{if(task===job){$('Meter').value=v;text('Percent','動画を作成中　'+Math.floor(v*100)+'%')}};
   onProgress(0);
   try{
     const file=await window.YoiMovie.make({canvas,data:cleanData(),sound:$('Audio').checked,onProgress,signal:task.signal});
     if(task!==job||task.signal.aborted)return;
     clip=file;clipSrc=URL.createObjectURL(file);$('Video').src=clipSrc;$('Video').poster=picSrc;
     status('動画ができました。再生して確認できます。')
   }catch(e){if(job===task)status(task.signal.aborted?'作成を中止しました。':e.message||'動画を作れませんでした。',!task.signal.aborted)}
   finally{if(job===task){job=null;busy=false;updateActions()}}
 };
 function offerOriginal(){
   $('Original').href=movieMode?videoTab:picSrc;
   text('Original','保存できないときは'+(movieMode?'動画':'画像')+'を別タブで開く ↗');
   show('Original',true);
 }
 function offerVideoTab(file){
   // A file:// game has an opaque origin. A new tab cannot always play its blob: video.
   const reader=new FileReader();
   reader.onload=()=>{
     if(disposed||clip!==file||!movieMode||videoTab)return;
     const src=reader.result;
     if(!/^data:video\/(mp4|webm);base64,[A-Za-z0-9+/=]+$/.test(src))return;
     const page='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
       '<title>量子もつれ野球拳 〜宵の華〜 ｜ ショート動画</title>'+
       '<style>body{margin:0;text-align:center;color:#fff4d9;background:#100d2a;font:14px/1.7 system-ui}video{display:block;margin:2vh auto;max-width:100%;max-height:82vh}p{margin:1em}</style>'+
       '<video controls playsinline preload="metadata" src="'+src+'"></video><p>動画のメニューや右クリック、長押しから保存できます。</p></html>';
     videoTab=URL.createObjectURL(new Blob([page],{type:'text/html;charset=utf-8'}));offerOriginal()
   };
   reader.readAsDataURL(file)
 }
 $('Download').onclick=()=>{
   const f=activeFile();if(!f)return;
   if(movieMode&&!videoTab)offerVideoTab(f);else offerOriginal();
   const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;dialog.append(a);
   a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 };
 $('Native').onclick=async()=>{
   const file=activeFile();if(!file||!validLink())return;
   const s=streamText(),payload=s?{text:s}:{};
   if(canFiles(file))payload.files=[file];
   $('Video').pause();
   try{await navigator.share(payload)}
   catch(e){if(e.name!=='AbortError')status('共有できませんでした。保存してアプリに添付してください。',true)}
 };
 // A blur can occur between pointerdown and pointerup. Keep the selection
 // in place until the next click has a target, especially on small screens.
 dialog.addEventListener('click',e=>{
   if(!e.target.closest('.ssManual'))dialog.querySelector('.ssManual')?.remove()
 },true);
 async function copy(s){
   try{await navigator.clipboard.writeText(s);status('コピーしました。')}
   catch{
     if(disposed)return;
     const area=document.createElement('textarea');area.readOnly=true;area.value=s;
     area.setAttribute('aria-label','手動コピー用の文章');area.className='ssManual';$('Help').before(area);area.focus();area.select();
     let copied=false;try{copied=document.execCommand('copy')}catch{}
     if(copied){area.remove();status('コピーしました。')}
     else status('選択中の文章を手動でコピーしてください。',true)
   }
 }
 $('CopyText').onclick=()=>copy(streamText());$('CopyAlt').onclick=()=>copy($('AltText').value);
 $('CopyUrl').onclick=()=>{const link=publicLink();if(link)copy(link)};
 $('CopyImg').onclick=async()=>{
   if(!png||movieMode)return;
   try{await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);status('画像をコピーしました。')}
   catch{status('画像をコピーできませんでした。「画像を保存」をお試しください。',true)}
 };
 function updatePlatform(){
   show('Platform',!!app);if(!app)return;
   const dest=services[app],link=publicLink(),youtube=app==='youtube';
   const kind=movieMode?'動画':'画像';
   let info,action=dest.name+'を開く';
   if(dest.text){
     info='投稿文を渡します。'+kind+'は保存して添付してください。';
     if(app==='misskey')info='Misskey Hub でサーバーを選びます。'+kind+'は保存して添付してください。'
   }else if(dest.link&&link){
     info=app==='facebook'?'ゲームのURLだけを渡します。投稿文はコピーして貼り付けてください。':'ゲームのURLと投稿文を渡します。'+kind+'は保存して添付してください。';
     action='リンクを共有'
   }else if(dest.link){
     info='投稿文をコピーし、保存した'+kind+'を添付してください。ゲームのURLを追加するとリンクも共有できます。'
   }else if(youtube){
     info=!canVideo?'この画面は画像専用です。ショート動画は動画ファイルを用意して投稿してください。':
       !movieMode||fmt!=='story'?'「縦長動画 9:16」を選び、「動画を作る」でショート用の動画を用意できます。':
       !clip?'「動画を作る」を押し、完成した動画を保存してください。':'保存した動画をアップロードして、タイトルを入力してください。';
     action='YouTubeを開く'
   }else if(app==='instagram'){
     info=movieMode?'リールは縦長がおすすめ。動画を保存し、Instagramで選んで投稿文を貼り付けます。':
       '画像を保存し、Instagramで選んで投稿文を貼り付けます。'+(still?'':'フィードは4:5、ストーリーズは9:16がおすすめ。')
   }else if(app==='tiktok'){
     info=kind+'を保存し、TikTokアプリの「＋」から選んで投稿文を貼り付けます。'
   }else{
     info='投稿文をコピーしてチャンネルやDMに貼り付け、保存した'+kind+'を添付してください。'
   }
   text('Service',dest.name);text('Method',info);
   show('UseUrl',!!dest.link&&!$('Link').checked);
   show('Feed',!still&&app==='instagram'&&!movieMode);
   show('Story',!still&&(['instagram','tiktok'].includes(app)||youtube&&canVideo));
   $('Feed').setAttribute('aria-pressed',String(fmt==='feed'));
   $('Story').setAttribute('aria-pressed',String(fmt==='story'&&(!youtube||movieMode)));
   text('Story',youtube?'縦長動画 9:16':'縦長 9:16');
   text('Open',action+' ↗');
   $('Open').disabled=!validLink()||!!dest.text&&!streamText();
   $('Feed').disabled=$('Story').disabled=busy;
 }
 function selectApp(key){
   app=key;
   buttonSet('app',app);updatePlatform();
   if(app)$('Platform').scrollIntoView({block:'nearest'})
 }
 all('[data-app]').forEach(b=>b.onclick=()=>selectApp(app===b.dataset.app?'':b.dataset.app));
 $('More').onclick=()=>{
   const expanded=$('Others').hidden;
   if(!expanded&&$('Others').querySelector('[aria-pressed=true]'))selectApp('');
   show('Others',expanded);$('More').setAttribute('aria-expanded',String(expanded));text('More',expanded?'− 折りたたむ':'＋ ほかのSNS');
   if(expanded)$('Others').scrollIntoView({block:'nearest'})
 };
 $('ResetApp').onclick=()=>{
   const last=dialog.querySelector('[data-app][aria-pressed=true]');
   selectApp('');last?.focus()
 };
 $('UseUrl').onclick=()=>{$('Link').click();$('Url').focus()};
 $('Feed').onclick=()=>dialog.querySelector('[data-format="feed"]').click();
 $('Story').onclick=()=>{
   if(app==='youtube'&&canVideo){
     if(!movieMode)dialog.querySelector('[data-view="movie"]').click();
     $('MovieRow').scrollIntoView({block:'center'})
   }
   dialog.querySelector('[data-format="story"]').click()
 };
 $('Open').onclick=()=>{
   if(!app||!validLink())return;
   const dest=services[app],link=publicLink(),body=streamText();
   const encode=s=>encodeURIComponent(s.toWellFormed?.()??s);
   let url=dest.home;
   if(dest.text&&body)url=dest.text+encode(body);
   if(dest.link&&link){
     url=dest.link+encode(link);
     if(app==='telegram')url+='&text='+encode($('Text').value.trim())
   }
   if(!url)return;
   $('Video').pause();
   window.open(url,'_blank','noopener,noreferrer')
 };
 text('Subject',({result:'勝負の記録',photo:'記念撮影',gift:'おみやげ',invite:'夏祭りのお誘い'})[input.kind]);
 show('Mode',canVideo);show('Formats',!still);show('Themes',result);
 show('Options',result);show('Styles',!still);
 show('NickRow',!!input.nick);show('PhotoRow',!!input.photo);show('Cat',!(input.pats>=3));
 show('Receive',invite);
 $('Audio').checked=!input.muted;
 if(invite){$('Code').value=input.challenge||'';$('Receive').open=!!input.challenge;receive()}
 buttonSet('view','image');generate(0,false);
 dialog.showModal();render()
}
window.YoiSocial=Object.freeze({setup,open,openStill});
})();
