global.matchMedia=()=>({matches:true});
require('/home/claude/site/web-demos.js');
const D=globalThis.MCU_DEMOS; let bad=0;
const variants={render:[{head:false},{head:true}],domtree:[{bad:false},{bad:true}],boxmodel:[{pd:20,bd:5,mg:16,bb:false},{pd:40,bd:12,mg:0,bb:true},{pd:0,bd:0,mg:40,bb:true}],flex:[{dir:'row',jc:'space-between',ai:'center'},{dir:'column',jc:'center',ai:'stretch'},{dir:'column',jc:'space-around',ai:'flex-end'}],grid:[{tpl:'fr3',w:520,span:true},{tpl:'fix',w:260,span:false},{tpl:'auto',w:260,span:true},{tpl:'auto',w:640,span:true}],media:[{w:390,vp:true},{w:390,vp:false},{w:1200,vp:false},{w:800,vp:true}],arrays:[{arr:'58 92 77 45 81'},{arr:''},{arr:'a b 3'}],bubble:[{tgt:'btn',stop:false},{tgt:'span',stop:true},{tgt:'ul',stop:true}],validate:[{case:'empty'},{case:'sid'},{case:'email'},{case:'pw'},{case:'ok'}],async:[{fail:false,ms:300},{fail:true,ms:50}],storage:[{save:true},{save:false}],git:[{ignore:true},{ignore:false}]};
for(const d of D){ for(const c0 of variants[d.id]||[{}]){ const c=Object.assign({},d.cfg,c0);
 try{ const L=d.code(c), F=d.build(c); for(const f of F){ if(f.line<0||f.line>=L.length) throw 'line '+f.line; const v=d.vars(f,c); for(const [k] of v) if(!(k in d.doc)) throw 'nodoc '+k; d.fig.draw(f);} if(d.id==='async') console.log(c0.fail, F[F.length-1].log.join(' | '));
 }catch(e){bad++;console.log('ERR',d.id,JSON.stringify(c0),e)} } }
console.log(D.length,'demos, bad',bad, D.map(d=>d.stage).join(','));
for(const d of D){ const L=[d.cfg]; for(const c0 of (variants[d.id]||[])) L.push(Object.assign({},d.cfg,c0)); for(const c of L){ for(const f of d.build(c)){ const svg=d.fig.draw(f); const m=svg.match(/(height|width)="-[\d.]+"/); if(m){console.log('NEG',d.id,JSON.stringify(c),m[0]);break;} } } }
