'use strict';
(() => {
  // All samples come from the bundled histograms. Practice never consumes the game's deck.
  const Q=window.Quantum, B=window.BellLab, runs=window.BellRuns;
  const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uri=(mime,data)=>'data:'+mime+';charset=utf-8,'+encodeURIComponent(data);
  const json=x=>uri('application/json',JSON.stringify(x,null,2));
  const date=x=>new Date(x).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo',hour12:false})+' 日本時間';
  const proof=(id,name)=>/^(?:hw|sim)_[a-z0-9_]+$/.test(id)?
    '<a href="https://mcp.blueqat.app/runs/'+encodeURIComponent(id)+'" target="_blank" rel="noopener noreferrer">blueqatで'+name+'の実行IDと日時を確認 ↗</a>':'';
  const runIndices=t=>[...new Set(t.rows.map(r=>r.run))];
  const hand=i=>['グー','チョキ','パー'][i]||'判定なし';
  const gesture=i=>['✊','✌️','✋'][i]||'？';
  const label=i=>'<span aria-hidden="true">'+gesture(i)+'</span> '+hand(i);
  const step=(s,k)=>esc(s)+(k===null?' → 判定なし':' → '+parseInt(s,2)+' → 余り '+k+' → '+hand(k));
  const comparison=r=>r.twin===null?'隠し手は判定なし':r.twin===r.hand?'隠し手と相手の手が一致':'隠し手と相手の手は不一致';
  const result=r=>r>0?'勝ち':r<0?'負け':'あいこ';
  const pct=p=>(100*p).toFixed(2)+'%', fix=s=>s.toFixed(3);
  const color=n=>n?'<b class="ql-blue">青</b>':'<b class="ql-red">赤</b>';
  const hit=x=>x?'<b class="ql-blue">〇</b>':'<b class="ql-red">×</b>';
  const table=(h,b)=>'<table><thead><tr>'+h.map(s=>'<th scope="col">'+s+'</th>').join('')+'</tr></thead><tbody>'+b+'</tbody></table>';
  const row=a=>'<tr><th scope="row">'+a[0]+'</th>'+a.slice(1).map(s=>'<td>'+s+'</td>').join('')+'</tr>';
  let dlg,history=[],sample,answered=false,series=0;
  const el=n=>dlg.querySelector('#ql-'+n);
  const put=(n,v)=>el(n).textContent=v;
  const pressed=(b,p)=>b.setAttribute('aria-pressed',String(p));
  const notes=['ドン','カッ'],bits=[0,0,0,0],tried=new Set();
  const badge='<svg width="36" height="42" aria-hidden="true" viewBox="0 0 42 50"><path d="M18 3h6m-3 0v44M10 9h22M10 41h22" stroke="#fada9d" stroke-width="3" stroke-linecap="round"/><rect x="4" y="10" width="34" height="30" rx="12" fill="#ff756b"/><path d="M5 18h32M5 32h32" stroke="#a03342" opacity=".5"/><path d="M21 25C6 5 6 45 21 25s15 20 0 0" stroke="#fff5cb" stroke-width="3" fill="none"/></svg>';
  function build(){
    const d=Q.info;
    const ones='1'.repeat(d.qubits/2),valid=parseInt(ones,2);
    const rate=d.comparable?(100*d.matchRate).toFixed(1)+'%':'判定なし';
    dlg=document.createElement('dialog');
    dlg.id='yoiLearn';dlg.lang='ja';dlg.setAttribute('aria-labelledby','ql-heading');
    dlg.innerHTML=`
      <div class="ql-header">${badge}<div><h2 id="ql-heading">量子の屋台</h2><small id="ql-source"></small></div><button type="button" id="ql-close" autofocus aria-label="量子の屋台を閉じる">閉じる <span aria-hidden="true">×</span></button></div>
      <nav aria-label="量子の屋台"><button data-page="play">透視の練習</button><button data-page="log">答え合わせ</button><button data-page="bell">ベルの壁</button></nav>
      <div id="ql-scroll" tabindex="0" role="region" aria-label="屋台の内容">
      <section id="ql-play">
        <h3>隠し手をヒントに、相手の手を読もう</h3>
        <p>本戦と同じ測定データで練習します。隠し手が出たとき、相手と同じ手だった割合は <b class="ql-gold">${rate}</b>。違う手が出ることも、ヒントが出ないこともあります。</p>
        <div class="ql-stage"><div id="ql-duo"></div>
        <div id="ql-prompt" role="status"></div>
        <div id="ql-choices" class="ql-buttons">${[0,1,2].map(i=>'<button data-hand="'+i+'">'+label(i)+'</button>').join('')}</div>
        <button id="ql-more" class="ql-main" hidden>別のペアで練習</button></div>
        <p class="ql-soft">練習は何度でも。本戦の手順や点数、透視の残り回数には影響しません。</p>
        <p>本戦では、相手を３回なでるたびに透視が１回増えます。</p>
        <a href="https://blueqat.co.jp/" target="_blank" rel="noopener noreferrer">blueqat 公式サイト ↗</a>
        <details><summary>数字をじゃんけんの手に変える方法</summary>
        <p>左から並んだ0と1を2進数として読み、3で割った余りで手を決めます。余り0はグー、1はチョキ、2はパー。${ones}を除くと0〜${valid-1}の${valid}通りが残ります。相手側が${ones}の組は使いません。隠し手だけが${ones}なら「判定なし」で勝負を続けます。</p>
        <p id="ql-math" class="ql-gold"></p></details>
        <details><summary>同じ手が出たら、もつれている証拠？</summary>
        <p>理想的なベル状態（Φ⁺）のペアを両方とも同じ向き（Z基底）で測ると、結果は00か11です。実機ではノイズなどの影響で01や10も出ます。</p>
        <p>同じ手がそろうだけなら、同じ数字を紙に書いて配っても再現できます。測る向きを変えるとどうなるか、「ベルの壁」で比べてみましょう。</p><button data-go="bell">ベルの壁に挑戦</button></details>
      </section>
      <section id="ql-log" hidden>
        <h3 id="ql-logtitle">本戦の仕組み</h3>
        <div id="ql-last"></div>
        <p>手を選ぶ前に、保存した測定結果から相手の手と隠し手のペアを決めます。あなたは自由に手を選べます。ペアの順番は端末でシャッフルし、使い切るともう一度混ぜます。</p>
        <details id="ql-all"><summary>この試合を振り返る</summary><div id="ql-games"></div></details>
        <h4>本戦に使う ${d.qubits} 量子ビットの記録</h4>
        <p>${esc(d.source)} での測定${d.shots}回から、相手側が${ones}の${d.shots-d.count}組を除いた${d.count}組で遊びます。</p>
        <div class="ql-counts">${d.totals.map((v,i)=>'<div>'+label(i)+'<strong>'+v+' 回</strong></div>').join('')}</div>
        <div class="ql-rate"><strong>${rate}</strong><div>隠し手と相手の手の一致率<br><small>${d.comparable}組中 ${d.matches}組が一致、${d.comparable-d.matches}組が不一致</small></div></div>
        <p class="ql-soft">採用した${d.count}組のうち、隠し手が「判定なし」の${d.unknown}組は一致率の計算から除きました。この${d.unknown}組も相手の手は決まっているので勝負に使います。</p>
        <a href="https://blueqat.co.jp/" target="_blank" rel="noopener noreferrer">blueqat 公式サイト ↗</a>
        <details><summary>回路と集計データ</summary>
        <p>${esc(d.description)}</p><p class="ql-soft">${date(d.measuredAt)}<br>実行ID　<code>${esc(d.runId)}</code></p>
        <p>${proof(d.runId,'本戦')}</p>
        <a download="Yakyuken-counts.json" href="${json(window.measurements)}">本戦の記録を保存（JSON）</a>
        ${table(['測定ビット列','回数'],Object.entries(d.raw).sort().map(([s,n])=>row(['<code>'+esc(s)+'</code>',n])).join(''))}</details>
        <button data-go="play">透視の練習へ</button>
      </section>
      <section id="ql-bell" hidden>
        <h3>協力して、勝率75%の壁を越えよう</h3>
        <p class="ql-soft">CHSHゲーム　／　本戦とは別に測った実機の記録と、比較用のシミュレーション</p>
        <div class="ql-tabs"><button data-panel="plan">① 作戦</button><button data-panel="angle">② 角度</button><button data-panel="data">③ 記録</button></div>
        <section id="ql-plan">
          <p>ふたりに赤か青の提灯が1つずつ届きます。見えるのは自分の色だけ。相談できるのは色を見る前だけです。</p>
          <div class="ql-rule"><b>青 × 青</b> だけ違う音、それ以外は同じ音で成功</div>
          <div class="ql-split"><div><h4>音をタップして変更</h4>
          <div class="ql-grid"><span></span>${color(0)}${color(1)}
          <span>あなた</span><button id="ql-note0"></button><button id="ql-note1"></button>
          <span>相棒</span><button id="ql-note2"></button><button id="ql-note3"></button></div>
          </div><div><h4>結果</h4><div id="ql-checks"></div></div></div>
          <div id="ql-record" role="status"></div>
          <button class="ql-main" data-sub="angle">もつれで挑む　›</button>
          <details><summary>どうして全問正解できないの？</summary>
          <p>赤赤と赤青の両方をそろえるには、相棒の音はどちらの色でも同じ。青赤もそろえると、あなたも常に同じ音になります。これでは青青だけ違う音を鳴らせません。</p>
          <p>全16通りの作戦で最大3勝です。各自の色が独立・等確率で、色を見た後に通信できないとき、事前にくじで作戦を選んでも、古典的な平均勝率の上限は75%です。</p></details>
        </section>
        <section id="ql-angle" hidden>
          <p>もつれたペアを使い、色ごとに違う向きで測ります。結果が0ならドン、1ならカッ。角度を変えて理論勝率85%を狙ってみましょう。</p>
          <div class="ql-split"><div>
          <label for="ql-deg">相棒の測定角 <output id="ql-degrees"></output></label>
          <input id="ql-deg" type="range" min="0" max="90" value="0">
          <label for="ql-v">位相の保ち具合 <output id="ql-phase"></output></label>
          <input id="ql-v" type="range" min="0" max="100" value="100">
          <div class="ql-buttons"><button id="ql-mix">位相を消す</button><button id="ql-max">最適にする</button></div>
          </div>
          <div class="ql-graph"><div id="ql-theory" aria-live="polite"></div>
          <svg viewBox="0 0 336 144" role="img" aria-label="測定角と理論勝率の関係。水色の曲線は理論値。金の破線は古典上限75パーセント">
          <path d="M36 8V116H320 M178 8V116" stroke="#646b92" fill="none"/>
          <path d="M36 53.5H320" stroke="#ffd98d" stroke-dasharray="5 4"/>
          <g fill="#ffda95" font-size="12"><text x="1" y="57">75%</text><text x="30" y="136">0°</text><text x="167" y="136">45°</text><text x="305" y="136">90°</text></g>
          <path id="ql-line" stroke="#75e5d8" stroke-width="3" fill="none"/><circle id="ql-dot" r="5" fill="#fff" stroke="#f7687e" stroke-width="3"/></svg>
          <small>金の破線が75%の壁</small></div></div>
          <p id="ql-goal"></p><button data-sub="data" class="ql-main">固定角 ±45° の記録へ　›</button>
          <details><summary>角度と確率の関係式</summary>
          <p>赤は0、青は1。あなたは Z と X、相棒は Z 軸から X 方向へ +θ と −θ。位相を保つ割合を v とし、状態を ρ = v |Φ⁺⟩⟨Φ⁺| + (1−v)(|00⟩⟨00| + |11⟩⟨11|)/2 とします。どちらの端でも、両者が Z で測れば結果は一致します。</p>
          <p>S = 2(cos θ + v sin θ)、勝率 = ½ + S/8。最適角は arctan v です。つまみで変わるのは理論値のみです。</p></details>
        </section>
        <section id="ql-data" hidden>
          <p>相棒の角度は±45°。4つの設定で各256組、合計1,024組すべてを集計しました。</p>
          <div class="ql-buttons">${B.results.map((r,i)=>'<button data-test="'+i+'">'+(i?'古典混合':'ベル状態')+'<small>'+(i?'シミュレーション':'実機')+'</small><strong>'+pct(r.p)+'</strong><small>理論 '+pct(B.theory(45,1-i).p)+'</small></button>').join('')}</div>
          <p class="ql-soft" id="ql-resource"></p>
          <p id="ql-stat" role="status"></p>
          <div id="ql-table"></div>
          <p class="ql-soft">赤＝0、青＝1。列はふたりの出力で、水色の太字が成功した回数です。</p>
          <p id="ql-fluct"></p>
          <details><summary>各回路から1ショットずつ読み解く</summary><p>保存したビット列を出現回数に応じて抽選し、ふたりの出力を音に変えます。古典混合では補助ビットを読み飛ばします。</p>
          <div id="ql-shot" aria-live="polite"></div><button id="ql-draw">もう一度引く</button></details>
          <details><summary>回路・実行ID・データの保存</summary><div id="ql-circuit"></div>
          <p class="ql-soft">CSVとJSONには、ベル状態の実機測定4件と古典混合のシミュレーション2件の両方を収録しています。</p>
          <div class="ql-buttons"><a download="CHSH.csv" href="${uri('text/csv',B.csv)}">集計 CSV</a><a download="CHSH.json" href="${json(runs)}">全件 JSON</a></div></details>
          <details><summary>誤差と集計方法</summary><p id="ql-se"></p>
          <p>提灯の組を xy、出力を ab とすると、a ⊕ b = xy で成功。E = (n₀₀ + n₁₁ − n₀₁ − n₁₀) / N、S = E₀₀ + E₀₁ + E₁₀ − E₁₁。局所戦略では |S| ≤ 2、量子論の上限は 2√2 です。</p>
          <p>各設定のショットが独立と仮定し、標準誤差を SE² ≈ Σ(1−E²)/N で見積もりました。区間は S ± 1.96 SE の正規近似です。Δ は相手の条件だけを変えたときの出力0の割合の差の絶対値です。</p>
          <p>同じ装置で測る向きを固定し、設定ごとに回路を実行しました。離れた場所で測定条件を毎回ランダムに選ぶ厳密なベル実験とは条件が異なります。誤差には装置のドリフトなどの影響を含めていません。</p></details>
        </section>
      </section></div>`;
    document.body.append(dlg);
    el('close').onclick=()=>dlg.close();
    dlg.addEventListener('keydown',e=>e.stopPropagation());
    dlg.addEventListener('click',e=>{
      if(e.target===dlg){
        const r=dlg.getBoundingClientRect();
        if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)dlg.close();
        return;
      }
      const btn=e.target.closest('button');if(!btn)return;
      const t=btn.dataset;
      if(t.page||t.go)page(t.page||t.go);
      if(t.panel||t.sub)panel(t.panel||t.sub);
      if(t.hand!==undefined&&!answered){
        answered=true;practice(+t.hand);el('more').focus({preventScroll:true});
      }
      if(t.test!==undefined)inspect(+t.test);
    });
    el('more').onclick=()=>{nextSample();el('choices').firstElementChild.focus({preventScroll:true})};
    for(let i=0;i<4;i++)el('note'+i).onclick=()=>{bits[i]^=1;plan()};
    el('deg').oninput=el('v').oninput=tune;
    el('max').onclick=()=>{el('deg').value=45;el('v').value=100;tune()};
    el('mix').onclick=()=>{el('v').value=0;tune()};
    el('draw').onclick=draw;
  }
  function page(s){
    put('source',s==='bell'?'CHSHゲーム ／ 実機と比較用データ':Q.info.source+' ／ 本戦 '+Q.info.qubits+'量子ビット');
    dlg.querySelectorAll('[data-page]').forEach(b=>{
      const on=b.dataset.page===s;
      pressed(b,on);el(b.dataset.page).hidden=!on;
      if(on&&dlg.open)b.focus({preventScroll:true});
    });
    if(s==='log')log();
    if(s==='bell')panel('plan',false);
    el('scroll').scrollTop=0;
  }
  function panel(s,focus=true){
    dlg.querySelectorAll('[data-panel]').forEach(b=>{
      const on=b.dataset.panel===s;
      pressed(b,on);el(b.dataset.panel).hidden=!on;
      if(on&&focus)b.focus({preventScroll:true});
    });
    if(s==='plan')plan();if(s==='angle')tune();if(s==='data')inspect(0);
    el('scroll').scrollTop=0;
  }
  function lanterns(r,peek){
    const bits=(s,shown)=>'<code>'+[...s].map(c=>'<i>'+(shown?esc(c):'?')+'</i>').join('')+'</code>';
    return '<div class="ql-pair"><div>隠し手<strong>'+label(r.twin)+'</strong>'+bits(r.b,true)+'</div>'+
      '<span aria-hidden="true">∞</span><div>相手の手<strong>'+(peek?'？':label(r.hand))+'</strong>'+bits(r.a,!peek)+'</div></div>';
  }
  function nextSample(){
    // Sample independently with replacement, including repeated hands and missing hints.
    sample=Q.example(Math.floor(Math.random()*Q.info.count));answered=false;practice();
  }
  function practice(mine){
    const r=sample;
    el('duo').innerHTML=lanterns(r,!answered);
    el('more').hidden=!answered;el('choices').hidden=answered;
    const win=(r.hand+2)%3;
    put('prompt',answered?
      comparison(r)+'。あなたは'+hand(mine)+'で'+(win===mine?'勝ち！':mine===r.hand?'あいこ！':'負け。')+' '+hand(r.hand)+'には'+hand(win)+'で勝てます。':
      r.twin===null?'隠し手は判定なし。今回は勘で選びましょう。':'相手に勝てる手はどれ？');
    put('math','隠し手　'+step(r.b,r.twin)+(answered?'　／　相手　'+step(r.a,r.hand):''));
  }
  function log(){
    const r=history.at(-1);
    el('all').hidden=!r;
    put('logtitle',r?'第'+history.length+'番の答え合わせ':'本戦の仕組み');
    el('last').innerHTML=r?
      '<div class="ql-stage">'+lanterns(r,false)+'<p><b>あなたは'+hand(r.mine)+'　／　'+result(r.result)+'</b><br>'+
      (r.result===1?hand(r.mine)+'は'+hand(r.hand)+'に勝つ手です。':hand(r.hand)+'には'+hand((r.hand+2)%3)+'で勝てます。')+
      '</p><small>隠し手　'+step(r.b,r.twin)+'<br>相手の手　'+step(r.a,r.hand)+'</small>'+
      '<p class="ql-gold">'+comparison(r)+'。'+(r.twin===null?'この組は一致率の計算から除きます。':'')+'</p></div>':
      '<p class="ql-rule">一番終わると、ここで相手の手と隠し手を比べられます。</p>';
    el('games').innerHTML=r?table(['番','自分','相手','隠し手','勝敗'],history.map((g,i)=>row([i+1,hand(g.mine),hand(g.hand),hand(g.twin),result(g.result)])).join('')):'';
  }
  function plan(){
    const ok=B.local(bits),n=ok.filter(Boolean).length;
    tried.add(bits.join(''));
    bits.forEach((k,i)=>{
      put('note'+i,notes[k]);
      const btn=el('note'+i);
      btn.setAttribute('aria-label',(i<2?'あなた':'相棒')+'の'+(i%2?'青':'赤')+'は'+notes[k]+'。タップで切り替え');
      pressed(btn,k===1);
    });
    el('checks').innerHTML=ok.map((v,i)=>'<div><span>'+color(i>>1)+' × '+color(i&1)+'</span><span>'+notes[bits[i>>1]]+'・'+notes[bits[2+(i&1)]]+'</span>'+hit(v)+'</div>').join('');
    put('record',n+' / 4 成功（'+(n*25)+'%）　試した作戦 '+tried.size+' / 16');
  }
  function tune(){
    const a=+el('deg').value,v=+el('v').value/100,t=B.theory(a,v);
    put('degrees','±'+a+'°');put('phase',Math.round(v*100)+'%');
    el('theory').innerHTML='理論勝率 <strong>'+pct(t.p)+'</strong><small>S = '+fix(t.S)+'</small>';
    put('goal',t.p>=.85?'目標の85%を達成！':v<.98?'位相を100%に近づけ、グラフの山を高くしてみよう。':'水色の曲線の一番高いところを探してみよう。');
    const y=p=>116-250*(p-.5);
    el('line').setAttribute('d',Array.from({length:91},(_,i)=>(i?'L':'M')+(36+i*284/90).toFixed(2)+' '+y(B.theory(i,v).p).toFixed(2)).join(''));
    el('dot').setAttribute('cx',36+a*284/90);el('dot').setAttribute('cy',y(t.p));
  }
  function draw(){
    const t=B.results[series];
    el('shot').innerHTML=runIndices(t).map(j=>{
      const run=runs[j];
      let u=Math.random()*run.shots;
      const [s,n]=Object.entries(run.counts).find(([,m])=>(u-=m)<0);
      return '<p>回路 '+(j+1)+'　<code>'+s+'</code>（'+run.shots+'回中'+n+'回出現）</p>'+
        t.rows.filter(r=>r.run===j).map(r=>{
          const a=+s[r.offset],b=+s[r.offset+1],x=+r.xy[0],y=+r.xy[1];
          return '<div><span>'+color(x)+color(y)+'</span><code>'+a+b+'</code><span>'+notes[a]+'・'+notes[b]+'</span>'+hit((a^b)===x*y)+'</div>';
        }).join('');
    }).join('');
  }
  function inspect(i){
    series=i;
    put('resource',i?'blueqatのシミュレーターで6量子ビットの回路を2つ使い、各回路で2設定ずつを計算しました。':runs[0].machine+' で2量子ビットの回路を4つ使い、各回路で1設定ずつ測定しました。');
    dlg.querySelectorAll('[data-test]').forEach(b=>pressed(b,+b.dataset.test===i));
    const t=B.results[i];
    put('stat',t.wins+' / '+t.N+' 勝　　S = '+fix(t.S)+' ± '+fix(t.se)+'（標準誤差）');
    el('table').innerHTML=table(['色','00','01','10','11','E','勝'],t.rows.map((r,k)=>row([color(k>>1)+color(k&1),...r.counts.map((n,j)=>((j===0||j===3)!==(k===3))?'<b class="ql-blue">'+n+'</b>':n),fix(r.corr),r.wins])).join(''));
    put('fluct',i?'補助ビットの結果を問わず集計すると、青で始まる2行では相関 E がほぼ0になります。これは古典混合の一例で、最適な古典戦略とは異なります。':'今回の実機の勝率は '+pct(t.p)+'。古典的な作戦の平均勝率の上限75%を超えました。本戦の隠し手の一致率とは別の指標です。');
    put('se','S の近似95%区間 ['+fix(t.S-1.96*t.se)+', '+fix(t.S+1.96*t.se)+']　／　最大 Δ = '+fix(t.ns));
    el('circuit').innerHTML='<p>各組の先頭 A に H、A から B に CX。'+(i?'さらに A から補助 C に CX をかけ、C の値にかかわらず AB を集計します。':'回路ごとにベルペアを1組作ります。')+' A は 0° または 90°、B は +45° または −45° で Y 軸の逆回転後に Z 測定します。ビット列は左から q0, q1, … の順です。</p>'+
      runIndices(t).map(j=>{
        const r=runs[j],desc=t.rows.filter(v=>v.run===j).map(v=>v.xy+' → q'+v.offset+', q'+(v.offset+1)).join(' ／ ');
        return '<div class="ql-run"><b>回路 '+(j+1)+'</b>　'+r.request.n_qubits+'量子ビット　'+desc+'<br><small>'+date(r.executed_at)+'</small><br><code>'+esc(r.run_id)+'</code>'+
          '<div class="ql-buttons">'+proof(r.run_id,'回路 '+(j+1))+
          '<a download="Bell-'+(j+1)+'.qasm" href="'+uri('text/plain',B.qasm(r))+'">回路 '+(j+1)+' の OpenQASM 2</a></div></div>';
      }).join('');
    draw();
  }
  function open(rounds=[],initial=''){
    if(!dlg)build();
    history=Array.isArray(rounds)?rounds.filter(r=>r&&typeof r.a==='string'&&typeof r.b==='string'&&[0,1,2].includes(r.mine)&&[0,1,2].includes(r.hand)&&[-1,0,1].includes(r.result)):[];
    dlg.querySelectorAll('details').forEach(d=>d.open=false);
    nextSample();page(initial==='log'||history.length?'log':'play');
    if(!dlg.open)dlg.showModal();
    el('scroll').scrollTop=0;
  }
  window.Learn=Object.freeze({open});
})();
