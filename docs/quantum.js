'use strict';
(() => {
  const d=window.measurements;
  const check=ok=>{if(!ok)throw Error('測定データの形式に誤りがあります')};
  const hardware=d.backend==='hardware';
  const qubits=({bell4x2:8,bell2x2:4})[d.circuit];
  const order=d.bitOrder;
  check((hardware||d.backend==='simulator')&&[4,8].includes(qubits));
  check(Array.isArray(order)&&order.length===qubits&&[...order].sort().join('')==='01234567'.slice(0,qubits));
  check(Number.isSafeInteger(d.shots)&&d.shots>0&&d.shots<=1000000&&d.counts&&typeof d.counts==='object'&&!Array.isArray(d.counts));
  check([d.machine,d.measuredAt,hardware?d.taskId:d.runId].every(x=>typeof x==='string'&&x.trim().length>0)&&Number.isFinite(Date.parse(d.measuredAt)));
  if(hardware)check(!/simulat|シミュレータ/i.test(d.machine)&&!d.taskId.startsWith('sim_'));
  const totals=[0,0,0],original=[];
  const pick=qubits===8?[[0,2,1,3],[4,6,5,7]]:[[0,2],[1,3]];
  const hand=s=>s.includes('0')?parseInt(s,2)%3:null;
  let matches=0,shots=0;
  for(const [bits,n] of Object.entries(d.counts)){
    check(bits.length===qubits&&/^[01]+$/.test(bits)&&Number.isSafeInteger(n)&&n>=0&&(shots+=n)<=d.shots);
    const [a,b]=pick.map(t=>t.map(i=>bits[order.indexOf(i)]).join(''));
    const item=Object.freeze({hand:hand(a),twin:hand(b),bits,a,b});
    if(item.hand===null)continue;
    totals[item.hand]+=n;
    if(item.twin===item.hand)matches+=n;
    for(let j=0;j<n;j++)original.push(item);
  }
  check(shots===d.shots&&original.length>0);
  let deck=[];
  function draw(){
    if(!deck.length){
      deck=original.slice();
      for(let i=deck.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];
      }
    }
    return deck.pop();
  }
  const description=(qubits===8?
    'q0〜q3 に H をかけ、それぞれから q4〜q7 へ CX。4組のベルペアを作り、同じ基準で測定。相手は q0, q2, q1, q3、隠し手は q4, q6, q5, q7 の順に読みます。':
    'q0 と q2 に H をかけ、q0 から q1、q2 から q3 へ CX。2組のベルペアを作り、同じ基準で測定。相手は q0, q2、隠し手は q1, q3 の順に読みます。')+
    '相手が全て1の組を除き、隠し手だけ全て1なら判定なし。それ以外は2進数を3で割った余りの 0・1・2 を、順にグー・チョキ・パーに変換します。下の表は左から '+order.map(i=>'q'+i).join(' ')+' の順です。';
  window.Quantum=Object.freeze({draw,example:i=>original[i%original.length],info:Object.freeze({hardware,shots,count:original.length,totals:Object.freeze(totals),matches,source:d.machine,runId:hardware?d.taskId:d.runId,description,raw:Object.freeze({...d.counts}),qubits,measuredAt:d.measuredAt})});
})();
