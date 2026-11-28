// 线性代数演示逻辑检查：所有参数组合、行号范围、doc 完整性、SVG 负尺寸与 NaN
global.matchMedia=()=>({matches:true});
require('/home/claude/site/linalg-demos.js');
const D=globalThis.MCU_DEMOS; let bad=0, frames=0;
const R=(a,b,s)=>{const o=[];for(let x=a;x<=b+1e-9;x+=s)o.push(+x.toFixed(2));return o;};
const variants={
 combo:R(-2,2,0.5).flatMap(a=>R(-2,2,0.5).map(b=>({a,b}))),
 elim:['unique','none','many'].map(sys=>({sys})),
 matmul:['sq','sw','rect'].map(ex=>({ex})),
 trans:['shear','rot','scale','proj','refl'].flatMap(kind=>R(-90,90,15).map(k=>({kind,k}))),
 det:[-3,-1.5,0,0.5,3].flatMap(a=>[-3,0,2].flatMap(b=>[-2,0,1.5].flatMap(c=>[-3,0,3].map(d=>({a,b,c,d}))))),
 inv:['two','half','three','sing'].map(m=>({m})),
 rank:['ex','ind','dep'].map(set=>({set})),
 sol:R(-3,3,1).map(c=>({c})),
 coord:['std','lec','skew'].flatMap(b=>R(-4,4,1).flatMap(px=>R(-4,4,2).map(py=>({b,px,py})))),
 eig:['a','sym','shear','rot'].map(m=>({m})),
 lsq:['ex','noisy','out'].map(d=>({d})),
 quad:['pd','tilt','diag','ind'].map(m=>({m}))};
for(const d of D){ if(!variants[d.id]){console.log('NO VARIANTS',d.id);bad++;continue}
 for(const c0 of variants[d.id]){ const c=Object.assign({},d.cfg,c0);
  try{ const L=d.code(c), F=d.build(c); if(!F.length) throw 'no frames';
   for(const f of F){ frames++; if(!(f.line>=0&&f.line<L.length)) throw 'line '+f.line; if(!f.note) throw 'no note';
    const v=d.vars(f,c); for(const [k,val] of v){ if(!(k in d.doc)) throw 'nodoc '+k; if(/NaN|undefined|Infinity/.test(String(val))) throw 'bad var '+k+'='+val; }
    const svg=d.fig.draw(f,c,F,0); if(/NaN|undefined|Infinity/.test(svg)) throw 'svg NaN '+svg.match(/.{40}(NaN|undefined|Infinity).{20}/)?.[0];
    if(/(width|height)="-/.test(svg)) throw 'negative size'; if(/NaN|undefined/.test(f.note)) throw 'note NaN: '+f.note; }
  }catch(e){bad++;console.log('ERR',d.id,JSON.stringify(c0),e)} } }
console.log(D.length,'demos,',frames,'frames, bad',bad,'| stages',D.map(d=>d.stage).join(','));
const E=D.find(d=>d.id==='elim'); console.log(E.build({sys:'unique'}).slice(-1)[0].note);
const I=D.find(d=>d.id==='inv'); console.log(I.build({m:'three'}).slice(-1)[0].M.map(r=>r.slice(3).map(x=>x.d===1?x.n:x.n+'/'+x.d).join(' ')).join(' | '));
const G=D.find(d=>d.id==='eig'); console.log(G.build({m:'a'}).filter(f=>f.hit).map(f=>f.lam.toFixed(4)+'@'+f.t.toFixed(2)).join(', '));
const Q=D.find(d=>d.id==='lsq'); console.log(Q.build({d:'ex'}).slice(-1)[0].note);
