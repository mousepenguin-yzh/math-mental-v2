// Each generator returns five equally weighted pools. All correction fields are integers.
const range=n=>Array.from({length:n},(_,i)=>i);
const sup=n=>String(n).split('').map(c=>c==='-'?'⁻':'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('');
const pow=(b,e)=>b+sup(e);
const step=(label,value,hint)=>({label,value,hint});
function shuffle(xs,random){
  const a=xs.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function item(tag,formulaHtml,prompt,answer,wrong,steps,reason){
  const choices=[...new Set([answer,...wrong].map(String))].slice(0,4);
  if(choices.length<3)throw Error(tag+' 選項不足');
  return {tag,formulaHtml,prompt,answer:String(answer),choices,steps,reason};
}

const gcd=(a,b)=>b?gcd(b,a%b):a;
function factors(){
  const pools=[[],[],[],[],[]];
  for(const i of range(16)){
    for(const divisor of [3,9,11]){
      const n=divisor===11?[132,352,594,858,1001,9185,2728,8910,4620,8096,12100,54351,23452,98769,73139,45287][i]:divisor*(35+i*2);
      const digits=String(n).split('').map(Number);
      const total=digits.reduce((s,d)=>s+d,0);
      const odd=digits.reduce((s,d,j)=>s+(j%2?0:d),0);
      const even=total-odd,delta=Math.abs(odd-even);
      const alternate=divisor===11;
      const steps=alternate?[
        step('從左往右，第 1、3、5 位的數字和是多少？',odd,digits.filter((_,j)=>j%2===0).join(' + ')+' = '+odd),
        step('第 2、4 位的數字和是多少？',even,digits.filter((_,j)=>j%2===1).join(' + ')+' = '+even)
      ]:[step(n+' 的各位數字和是多少？',total,'把 '+digits.join(' + ')+' 算出來。')];
      if(alternate)steps[0].label='先看 '+n+'。'+steps[0].label;
      const reason=alternate?n+' 的奇、偶位數字和相差\n|'+odd+' − '+even+'| = '+delta+'。\n'+(delta===0?'兩者相等':delta+' 是 11 的倍數')+'，所以 '+n+' 可被 11 整除。':
        n+' 的各位數字和是 '+total+'，可以被 '+divisor+' 整除。';
      const offsets=[[1,5,7],[-4,2,7],[-7,-2,5],[-8,-4,-1]][i%4];
      pools[0].push({...item('整除判斷','判斷 '+divisor+' 的倍數','哪個數可以被 '+divisor+' 整除？',n,offsets.map(x=>x+n),steps,reason),divisor});
    }
    const a=1+i%4,b=1+Math.floor(i/4)%2,c=Math.floor(i/8),v=2**a*3**b*5**c;
    const exponents=c?[a,b,c]:[a,b];
    const factors=[2,3,5];
    const form=exponents.map((e,j)=>e===1?factors[j]:pow(factors[j],e)).join(' × ');
    const full=exponents.map((e,j)=>pow(factors[j],e)).join(' × ');
    const explain=(form===full?'':'省略的指數是 1。\n')+full;
    pools[1].push(item('質因數分解',v+' = 2ᵃ × 3ᵇ'+(c?' × 5':''),'a、b 分別是多少？',a+'、'+b,
      [(a+1)+'、'+b,a+'、'+(b+1),(a-1)+'、'+b],
      [step('連續除以 2，最多能整除幾次？',a,'遇到奇數就停。'+v+' ÷ '+pow(2,a)+' = '+v/(2**a)),
       step('再除去因數 5（若有），剩下幾個 3 相乘？',b,'3¹ = 3，3² = 9。')],v+' = '+full));
    const total=(a+1)*(b+1)*(c+1);
    pools[4].push(item('正因數個數',form,'共有幾個正因數？',total,[a*b*(c||1),total-1,total+1,total+2],
      exponents.map((e,j)=>step(factors[j]+' 的指數從 0 到 '+e+'，有幾種選擇？',e+1,'指數 0 也算一種，所以有 '+e+' + 1 種。')),
      explain+'\n每個指數都能從 0 開始選。\n'+exponents.map(e=>'('+e+' + 1)').join(' × ')+'\n= '+exponents.map(e=>e+1).join(' × ')+' = '+total+'。'));
  }
  for(const [a,b] of [[12,18],[24,36],[18,30],[36,48],[42,56],[15,25],[16,24],[48,72],[14,21],[20,30],[28,42],[12,16],[24,40],[9,15]]){
    const g=gcd(a,b),l=a*b/g;
    for(const common of [true,false]){
      const name=common?'最大公因數':'最小公倍數';
      pools[2].push(item(name,a+' 和 '+b,'求'+name,common?g:l,[common?l:g,common?g-1:a*b,common?g*2:b,a,1],
        [step('兩數同除以最大公因數後，最簡比為 '+a/g+'：？',b/g,'試著約成 '+a/g+'：'+b/g+'。')],
        '兩數是 '+g+' × '+a/g+' 和 '+g+' × '+b/g+'。'+(common?'最大公因數為 '+g:'最小公倍數為 '+g+' × '+a/g+' × '+b/g+' = '+l)+'。'));
    }
  }
  for(const [r,k] of [[6,2],[4,3],[5,3],[6,5],[6,3],[3,2],[4,5],[5,2],[3,6],[2,7],[4,6],[7,2]]){
    const n=r*r*k;
    pools[3].push(item('補成平方數',n+' × ？','至少乘哪個正整數，才能成為完全平方數？',k,[r,k*k,1,k+1,k+2],
      [step(n+' ÷ '+r+'² = ？',k,r+'² = '+r*r+'，先提出這個平方因數。')],
      n+' = '+r+'² × '+k+'。再乘 '+k+'，就得到 '+(r*k)+'²。'));
  }
  return pools;
}

function ratios(){
  const pools=[[],[],[],[],[]];
  for(const i of range(16)){
    const k=2+i%3,x=3+i,y=k*(3+i%5);
    for(const direct of [true,false]){
      const ans=direct?y*k:y/k;
      pools[0].push(item(direct?'正比':'反比','已知 y 與 x 成'+(direct?'正':'反')+'比。','當 x = '+x+' 時，y = '+y+'。\n當 x = '+x*k+' 時，y 是多少？',ans,[direct?y/k:y*k,y,y+k,y-k],
        [step('x 變成原來的幾倍？',k,x*k+' ÷ '+x+' = '+k)],
        direct?'比值不變，y 也乘 '+k+'。':'乘積不變，y 要除以 '+k+'。'));
    }
    const [a,b]=[[2,5],[3,5],[3,7],[4,7]][i%4],unit=4+i,bySum=i%3!==0,parts=bySum?a+b:b-a;
    pools[1].push(item(bySum?'按總和分配':'按差額分配','甲：乙 = '+a+'：'+b,'兩數的'+(bySum?'和':'差')+'為 '+parts*unit+'，甲是多少？',a*unit,[b*unit,unit,parts*unit,(a+1)*unit],
      [step((bySum?'合計':'相差')+'幾份？',parts,bySum?a+' + '+b:b+' − '+a),
       step('每份是多少？',unit,parts*unit+' ÷ '+parts+' = '+unit)],
      '甲有 '+a+' 份，所以是 '+unit+' × '+a+' = '+unit*a+'。'));
    const p=[10,20,25,50][i%4],base=40*(1+i%6),delta=base*p/100,up=i%3===0,reverse=i%3===1;
    const result=base+(up?delta:-delta);
    pools[2].push(item('百分率變化',reverse?'特價 '+result+' 元':'原價 '+base+' 元',
      (up?'漲價':'降價')+p+'%'+(reverse?' 後為上方價格，原價是多少元？':' 後是多少元？'),reverse?base:result,
      [delta,base+delta,base-delta,base,result+delta*2,base*2],
      [step('新價是原價的百分之幾？',100+(up?p:-p),'從 100% '+(up?'加上':'減去')+p+'%。')],
      reverse?result+' ÷ '+(100-p)+' × 100 = '+base+'。':base+(up?' + ':' − ')+delta+' = '+result+'。'));
  }
  for(const p of [10,20,30,40,50]){
    const after=(100+p)*(100-p)/100;
    pools[2].push(item('連續百分率','先漲 '+p+'%，再降 '+p+'%','最後是原價的百分之幾？',after+'%',['100%',(100-p)+'%',(200-after)+'%'],
      [step('如果原價 100 元，第一次漲價後是多少元？',100+p,'100 元的 '+p+'% 是 '+p+' 元。'),
       step('第二次是從新價格減多少元？',(100+p)*p/100,'用新價乘 '+p+' 再除以 100。')],
       '兩次的基準不同。以 100 元起算，最後為 '+after+' 元。'));
  }
  for(const [m,n] of [[2,1],[1,2],[3,2],[2,3],[4,2],[3,1],[1,4],[6,2],[4,3],[2,4]]){
    const g=gcd(m,n),ans=n/g===1?String(m/g):m/g+'/'+n/g;
    const times=t=>t===1?'不變':'變成 '+t+' 倍';
    const inverse=m/g===1?String(n/g):n/g+'/'+m/g;
    const wrong=[inverse,String(m*n),String(m+n),'1','2','1/2','3','1/3'].filter(x=>x!==ans);
    const steps=[step('分子變成幾倍？',m,'先看分子，沒有改變就填 1。'),step('分母變成幾倍？',n,'分母不變就填 1。')];
    const reason='分子的倍數除以分母的倍數，'+m+' ÷ '+n+' = '+ans+'。';
    pools[3].push(item('倍數推理','A = B ÷ C','B '+times(m)+'，C '+times(n)+'。A 變成原來幾倍？',ans,wrong,steps,reason));
    if(m>1 && n>1) pools[3].push(item('乘積的變化','A = B × C','B '+times(m)+'，C '+times(n)+'。A 變成原來幾倍？',m*n,
      [m+n,ans,inverse,'1','2','3'],steps.map((s,i)=>({...s,label:(i?'C':'B')+' 變成幾倍？',hint:'從原題讀出倍數。'})),
      '兩個因數的倍數相乘，'+m+' × '+n+' = '+m*n+'。'));
    for(const [target,num,den,science] of [
      ['時間','路程','速率',false],['平均單價','總價','件數',false],
      ['密度','質量','體積',true],['壓力','垂直作用力','受力面積',true],
      ['速率','路程','時間',true],['電流','電壓','電阻',true],
      ['質量百分濃度','溶質質量','溶液質量',true],['溫度變化量','吸收熱量','質量',true]
    ]){
      const heat=target==='溫度變化量', concentration=target==='質量百分濃度';
      const title=heat?'吸收熱量 = 質量 × 比熱 × 溫度變化量':target+' = '+num+' ÷ '+den+(concentration?' × 100%':'');
      const prompt=(heat?'比熱不變，':'')+num+times(m)+'，'+den+times(n)+'。\n'+target+'變成原來幾倍？';
      const lead=heat?'溫度變化量 = 吸收熱量 ÷（質量 × 比熱）。':concentration?'兩次都有 × 100%，不影響倍數。':'';
      pools[4].push({...item(heat?'比熱與溫度變化':target+'的變化',title,prompt,ans,wrong,
        [step(num+'變成幾倍？',m,'不變就是 1 倍。'),step(den+'變成幾倍？',n,'不變就是 1 倍。')],lead+reason),science});
    }
    for(const [target,title,x,y,condition] of [['吸收熱量','吸收熱量 = 質量 × 比熱 × 溫度變化量','質量','溫度變化量','比熱不變，'],['電功率','電功率 = 電壓 × 電流','電壓','電流','']]){
      pools[4].push({...item(target==='吸收熱量'?'比熱與吸熱量':target+'的變化',title,condition+x+times(m)+'，'+y+times(n)+'。\n'+target+'變成原來幾倍？',m*n,
        [m+n,ans,inverse,'1','2','3'],[step(x+'變成幾倍？',m,'不變就是 1 倍。'),step(y+'變成幾倍？',n,'不變就是 1 倍。')],
        '各項變化的倍數相乘，'+m+' × '+n+' = '+m*n+'。'),science:true});
    }
  }
  return pools;
}
function powers(){
  const pools=[[],[],[],[],[]];
  for(const i of range(18)){
    const b=[2,3,5][i%3],a=4+Math.floor(i/3),c=2+i%2;
    const div=i%2===0,exp=div?a-c:a+c;
    pools[0].push(item(div?'同底數相除':'同底數相乘',pow(b,a)+(div?' ÷ ':' × ')+pow(b,c)+' = '+b+'ˣ','求 x',exp,[a*c,div?a+c:a-c,a,c,exp+1],
      [step('第一個冪中有幾個 '+b+' 相乘？',a,'指數表示相乘的因數個數。')],
      '同底數'+(div?'相除，指數相減。':'相乘，指數相加。')+a+(div?' − ':' + ')+c+' = '+exp));
    const r=i%2+2,e=2+i%4,t=1+Math.floor(i/4);
    pools[1].push(item('換底與乘方',pow(b**r,e)+' × '+pow(b,t)+' = '+b+'ˣ','求 x',r*e+t,[r+e+t,r*e,r*e*t,r*e+t+1,e+t],
      [step(b**r+' 是 '+b+' 的幾次方？',r,pow(b,r)+' = '+b**r),
       step(pow(b**r,e)+' 換成底數 '+b+'，指數是多少？',r*e,'乘方的乘方，指數相乘。')],
      '先換底，指數為 '+r+' × '+e+' + '+t+' = '+(r*e+t)+'。'));
    const digit=12+i*4,scale=(i%2?-1:1)*(2+i%6);
    const raw=scale>0?String(digit)+'0'.repeat(scale-1):'0.'+'0'.repeat(-scale-1)+digit;
    pools[2].push(item('科學記號',raw+' = '+digit/10+' × 10ˣ','求 x',scale,[-scale,scale+1,scale-1],
      [step('小數點要移動幾位才得到 '+digit/10+'？',Math.abs(scale),'移到第一個非零數字的右邊。')],
      '原數'+(scale>0?'大於 1，用正指數。':'小於 1，用負指數。')+'x = '+scale+'。'));
    const z=i%7-3;
    const options=[(2+i%6)+' × '+pow(10,z), '9 × '+pow(10,z-1),String(1+(3*i)%8)+' × '+pow(10,z+1),'8 × '+pow(10,z-2)];
    pools[3].push(item('數量級比較','比較科學記號','下列哪個數最大？',options[2],[options[0],options[1],options[3]],
      [step('四個指數中最大的是多少？',z+1,'指數越大，10 的冪越大。')],'前面的數都大於等於 1 且小於 10，先比較指數。'));
  }
  for(const [from,to,p] of [['kg','g',3],['L','mL',3],['m','cm',2],['km','m',3],['m','mm',3],['m²','cm²',4],['km²','m²',6]]){
    for(const n of [2,5,12,25]){
      const area=from.endsWith('²'),k=10**p;
      for(const up of [true,false]){
        const v=up?n/10:n*k/10,y=up?n*k/10:n/10;
        pools[4].push(item(area?'面積換算':'單位換算',v+' '+(up?from:to)+' = ？ '+(up?to:from),'空格應填多少？',y,[y*10,y/10,v],
          [step(area?'長度換算的倍率是多少？':'1 '+from+' 等於幾 '+to+'？',area?Math.sqrt(k):k,
            area?'先看邊長，面積要把倍率平方。':'1 '+from+' = '+k+' '+to)],
          (area?'面積倍率為 '+Math.sqrt(k)+'²。':'')+v+(up?' × ':' ÷ ')+k+' = '+y));
      }
    }
  }
  for(const [big,small,k] of [['L','cm³',1000],['L','cc',1000],['cm³','mL',1],['cm³','cc',1],['mL','cc',1],['m³','L',1000],['m³','cm³',1000000],['μm','nm',1000],['g','mg',1000],['g/cm³','kg/m³',1000]]){
    for(const base of [0.25,0.35,0.5,1.2,2.5,5])for(const up of [true,false]){
      const v=up?base:base*k,y=up?base*k:base;
      const tag=big==='μm'?'微小長度':big==='g'?'質量單位':big==='g/cm³'?'密度單位':'體積與容量';
      const hint=k===1?'1 cm³ = 1 mL = 1 cc。':k===1000000?'1 m = 100 cm，體積倍率為 100³。':
        big==='g/cm³'?'1 g = 0.001 kg，1 cm³ = 0.000001 m³。':'1 '+big+' = '+k+' '+small+'。';
      const correction=k===1000000?step('1 m 等於幾 cm？',100,hint):step('1 '+big+' 等於幾 '+small+'？',k,hint);
      pools[4].push({...item(tag,v+' '+(up?big:small)+' = ？ '+(up?small:big),'空格應填多少？',y,
        [Number((y*10).toPrecision(6)),Number((y/10).toPrecision(6)),v,y*1000,Number((y/1000).toPrecision(6))],[correction],
        hint+(k===1?'換算後數值相同。':v+(up?' × ':' ÷ ')+k+' = '+y+'。')),science:true});
    }
  }
  for(const [unit,e] of [['nm',-9],['μm',-6]])for(const n of [2,5,12,80,250,500]){
    const shift=String(n).length-1,coef=n/10**shift,exp=e+shift;
    const show=x=>coef+' × '+pow(10,x)+' m';
    pools[4].push({...item('微小長度',n+' '+unit+' = ？ m','已知 1 '+unit+' = '+pow(10,e)+' m，選出正確的科學記號。',show(exp),[show(exp+1),show(exp-1),show(-exp)],
      [step(n+' = '+coef+' × 10ˣ，x 是多少？',shift,'把小數點移到第一個非零數字後面。')],
      n+' × '+pow(10,e)+' m = '+show(exp)+'。'),science:true});
  }
  return pools;
}

function line(){
  const pools=[[],[],[],[],[]];
  for(const i of range(20)){
    const a=i-13,b=a+2*(2+i%7),mid=(a+b)/2;
    pools[0].push(item('數線距離',a+' 到 '+b,'數線上兩點相距多少？',b-a,[b+a,a-b,b-a+1,b-a-1],
      [step('左邊的座標是多少？',a,'數線上較小的數在左邊。')],
      '右邊減左邊，'+b+' − ('+a+') = '+(b-a)+'。'));
    pools[1].push(item('中點','端點 '+a+'、'+b,'中點的座標是多少？',mid,[b-a,a+b,mid+1,mid-1,a],
      [step('兩端座標相加是多少？',a+b,a+' + ('+b+') = '+(a+b))],
      '中點是兩端座標的平均，'+(a+b)+' ÷ 2 = '+mid+'。'));
    const r=2+i%8;
    pools[2].push(item('絕對值與距離','|x '+(a<0?'+ ':'− ')+Math.abs(a)+'| = '+r,'所有符合條件的 x 是哪些？',
      (a-r)+'、'+(a+r),[String(a+r),String(a-r),(-a-r)+'、'+(-a+r),'±'+(r+1)],
      [step('距離的中心點是哪個數？',a,'讓絕對值內的式子等於 0。'),step('向左走 '+r+' 單位到哪裡？',a-r,'中心座標減去距離。')],
      '以 '+a+' 為中心，左右各走 '+r+' 單位。'));
    const op=['>','<','≥','≤'],j=i%4,neg=i%3!==0,k=(neg?-1:1)*(2+i%4),v=i-9||11,add=1+i%5;
    const bound=k*v+add,correct=neg?j^1:j;
    pools[3].push(item('一元一次不等式',k+'x + '+add+' '+op[j]+' '+bound,'解集為何？','x '+op[correct]+' '+v,
      ['x '+op[correct^1]+' '+v,'x '+op[correct]+' '+(-v),'x '+op[correct^2]+' '+v],
      [step('兩邊減 '+add+'，右邊是多少？',k*v,bound+' − '+add+' = '+k*v),step('右邊再除以 '+k+' 得多少？',v,'注意商的正負號。')],
      neg?'兩邊同除以負數，不等號要反向。':'兩邊同除以正數，不等號方向不變。'));
    const far=-i-3,close=-1-i%2;
    const [l,h]=i%3===1?[close,far]:[far,close];
    const terms=[['|a|','|b|',Math.abs(l),Math.abs(h)],['a²','b²',l*l,h*h],['−a','−b',-l,-h],['ab','0',l*h,0]];
    const statements=terms.map(([x,y,u,v],index)=>{
      const flip=(i+index)%2===0;
      const greater=(flip?v>u:u>v)===(index===j);
      return (flip?y:x)+(greater?' > ':' < ')+(flip?x:y);
    });
    pools[4].push(item('負數比較','a = '+l+'，b = '+h,'哪個敘述正確？',statements[j],statements,
      [step('a 到 0 的距離是多少？',-l,'負數的絕對值是它的相反數。')],
      '兩數皆負，'+(l<h?'a':'b')+' 距離 0 更遠，絕對值和平方都更大。負數乘負數為正。'));
  }
  return pools;
}

function estimate(){
  const pools=[[],[],[],[],[]];
  for(const i of range(16)){
    const n=5+i,m=n+1+(i%3);
    for(const direction of [-1,1]){
      const above=direction>0;
      const [l,r]=i%2?[n,m]:[m,n];
      const fraction=k=>(k+direction)+'/'+k;
      const delta=k=>above?fraction(k)+' − 1':'1 − '+fraction(k);
      const reason=[l,r].map(k=>delta(k)+' = 1/'+k).join('\n')+'\n'+(above?'超過 1 越多，分數越大。':'離 1 越近，分數越大。');
      pools[0].push({...item('距離 1',fraction(l)+' 和 '+fraction(r),'哪個分數較大？',fraction(above?n:m),[fraction(above?m:n),'一樣大'],
        [l,r].map(k=>step(delta(k)+' = 1/？',k,'把 1 改寫成 '+k+'/'+k+'。')),reason),direction});
    }
    const d=2*n+(i%3-1);
    pools[1].push(item('比較二分之一',n+'/'+d,'和 1/2 相比如何？',['較大','相等','較小'][i%3],['較大','相等','較小'],
      [step('把分子乘 2 得多少？',2*n,'比較兩倍的分子與分母。')],2*n+' 和 '+d+' 比較，就能判斷是否超過一半。'));
    const t=(i+2)*100,f=[20,30,50][i%3],p=t-(i%4+1),q=f+1;
    pools[2].push(item('乘積估算',p+' × '+q,'最接近哪個數？',t*f,[t*f/2,t*f*2,t*f/10],
      [step(p+' 四捨五入到百位是多少？',t,'看十位數是否達 5。')],p+' 約為 '+t+'，'+q+' 約為 '+f+'。估計為 '+t*f+'。'));
    const k=i%7+2,u=i+7;
    pools[3].push(item('小數量級',u*k/100+' ÷ '+u/100,'商是多少？',k,[k/10,k*10,k/100],
      [step('兩數同乘 100，除數變多少？',u,'小數點向右移兩位。')],'同乘 100，商不變。'+u*k+' ÷ '+u+' = '+k+'。'));
    const z=n+1;
    pools[4].push(item('同分子比較',(i%2?n+'/'+z+' 和 '+n+'/'+(z+1):n+'/'+(z+1)+' 和 '+n+'/'+z),'哪個分數較小？',n+'/'+(z+1),[n+'/'+z,'一樣大'],
      [step('哪個分母較大？填入數字。',z+1,'比較 '+z+' 和 '+(z+1))],
      '同樣取 '+n+' 份，分母越大，每一份越小。'));
  }
  return pools;
}

const generators={factors,ratios,powers,line,estimate};
export function buildGradeOne(levelId,count,random=Math.random){
  if(!Object.hasOwn(generators,levelId)||![10,20,30].includes(count))throw Error('無效的練習設定');
  const out=[],used=new Set();
  for(const pool of generators[levelId]()){
    let left=count/5;
    // Include both sides of a paired skill even in a short session.
    const candidates=shuffle(pool,random);
    const firstOfEach=[...new Set(candidates.map(q=>q.tag))].map(tag=>candidates.find(q=>q.tag===tag));
    let ordered=[...firstOfEach,...candidates];
    if(pool[0].direction){
      ordered=[-1,1].flatMap(d=>candidates.filter(q=>q.direction===d).slice(0,left/2));
    }
    if(pool[0].divisor){
      // Rotate the extra seats so even two-question samples retain the target mix.
      const weights=[0.25,0.35,0.4],start=random();
      const buckets=[3,9,11].map(d=>candidates.filter(q=>q.divisor===d));
      ordered=range(left).map(j=>{
        const p=(start+j)/left;
        return buckets[p<weights[0]?0:p<weights[0]+weights[1]?1:2].pop();
      });
    }
    if(pool.some(q=>q.science)){
      const n=Math.floor(count*0.15);
      const extra=candidates.filter(q=>q.science);
      const byTag=[...new Set(extra.map(q=>q.tag))].map(t=>extra.find(q=>q.tag===t));
      ordered=[...byTag.slice(0,n),...candidates.filter(q=>!q.science)];
    }
    for(const q of ordered){
      const key=q.formulaHtml+'|'+q.prompt+'|'+(q.tag==='數量級比較'||q.tag==='整除判斷'?q.choices.slice().sort().join('|'):'');
      if(used.has(key))continue;
      used.add(key);
      out.push({...q,levelId,category:levelId,choices:shuffle(q.choices,random)});
      if(!--left)break;
    }
    if(left) throw Error('題庫不足');
  }
  return shuffle(out,random);
}
