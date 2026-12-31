const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createApp}=require('./helpers/app.cjs');
const {buildGradeOne}=require('../src/grade-one.mjs');
const {buildQuadratics}=require('../src/quadratic.mjs');
function setup(seed){
  const app=createApp(seed);
  Object.assign(app.context.window,{buildGradeOne,buildQuadratics});
  return app;
}
for(const grade of [1,2])for(const n of [30,50]){
  test('balanced review grade '+grade+' length '+n,()=>{
    const app=setup(42);
    const levels=grade===1?[1,2,4,'factors','ratios','powers','line']:[3,'pythagorean','radicals','factorization','quadratic'];
    for(let i=0;i<12;i++){
      const qs=app.context.buildReview(grade,n);
      assert.equal(qs.length,n);
      assert.equal(new Set(qs.map(app.context.reviewKey)).size,n);
      for(const id of levels){
        const items=qs.filter(q=>q.reviewLevel===id);
        assert.ok(items.length>=Math.floor(n/levels.length)&&items.length<=Math.ceil(n/levels.length));
        if(id===4){
          assert.ok(items.some(q=>q.levelId==='estimate'));
          assert.ok(items.some(q=>!q.choices));
        }
      }
      for(let j=1;j<n;j++)assert.notEqual(qs[j].reviewLevel,qs[j-1].reviewLevel);
    }
  });
}
test('review invalid sizes, exit and restoration',()=>{
  const app=setup(41),ui=app.context;
  ui.loadQuestion=()=>{}; // This unit test checks session state. Browser tests exercise choice controls.
  assert.throws(()=>ui.buildReview(2,10));
  ui.selectGrade(1);
  ui.selectDifficulty(4);
  ui.pickSense(true);
  ui.startReview(20);
  assert.equal(app.state.isPlaying,false);
  ui.startReview(50);
  assert.equal(app.state.qCount,50);
  ui.confirmExit();
  assert.equal(app.state.qCount,10);
  assert.equal(app.state.reviewGrade,null);
  assert.equal(app.state.difficulty,4);
  ui.selectGrade(2);
  assert.equal(app.el('review-title').textContent,'國二總複習');
});
