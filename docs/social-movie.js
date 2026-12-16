/* Festival short. The only inputs are the approved share preview and local game assets. */
(()=>{
  'use strict';
  const AC=window.AudioContext||window.webkitAudioContext;
  const duration=11.2, fps=30, pi=Math.PI, TAU=2*pi;
  const cap=v=>Math.min(1,Math.max(0,v)),ease=v=>1-Math.pow(1-cap(v),3);
  const cream='#fff9e1',gold='#ffe294',ink='#180d2c';
  const moveNames=['グー','チョキ','パー'];
  const cast=[
    {name:'猫宮キュウ',color:'#ff659e'}, {name:'白狐',color:'#64dfff'},
    {name:'赤鬼',color:'#ff8566'}, {name:'月うさぎ',color:'#ed94ff'},
    {name:'豆狸ポン太',color:'#65efbe'}, {name:'天狗こまち',color:'#ffca59'}
  ];
  const lead=d=>Number.isInteger(d.op)&&cast[d.op]?d.op:0;
  const portrait=i=>'art/'+(i?'p'+(i-1):'sayo')+'3.webp';
  const surface=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  function formats(audio){
    if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream||!window.File||!MediaRecorder.isTypeSupported)return [];
    const a=audio?',mp4a.40.2':'',b=audio?',opus':'';
    return ['video/mp4;codecs=avc1.42E01F'+a,'video/mp4;codecs=avc1.42001E'+a,'video/webm;codecs=vp8'+b,'video/webm;codecs=vp9'+b,'video/mp4','video/webm'].filter(k=>MediaRecorder.isTypeSupported(k));
  }
  function supported(){return !!(formats(false).length||AC&&formats(true).length)}
  function image(url){
    return new Promise((ok,fail)=>{
      const im=new Image();im.onload=()=>ok(im);im.onerror=()=>fail(Error('動画に使うイラストを読み込めませんでした。'));im.src=url;
    })
  }
  function drawCover(g,img,x,y,w,h,px=.5,py=.5){
    const k=Math.max(w/img.width,h/img.height),a=w/k,b=h/k;
    g.drawImage(img,(img.width-a)*px,(img.height-b)*py,a,b,x,y,w,h);
  }
  function text(g,s,x,y,size,w,color=cream,serif=false,edge=0){
    g.save();g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
    g.font='900 '+size+'px '+(serif?'"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",serif':'"Yu Gothic","Meiryo","Hiragino Sans",sans-serif');
    if(edge){g.lineWidth=edge;g.strokeStyle=ink;g.strokeText(s,x,y,w)}
    g.fillStyle=color;g.fillText(s,x,y,w);g.restore();
  }
  function disk(g,x,y,r,fill,stroke,width=2){
    g.beginPath();g.arc(x,y,r,0,TAU);
    if(fill){g.fillStyle=fill;g.fill()}
    if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
  }
  function plate(g,x,y,w,h,color,line=gold){
    const d=h*.24,l=x-w/2,r=x+w/2,a=y-h/2,b=y+h/2;
    g.beginPath();g.moveTo(l+d,a);g.lineTo(r-d,a);g.lineTo(r,y);g.lineTo(r-d,b);g.lineTo(l+d,b);g.lineTo(l,y);g.closePath();
    g.fillStyle=color;g.fill();g.lineWidth=2;g.strokeStyle=line;g.stroke();
  }
  function shade(g,x,y,w,h,stops){
    const f=g.createLinearGradient(x,y,x,y+h);
    for(const [k,c] of stops)f.addColorStop(k,c);
    g.fillStyle=f;g.fillRect(x,y,w,h);
  }
  function spark(g,x,y,r,col){
    g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*.22,y-r*.18);g.lineTo(x+r*.7,y);
    g.lineTo(x+r*.22,y+r*.17);g.lineTo(x,y+r);g.lineTo(x-r*.22,y+r*.17);
    g.lineTo(x-r*.7,y);g.lineTo(x-r*.22,y-r*.18);g.closePath();g.fillStyle=col;g.fill()
  }
  function glints(g,t,w,h,n){
    for(let i=1;i<=n;i++){
      const a=.5+.5*Math.sin(t*4+i*73.1);
      g.globalAlpha=.84*a;
      spark(g,(i*.618%1)*w+Math.cos(t*1.4+i)*13,((i*.75488-t*.064+5)%1)*h,4+10*a,i%4?gold:'#aaf9ff')
    }
    g.globalAlpha=1;
  }
  function burst(g,t,x,y,scale){
    if(t<=0||t>=1.55)return;
    g.save();g.globalAlpha=cap((1.55-t)*1.45);
    for(let j=0;j<66;j++){
      const a=j*2.39996,r=scale*(.16+(j*73%103)*.0076)*(1-Math.exp(-t*2.7));
      g.save();g.translate(x+r*Math.cos(a),y+r*Math.sin(a)-72*t+164*t*t);g.rotate(a+t*(3+j%5));
      g.fillStyle=[gold,cream,'#fd6fa9','#9dfcff','#ffc350'][j%5];
      if(j%3)g.fillRect(-4,-8,8*(.55+.45*Math.cos(a+t*6)),16);
      else spark(g,0,0,9+j%9,g.fillStyle);
      g.restore()
    }
    g.restore();
  }
  function medallion(g,img,x,y,r,c,isPhoto,name){
    g.save();
    disk(g,x,y,r+9,ink,gold,3);
    const bg=g.createRadialGradient(x,y-r*.35,r*.02,x,y,r);
    bg.addColorStop(0,'#fff4cc');bg.addColorStop(.44,c);bg.addColorStop(1,'#241440');
    disk(g,x,y,r+2,bg,cream,3);g.save();g.clip();
    drawCover(g,img,x-r,y-r,r*2,r*2,.5,isPhoto?.5:.08);
    shade(g,x-r,y+r*.42,r*2,r*.58,[[0,'#09032800'],[1,'#090328b8']]);g.restore();
    const w=r*1.82,l=y+r*.93;
    plate(g,x,l,w,54,'#100b30f7');text(g,name,x,l+1,28,w-37,cream);
    g.restore();
  }
  function token(move){
    const c=surface(200,200),g=c.getContext('2d');
    const bg=g.createLinearGradient(0,0,0,198);bg.addColorStop(0,['#ffc979','#92edff','#fff7a4'][move]);
    bg.addColorStop(.5,['#ec2445','#108adc','#ff9c21'][move]);bg.addColorStop(1,['#890f46','#26236b','#8a2521'][move]);
    disk(g,100,100,96,ink,gold,5);disk(g,100,100,89,bg,cream,2);
    const paths=document.querySelectorAll('#'+['rock','scissors','paper'][move]+' path');
    if(paths.length&&window.Path2D){
      g.save();g.translate(45,16);g.scale(1.1,1.1);g.lineWidth=4.5;g.strokeStyle=ink;g.lineJoin='round';g.lineCap='round';
      for(const p of paths){
        const curve=new Path2D(p.getAttribute('d'));
        if(p.getAttribute('fill')!=='none'){g.fillStyle=cream;g.fill(curve)}
        g.stroke(curve)
      }g.restore();
    }else text(g,['✊','✌','✋'][move],100,78,83,121);
    text(g,moveNames[move],100,148,34,115,cream,false,6);return c;
  }
  // Static illustration layers are composited once. Sparks, calligraphy, percussion and hands
  // follow the short song's four cues, independently of the device frame rate.
  function scene(c,card,d,images){
    const [summer,logo,sky,...actors]=images,w=c.width,h=c.height,X=w/2;
    const wide=w>h*1.18,tall=h>w*1.53,invite=d.kind==='invite';
    const last=d.history?.[d.history.length-1],fight=!invite&&d.stats!==false&&last&&moveNames[last.mine]&&moveNames[last.hand];
    const gameWin=d.wins===3;
    const still=surface(w,h),opening=surface(w,h),ending=surface(w,h);
    const g=c.getContext('2d',{alpha:false}),a=opening.getContext('2d'),b=still.getContext('2d');
    const top=tall?h*.197:h*.126,y=tall?h*.462:h*.44,r=wide?184:Math.min(145,h*.193);
    const sep=wide?w*.26:w*.258,handY=tall?y+268:y+r*(wide?.25:.17),handGap=wide?161:tall?sep:114;
    const captionY=tall?h*.77:Math.min(h*.884,y+r*.96+148);
    const iconSize=wide?158:tall?153:112;
    drawCover(a,summer,0,0,w,h,wide?.66:.425,.46);
    shade(a,0,0,w,h,wide?[[0,'#1610400a'],[.75,'#1f0b2900'],[1,'#140d35a8']]:[[0,'#11172c16'],[.32,'#150c2b00'],[.68,'#170934ba'],[1,'#100b34fb']]);
    const lW=wide?w*.414:Math.min(.84*w,.71*h),lH=lW*logo.height/logo.width;
    const lX=wide?w*.225:X,lY=wide?h*.465:h*.602;
    a.drawImage(logo,lX-lW/2,lY-lH/2,lW,lH);
    const subtitleY=lY+lH/2+38;
    plate(a,lX,subtitleY,253,51,'#140e37e8');text(a,'宵　の　華',lX,subtitleY,29,192,gold,true);
    drawCover(b,sky,0,0,w,h,wide?.5:.13,.5);
    shade(b,0,0,w,h,[[0,'#100f3752'],[.42,'#17123a96'],[.8,'#100e34d8'],[1,'#160e30f0']]);
    plate(b,X,top,wide?414:391,61,'#120b30ee');
    text(b,fight?'最後の一番':invite?'今宵は、誰と勝負？':'ふたりの夏祭り',X,top,34,329,gold,true);
    const lines=wide?193:109;
    for(const side of [-1,1]){
      const pos=X+side*(wide?227:212);
      b.fillStyle=gold;b.fillRect(pos,top-1,side*lines,2);spark(b,pos+side*lines,top,11,gold)
    }
    if(!invite){
      medallion(b,actors[0],X-sep,y,r,'#37b7ff',d.custom,d.player);
      medallion(b,actors[1],X+sep,y,r,cast[lead(d)].color,false,d.opponent);
    }
    const stripe=wide?88:64;
    disk(b,X,y,stripe*.7,'#180b31ef',gold,3);
    text(b,fight?'対':'∞',X,y+2,wide?61:48,74,gold,true);
    // Cycle through the cast on the three calls, then return to the singer on よい.
    const pairs=[[0,3],[1,2],[4,5]];
    const first=pairs.findIndex(pair=>pair.includes(lead(d)));
    const guests=invite?pairs.map(pair=>{
      const sheet=surface(w,h),layer=sheet.getContext('2d');
      layer.drawImage(still,0,0);
      pair.forEach((i,k)=>medallion(layer,actors[i],X+(k?sep:-sep),y,r,cast[i].color,false,cast[i].name));
      return sheet
    }):null;
    const guestFrame=t=>guests[(first+Math.max(0,Math.min(3,Math.floor(t-2))))%guests.length];
    const cards=moveNames.map((_,i)=>token(i));
    const e=ending.getContext('2d');e.imageSmoothingQuality='high';e.fillStyle=ink;e.fillRect(0,0,w,h);e.drawImage(card,0,0,w,h);
    const label=(words,size,t,color=cream)=>{
      const scale=1+.11*Math.exp(-t*8)*Math.sin(19*t);
      g.save();g.translate(X,captionY);g.scale(scale,scale);
      text(g,words,0,5,size,w*.89,'#962448',true,17);
      text(g,words,0,0,size,w*.89,color,true,9);
      g.restore()
    };
    function wipe(t,from,to){
      const f=cap((t-from)/(to-from));if(f<=0||f>=1)return;
      g.save();g.translate((w+h*.26+234)*f-115,0);g.transform(1,0,-.26,1,0,0);
      g.fillStyle=gold;g.fillRect(-106,0,212,h);
      g.fillStyle='#a30e4c';g.fillRect(-95,0,190,h);
      g.fillStyle=cream;g.fillRect(-80,0,160,h);
      g.restore()
    }
    return function draw(t){
      if(t<2){
        g.drawImage(opening,0,0);
        glints(g,t,w,h,38);
        if(t>.55&&t<1.77){
          const u=cap((t-.55)/1.22);
          spark(g,lX+lW*(u-.48),lY+lH*(.12-.32*u),35*Math.sin(pi*u),cream)
        }
      }else if(t<7.4){
        g.drawImage(invite?guestFrame(t):still,0,0);
        const time=t-2,beat=Math.floor(time),fraction=time-beat;
        glints(g,t,w,h,32);
        if(t<5){
          const pulse=cap(1-(time*2%1)*1.8);
          disk(g,X,y,55+28*(1-pulse),null,'rgba(255,231,148,'+(pulse*.72)+')',4);
          label(['アウト！','セーフ！','よよいの…'][beat],wide?87:73,fraction);
        }else{
          if(fight){
            const v=t-5;
            for(const side of [-1,1]){
              const size=iconSize*(1+.26*Math.exp(-v*6)*Math.sin(v*18));
              const delta=90*(1-ease(v/.17));
              g.drawImage(cards[side<0?last.mine:last.hand],X+side*(handGap+delta)-size/2,handY-size/2,size,size);
            }
          }
          if(t<5.85)label('よい！',88,t-5,gold);
          else label(fight?(gameWin?'勝　利！':'惜　敗！'):(invite?'いざ、野球拳！':'はい、チーズ！'),wide?82:66,t-5.85,gold);
          burst(g,t-5.01,X+(fight?(gameWin?-sep:sep):0),y,w*.47);
        }
      }else{
        g.drawImage(ending,0,0);
        burst(g,t-7.35,X,h*.035,w*.58)
      }
      if(t>1.8&&t<2.2){
        const x=(w+h*.26+234)*((t-1.8)/.4)-115,edge=t<2?0:w;
        g.save();g.beginPath();g.moveTo(edge,0);g.lineTo(x,0);
        g.lineTo(x-h*.26,h);g.lineTo(edge,h);g.clip();g.drawImage(t<2?(invite?guestFrame(t):still):opening,0,0);g.restore();
        wipe(t,1.8,2.2)
      }
      if(t>7.22&&t<7.58){g.fillStyle='rgba(255,242,202,'+cap(1-Math.abs(t-7.4)/.18)+')';g.fillRect(0,0,w,h)}
    };
  }
  async function soundtrack(ctx,d,signal){
    const op=lead(d);
    const voice=d.kind==='invite'?'intro':d.stats===false?'photo':d.wins===3?'defeat':'victory';
    const tracks=await Promise.all(['music/theme.mp3','music/'+op+'-short.mp3','voice/'+op+'-'+voice+'-0.mp3'].map(async key=>{
      const r=await fetch(window.asset(key),{signal});if(!r.ok)throw Error('動画の音源を取得できませんでした。');
      return ctx.decodeAudioData(await r.arrayBuffer());
    }));
    return (out,T)=>{
      const play=(buffer,start,offset,points)=>{
        const src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=buffer;
        src.connect(gain);gain.connect(out);
        points.forEach(([t,v],i)=>gain.gain[i?'linearRampToValueAtTime':'setValueAtTime'](v,T+t));
        src.start(T+start,offset);src.stop(T+points[points.length-1][0]+.01)
      };
      play(tracks[0],0,0,[[0,0],[.09,.54],[1.8,.54],[2.05,0]]);
      play(tracks[1],2,0,[[2,.84],[5.82,.84],[6,0]]);
      play(tracks[0],5.9,8,[[5.9,0],[6.1,.165],[9.05,.165],[9.24,.44],[10.65,.44],[11.12,0]]);
      play(tracks[2],6.07,0,[[6.07,.88],[8.95,.88],[9.1,0]]);
    }
  }
  const stopError=()=>new DOMException('動画作成をキャンセルしました。','AbortError');
  async function make({canvas,data,sound=true,onProgress=()=>{},signal}){
    if(signal?.aborted)throw stopError();
    if(!canvas?.width||!canvas?.height||!data)throw Error('プレビューの準備ができていません。');
    if(!supported()||sound&&!AC)throw Error('動画の録画に対応していません。画像での共有をお試しください。');
    if(document.hidden)throw Error('この画面を開いた状態で動画を作成してください。');
    const invite=data.kind==='invite',art=n=>window.asset('art/'+n+'.webp');
    const ratio=720/Math.min(canvas.width,canvas.height),even=v=>2*Math.round(v*ratio/2);
    const target=surface(even(canvas.width),even(canvas.height));
    let ctx,dest,stream,rec,timeout,rejectTask,af,finished=false;
    const aborter=new AbortController();
    const aborted=new Promise((_,reject)=>{rejectTask=reject});
    const abort=()=>rejectTask(stopError());
    const visibility=()=>{if(document.hidden)rejectTask(Error('画面が隠れたため、録画を中断しました。表示したまま再作成してください。'))};
    signal?.addEventListener('abort',abort,{once:true});document.addEventListener('visibilitychange',visibility);
    try{
      timeout=setTimeout(()=>rejectTask(Error('録画の準備に時間がかかっています。音をオフにして再度お試しください。')),12500);
      const prepare=async()=>{
        if(sound){ctx=new AC();dest=ctx.createMediaStreamDestination()}
        return Promise.all([
          Promise.all([art('summer'),art('logo'),art('hanabi'),...(invite?cast.map((_,i)=>window.asset(portrait(i))):[data.me,data.foe])].map(image)),
          sound?soundtrack(ctx,data,aborter.signal):null,sound?ctx.resume():null
        ])
      };
      const [images,song]=await Promise.race([prepare(),aborted]);
      clearTimeout(timeout);if(signal?.aborted)throw stopError();
      const draw=scene(target,canvas,data,images);
      draw(0);stream=target.captureStream(fps);
      if(sound)stream.addTrack(dest.stream.getAudioTracks()[0]);
      for(const mimeType of formats(sound)){
        try{
          rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:5100000,audioBitsPerSecond:160000});
          break
        }catch{}
      }
      if(!rec)throw Error('このブラウザで録画できる形式がありません。');
      const chunks=[];
      const done=new Promise((resolve,reject)=>{
        rec.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
        rec.onstop=resolve;
        rec.onerror=()=>reject(Error('録画が中断されました。画像の保存もお試しください。'));
      });
      timeout=setTimeout(()=>rejectTask(Error('動画を仕上げられませんでした。画面を開いたまま再作成してください。')),24000);
      rec.start();const base=performance.now(),stamp=(ctx?.currentTime||0)+.036;
      if(song)song(dest,stamp);
      let previous=-1;
      const frame=()=>{
        if(finished)return;
        try{
          const t=Math.max(0,sound?ctx.currentTime-stamp:(performance.now()-base)/1000);
          const index=Math.floor(t*fps);
          if(index>previous){
            draw(t);onProgress(Math.min(.99,t/duration));previous=index;
          }
          if(t>=duration){if(rec.state!=='inactive')rec.stop();return}
          af=requestAnimationFrame(frame)
        }catch(e){rejectTask(e)}
      };
      frame();
      await Promise.race([done,aborted]);
      if(signal?.aborted)throw stopError();
      if(previous<fps*(duration-.4)||!chunks.length)throw Error('動画を最後まで録画できませんでした。');
      const mp4=(chunks[0].type||rec.mimeType).includes('mp4'),ext=mp4?'mp4':'webm';
      const file=new File(chunks,'Yakyuken-Yoi-'+(invite?'Invite':'Festival')+'.'+ext,{type:'video/'+ext});
      onProgress(1);return file;
    }finally{
      finished=true;clearTimeout(timeout);cancelAnimationFrame(af);
      signal?.removeEventListener('abort',abort);document.removeEventListener('visibilitychange',visibility);aborter.abort();
      if(rec&&rec.state!=='inactive'){try{rec.stop()}catch{}}
      stream?.getTracks().forEach(t=>t.stop());dest?.stream.getTracks().forEach(t=>t.stop());
      if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});
      target.height=target.width=1
    }
  }
  window.YoiMovie=Object.freeze({supported,make});
})();
