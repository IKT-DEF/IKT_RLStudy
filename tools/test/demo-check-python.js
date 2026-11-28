global.matchMedia=()=>({matches:true});
require('/home/claude/site/python-demos.js');
const D=globalThis.MCU_DEMOS; let bad=0;
const variants={interp:[{bug:'none'},{bug:'indent'},{bug:'name'}],names:[{kind:'int'},{kind:'list'}],range:[{a:1,b:10,st:2},{a:10,b:1,st:-3},{a:1,b:5,st:0},{a:5,b:1,st:1}],alias:[{mode:'alias'},{mode:'copy'},{mode:'sort'}],count:[{s:'the cat and the hat'},{s:''}],frame:[{n:1},{n:5}],split:[{s:'  Amy, 95 ,88\\n'},{s:'Bob,9x,3'}],trycatch:[{s:'abc'},{s:'120'},{s:'85'}],objects:[{amt:150},{amt:200},{amt:0}],import:[{env:'venv'},{env:'wrong'},{env:'shadow'}],crawl:[{n:4,ban:false,rl:false},{n:6,ban:true,rl:false},{n:6,ban:false,rl:true},{n:1}],clean:[{rule:'skip'},{rule:'zero'},{rule:'crash'}]};
for(const d of D){ for(const c0 of variants[d.id]||[{}]){ const c=Object.assign({},d.cfg,c0);
 try{ const L=d.code(c), F=d.build(c); for(const f of F){ if(f.line<0||f.line>=L.length) throw 'line '+f.line; const v=d.vars(f,c); for(const [k] of v) if(!(k in d.doc)) throw 'nodoc '+k; d.fig.draw(f);} if(d.id==='clean'&&c.rule==='skip') console.log(F[F.length-1].out);
 }catch(e){bad++;console.log('ERR',d.id,JSON.stringify(c0),e)} } }
console.log(D.length,'demos, bad',bad, D.map(d=>d.stage).join(','));
