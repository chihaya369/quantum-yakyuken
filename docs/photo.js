/* Two-shot studio. Pictures and their crop recipes live only in this tab. */
(() => {
  'use strict';
  let saved=[], draft=[], active=3, done, dialog, phase='', serial=0, busy=false;
  let frame=0, story=false, match, actors, copyText='';
  const pts = new Map();
  const q = id => dialog.querySelector('#yp'+id);
  const all = selector => [...dialog.querySelectorAll(selector)];
  const canvas=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const stageTitles=['3敗','2敗','1敗','最初'];
  const get = stage => (saved[stage]||saved[3])?.src || '';
  function close(){
    serial++; phase=''; busy=false; pts.clear(); draft=[]; done=actors=match=null;
    q('Canvas').getContext('2d').clearRect(0,0,768,768);
    q('File').value=''; q('Card').removeAttribute('src'); q('Save').removeAttribute('href');
    all('.ypSlots img').forEach(im=>im.removeAttribute('src'));
    q('Post').value=copyText=''; q('Name').checked=false;
    if(dialog.open)dialog.close();
  }
  function clear(){if(phase)close();saved=[]}
  function show(kind){
    if(!dialog)init();
    if(phase)close();
    phase=kind;
    dialog.dataset.yp=kind;
    q('Title').textContent=kind==='pick'?'自分の写真で参加':'ふたりの記念写真';
    q('Pick').hidden=kind!=='pick'; q('Print').hidden=kind!=='open';
    q('Msg').textContent='';
    dialog.showModal();dialog.scrollTop=0;
  }
  const tell=t=>{q('Msg').textContent=t};
  function init(){
    dialog=document.createElement('dialog');
    dialog.id='ypDialog';dialog.setAttribute('aria-labelledby','ypTitle');
    dialog.innerHTML=`
    <div class="ypHead"><h2 id="ypTitle"></h2><button id="ypClose" type="button" aria-label="閉じる">×</button></div>
    <section id="ypPick" class="ypLayout">
      <div class="ypView">
        <div class="ypCrop">
          <canvas id="ypCanvas" width="768" height="768" tabindex="0" aria-label="写真の位置をドラッグまたは矢印キーで調整"></canvas>
          <button id="ypFirst" type="button"><svg viewBox="0 0 64 64" width="58" height="58" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M39 52H10a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4h40a4 4 0 0 1 4 4v19"/><circle cx="20" cy="23" r="5"/><path d="m6 44 13-10 7 5 13-14 14 11M50 39v20M40 49h20"/></svg><b>写真を選ぶ</b><small>イラストも使えます</small></button>
        </div>
        <div id="ypZoomBar"><label for="ypZoom">拡大</label><input type="range" id="ypZoom" min="1" max="5" step=".01" value="1"><button type="button" id="ypReset">元に戻す</button></div>
      </div>
      <div class="ypControls">
        <div><h3>写真は1枚で遊べます</h3><p>負けたときの表情も追加できます。空欄には最初の写真を使います。</p></div>
        <div class="ypSlots">${[3,2,1,0].map(i=>'<button type="button" data-stage="'+i+'"><span><img hidden alt=""><i>＋</i></span>'+stageTitles[i]+'</button>').join('')}</div>
        <p id="ypHint">ご自身が使える写真を選んでください。</p>
        <input id="ypFile" type="file" accept="image/*" hidden>
        <div class="ypRow"><button type="button" id="ypReplace">選び直す</button><button type="button" id="ypDelete">この枠を空に</button></div>
        <button type="button" id="ypApply" class="ypHot">この写真で参加</button>
        <p class="ypNote">写真は端末内で処理し、自動送信しません。読み込み直すとゲーム内の写真は消えます。自分で保存・共有した画像や動画は端末や共有先に残ります。</p>
      </div>
    </section>
    <section id="ypPrint" class="ypLayout" hidden>
      <div class="ypOutput"><img id="ypCard" alt="対戦相手と並んだ記念写真のプレビュー"></div>
      <div class="ypControls">
        <div class="ypRow"><button type="button" id="ypSquare">正方形 1:1</button><button type="button" id="ypStory">縦長 9:16</button></div>
        <div><h3>飾り枠</h3><div class="ypThemes">${['花火','夜桜','青海波','猫耳'].map((s,i)=>'<button type="button" data-frame="'+i+'">'+s+'</button>').join('')}</div></div>
        <p id="ypUnlock"></p>
        <label class="ypCheck" id="ypNameRow"><input type="checkbox" id="ypName">写真に名札を入れる</label>
        <a id="ypSave" class="ypHot" download="Yakyuken.png">写真を保存</a>
        <p class="ypNote">保存できないときは写真を長押ししてください。投稿前に写り込みをご確認ください。</p>
        <div class="ypRow"><button type="button" id="ypShare" aria-haspopup="dialog">写真をシェア</button><button type="button" id="ypCopy">結果文をコピー</button></div>
        <textarea id="ypPost" readonly rows="3" aria-label="投稿用の文章" hidden></textarea>
      </div>
    </section>
    <p id="ypMsg" role="status" aria-live="polite"></p>`;
    document.body.append(dialog);
    q('Close').onclick=close; dialog.oncancel=e=>{e.preventDefault();close()};
    dialog.addEventListener('close',()=>{if(!dialog.open&&phase)close()});
    for(const b of all('[data-stage]'))b.onclick=()=>{
      if(busy)return;
      const i=+b.dataset.stage;
      if(!draft[i])choose(i);
      else{active=i;refresh()}
    };
    q('First').onclick=q('Replace').onclick=()=>choose(active);
    q('File').onchange=readFile;
    q('Delete').onclick=()=>{if(active!==3){delete draft[active];active=3;refresh()}};
    q('Apply').onclick=()=>{
      if(busy||!draft[3])return;
      try{
        for(const d of draft)if(d&&!d.src){draw(d);d.src=q('Canvas').toDataURL('image/webp',.94);if(d.src.length<20)throw Error()}
      }catch{tell('写真を作れませんでした。小さめの写真でお試しください。');return}
      saved=draft;const callback=done;close();callback?.();
    };
    q('Reset').onclick=()=>{if(draft[active]){Object.assign(draft[active],{x:0,y:0,z:1});adjust()}};
    q('Zoom').oninput=()=>zoom(+q('Zoom').value,0,0);
    gestures();
    q('Name').onchange=render;
    q('Share').onclick=()=>{
      if(!match||q('Card').hidden)return;
      window.YoiSocial.openStill(q('Card'),{kind:'photo',caption:copyText,alt:match.opponent+'との記念写真。'+(match.revived?'復活戦。':'')+number(match.wins)+'勝'+number(match.losses)+'敗'+number(match.draws)+'分、'+number(match.score)+'点。',personal:!!match.custom||q('Name').checked})
    };
    q('Square').onclick=()=>{story=false;render()};q('Story').onclick=()=>{story=true;render()};
    all('[data-frame]').forEach(b=>b.onclick=()=>{frame=+b.dataset.frame;render()});
    q('Copy').onclick=async()=>{
      const id=serial;
      try{await navigator.clipboard.writeText(copyText);if(id===serial)tell('結果をコピーしました。')}
      catch{if(id===serial){q('Post').hidden=false;q('Post').focus();q('Post').select();tell('選択中の文章をコピーしてください。')}}
    };
  }
  function pick(callback){
    show('pick');done=callback;active=3;
    draft=saved.map(d=>d?{...d}:null);
    refresh();
  }
  let fileSlot=3;
  function choose(i){if(!busy){fileSlot=i;q('File').value='';q('File').click()}}
  function img(src){
    return new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=src})
  }
  async function readFile(){
    const file=q('File').files[0];
    if(!file||busy||phase!=='pick')return;
    q('File').value='';
    if(file.type.includes('svg')||/\.svgz?$/i.test(file.name)){tell('PNGやJPEGなどの写真を選んでください。');return}
    const id=++serial;
    busy=true;refresh();tell('写真を読み込んでいます…');
    const url=URL.createObjectURL(file);
    try{
      const picture=await img(url);
      if(id!==serial)return;
      const {naturalWidth:w,naturalHeight:h}=picture;
      if(!w||!h)throw Error();
      const scale=Math.min(1,2240/Math.max(w,h));
      const source=canvas(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
      const ctx=source.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(picture,0,0,source.width,source.height);
      active=fileSlot;draft[active]={source,x:0,y:0,z:1,src:''};
      tell('');
    }catch{if(id===serial)tell('この写真を読み込めませんでした。JPEGやPNGに変えてお試しください。')}
    finally{URL.revokeObjectURL(url);if(id===serial){busy=false;refresh()}}
  }
  function refresh(){
    pts.clear();
    const here=draft[active];
    q('First').hidden=!!here;q('First').disabled=busy;q('Canvas').tabIndex=here?0:-1;
    q('ZoomBar').hidden=!here;q('Delete').hidden=active===3;q('Replace').hidden=!here;
    ['Zoom','Delete','Reset','Replace'].forEach(s=>q(s).disabled=busy);
    q('Apply').disabled=busy||!draft[3];
    q('Hint').textContent=here?'ドラッグで移動。円の内側に顔を合わせます。':'ご自身が使える写真を選んでください。';
    for(const b of all('[data-stage]')){
      const i=+b.dataset.stage,d=draft[i],el=b.querySelector('img');
      b.disabled=busy||(!draft[3]&&i!==3);b.setAttribute('aria-pressed',String(i===active));
      b.querySelector('i').hidden=!!d;el.hidden=!d;
      if(d){draw(d);el.src=thumbnail()}else el.removeAttribute('src')
    }
    if(here){draw(here);q('Zoom').value=here.z}
  }
  function draw(d){
    const im=d.source,s=768/Math.min(im.width,im.height)*d.z;
    const w=im.width*s,h=im.height*s,g=q('Canvas').getContext('2d');
    d.x=clamp(d.x,(768-w)/2,(w-768)/2);d.y=clamp(d.y,(768-h)/2,(h-768)/2);
    g.clearRect(0,0,768,768);g.imageSmoothingQuality='high';
    g.drawImage(im,(768-w)/2+d.x,(768-h)/2+d.y,w,h);
  }
  function thumbnail(){
    const thumb=canvas(110);thumb.getContext('2d').drawImage(q('Canvas'),0,0,110,110);
    return thumb.toDataURL('image/webp',.8);
  }
  function adjust(){
    const d=draft[active];if(!d||busy)return;
    d.src='';draw(d);q('Zoom').value=d.z;
    dialog.querySelector('[data-stage="'+active+'"] img').src=thumbnail();
  }
  function zoom(z,x,y){
    const d=draft[active];if(!d||busy)return;
    z=clamp(z,1,5);d.x=x+(d.x-x)*z/d.z;d.y=y+(d.y-y)*z/d.z;d.z=z;adjust();
  }
  function gestures(){
    const c=q('Canvas');
    const pos=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*768/r.width-384,(e.clientY-r.top)*768/r.height-384]};
    const pair=()=>{const [a,b=a]=pts.values();return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(6,Math.hypot(a[0]-b[0],a[1]-b[1]))]};
    c.onpointerdown=e=>{if(draft[active]&&!busy&&e.button===0&&pts.size<2){c.setPointerCapture(e.pointerId);pts.set(e.pointerId,pos(e))}};
    c.onlostpointercapture=c.onpointerup=c.onpointercancel=e=>pts.delete(e.pointerId);
    c.onpointermove=e=>{
      if(!pts.has(e.pointerId)||busy)return;
      const [x,y,r]=pair();pts.set(e.pointerId,pos(e));
      const [X,Y,R]=pair(),d=draft[active];d.x+=X-x;d.y+=Y-y;
      zoom(d.z*R/r,X,Y);
    };
    c.onwheel=e=>{if(draft[active]&&!busy){e.preventDefault();zoom(draft[active].z*Math.exp(-e.deltaY*.001),...pos(e))}};
    c.onkeydown=e=>{
      const d=draft[active];if(!d||busy||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();const u=e.shiftKey?40:6;
      d.x+=e.key==='ArrowLeft'?-u:e.key==='ArrowRight'?u:0;
      d.y+=e.key==='ArrowUp'?-u:e.key==='ArrowDown'?u:0;adjust();
    };
  }
  function number(v){return Math.max(0,Math.round(Number(v)||0)).toLocaleString('ja-JP')}
  async function open(data){
    show('open');const id=++serial;
    match={...data};frame=data.hearts>=3?3:0;story=false;
    q('NameRow').hidden=!String(data.nick||'').trim()||data.nick==='ゲスト';
    q('Name').checked=false;q('Post').hidden=true;q('Card').hidden=true;
    q('Save').setAttribute('aria-disabled','true');q('Copy').disabled=true;q('Share').disabled=true;
    q('Unlock').textContent=data.hearts>=3?'♥ ♥ ♥　猫耳の飾り枠を獲得！':'なでなででハートを3個集めると、猫耳の飾り枠が使えます。';
    all('[data-frame]')[3].disabled=data.hearts<3;
    const vs=(data.revived?'復活戦　':'')+number(data.wins)+'勝 '+number(data.losses)+'敗 '+number(data.draws)+'分';
    copyText='量子もつれで野球拳、最後はふたりで記念撮影📸\n'+data.opponent+'とよよいの、よい！\n'+vs+'　'+number(data.score)+'点（'+(data.hardware?'量子コンピュータの実測データ':'量子シミュレーション')+'）\n#量子もつれ野球拳';
    q('Post').value=copyText;tell('写真を仕上げています…');
    try{
      const loaded=await Promise.all([img(data.me),img(data.foe),img(window.asset('art/hanabi.webp')).catch(()=>null)]);
      if(serial!==id)return;
      actors=loaded;q('Copy').disabled=false;render();
    }catch{if(serial===id)tell('写真の素材を読み込めませんでした。')}
  }
  function render(){
    if(!actors||!match)return;
    all('[data-frame]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.frame===frame)));
    q('Square').setAttribute('aria-pressed',String(!story));q('Story').setAttribute('aria-pressed',String(story));
    try{
      const c=postcard(),png=c.toDataURL('image/png');if(png.length<100)throw Error();
      q('Card').src=png;q('Card').hidden=false;q('Save').href=png;
      q('Save').download='Yakyuken-'+number(match.score).replaceAll(',','')+(story?'-Story':'')+'.png';
      q('Save').removeAttribute('aria-disabled');q('Share').disabled=false;tell('');
    }catch{q('Save').removeAttribute('href');q('Share').disabled=true;q('Card').hidden=true;tell('写真を作れませんでした。単体HTML版をお試しください。')}
  }
  function postcard(){
    const c=story?canvas(1080,1920):canvas(1200),g=c.getContext('2d');
    const [me,foe,bg]=actors;
    const [ink,mid,accent,trim]=[
      ['#120d30','#241e63','#ff5477','#ffdf91'],
      ['#340e30','#8d2b61','#ff9abb','#ffdeb1'],
      ['#061f37','#11577a','#55eed9','#d7f7ff'],
      ['#251039','#712573','#ff74bb','#fff0af']
    ][frame];
    const H=story?1920/.9:1200, band=story?1290:814;
    const primary=String(match.player||'あなた')===String(match.nick)?'あなた':String(match.player||'あなた');
    const user=q('Name').checked&&match.nick?String(match.nick):primary;
    const stars=frame===3, cream='#fff9e7',pi=Math.PI;
    if(story)g.scale(.9,.9);
    g.imageSmoothingQuality='high';
    function circle(x,y,r,col,width=0){
      g.beginPath();g.arc(x,y,r,0,2*pi);
      if(width){g.lineWidth=width;g.strokeStyle=col;g.stroke()}
      else{g.fillStyle=col;g.fill()}
    }
    function label(str,x,y,size,col,w=1120,serif=false){
      g.save();g.textAlign='center';g.textBaseline='middle';g.font='900 '+size+'px '+(serif?'"Yu Mincho","Hiragino Mincho ProN",serif':'"Yu Gothic","Meiryo",system-ui,sans-serif');
      g.shadowBlur=10;g.shadowOffsetY=4;g.shadowColor=ink;g.fillStyle=col;g.fillText(str,x,y,w);g.restore();
    }
    function poly(points,fill,stroke,weight=3){
      g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();
      if(fill){g.fillStyle=fill;g.fill()}
      if(stroke){g.lineWidth=weight;g.strokeStyle=stroke;g.stroke()}
    }
    function flower(x,y,r,col){
      g.save();g.translate(x,y);g.rotate(x*.04);g.fillStyle=col;
      for(let i=0;i<5;i++){
        g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-.54*r,-.45*r,-.35*r,-.96*r,-.12*r,-r);
        g.lineTo(0,-.8*r);g.lineTo(.12*r,-r);g.bezierCurveTo(.35*r,-.96*r,.54*r,-.45*r,0,0);
        g.fill();g.rotate(2*pi/5);
      }circle(0,0,.12*r,trim);g.restore();
    }
    function flare(x,y,r){
      const pts=[];for(let j=0;j<8;j++){const t=j*pi/4,d=j%2?r*.28:r;pts.push([x+Math.cos(t)*d*.72,y+Math.sin(t)*d])}poly(pts,trim)
    }
    function wave(y){
      g.save();g.strokeStyle=trim;g.lineWidth=3;g.globalAlpha=frame===2?.58:.34;
      for(let j=0;j<5;j++)for(let i=0;i<=9;i++){
        const x=i*150-(j%2)*75,Y=y+j*40;
        for(let r=17;r<76;r+=11){g.beginPath();g.arc(x,Y,r,pi,2*pi);g.stroke()}
      }g.restore()
    }
    function fade(y,h,steps){
      const a=g.createLinearGradient(0,y,0,y+h);for(const [n,col] of steps)a.addColorStop(n,col);g.fillStyle=a;g.fillRect(0,y,1200,h);
    }
    g.fillStyle=ink;g.fillRect(0,0,1200,H);
    if(bg){
      const dh=story?1110:805,dw=story?1410:1200;
      g.drawImage(bg,(1200-dw)/2,0,dw,dh)
    }
    fade(0,band,[[0,ink+'45'],[.5,mid+(frame===0?'30':'85')],[.88,mid+'b0'],[1,ink]]);
    const aura=g.createRadialGradient(600,band-70,20,600,band-70,650);
    aura.addColorStop(0,accent+'ee');aura.addColorStop(1,accent+'00');
    g.fillStyle=aura;g.fillRect(0,0,1200,band+20);
    g.save();g.globalAlpha=.55;circle(600,band-160,450,trim,6);circle(600,band-160,463,trim,2);g.restore();
    for(let i=0;i<42;i++){
      const x=45+i*239%1110,y=50+i*37%(band-90);
      if(Math.abs(x-600)>320||y>200)flare(x,y,4+(i*7%14));
    }
    label('C H I H A Y A    ✦    宵 の 華',600,story?115:77,story?37:25,trim,780);
    if(story){
      label('量子もつれ',600,235,86,cream,640,true);
      label('野球拳',600,399,185,trim,830,true);
      for(const side of [-1,1]){flower(600+370*side,364,34,accent);flare(600+422*side,310,23)}
    }else label('量子もつれ野球拳',600,145,78,cream,790,true);
    function portrait(image,x,custom=false){
      g.save();
      if(custom){
        const r=story?259:243,y=band-(story?406:341);
        circle(x,y,r+19,ink);circle(x,y,r+14,trim,6);circle(x,y,r+5,accent,5);
        circle(x,y,r,mid);g.clip();g.drawImage(image,x-r,y-r,2*r,2*r);
      }else{
        const ratio=image.width/image.height;
        const w=story?740:ratio<.9?613:672,h=w/ratio;
        const top=band-(story?(ratio<.9?717:665):(ratio<.9?596:548));
        g.shadowColor=ink;g.shadowBlur=22;g.drawImage(image,x-w/2,top,w,h);
      }
      g.restore();
    }
    portrait(foe,873);
    portrait(me,324,saved.some(s=>s&&s.src===match.me));
    fade(band-175,band+240,[[0,ink+'00'],[175/(band+240),ink],[.47,mid],[1,ink]]);
    if(frame===1||frame===3){
      for(const s of [-1,1])for(let i=0;i<7;i++)flower(600+s*(461+(i*43%108)),band-40-i*70,10+i*17%23,i%2?accent:'#ffdae9');
    }
    if(stars)for(const x of [169,1050]){
      poly([[x-70,band-38],[x-17,band-124],[x+55,band-38]],ink,trim,5);
      poly([[x-41,band-38],[x-15,band-92],[x+25,band-38]],accent)
    }
    const h=story?70:53;
    const banner=[[61,band-h],[1139,band-h],[1118,band],[1139,band+h],[61,band+h],[82,band]];
    poly(banner,ink,trim,4);
    label(user,328,band,story?59:48,cream,410);
    label(String(match.opponent),872,band,story?59:48,cream,410);
    circle(600,band,h*.84,mid);circle(600,band,h*.84,trim,3);
    label(stars?'♥':'∞',600,band,stars?54:73,accent,83);
    wave(H-(story?150:57));
    const won=match.wins>=3;
    const result=(match.revived?'復活戦　':'')+number(match.wins)+'勝　'+number(match.losses)+'敗　'+number(match.draws)+'分';
    const info=(match.hardware?'実機データ':'量子シミュレーション')+' ／ ゲーム制作　電脳ちはや神社';
    if(story){
      label(won?'勝　利':'惜　敗',600,1478,101,trim,650,true);
      label(result,600,1627,70,cream,910);
      label(number(match.score)+' 点',600,1767,103,trim,870);
      label(info,600,1898,36,cream,960);
      for(const s of [-1,1]){flower(600+268*s,1478,34,accent);flare(600+327*s,1478,15)}
    }else{
      label(result,600,941,59,cream,840);
      label(number(match.score)+' 点',600,1033,80,trim,740);
      for(const s of [-1,1]){flower(600+399*s,993,33,accent);flare(600+466*s,993,18)}
      poly([[192,1090],[1008,1090],[1038,1119],[1008,1148],[192,1148],[162,1119]],ink+'df');
      label(info,600,1119,30,cream,796);
    }
    for(const v of [23,36]){
      const a=v,d=1200-v,b=H-v,r=v===23?40:34;
      poly([[a+r,a],[d-r,a],[d,a+r],[d,b-r],[d-r,b],[a+r,b],[a,b-r],[a,a+r]],null,trim,v===23?6:2);
    }
    for(const x of [48,1152])for(const y of [48,H-48]){
      circle(x,y,23,ink);circle(x,y,23,trim,3);flower(x,y,15,accent)
    }
    return c;
  }
  window.Photo=Object.freeze({pick,get,clear,open});
})();
