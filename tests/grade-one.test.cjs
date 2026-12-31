const test=require('node:test');
const assert=require('node:assert/strict');
const {buildGradeOne}=require('../src/grade-one.mjs');
const levels=['estimate','factors','ratios','powers','line'];
function seeded(n){return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/2**32)}
function read(s){return Number(String(s).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g,x=>x==='⁻'?'-':'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(x)))}
const fraction=s=>s.split('/').map(Number).reduce((a,b)=>Number(a)/Number(b));
for(const id of levels)test('Grade 7 '+id+' sessions and answers',()=>{
 for(const count of [10,20,30])for(let seed=1;seed<=50;seed++){
  const qs=buildGradeOne(id,count,seeded(seed));
  assert.equal(qs.length,count);
  const keys=new Set();
  for(const q of qs){
    const {formulaHtml:f,tag,answer,choices,steps}=q;
    assert.equal(q.levelId,id);
    const key=[f,q.prompt,...choices.slice().sort()].join('|');
    assert.ok(!keys.has(key));keys.add(key);
    assert.ok(choices.length>=3 && choices.length<=4);
    assert.equal(new Set(choices).size,choices.length);
    assert.equal(choices.filter(x=>x===answer).length,1);
    assert.ok(q.reason && steps.length);
    for(const step of steps)assert.ok(step.hint && step.label && Number.isInteger(step.value) && String(step.value).length<=6);
    const nums=f.match(/-?\d+(?:\.\d+)?/g)?.map(Number)||[];
    const [a,b,c]=nums;
    let expected;
    if(tag==='整除判斷')assert.deepEqual(choices.filter(x=>+x%a===0),[answer]);
    if(tag==='質因數分解'){
      const [x,y]=answer.split('、').map(Number);
      assert.equal(2**x*3**y*(f.endsWith('× 5')?5:1),a);
    }
    if(tag==='正因數個數'){
      const n=f.split(' × ').map(v=>Number(v[0])**(read(v.slice(1))||1)).reduce((x,y)=>x*y);
      expected=Array.from({length:n},(_,i)=>i+1).filter(x=>n%x===0).length;
    }
    if(tag==='最大公因數'||tag==='最小公倍數'){
      const common=tag==='最大公因數';
      let i=common?Math.min(a,b):Math.max(a,b);
      while(common?(a%i||b%i):(i%a||i%b))i+=common?-1:1;
      expected=i;
    }
    if(tag==='補成平方數'){expected=1;while(!Number.isInteger(Math.sqrt(a*expected)))expected++}
    if(tag==='正比'||tag==='反比'){
      assert.ok(!f.includes('：'));
      const [x,y,x2]=q.prompt.match(/\d+/g).map(Number);
      expected=y*(tag==='正比'?x2/x:x/x2);
    }
    if(tag.startsWith('按'))expected=Number(q.prompt.match(/\d+/)[0])*a/(tag==='按總和分配'?a+b:b-a);
    if(tag==='百分率變化'){
      const p=Number(q.prompt.match(/\d+/)[0])/100;
      expected=f.includes('特價')?a/(1-p):a*(q.prompt.startsWith('漲')?1+p:1-p);
    }
    if(tag==='連續百分率')assert.equal(answer,(100-a*a/100)+'%');
    if(q.science && id==='ratios'){
      const [x,y]=[...q.prompt.matchAll(/不變|變成 (\d+) 倍/g)].slice(-2).map(m=>Number(m[1]||1));
      const product=['比熱與吸熱量','電功率的變化'].includes(tag);
      assert.equal(fraction(answer),product?x*y:x/y);
    }else if(['時間的變化','平均單價的變化','密度的變化','乘積的變化','倍數推理'].includes(tag)){
      const [x,y]=q.prompt.split(/[，。]/).map(v=>Number(v.match(/\d+/)?.[0]||1));
      assert.equal(fraction(answer),f.includes('×')?x*y:x/y);
    }
    if(tag.startsWith('同底數')||tag==='換底與乘方'){
      const [u,v]=f.split(' = ')[0].split(/ [×÷] /).map(term=>{
        const [,base,e]=term.match(/^(\d+)(.+)$/);return (+base)**read(e);
      });
      assert.equal(f.includes('÷')?u/v:u*v,c**Number(answer));
    }
    if(tag==='科學記號')assert.ok(Math.abs(b*10**Number(answer)/a-1)<1e-9);
    if(tag==='數量級比較'){
      const val=x=>Number(x.split(' ')[0])*10**read(x.split('10')[1]);
      expected=choices.slice().sort((x,y)=>val(y)-val(x))[0];
    }
    if(q.science && id==='powers' && !f.endsWith('？ m')){
      const units={'m³':1e6,L:1000,mL:1,'cm³':1,cc:1,'μm':1000,nm:1,g:1000,mg:1,'g/cm³':1000,'kg/m³':1};
      const t=f.split(' ');expected=a*units[t[1]]/units[t.at(-1)];
    }
    if(q.science && id==='powers' && f.endsWith('？ m')){
      const [coef,p]=answer.split(' × 10');
      assert.ok(Math.abs(Number(coef)*10**read(p.split(' ')[0])/(a*(f.includes('nm')?1e-9:1e-6))-1)<1e-9);
    }
    if(tag.endsWith('換算')){
      const scale={kg:1000,g:1,L:1000,mL:1,km:1000000,m:1000,cm:10,mm:1,'km²':1e12,'m²':1e6,'cm²':100};
      const t=f.split(' ');expected=a*scale[t[1]]/scale[t.at(-1)];
    }
    if(tag==='數線距離')expected=b-a;
    if(tag==='中點')expected=(a+b)/2;
    if(tag==='絕對值與距離'){
      const center=f.includes('+')?-a:a;
      expected=[center-b,center+b].join('、');
    }
    if(tag==='一元一次不等式'){
      const op=f.match(/[<>≤≥]/)[0], apply=(x,o,y)=>({'>':x>y,'<':x<y,'≤':x<=y,'≥':x>=y})[o];
      const valid=choices.filter(v=>{const [,sym,k]=v.split(' ');return Array.from({length:61},(_,i)=>i-30).every(x=>apply(x,sym,+k)===apply(a*x+b,op,c))});
      assert.deepEqual(valid,[answer]);
    }
    if(tag==='負數比較'){
      const values={'|a|':Math.abs(a),'|b|':Math.abs(b),'a²':a*a,'b²':b*b,'−a':-a,'−b':-b,ab:a*b,0:0};
      assert.deepEqual(choices.filter(v=>{const [x,op,y]=v.split(' ');return op==='>'?values[x]>values[y]:values[x]<values[y]}),[answer]);
    }
    if(tag==='距離 1'||tag==='同分子比較'){
      const [x,y]=f.split(' 和 ');
      expected=(fraction(x)>fraction(y))===(tag==='距離 1')?x:y;
    }
    if(tag==='比較二分之一')expected=['較小','相等','較大'][1+Math.sign(a/b-0.5)];
    if(tag==='乘積估算')expected=choices.slice().sort((x,y)=>Math.abs(x-a*b)-Math.abs(y-a*b))[0];
    if(tag==='小數量級')expected=Math.round(a/b);
    if(expected!==undefined)assert.ok(answer===String(expected)||Math.abs(+answer-expected)<1e-8,tag+' '+f+' '+answer+' vs '+expected);
  }
 }
});

test('v2 paired fraction order, ellided exponents, 11 rule and science quotas',()=>{
  const seen=new Set(),counts={3:0,9:0,11:0};
  for(const count of [10,20,30])for(let seed=1;seed<=100;seed++){
    const run=id=>buildGradeOne(id,count,seeded(seed*173));
    const frac=run('estimate').filter(q=>q.tag==='距離 1');
    for(const side of [-1,1])assert.equal(frac.filter(q=>q.direction===side).length,count/10);
    for(const q of frac){
      const [x,y]=q.formulaHtml.split(' 和 ');
      assert.equal(Math.sign(fraction(x)-1),q.direction);
      assert.equal(Math.sign(fraction(y)-1),q.direction);
      const delta=s=>q.direction>0?s+' − 1':'1 − '+s;
      assert.ok(q.reason.startsWith(delta(x)+' = 1/'+x.split('/')[1]+'\n'+delta(y)+' = 1/'+y.split('/')[1]));
    }
    for(const q of run('factors')){
      if(q.divisor){
        counts[q.divisor]++;
        if(q.divisor===11){
          const [a,b]=q.steps.map(s=>s.value);
          assert.equal(Math.abs(a-b)%11,0);
          seen.add('delta'+Math.abs(a-b));
          seen.add('digits'+q.answer.length);
        }
      }
      if(q.tag==='正因數個數'){
        assert.ok(!q.formulaHtml.includes('¹'));
        for(const part of q.formulaHtml.split(' × ')){
          const e=read(part.slice(1))||1;
          assert.ok(q.reason.includes('('+e+' + 1)'));
        }
      }
    }
    for(const id of ['ratios','powers']){
      const special=run(id).filter(q=>q.science);
      assert.equal(special.length,Math.floor(count*.15));
      for(const q of special)seen.add(q.tag);
    }
  }
  for(const key of ['delta0','delta11','digits3','digits4','digits5','壓力的變化','比熱與吸熱量','比熱與溫度變化','微小長度','體積與容量','密度單位'])assert.ok(seen.has(key),key);
  for(const k of [3,9,11])assert.ok(counts[k]>0);
});
