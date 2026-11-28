// PCB 演示逻辑检查：所有参数组合、行号范围、doc 完整性、SVG 负尺寸与 NaN、公式能否被 KaTeX 渲染
global.matchMedia=()=>({matches:true});
const katex=require('/home/claude/site/vendor/katex/katex.min.js');
require('/home/claude/site/pcb-demos.js');
const D=globalThis.MCU_DEMOS; let bad=0, frames=0, tex=0;
const R=(a,b,s)=>{const o=[];for(let x=a;x<=b+1e-9;x+=s)o.push(+x.toFixed(2));return o;};
const opts=(d,k)=>{const x=d.ctl.find(c=>c.k===k); if(x.type==='select') return x.opts.map(o=>o[0]); if(x.type==='toggle') return [false,true]; return R(x.min,x.max,x.step||1);};
function combos(d){ let out=[{}]; for(const c of d.ctl){ const vs=opts(d,c.k); const n=[]; for(const o of out) for(const v of vs) n.push(Object.assign({},o,{[c.k]:v})); out=n; } return out; }
const chk=s=>{ for(const m of String(s).matchAll(/\$([^$\n]+)\$/g)){ tex++; try{katex.renderToString(m[1],{throwOnError:true,strict:'ignore'})}catch(e){throw 'tex '+m[1]+' :: '+e.message.slice(0,80)} } };
for(const d of D){
 const all=combos(d); chk(d.prob.d); chk(d.prob.look);
 for(const c0 of all){ const c=Object.assign({},d.cfg,c0);
  try{ const L=d.code(c), F=d.build(c); if(!F.length) throw 'no frames'; L.forEach(chk);
   for(const f of F){ frames++; if(!(f.line>=0&&f.line<L.length)) throw 'line '+f.line; if(!f.note) throw 'no note'; chk(f.note);
    const v=d.vars(f,c); for(const [k,val] of v){ if(!(k in d.doc)) throw 'nodoc '+k; if(/NaN|undefined|Infinity/.test(String(val))) throw 'bad var '+k+'='+val; chk(k); chk(val); }
    const svg=d.fig.draw(f,c,F,0); if(/NaN|undefined|Infinity/.test(svg)) throw 'svg NaN '+svg.match(/.{40}(NaN|undefined|Infinity).{20}/)?.[0];
    if(/(width|height)="-/.test(svg)) throw 'negative size'; if(/NaN|undefined/.test(f.note)) throw 'note NaN: '+f.note; }
   Object.values(d.doc).forEach(chk);
  }catch(e){bad++; if(bad<15) console.log('ERR',d.id,JSON.stringify(c0),e)} }
 console.log(d.id.padEnd(6), all.length,'组参数');
}
console.log(D.length,'demos,',frames,'frames,',tex,'formulas, bad',bad,'| stages',D.map(d=>d.stage).join(','));
