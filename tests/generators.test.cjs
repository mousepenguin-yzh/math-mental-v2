const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('./helpers/app.cjs');

const text = (html) => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const close = (actual, expected) => assert.ok(Math.abs(Number(actual) - expected) < 1e-8, `${actual} != ${expected}`);
const signed = (op, value) => op === '+' ? Number(value) : -Number(value);
const fraction = (a, prefix) => Number(a[`${prefix}_num`]) / Number(a[`${prefix}_den`]);

// Read operands from the displayed problem, never from the generated answer.
function verify(q, coverage) {
  const f = text(q.formulaHtml), a = q.stage1Ans, s = q.stage2Ans;
  let m, expected;
  switch (q.category) {
    case 'Arithmetic_Sign':
      if (f.includes('×')) {
        m = /^(-?\d+) ([+-]) \(?(-?\d+)\)? × \(?(-?\d+)\)?$/.exec(f);
        assert.ok(m, f);
        const product = Number(m[3]) * Number(m[4]);
        close(s.step1, product);
        expected = Number(m[1]) + signed(m[2], product);
        coverage.add('multiply');
      } else {
        m = /^(-?\d+) ÷ \(?(-?\d+)\)? ([+-]) \(?(-?\d+)\)?$/.exec(f);
        assert.ok(m, f);
        close(s.step1, Number(m[1]) / Number(m[2]));
        expected = Number(m[1]) / Number(m[2]) + signed(m[3], m[4]);
        coverage.add('divide');
      }
      break;
    case 'Arithmetic_Fraction': {
      m = /^(\d+)\/(\d+) ([+-]) (\d+)\/(\d+)$/.exec(f);
      assert.ok(m, f);
      const left = Number(m[1]) / Number(m[2]), right = Number(m[4]) / Number(m[5]);
      expected = left + signed(m[3], right);
      close(fraction(a, 'ans'), expected);
      close(fraction(s, 's1'), left);
      close(fraction(s, 's2'), right);
      close(fraction(s, 'ans2'), expected);
      assert.equal(s.s1_den, s.s2_den);
      const den = Number(s.s1_den);
      assert.equal(den % Number(m[2]), 0);
      assert.equal(den % Number(m[5]), 0);
      assert.ok(!Array.from({ length: den - 1 }, (_, i) => i + 1)
        .some((d) => d % Number(m[2]) === 0 && d % Number(m[5]) === 0), 'least common denominator');
      return;
    }
    case 'Exponent_Trap': {
      m = /^(\()?-([2-5])\)?([²³]) ([+-]) (\d+)$/.exec(f);
      assert.ok(m, f);
      const exp = m[3] === '²' ? 2 : 3;
      const term = m[1] ? (-Number(m[2])) ** exp : -(Number(m[2]) ** exp);
      close(s.exp_step, term);
      expected = term + signed(m[4], m[5]);
      coverage.add(`exponent:${Boolean(m[1])}:${exp}`);
      break;
    }
    case 'Equation_Bracket':
      m = /^(\d+)\(x ([+-]) (\d+)\) = (-?\d+)$/.exec(f);
      assert.ok(m, f);
      expected = Number(m[4]) / Number(m[1]) - signed(m[2], m[3]);
      close(s.step1, Number(m[1]) * Number(m[3]));
      close(s.step2, Number(m[4]) - Number(m[1]) * signed(m[2], m[3]));
      break;
    case 'Equation_Transpose':
      m = /^\(x ([+-]) (\d+)\) \/ (\d+) = (-?\d+)$/.exec(f);
      assert.ok(m, f);
      expected = Number(m[4]) * Number(m[3]) - signed(m[1], m[2]);
      close(s.step1, Number(m[4]) * Number(m[3]));
      break;
    case 'Equation_Ratio': {
      const terms = f.split(/ : | = /);
      assert.equal(terms.length, 4);
      const pos = terms.findIndex((t) => t.includes('x'));
      const expr = terms[pos];
      const offset = expr === 'x' ? 0 : expr.includes('+') ? 1 : -1;
      const n = terms.map(Number);
      const opposite = [3, 2, 1, 0][pos];
      const others = [0, 1, 2, 3].filter((i) => i !== pos && i !== opposite);
      const product = n[others[0]] * n[others[1]];
      const unknown = product / n[opposite];
      expected = unknown - offset;
      n[pos] = Number(a.ans) + offset;
      close(n[0] * n[3], n[1] * n[2]);
      close(s.step1, product);
      close(s.step2, unknown);
      const guided = text(q.stage2Markup);
      assert.ok(guided.includes(`${terms[0]} × ${terms[3]} = ${terms[1]} × ${terms[2]}`));
      assert.ok(guided.includes(`${product} ÷ ${n[opposite]}`));
      coverage.add(`ratio:${pos}:${offset}`);
      break;
    }
    case 'Formula_Identity':
      if ((m = /^(\d+(?:\.\d+)?)²$/.exec(f))) {
        expected = Number(m[1]) ** 2;
        const whole = Math.floor(Number(m[1]));
        close(s.step1, 2 * whole * (Number(m[1]) - whole));
      } else if ((m = /^(\d+) × (\d+)$/.exec(f))) {
        expected = Number(m[1]) * Number(m[2]);
        close(s.step1, ((Number(m[2]) - Number(m[1])) / 2) ** 2);
      } else {
        m = /^(\d+)² ([+-]) 2 × (\d+) × (\d+) \+ (\d+)²$/.exec(f);
        assert.ok(m, f);
        assert.equal(m[1], m[3]); assert.equal(m[4], m[5]);
        expected = Number(m[1]) ** 2 + signed(m[2], 2 * Number(m[3]) * Number(m[4])) + Number(m[5]) ** 2;
        if (m[2] === '+') {
          close(s.step1, Number(m[1])); close(s.step2, Number(m[4]));
          close(s.step3, Number(m[1]) + Number(m[4]));
        } else {
          close(s.step1, Number(m[4])); close(s.step2, Number(m[1]) - Number(m[4]));
        }
      }
      break;
    case 'Common_Sense_Square':
      if ((m = /^(\d+)²$/.exec(f))) {
        expected = Number(m[1]) ** 2;
        if(q.a){
          close(q.a+q.b,Number(m[1]));
          close(s.step1,q.a*q.b); close(s.step2,q.a*q.b);
        } else close(s.step1,expected-Number(m[1]));
      } else {
        m = /^x² = (\d+)，求正數 x$/.exec(f);
        assert.ok(m,f);
        expected=Math.sqrt(Number(m[1]));
        if(expected===30){close(s.step1,3);break;}
        close(s.step1,Number(m[1])%10);
        const [lo,hi]=Array.from(q.stage2Markup.matchAll(/(\d+)² = (\d+)/g), v=>{
          close(Number(v[1])**2,Number(v[2])); return Number(v[1]);
        });
        assert.ok(lo<expected && expected<hi);
      }
      break;
    case 'Common_Sense_Log':
      m = /^(\d+)x = (\d+)，求 x = ？$/.exec(f);
      assert.ok(m, f);
      expected = Math.round(Math.log(Number(m[2])) / Math.log(Number(m[1])));
      close(Number(m[1]) ** expected, Number(m[2])); close(s.step1, Number(m[2]));
      break;
    case 'Common_Sense_Trick': {
      const [k,n]=f.split(' × ').map(Number);
      expected=k*n;
      close(s.step1,k===99?n*100:n/({25:4,125:8,5:2,15:2}[k]));
      break;
    }
    case 'Common_Sense_Factor':
      m = /^(\d+) = (\d+) × x，求 x = ？$/.exec(f);
      assert.ok(m, f);
      expected=Number(m[1])/Number(m[2]);
      close(s.step1,Number(m[1])/Number(/÷ (\d+) =/.exec(q.stage2Markup)[1]));
      break;
    case 'Common_Sense_Fraction': {
      const [source,target]=f.split(' 化為');
      const [n,d]=source.replace('%','').split('/').map(Number);
      const value=n/(d || (source.includes('%')?100:1));
      close(s.step1,d?1/d:target==='分數'?(source.includes('%')?value:value*10**source.split('.')[1].length):
        source.includes('%')?n/10:n*10);
      if(target==='分數'){
        close(fraction(a,'ans'),value);close(fraction(s,'ans2'),value);
        return;
      }
      expected=target==='百分率'?100*value:value;
      break;
    }
    default: assert.fail(`Unverified category: ${q.category}`);
  }
  close(a.ans, expected); close(s.ans2, expected);
}

