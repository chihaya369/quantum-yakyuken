/* Standalone share artwork. Nothing here reads the player's settings or saved pictures. */
(() => {
  'use strict';
  const forms={wide:[1600,900],square:[1200,1200],feed:[1080,1350],story:[1080,1920]};
  const palette=[
    ['#090e34','#401544','#c42b41','#2548ad','#fc6192'],
    ['#230f2f','#652452','#ac2258','#75459b','#ff98be'],
    ['#001d3e','#123662','#007281','#174093','#58ffff'],
    ['#1a0e39','#71215a','#c53068','#643196','#ff7dc1']
  ];
  const serif='"Noto Serif JP","Yu Mincho","Hiragino Mincho ProN",serif';
  const sans='"Noto Sans JP","Yu Gothic","Hiragino Sans","Meiryo",system-ui,sans-serif';
  const glyph='"HGP行書体","HG行書体","Noto Serif JP","Yu Mincho","Hiragino Mincho ProN",serif';
  const PI=Math.PI, TAU=2*PI;
  const n=x=>Math.max(0,Math.floor(+x||0)).toLocaleString('ja-JP');
  function bitmap(src){
    return new Promise((ok,fail)=>{
      const im=new Image();
      im.onload=()=>ok(im);im.onerror=()=>fail(new Error('シェア画像の素材を読み込めませんでした'));
      im.src=src;
    });
  }
  async function draw(data,options={}){
    const [w,h]=forms[options.format]||forms.wide;
    const invite=data.kind==='invite', wide=w>h, story=h/w>1.6, feed=h/w===1.25;
    const frame=Number(options.theme)||0, stats=!invite&&options.stats!==false, win=data.wins===3;
    const [ink,mid,red,blue,pink]=palette[frame]||palette[0], gold='#ffdc89', cream='#fff6d8';
    const [bg,logo,me,foe]=await Promise.all([
      bitmap(window.asset(invite?'art/summer.webp':'art/hanabi.webp')),
      bitmap(window.asset('art/logo.webp')),
      invite?null:bitmap(data.me),invite?null:bitmap(data.foe)
    ]);
    const W=wide?1600:1200, H=h*W/w, X=W/2;
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d',{alpha:false});
    g.scale(w/W,w/W);
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineCap='round';
    const node=(fill,line,b=1)=>{
      if(fill){g.fillStyle=fill;g.fill()}
      if(line){g.lineWidth=b;g.strokeStyle=line;g.stroke()}
    };
    function pol(pts,fill,line,b){
      g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.closePath();node(fill,line,b)
    }
    function disc(x,y,r,fill,line,b){
      g.beginPath();g.arc(x,y,r,0,TAU);node(fill,line,b)
    }
    function rect(x,y,a,b,fill){g.fillStyle=fill;g.fillRect(x,y,a,b)}
    function ramp(p,...colors){
      colors.forEach((k,i)=>p.addColorStop(i/(colors.length-1),k));return p
    }
    const grad=(y1,y2,...cols)=>ramp(g.createLinearGradient(0,y1,0,y2),...cols);
    const across=(x1,x2,...cols)=>ramp(g.createLinearGradient(x1,0,x2,0),...cols);
    const shine=(x,y,r,...cols)=>ramp(g.createRadialGradient(x,y,0,x,y,r),...cols);
    const metal=(y,r)=>grad(y-r,y+r,'#c48026','#fff7b4','#ffbe56','#fff4d5','#ab622f');
    const shade=(color,b,offset=0)=>{g.shadowColor=color;g.shadowBlur=b;g.shadowOffsetY=offset};
    function label(t,x,y,sz,fill,mw,family=sans,edge=0){
      g.save();
      g.font='900 '+sz+'px '+family;
      if(edge){g.lineWidth=edge;g.strokeStyle=ink;g.strokeText(t,x,y,mw)}
      g.fillStyle=fill;g.fillText(t,x,y,mw);g.restore()
    }
    function stamp(x,y,r,col){
      g.save();g.translate(x,y);g.rotate(x*-0.024);
      for(let i=0;i<5;i++){
        g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-r*.49,-r*.26,-r*.47,-r*.98,-r*.121,-r);
        g.lineTo(0,-r*.8);g.lineTo(r*.13,-r);g.bezierCurveTo(r*.47,-r*.96,r*.51,-r*.26,0,0);
        node(col);g.rotate(TAU/5)
      }
      disc(0,0,r*.13,cream);g.restore()
    }
    function star(x,y,r,col){
      pol([[x,y-r],[x+r*.17,y-r*.17],[x+r*.75,y],[x+r*.17,y+r*.17],[x,y+r],[x-r*.17,y+r*.17],[x-r*.75,y],[x-r*.17,y-r*.17]],col)
    }
    function plaque(x,y,width,height,color,edge=5){
      const a=width/2,b=height/2,k=height*.21;
      const ring=(a,b,fill,col,l)=>pol([[x-a+k,y-b],[x+a-k,y-b],[x+a-k*.74,y-b+k*.69],[x+a,y-b+k],[x+a,y+b-k],[x+a-k*.74,y+b-k*.69],[x+a-k,y+b],[x-a+k,y+b],[x-a+k*.74,y+b-k*.69],[x-a,y+b-k],[x-a,y-b+k],[x-a+k*.74,y-b+k*.69]],fill,col,l);
      g.save();shade('#060417bd',12,6);ring(a,b,color,metal(y,b),edge);g.restore();
      ring(a-edge-3,b-edge-3,null,'#ffedaaab',1.4)
    }
    function crest(x,top,width){
      const height=width*logo.height/logo.width;
      g.save();shade('#06051fc7',16,9);g.drawImage(logo,x-width/2,top,width,height);g.restore();
      return top+height
    }
    function footer(){
      const credit='ゲーム制作　電脳ちはや神社';
      const id=!stats&&!invite?'✦   '+credit+'   ✦':
        (data.hardware?'量子コンピュータ実測データ':invite?'宵の華':'量子シミュレーション')+' ／ '+credit;
      const y=H-(story?78:wide?50:56);
      if(stats&&data.code){
        const cy=wide?y-4:y-9;
        plaque(.286*W,cy,.439*W,wide?65:56,ink,3);
        label('挑戦コード  '+data.code,.286*W,cy,wide?38:33,gold,.394*W,sans,2);
        label(id,.725*W,cy,wide?25:20,cream,.404*W,sans,4);
        return
      }
      const a=wide?345:399;
      rect(X-a,y-22,2*a,46,across(X-a,X+a,ink+'00',ink+'dd',ink,ink+'dd',ink+'00'));
      label(id,X,y,wide?22:26,cream,a*1.75,sans,3)
    }
    function border(){
      for(const [a,k,col] of [[14,5,ink],[14,3.2,metal(H/2,H/2)],[23,1.8,'#ffe29ebe']]){
        const b=W-a,d=H-a,m=28;
        pol([[a+m,a],[b-m,a],[b,a+m],[b,d-m],[b-m,d],[a+m,d],[a,d-m],[a,a+m]],null,col,k);
      }
      for(const x of [38,W-38])for(const y of [38,H-38]){
        disc(x,y,27,ink,gold,3);
        if(frame===3){
          g.save();g.translate(x,y);g.rotate(x<X?-.38:.38);
          disc(0,5,8,pink);for(const i of [-1,1]){disc(i*7,8,5,pink);disc(i*13,-2,4,cream);disc(i*5,-11,4.5,cream)}
          g.restore()
        }else stamp(x,y,19,frame===2?'#79fbff':'#ff7c98')
      }
    }
    // Each theme uses the same faces and a different textile pattern.
    function waves(bottom){
      g.save();
      g.beginPath();g.rect(0,bottom-125,W,125);g.clip();
      for(let i=0;i<5;i++)for(let x=i%2?-72:0;x<=W+72;x+=144){
        let y=bottom-48+36*i;
        for(let r=72;r>3;r-=15){
          g.beginPath();g.arc(x,y,r,PI,TAU);node(r===72?ink:null,frame===2?'#4adfdc93':'#ffe29e56',3);
        }
      }
      g.restore()
    }
    function confetti(y0,y1,front){
      let seed=front?179:79;
      const rand=()=>((seed=seed*16807%2147483647)/2147483647);
      for(let i=0;i<(front?30:62);i++){
        const x=front?(i%2?W:0)+(i%2?-1:1)*(25+rand()*95):rand()*W;
        const y=y0+(y1-y0)*rand(),r=rand()*13+5;
        g.save();g.globalAlpha=.45+rand()*.52;
        if(frame===1&&i%3){stamp(x,y,r*1.56,'#ffb9d5')}
        else if(i%3===0||frame===2)star(x,y,r,cream);
        else{g.translate(x,y);g.rotate(TAU*rand());rect(-r*.27,-r*.51,r*.54,r*1.02,i%2?gold:pink)}
        g.restore()
      }
    }
    function party(){
      // Preserve the festival group, then place the title in its negative space.
      const margin=story?145:0;
      const pictureH=wide?H:story?1080:feed?1024:906;
      const pictureW=pictureH*bg.width/bg.height;
      rect(0,0,W,H,ink);
      g.drawImage(bg,-(pictureW-W)*(wide ? .87 : .965),margin,pictureW,pictureH);
      if(margin){
        rect(0,margin,W,146,grad(margin,margin+146,ink,ink+'00'));
        label('✦　よよいの、よい！　✦',X,121,54,gold,750,serif,5);
      }
      if(!wide){
        const y=pictureH+margin;
        rect(0,y-288,W,H-y+288,grad(y-288,y,ink+'00',ink+'a6',ink));
        lowerGlow(y-208);
        waves(H);confetti(y-133,H-87,true)
      }else{
        rect(0,0,W,H,across(0,690,ink+'63',ink+'00'));
        rect(0,H-144,W,144,grad(H-144,H,ink+'00',ink+'ce'));
        if(frame===2)waves(H);
      }
      const x=wide?354:X,dy=wide?145:story?989:feed?785:606;
      const cw=wide?624:story?912:feed?737:586;
      const y=crest(x,dy,cw)+(wide?84:story?94:feed?72:59);
      const sw=wide?491:story?642:feed?535:470;
      plaque(x,y,sw,sw*.192,grad(y-48,y+49,'#ff7953','#d61e3f','#831447'));
      label('いざ、ひと勝負！',x,y-2,sw*.09,cream,sw*.76,serif,2);
      for(const dir of [-1,1])star(x+dir*sw*.414,y,sw*.038,gold);
      if(story||wide){
        const legend=story?'歌って、なでて、じゃんけん勝負。':'よよいの、よい！';
        label(legend,x,y+sw*(story ? .236 : .184),sw*(story ? .074 : .059),cream,sw*1.26,serif,6)
      }
      confetti(30,H-64,true);
    }
    function backdrop(){
      rect(0,0,W,H,ink);
      const dh=wide?H:story?H*.73:H*.84;
      g.drawImage(bg,0,0,W,dh);
      rect(0,0,W,dh,grad(0,dh,ink+'09',mid+'63',ink));
      if(frame)rect(0,0,W,dh,[null,'#fc3b8163','#075f9482','#7120816e'][frame]);
      confetti(20,H-84,false);
    }
    function actor(im,cx,top,height,left,photo){
      const radius=height*.425, cy=top+height*.46;
      const tone=left?blue:red;
      g.save();g.translate(cx,cy);
      g.fillStyle=shine(0,0,.7*height,tone+'f4',tone+'c3',tone+'00');
      g.fillRect(-height*.7,-height*.7,height*1.4,height*1.4);
      const rim=left?'#91f9ff':'#ffae8b';
      disc(0,0,radius,shine(0,0,radius,tone+'18',tone+'a4',tone),gold,5);
      disc(0,0,radius+10,null,rim,2);
      g.save();g.beginPath();g.arc(0,0,radius,0,TAU);g.clip();
      for(let j=0;j<40;j++){
        g.rotate(TAU/40);pol([[0,0],[radius,-5],[radius,19]],'#fff1d115')
      }
      g.restore();g.restore();
      if(photo){
        const rr=radius-8;
        g.save();g.beginPath();g.arc(cx,cy,rr,0,TAU);g.clip();
        const len=Math.min(im.width,im.height);
        g.drawImage(im,(im.width-len)/2,(im.height-len)/2,len,len,cx-rr,cy-rr,rr*2,rr*2);
        g.restore();disc(cx,cy,rr,null,cream,4)
      }else{
        const width=height*im.width/im.height;
        g.save();shade(ink,14,8);g.drawImage(im,cx-width/2,top,width,height);g.restore()
      }
    }
    function tag(cx,cy,tw,t,left){
      const color=left?blue:red, ht=wide?99:86;
      if(frame===3){
        for(const d of [-1,1]){
          g.save();g.translate(cx+d*tw*.32,cy-ht*.39);g.scale(d,1);
          pol([[-60,0],[52,-68],[64,17]],color,gold,5);
          pol([[-21,-5],[42,-44],[48,13]],'#fc8cb6');
          g.restore()
        }
      }
      plaque(cx,cy,tw,ht,grad(cy-ht/2,cy+ht/2,color,ink));
      label(String(t),cx,cy-2,wide?53:46,cream,tw-112,serif,4);
      for(const d of [-1,1])star(cx+d*(tw/2-33),cy,15,gold)
    }
    function lettering(t,x,y,size,limit,italic=false){
      g.save();g.translate(x,y);
      if(!italic)g.rotate(-.052);
      g.font=italic?'italic 900 '+size+'px Georgia,serif':'900 '+size+'px '+glyph;
      const m=g.measureText(t);
      const dy=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
      const r=(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/2;
      const shine=grad(-r,r,'#fff9df','#fff498','#ffbd45','#ff9a14','#ffdf88');
      const edge=italic ? .045 : .072;
      for(const [stroke,l,offset] of [[ink,3,.042],[gold,2.35,0],[ink,1.89,0],[win?'#9b2117':'#452059',1,0]]){
        g.lineWidth=size*edge*l;g.strokeStyle=stroke;g.strokeText(t,0,dy+offset*size,limit)
      }
      g.fillStyle=shine;g.fillText(t,0,dy,limit);
      g.restore()
    }
    function headline(x,y,size){
      const r=size*1.53;
      g.save();g.translate(x,y);g.rotate(-.09);
      const co=win?'#f0293c':'#7e44ad';
      pol([[-r*.95,-size*.21],[-r*.48,-size*.47],[r*.93,-size*.38],[r*.63,-size*.25],[r*.88,-size*.19],[r*.66,-size*.12],[r,.03*size],[r*.74,size*.12],[r*.83,size*.23],[-r*.92,size*.46],[-r*.73,size*.28],[-r*.95,size*.24],[-r*.69,size*.1],[-r,.05*size],[-r*.79,-size*.06]],co);
      g.restore();
      lettering(win?'勝利':'惜敗',x,y,size,size*2.23);
      for(const d of [-1,1])star(x+d*size*1.27,y-d*size*.22,size*.14,cream)
    }
    function score(x,y,size){
      const limit=size*3.45, value=n(data.score);
      g.save();g.font='italic 900 '+size+'px Georgia,serif';
      const width=Math.min(limit,g.measureText(value).width);g.restore();
      lettering(value,x-size*.21,y,size,limit,true);
      label('点',x+width/2+size*.18,y+size*.12,size*.44,cream,size*.49,serif,5)
    }
    function lowerGlow(top){
      g.save();g.translate(X,H);g.scale(1,(H-top)/X);
      rect(-X,-X,W,X,shine(0,0,X,mid,mid+'ac',ink+'00'));
      g.restore()
    }
    function result(){
      backdrop();
      const y=wide?80:story?596:feed?358:stats?245:324;
      const size=wide?800:story?806:feed?759:stats?681:731;
      const offset=wide?306:303;
      const main=wide?H-166:story?1246:feed?931:stats?770:920;
      const wtag=wide?455:452;
      actor(foe,W-offset,y,size,false,false);
      actor(me,offset,y,size,true,data.custom);
      const floor=main+58;
      rect(0,main-124,W,H-main+124,grad(main-124,floor,ink+'00',ink+'84',ink));
      lowerGlow(main-45);
      if(!wide||frame===2)waves(H);
      confetti(80,main-56,true);
      const upper=wide?(stats?46:149):story?142:feed?48:36;
      const logoW=wide?(stats?524:556):story?674:feed?512:stats?418:496;
      const last=crest(X,upper,logoW);
      if(!stats||story||feed)label('宵　の　華',X,last+30,wide?41:36,gold,298,serif,7);
      tag(offset,main,wtag,data.player||'あなた',true);
      tag(W-offset,main,wtag,data.opponent||'相手',false);
      if(!wide){
        disc(X,main,47,ink,gold,3);disc(X,main,40,null,gold,1);
        label(stats?'対':'宵',X,main-2,44,cream,68,serif)
      }
      if(stats){
        if(wide){
          headline(X,500,155);score(X-8,665,121);
        }else if(story){
          headline(X,1447,197);score(X-24,1637,159);
        }else{
          const y=feed?1114:910;
          headline(318,y,feed?171:144);score(817,y,feed?141:135);
        }
        const ly=wide?779:story?1811:feed?1284:1045;
        const text=n(data.wins)+'勝 '+n(data.losses)+'敗 '+n(data.draws)+'分';
        const extra=data.revived?'復活戦':data.perfects?'太鼓「極」'+n(data.perfects)+'回':'';
        if(!wide&&extra){
          label(text+'　／　'+extra,X,ly,story?62:feed?53:45,cream,947,serif,7)
        }else{
          label((data.revived?'復活戦　':'')+text,X,ly,wide?47:57,cream,wide?519:849,serif,7)
        }
      }else if(!wide){
        const line=story?1574:feed?1142:1051;
        if(story||feed)confetti(main+112,H-130,true);
        label('ふたりの夏祭り',X,line,story?90:feed?76:54,cream,854,glyph,8);
        if(story||feed)label('✦　よよいの、よい！　✦',X,line+115,42,gold,620,serif,5)
      }else label('ふたりの夏祭り',X,713,54,cream,490,glyph,8)
    }
    if(invite)party();else result();
    footer();border();
    return c
  }
  window.YoiCard=Object.freeze({draw});
})();
