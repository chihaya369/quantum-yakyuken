'use strict';
(() => {
 const runs=window.BellRuns;
 const qNames=['00','01','10','11'], rad=Math.PI/180;
 const expect=(v,msg)=>{if(!v)throw new Error('CHSH: '+msg)};
 expect(runs.length===6&&new Set(runs.map(r=>r.run_id)).size===6,'データ数');
 const sum=a=>a.reduce((v,n)=>v+n,0);
 // Four independent hardware circuits (one setting each), then two
 // simulated comparisons (two settings per circuit, ignoring ancillas).
 const rows=Array.from({length:8},(_,j)=>{
   const real=j<4,k=j%4,r=real?k:4+(k>>1),run=runs[r],start=real?0:(k%2)*3;
   const width=real?2:6;
   expect(run.backend===(real?'hardware':'simulator')&&run.shots===256&&run.request.shots===run.shots&&run.request.n_qubits===width,'出典');
   expect(run.bit_order===(real?'bitstring[0] is qubit 0 (c[0])':'bitstring[0] is qubit 0'),'ビット順');
   expect((real?/^hw_\d{8}_[a-f0-9]{16}$/:/^sim_\d{8}_[a-f0-9]{16}$/).test(run.run_id)&&run.verify_url==='https://mcp.blueqat.app/runs/'+run.run_id,'実行ID');
   if(real){
     const [h,cx,a,b]=run.request.gates;
     expect(run.qpu_id===window.measurements.qpuId&&run.request.gates.length===4&&
       h.gate==='h'&&h.qubits.join()==='0'&&cx.gate==='cx'&&cx.qubits.join()==='0,1'&&
       a.gate==='ry'&&a.qubits.join()==='0'&&a.params[0]===(k<2?0:-Math.PI/2)&&
       b.gate==='ry'&&b.qubits.join()==='1'&&b.params[0]===(k%2?Math.PI/4:-Math.PI/4),'測定設定');
   }
   const counts=[0,0,0,0];
   for(const [s,n] of Object.entries(run.counts)){
     expect(/^[01]+$/.test(s)&&s.length===width&&Number.isSafeInteger(n)&&n>=0,'ビット列');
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
   const se=Math.sqrt(sum(rows.map(v=>(1-v.corr**2)/v.N)));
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
 const csv=['source,xy,angle_A_deg,angle_B_deg,n00,n01,n10,n11,E,wins,shots,run_id,offset_q0_first,backend,executed_at',...rows.map((v,i)=>[i<4?'Phi+':'dephased',v.xy,v.degreesA,v.degreesB,...v.counts,v.corr,v.wins,v.N,runs[v.run].run_id,v.offset,runs[v.run].backend,runs[v.run].executed_at].join(','))].join('\r\n');
 window.BellLab={results,local,theory,qasm,csv};
})();
