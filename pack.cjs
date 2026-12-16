'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
process.chdir(__dirname);
const get=f=>fs.readFileSync('docs/'+f.split('?')[0],'utf8');
const assets={};
for(const d of ['art','voice','music']){
 for(const k of fs.readdirSync('docs/'+d).sort()){
  if(d==='art' && k==='invite.jpg')continue;
  const f=d+'/'+k;const mime=k.endsWith('.mp3')?'audio/mpeg':k.endsWith('.webp')?'image/webp':'image/png';
  assets[f]='data:'+mime+';base64,'+fs.readFileSync('docs/'+f).toString('base64')
 }
}
let html=get('index.html');
const license=fs.readFileSync('LICENSE','utf8').trim();
html=html.replace('</head>','<!-- Original program code only. Assets and data excluded.\n'+license+'\n-->\n</head>');
const all=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);assert.equal(all.length,new Set(all).size);
const data='<script>window.localAssets='+JSON.stringify(assets)+';</script>';
html=html.replace('href="art/icon.png"','href="'+assets['art/icon.png']+'"')
.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,f)=>'<style>'+get(f)+'</style>')
.replace('</head>',()=>data+'</head>')
.replace(/<script src="(.+?)"><\/script>/g,(_,f)=>{let code=get(f);new Function(code);assert(!code.includes('</script>'));return '<script>\n'+code+'\n</script> '});
assert(!html.includes('<script src='));fs.writeFileSync('Yakyuken-Yoi.html',html);
console.log(Object.keys(assets).length+' assets / '+fs.statSync('Yakyuken-Yoi.html').size+' bytes');
