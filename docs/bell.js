'use strict';
(() => {
 const runs=window.BellRuns;
 const qNames=['00','01','10','11'], rad=Math.PI/180;
 const expect=(v,msg)=>{if(!v)throw new Error('CHSH: '+msg)};
 expect(runs.length===3,'データ数');
 const sum=a=>a.reduce((v,n)=>v+n,0);
 const rows=Array.from({length:8},(_,j)=>{
   const r=j<4?0:j<6?1:2,run=runs[r],start=j<4?j*2:(j%2)*3,k=j%4;
   expect(run.backend==='simulator'&&run.shots===256&&run.bit_order==='bitstring[0] is qubit 0'&&/^sim_[a-z0-9_]+$/.test(run.run_id),'出典');
   const counts=[0,0,0,0];
   for(const [s,n] of Object.entries(run.counts)){
     expect(/^[01]+$/.test(s)&&s.length===(r?6:8)&&Number.isSafeInteger(n)&&n>=0,'ビット列');
     counts[parseInt(s.slice(start,start+2),2)]+=n;
   }
   const N=sum(counts);expect(N===run.shots,'件数');
   const [aa,ab,ba,bb]=counts;
   const corr=(aa+bb-ab-ba)/N;
   return {xy:qNames[k],degreesA:k<2?0:90,degreesB:k%2?-45:45,counts,N,corr,wins:k===3?ab+ba:aa+bb,A0:(aa+ab)/N,B0:(aa+ba)/N,run:r,offset:start};
 });
 function stats(rows){
   const S=sum(rows.map((v,i)=>i===3?-v.corr:v.corr));
   const wins=sum(rows.map(v=>v.wins)),N=sum(rows.map(v=>v.N));
   const se=Math.sqrt(sum(rows.map(v=>(1-v.corr**2)/(v.N-1))));
   const [a,b,c,d]=rows;
   const gaps=[a.A0-b.A0,c.A0-d.A0,a.B0-c.B0,b.B0-d.B0];
   return {S,wins,N,p:wins/N,se,ns:Math.max(...gaps.map(Math.abs)),rows};
 }
 function theory(theta,v){
   const c=Math.cos(theta*rad),s=v*Math.sin(theta*rad),S=2*(c+s);
   return {S,p:.5+S/8,E:[c,c,s,-s],limit:Math.atan(v)/rad};
 }
 function local(bits){
   return qNames.map(([x,y],k)=>(bits[+x]^bits[2+(+y)])===Number(k===3));
 }
 const results=[stats(rows.slice(0,4)),stats(rows.slice(4))];
 const qasm=r=>['OPENQASM 2.0;','include "qelib1.inc";','qreg q['+r.request.n_qubits+'];','creg c['+r.request.n_qubits+'];',...r.request.gates.map(g=>g.gate+(g.params?'('+g.params.join(',')+')':'')+' '+g.qubits.map(i=>'q['+i+']').join(',')+';'),'measure q -> c;','// Display c[0] first to match blueqat.'].join('\n');
 const csv=['source,xy,angle_A_deg,angle_B_deg,n00,n01,n10,n11,E,wins,shots,run_id,offset_q0_first',...rows.map((v,i)=>[i<4?'Phi+':'dephased',v.xy,v.degreesA,v.degreesB,...v.counts,v.corr,v.wins,v.N,runs[v.run].run_id,v.offset].join(','))].join('\r\n');
 window.BellLab={results,local,theory,qasm,csv};
})();