function fields(markup) {
  return [...markup.matchAll(/\[(input|fraction):([^\]]+)\]/g)]
    .flatMap((m) => m[1] === 'fraction' ? m[2].split(':') : [m[2].split(':')[0]]).sort();
}

test('all four challenges produce exactly 10, 20 and 30 valid questions', () => {
  const app = createApp();
  for (const diff of [1, 2, 3, 4]) for (const count of [10, 20, 30]) {
    assert.equal(app.context.buildQuestions(diff, count).length, count);
  }
});

test('fixed seeds reproduce questions', () => {
  const generate = (seed) => JSON.stringify(createApp(seed).context.buildQuestions(4, 30));
  assert.equal(generate(42), generate(42));
  assert.notEqual(generate(42), generate(43));
});

test('seed 0x5eed: independent mathematics, answer fields and representative branches', () => {
  const app = createApp(0x5eed), coverage = new Set(), tags = new Set();
  for (const diff of [1, 2, 3, 4]) {
    app.context.buildQuestions(diff, 1200).forEach((q, index) => {
      try {
        tags.add(q.tag);
        for (const key of ['category', 'tag', 'formulaHtml', 'stage2Hint']) assert.ok(q[key]);
        for (const stage of [1, 2]) {
          assert.deepEqual(fields(q[`stage${stage}Markup`]), Object.keys(q[`stage${stage}Ans`]).sort());
          for (const value of Object.values(q[`stage${stage}Ans`])) {
            assert.equal(typeof value, 'string'); assert.ok(value.trim()); assert.ok(Number.isFinite(Number(value)));
          }
          for (const key of Object.keys(q[`stage${stage}Ans`]).filter((k) => k.endsWith('_den'))) {
            assert.notEqual(Number(q[`stage${stage}Ans`][key]), 0);
          }
        }
        for (const group of q.interchangeableGroups || []) {
          assert.equal(new Set(group).size, group.length);
          for (const key of group) assert.ok(Object.hasOwn(q.stage2Ans, key));
        }
        verify(q, coverage);
      } catch (error) {
        error.message = `seed=0x5eed difficulty=${diff} index=${index} ${q.tag}: ${error.message}`;
        throw error;
      }
    });
  }
  assert.deepEqual([...tags].sort(), ['正負整數混合', '分數運算通分', '指數運算陷阱', '去括號與移項', '分數方程式', '比與比例式', '和的平方巧算', '平方差公式', '逆向和平方', '逆向差平方', '平方數與面積模型', '逆向根特徵反查', '高頻指數反查', '常用平方', '湊整與巧算', '因數與倍數', '分數轉換百分率', '百分率轉換分數', '小數轉換百分率', '百分率轉換小數', '小數轉換分數', '分數轉換小數'].sort());
  for (let pos = 0; pos < 4; pos++) for (const offset of [0, 1, -1]) assert.ok(coverage.has(`ratio:${pos}:${offset}`));
  for (const paren of [true, false]) for (const exp of [2, 3]) assert.ok(coverage.has(`exponent:${paren}:${exp}`));
  assert.ok(coverage.has('multiply')); assert.ok(coverage.has('divide'));
});

