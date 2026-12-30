const test=require('node:test');
const assert=require('node:assert/strict');
const {buildQuadratics}=require('../src/quadratic.mjs');
for(const [size,quota] of [[10,[2,4,2,1,1]],[20,[3,8,4,3,2]],[30,[4,12,6,5,3]]]){
  test('quadratic quotas, choices and independent roots '+size,()=>{
    for(let j=0;j<50;j++){
      const qs=buildQuadratics(size);
      assert.equal(new Set(qs.map(q=>q.formulaHtml)).size,size);
      assert.deepEqual(quota.map((_,i)=>qs.filter(q=>q.category==='Quad'+i).length),quota);
      for(const q of qs){
        assert.equal(q.choices.filter(v=>v===q.answer).length,1);
        assert.ok(q.choices.length>=3);
        if(!['Quad1','Quad2','Quad3'].includes(q.category))continue;
        const [,aa,bb,cc]=q.formulaHtml.replaceAll(' ','').replaceAll('−','-').match(/^(\d*)x²([+-]\d+)x([+-]\d+)=0$/);
        const a=Number(aa||1),b=Number(bb),c=Number(cc),D=b*b-4*a*c;
        if(q.category==='Quad3'){
          assert.equal(q.answer,['無實根','一個實根（重根）','兩個相異實根'][1+Math.sign(D)]);
          continue;
        }
        if(D<0){assert.equal(q.answer,'無實根');continue}
        const m=q.answer.replace(/[() ]/g,'').match(/^(-?\d+)±(\d*)√(\d+)(?:\/(\d+))?$/);
        const roots=m?[-1,1].map(s=>(+m[1]+s*(m[2]||1)*Math.sqrt(m[3]))/(m[4]||1)):q.answer.split('、').map(Number);
        assert.equal(roots.length,D===0?1:2);
        for(const x of roots)assert.ok(Math.abs(a*x*x+b*x+c)<1e-8);
      }
    }
  });
}
test('mental arithmetic limits for both square bases and the ordinary formula',()=>{
  const familiar=n=>Math.abs(n)<=20 || [25,30].includes(Math.abs(n));
  for(let i=0;i<100;i++)for(const q of buildQuadratics(30)){
    // Classification only asks for the sign of D. No radical simplification there.
    if(q.category==='Quad2')assert.notEqual(q.formulaHtml,'4x² + 4x − 2 = 0');
    if(q.category==='Quad1')assert.notEqual(q.formulaHtml,'x² − 44x + 481 = 0');
    const values=q.steps.map(s=>s.value);
    if(['Quad1','Quad4'].includes(q.category))assert.ok(familiar(values[0]));
    if(q.category==='Quad1' && Number.isInteger(Math.sqrt(values[2])))assert.ok(familiar(Math.sqrt(values[2])));
    if(q.category==='Quad2'){
      const [n,d,k]=values;
      assert.equal(q.answer,'('+n+' ± √'+d+') / '+k);
      for(let f=2;f*f<=d;f++)assert.notEqual(d%(f*f),0);
    }
  }
});
