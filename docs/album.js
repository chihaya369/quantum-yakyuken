/* お祭り手帳 — all previews and image exports stay on this device. */
(()=>{
  'use strict';
  const el=document.createElement('dialog');
  el.id='albumDia';
  el.setAttribute('aria-labelledby','abHeading');
  el.innerHTML=`
    <div class="abTop">
      <h2 id="abHeading">お祭り手帳</h2>
      <div class="abTabs">
        <button id="abSongs" aria-pressed="true">声と歌</button>
        <button id="abGifts" aria-pressed="false">おみやげ <span id="abCount"></span></button>
      </div>
      <button id="abClose" aria-label="手帳を閉じる">×</button>
    </div>
    <section id="abStudio">
      <div id="abCast" role="group" aria-label="声を選ぶ"></div>
      <div class="abAudioBar">
        <div id="abSub" role="status"></div><button id="abStop">■ 停止</button>
      </div>
      <div class="abPlayer">
        <div class="abStage">
          <div class="abFace"><img id="abPortrait" alt=""><span id="abSinger"></span></div>
          <div id="abMusic"></div>
        </div>
        <div class="abBook">
          <div class="abLabel">セリフ集 <small id="abN"></small></div>
          <div id="abClips"></div>
        </div>
      </div>
    </section>
    <section id="abTreasures" hidden>
      <div class="abLabel">キュウの絵札</div>
      <div id="abCards" class="abGrid"></div>
      <div class="abLabel">なでなでバッジ</div>
      <div id="abBadges" class="abGrid"></div>
      <p class="abHint">集めた絵札やバッジをタップすると、記念カードを保存できます。</p>
    </section>
    <section id="abPrint" hidden>
      <div class="abActions">
        <button id="abBack">‹ 一覧に戻る</button>
        <button id="abShare" aria-haspopup="dialog" hidden>シェア</button>
        <a id="abSave" hidden>画像を保存 ↓</a>
      </div>
      <p id="abStatus" role="status"></p>
      <img id="abPoster" hidden alt="">
    </section>`;
  document.body.appendChild(el);
  const $=id=>el.querySelector('#ab'+id);
  const set=(key,t)=>$(key).textContent=t;
  const names=['猫宮キュウ','白狐','赤鬼','月うさぎ','豆狸ポン太','天狗こまち'];
  const hues=['#ff82c3','#69eaff','#ff8665','#d7a6ff','#65efbe','#ffca59'];
  const labels={intro:'登場',win:'一本',lose:'取られた！',draw:'あいこ',victory:'勝利',defeat:'負け',pet:'なでなで',peek:'透視',photo:'記念撮影',fit:'試着'};
  const tracks=[['full','野球拳のうた','12秒'],['short','よよいのよい！','4秒'],['tie','あいこでほい！','2秒']];
  const bonus=['rare','キュウの本気','12秒'];
  const cgNames=['蒼雷の観測者','桜色のシンクロ','紅月の鼓動','虹冠のキュウ'];
  const unlocks=['透視で一本取る','なでなでを3回','太鼓で「極」','試合に勝つ'];
  const full=[[0,'やーきゅーうー'],[1.7,'すーるなら'],[4,'こういう具合に'],[5.9,'しやしゃんせ'],[8,'アウト！'],[9,'セーフ！'],[10,'よよいの…'],[11,'よい！']];
  const lyrics={full,rare:full,short:full.slice(4).map(([s,t])=>[s-8,t]),tie:[[0,'あいこ'],[1,'で…'],[1.5,'ほい！']]};
  const art=name=>window.asset('art/'+name+'.webp');
  const portrait=(i,n=3)=>art(i?'p'+(i-1)+n:'sayo'+n);
  const makeBtn=(parent,css,cb)=>{
    const b=document.createElement('button');
    b.type='button';b.className=css;b.onclick=cb;parent.appendChild(b);return b;
  };
  let who=0,owned=new Set(),vol=.7,active=null,chosen=null,printToken=0,raf=0;
  let kyuTaps=0,saveBonus;
  // Count deliberate taps on the cast button only, never a programmatic selection.
  el.addEventListener('click',e=>{if(!$('Cast').firstElementChild?.contains(e.target))kyuTaps=0},true);
  function chooseArtist(i){
    const discovered=i===0&&!owned.has('kyuRare')&&++kyuTaps===3;
    if(discovered){owned.add('kyuRare');saveBonus?.()}
    choose(i);
    if(discovered)set('Sub',vol?'隠し曲「キュウの本気」が出現！':'隠し曲を発見！ 音を出して試聴できます')
  }
  const stop=(reset=true)=>{
    cancelAnimationFrame(raf);
    window.YoiAudio?.preview('');
    if(active){
      const a=active;active=null;
      a.onended=a.onerror=null;a.pause();a.removeAttribute('src');a.load()
    }
    if(chosen)chosen.setAttribute('aria-pressed','false');
    chosen=null;
    if(reset){
      set('Sub',vol?'歌とセリフを選んで試聴':'試聴で音が出ます');
      set('Stop',vol?'■ 停止':'音を出して試聴');
      $('Stop').disabled=!!vol;
      $('Portrait').src=portrait(who)
    }
  };
  function play(btn,file,caption,song,stage=3){
    const same=chosen===btn;stop();
    if(same||!vol||!el.open)return;
    const audio=new Audio();
    active=audio;chosen=btn;
    window.YoiAudio?.preview(song?'song':'voice');
    const fail=()=>{
      if(active!==audio)return;
      stop();set('Sub','再生できませんでした。もう一度お試しください。')
    };
    audio.onended=()=>{if(active===audio){stop();set('Sub',caption)}};
    audio.onerror=fail;
    btn.setAttribute('aria-pressed','true');$('Stop').disabled=false;
    $('Portrait').src=portrait(who,stage);
    set('Sub',caption);
    try{
      audio.src=window.asset(file);audio.volume=vol;
      if(!audio.src||audio.src.endsWith('/undefined'))throw Error('audio');
      audio.play().catch(fail)
    }catch{fail();return}
    if(song){
      let j=-1;
      const frame=()=>{
        if(active!==audio)return;
        const l=lyrics[song];
        while(j+1<l.length&&audio.currentTime>=l[j+1][0])set('Sub',l[++j][1]);
        raf=requestAnimationFrame(frame)
      };
      frame()
    }
  }
  function choose(i){
    who=i;stop();
    el.style.setProperty('--abWho',hues[i]);
    [...$('Cast').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
    set('Singer',names[i]);
    $('Music').replaceChildren();$('Clips').replaceChildren();
    for(const [key,title,time] of i===0&&owned.has('kyuRare')?[...tracks,bonus]:tracks){
      const b=makeBtn($('Music'),'abTrack',()=>play(b,'music/'+i+'-'+key+'.mp3',title,key));
      if(key==='rare')b.classList.add('abBonus');
      b.innerHTML='<span>'+title+'</span><small>'+time+'</small>';
      b.setAttribute('aria-pressed','false');b.disabled=!vol
    }
    let n=0;
    for(const [key,label] of Object.entries(labels)){
      const seq=window.LINES?.[i]?.[key]||[];
      const indices=seq.map((_,j)=>j);
      if(key==='fit')indices.reverse();
      for(const j of indices){
        const b=makeBtn($('Clips'),'abClip',()=>play(b,'voice/'+i+'-'+key+'-'+j+'.mp3',seq[j],null,key==='fit'?j:3));
        b.innerHTML='<small>'+label+'</small><span></span>';
        b.lastChild.textContent=seq[j];b.setAttribute('aria-pressed','false');b.disabled=!vol;
        n++
      }
    }
    set('N',n+' 種');$('Clips').scrollTop=0;
  }
  function tab(key){
    stop();printToken++;
    $('Share').hidden=true;$('Share').onclick=null;
    $('Poster').removeAttribute('src');$('Save').removeAttribute('href');$('Poster').hidden=true;$('Save').hidden=true;
    for(const k of ['Studio','Treasures','Print'])$(k).hidden=k!==key;
    $('Songs').setAttribute('aria-pressed',String(key==='Studio'));
    $('Gifts').setAttribute('aria-pressed',String(key!=='Studio'));
    el.scrollTop=0
  }
  function gallery(){
    let count=0;
    for(const type of ['cg','pat']){
      const pat=type==='pat',grid=$(pat?'Badges':'Cards'),titles=pat?names:cgNames;
      grid.replaceChildren();
      for(const [i,name] of titles.entries()){
        const id=type+i,on=owned.has(id);
        if(on)count++;
        const hint=pat?'3回なでる':unlocks[i];
        const b=makeBtn(grid,'abPrize',()=>{if(on)poster(id,name,i,pat)});
        b.disabled=!on;
        b.innerHTML='<div>'+(on?'<img alt="">':'<span>？</span>')+'</div><b>'+name+'</b><small>'+(on?'✦ 見る':hint)+'</small>';
        if(on)b.firstChild.firstChild.src=art(id)
      }
    }
    set('Count',count+' / '+(names.length+cgNames.length))
  }
  async function poster(id,name,i,pat){
    tab('Print');const token=printToken;
    $('Back').focus({preventScroll:true});set('Status','カードを作成中…');
    try{
      const im=new Image();im.src=art(id);await im.decode();
      if(token!==printToken||!el.open)return;
      const c=document.createElement('canvas');c.width=1080;c.height=1350;
      const g=c.getContext('2d'),gold='#ffdf92',hue=pat?hues[i]:['#63ebff','#ff8ecc','#ff8755','#ffde6b'][i];
      const gradient=g.createRadialGradient(520,540,20,540,620,780);
      gradient.addColorStop(0,hue);gradient.addColorStop(.67,'#312353');gradient.addColorStop(1,'#080d29');
      g.fillStyle=gradient;g.fillRect(0,0,1080,1350);
      function ring(x,y,r,width=2,color=gold){
        g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.stroke();
      }
      function star(x,y,s,color=gold){
        g.fillStyle=color;g.beginPath();g.moveTo(x,y-s);
        for(const [a,b] of [[.23,-.26],[.78,0],[.23,.26],[0,1],[-.23,.26],[-.78,0],[-.23,-.26]])g.lineTo(x+a*s,y+b*s);
        g.closePath();g.fill()
      }
      function write(text,y,size,color,spacing=0){
        g.fillStyle=color;g.textAlign='center';g.font='900 '+size+'px "Yu Gothic",sans-serif';
        g.letterSpacing=spacing+'px';g.fillText(text,540,y,890)
      }
      g.globalAlpha=.32;
      for(let y=70;y<=1330;y+=64)for(let x=60;x<=1060;x+=128){
        let u=x+(y%128<64?64:0);
        for(let r=16;r<=64;r+=16){g.beginPath();g.arc(u,y,r,Math.PI,2*Math.PI);g.strokeStyle=hue;g.lineWidth=2;g.stroke()}
      }
      g.globalAlpha=1;
      for(const pad of [36,48]){g.strokeStyle=gold;g.lineWidth=pad===36?5:2;g.strokeRect(pad,pad,1080-2*pad,1350-2*pad)}
      for(let x of [48,1032])for(let y of [48,1302]){ring(x,y,27,5);star(x,y,19)}
      for(let n=0;n<48;n++) star(80+(n*347)%925,96+(n*429)%1148,4+(n*31)%10,n%2?gold:hue);
      write('量子もつれ野球拳',166,64,gold,7);
      write((pat?'なでなでバッジ':'キュウの絵札')+'    ／    0'+(i+1),236,32,'#fff9f0',4);
      if(pat){
        ring(540,660,392,6);ring(540,660,382,5,hue);
        g.save();g.beginPath();g.arc(540,660,378,0,Math.PI*2);g.clip();
        g.drawImage(im,162,282,756,756);g.restore()
      }else{
        g.fillStyle='#090e30';g.fillRect(69,296,942,718);
        g.strokeStyle=gold;g.lineWidth=4;g.strokeRect(69,296,942,718);
        const h=914*im.height/im.width;
        g.drawImage(im,83,655-h/2,914,h);
        for(let y of [325,985])for(let x of [504,540,576])star(x,y,x===540?18:9)
      }
      write(name,1170,80,'#fffbf3',4);
      write('✦   宵の華   ／   ゲーム制作　電脳ちはや神社   ✦',1254,32,gold,2);
      const data=c.toDataURL('image/png');$('Poster').src=data;$('Poster').alt=name+'の記念カード';
      $('Save').href=data;$('Save').download='Yakyuken-'+id+'.png';$('Save').hidden=false;$('Poster').hidden=false;
      $('Share').hidden=false;
      $('Share').onclick=()=>window.YoiSocial.openStill($('Poster'),{kind:'gift',caption:'量子もつれ野球拳、今夜のおみやげは…🏮\n'+(pat?name+'をなでなでして、バッジをゲット！':'絵札「'+name+'」をゲット！')+'\n#量子もつれ野球拳',alt:'量子もつれ野球拳 〜宵の華〜 のおみやげ。'+name+'の'+(pat?'なでなでバッジ':'絵札')+'。'});
      set('Status','')
    }catch{if(token===printToken)set('Status','カードを作れませんでした。一覧からもう一度お試しください。')}
  }
  $('Stop').onclick=()=>{if(!vol){vol=.7;choose(who)}else stop()};
  $('Songs').onclick=()=>tab('Studio');
  $('Gifts').onclick=()=>tab('Treasures');
  $('Back').onclick=()=>{tab('Treasures');$('Gifts').focus({preventScroll:true})};
  $('Close').onclick=()=>{stop(false);el.close()};
  el.addEventListener('cancel',()=>stop(false));
  el.addEventListener('close',()=>{if(!el.open){stop(false);printToken++;$('Poster').removeAttribute('src');$('Save').removeAttribute('href')}});
  document.addEventListener('visibilitychange',()=>{if(el.open&&document.hidden)stop()});
  function open({unlocked=[],opponent=0,volume=.7,unlockKyu}={}){
    kyuTaps=0;saveBonus=unlockKyu;
    owned=new Set(unlocked);vol=Number.isFinite(volume)?Math.max(0,Math.min(1,volume)):.7;
    if(!$('Cast').children.length)names.forEach((name,i)=>{
      const b=makeBtn($('Cast'),'abArtist',()=>chooseArtist(i));
      b.innerHTML='<img alt=""><span>'+name+'</span>';b.firstChild.src=art('pat'+i)
    });
    choose(Number.isInteger(opponent)&&names[opponent]?opponent:0);
    gallery();tab('Studio');if(!el.open)el.showModal();
    $('Songs').focus({preventScroll:true})
  }
  window.Album=Object.freeze({open})
})();