test('number sense quotas, no repeated prompt or geometry, familiar squares only',()=>{
  const app=createApp();
  for(const [count,quota] of [[10,[2,2,1,1,2,2]],[20,[4,3,3,3,4,3]],[30,[6,4,5,5,6,4]]]){
    for(let i=0;i<100;i++){
      const qs=app.context.buildQuestions(4,count);
      const actual=[0,0,0,0,0,0];
      assert.equal(new Set(qs.map(q=>q.formulaHtml)).size,count);
      for(const q of qs){
        const type=q.category.split('_').pop();
        const idx=type==='Square' && q.formulaHtml.startsWith('x')?1:['Square','Reverse','Log','Factor','Fraction','Trick'].indexOf(type);
        assert.ok(idx>=0);
        actual[idx]++;
        if(idx<2){
          const n=idx===1?Number(q.stage1Ans.ans):Math.sqrt(Number(q.stage1Ans.ans));
          assert.ok((n>=1 && n<=20)||n===25||n===30);
        }
      }
      assert.deepEqual(actual,quota);
    }
  }
});

test('grade switching never selects a hidden exercise and preserves count',()=>{
  const app=createApp();
  app.context.selectCount(20);
  for(const grade of [2,1,2]){
    app.context.selectGrade(grade);
    assert.equal(app.state.difficulty,grade===1?1:3);
    assert.equal(app.state.qCount,20);
    for(const id of [1,2,4,'factors','ratios','powers','line',3,'pythagorean','radicals','factorization','quadratic']){
      assert.equal(app.el('btn-diff-'+id).hidden,[1,2,4,'factors','ratios','powers','line'].includes(id)!==(grade===1));
    }
  }
});
