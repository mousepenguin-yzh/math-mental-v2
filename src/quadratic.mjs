const tags = ['策略判斷','配方法','公式解','實根判斷','逆向思考'];
const counts = ['無實根','一個實根（重根）','兩個相異實根'];
const sign = n => n<0 ? ' − '+Math.abs(n) : ' + '+n;
const eq = (a,b,c) => (a===1?'':a)+'x²'+sign(b)+'x'+sign(c)+' = 0';
const sq = h => '(x'+sign(h)+')²';
const step = (label,value,hint) => ({label,value,hint});
const pair = (m,r) => [m-r,m+r].join('、');
function shuffle(items) {
  for(let i=items.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
}
function make(type,formulaHtml,prompt,answer,wrong,steps,reason) {
  const choices = [...new Set([answer,...wrong].map(String))];
  return {levelId:'quadratic',category:'Quad'+type,tag:tags[type],formulaHtml,prompt,
    answer:String(answer),choices:shuffle(choices),steps,reason};
}
export function square(h,d) {
  const c=h*h-d, m=-h, r=Math.sqrt(d), form=sq(h)+' = '+d;
  let answer,wrong;
  if(d<0 || !d){
    answer=d<0?counts[0]:String(m);
    wrong=[d<0?String(m):counts[0],String(h),pair(m,1)];
  } else if(Number.isInteger(r)){
    answer=pair(m,r);
    wrong=[pair(h,r),String(m+r),pair(m,d)];
  } else {
    answer=m+' ± √'+d;
    wrong=[h+' ± √'+d,pair(m,d),counts[0]];
  }
  const steps=[
    step('一次項係數的一半是多少？',h,2*h+' ÷ 2 = '+h),
    step('等式兩邊各加多少才能配方？',h*h,'把剛才的數平方，('+h+')² = '+h*h),
    step(sq(h)+' = ？',d,'常數移到右邊，'+(-c)+' + '+h*h+' = '+d)
  ];
  return make(1,eq(1,2*h,c),'用配方法找出所有實數解',answer,wrong,steps,
    form+'。'+(d<0?'平方不會小於 0。':d===0?'括號內必須等於 0。':'開平方要取正、負兩種值，再移項。'));
}
function formula(a,b,c,substitution){
  const D=b*b-4*a*c, n=-b, den=2*a;
  const expr=(p,t,k)=>'('+p+' ± √'+t+') / '+k;
  const steps=[step('分子中的 −b 是多少？',n,'b = '+b+'，取相反數。'),
    step('判別式 b² − 4ac 是多少？',D,b*b+sign(-4*a*c)+' = '+D),
    step('分母 2a 是多少？',den,'2 × '+a+' = '+den)];
  return make(2,eq(a,b,c),substitution?'套用公式後，哪個式子正確？':'用公式解找出所有實數解',
    expr(n,D,den),
    [expr(b,D,den),expr(n,D,a),expr(n,b*b,den)],steps,
    'x = (−b ± √D) / (2a) = '+expr(n,D,den));
}
function classify(a,b,c){
  const D=b*b-4*a*c;
  return make(3,eq(a,b,c),'有幾個相異實數解？',counts[1+Math.sign(D)],counts,
    [step('判別式 b² − 4ac 是多少？',D,b*b+sign(-4*a*c)+' = '+D)],
    (c<0?'a、c 異號，D 一定為正。':'')+'D = '+D+'。正數有兩解，零為重根，負數無實根。');
}
function reverse(h,kind){
  const v=h*h, k=[v,v+1,v-9][kind];
  return make(4,'x²'+sign(2*h)+'x + k = 0',
    ['若有重根，k 是多少？','哪個 k 會使方程式無實根？','若解為 '+(-h)+' ± 3，k 是多少？'][kind],
    k,kind===1?[v,v-1,v-4]:kind===2?[v+9,v-3,v]:[v-1,v+1,2*v],
    [step('一次項係數的一半是多少？',h,2*h+' ÷ 2 = '+h),
     step('配方時，兩邊各加多少？',v,'將 '+h+' 平方。')],
    sq(h)+' = '+v+' − k，右邊必須'+['等於 0。','小於 0。','等於 3²。'][kind]);
}
function strategy(i,t){
  const methods=['因式分解','配方法','公式解','直接開平方'];
  const f=[eq(1,-(2*t+1),t*(t+1)),eq(1,2*t,t*t-3),eq(3,5,-t),sq(-t)+' = 49'];
  const ask=['要直接利用兩個整數的和與積拆成一次因式，選哪種方法？',
    '想把左邊整理成一個完全平方式，應用哪種方法？',
    '想保留原係數，直接利用判別式求出兩根，選哪種方法？',
    '不展開括號，要直接消去平方，下一步做什麼？'];
  const hint=['找相鄰兩個正整數，乘積是 '+t*(t+1),'一次項係數除以 2','先算 25 + 12 × '+t,'找出 49 的正平方根'];
  const label=['這兩個相鄰正整數中，較小的是多少？','一次項係數的一半是多少？','判別式是多少？','括號內的絕對值是多少？'];
  return make(0,f[i],ask[i],methods[i],methods,[step(label[i],[t,t,25+12*t,7][i],hint[i])],
    ['(x − '+t+')(x − '+(t+1)+') = 0',sq(t)+' = 3','x = (−5 ± √'+(25+12*t)+') / 6','x − '+t+' = ±7'][i]);
}
const familiar = [...Array.from({length:20},(_,i)=>i+1),25,30];
function simpleRadical(d){
  if(d<=1)return false;
  for(let i=2;i*i<=d;i++)if(d%(i*i)===0)return false;
  return true;
}
export function buildQuadratics(count){
  const [A,B,C,D,E]=({10:[2,4,2,1,1],20:[3,8,4,3,2],30:[4,12,6,5,3]})[count];
  const list=[],seen=new Set();
  function take(pool,n){
    for(const q of shuffle(pool)){
      if(seen.has(q.formulaHtml))continue;
      list.push(q);seen.add(q.formulaHtml);
      if(!--n)return;
    }
    throw Error('題庫不足');
  }
  const groups=[[],[],[],[],[]], formulas=[], disc=[[],[],[]];
  for(const h of familiar.flatMap(n=>[-n,n])){
    const m=Math.abs(h);

    for(const r of familiar){
      if(r===1)continue;
      const d=r*r,c=h*h-d;
      if(m<=5 && r>=10)groups[0].push(square(h,d));
      if(m>=10 && c<=-100)groups[1].push(square(h,d));
      if(m>=10 && c>=80 && r<=15)groups[2].push(square(h,d));
    }
    if(m>=10){
      for(const d of [2,3,5,7])groups[3].push(square(h,d));
      for(const d of [0,-3])groups[4].push(square(h,d));
    }
  }
  for(let a=2;a<=5;a++)for(let b=-8;b<=8;b++)for(let c=-6;c<=6;c++){
    if(Math.abs(b)<2 || !c)continue;
    const d=b*b-4*a*c;
    if(Math.abs(d)>100)continue;
    disc[1+Math.sign(d)].push(classify(a,b,c));
    if(simpleRadical(d))formulas.push([a,b,c]);
  }
  const indices=shuffle([0,1,2,3]);
  for(let j=0;j<A;j++)take(Array.from({length:9},(_,k)=>k+3).filter(t=>indices[j]!==2 || simpleRadical(25+12*t)).map(t=>strategy(indices[j],t)),1);
  for(let i=0;i<3;i++)take(groups[i],B/4);
  const extras=shuffle([3,4]);
  for(let i=0;i<B/4;i++)take(groups[extras[i%2]],1);
  for(let j=0;j<C;j++)take(shuffle(formulas).slice(0,30).map(args=>formula(...args,j%2===1)),1);
  const order=shuffle([0,1,2]);
  for(let j=0;j<D;j++)take(disc[order[j%3]],1);
  for(let j=0;j<E;j++)take(familiar.filter(n=>n>=10).map(n=>reverse(n,order[j])),1);
  return shuffle(list);
}
