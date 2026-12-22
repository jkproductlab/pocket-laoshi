// PL-APP-003 SG — calibrated synthetic Percentage + Algebra practice.
// Internal calibration only: tier labels are NOT official PSLE levels and
// make no syllabus/mastery claim. The pinned engine (7005d818), the frozen
// PL-APP-002 fixture pool and legacy banks are read-never-mutated here; this
// module generates a separate, versioned synthetic pool deterministically.
export const CALIBRATION=Object.freeze({
  version:'pl-app-003-calibration-v1',
  baseCandidate:'91f27e629dbff7822bfedea012d13e9c0212d8ed',
  sourceCoreCommit:'7005d818b735564596b974e22587c7209961565f',
  internalLabelsOnly:true,secureExam:false,formativeOnly:true,
  tiers:Object.freeze([
    Object.freeze({id:'basic',label:'Basic'}),
    Object.freeze({id:'standard',label:'Standard'}),
    Object.freeze({id:'challenge',label:'PSLE Challenge'}),
  ]),
  mixedShares:Object.freeze({basic:0.30,standard:0.50,challenge:0.20}),
  rounding:'largest-remainder (ties: standard, then challenge, then basic); '+
    '14 -> raw 4.2/7.0/2.8 -> floors 4/7/2, extra seat to largest remainder '+
    '(challenge .8) -> 4/7/3',
  fallbackOrder:Object.freeze({basic:['standard','challenge'],
    standard:['basic','challenge'],challenge:['standard','basic']}),
});
export const TIER_IDS=CALIBRATION.tiers.map(t=>t.id);
export const tierLabel=id=>CALIBRATION.tiers.find(t=>t.id===id)?.label??id;
export const OBJECTIVES=Object.freeze([
  {id:'pct-find-whole',topic:'percentage',label:'Find the whole given a part and its percentage'},
  {id:'pct-change-percent',topic:'percentage',label:'Percentage increase/decrease (find the percent)'},
  {id:'pct-change-amount',topic:'percentage',label:'Increase/decrease amount (find the amount, not the new total)'},
  {id:'alg-simplify',topic:'algebra',label:'Simplify linear expressions without brackets'},
  {id:'alg-substitution',topic:'algebra',label:'Substitution into linear expressions'},
  {id:'alg-linear-equations',topic:'algebra',label:'Linear equations with whole-number coefficients'},
  {id:'alg-unknown-interpretation',topic:'algebra',label:'Interpreting the unknown in context'},
].map(Object.freeze));
const objectiveById=new Map(OBJECTIVES.map(o=>[o.id,o]));
function fail(code,message){const e=new Error(message);e.code=code;throw e;}

// Largest-remainder allocation of the 30/50/20 mix for any count.
export function mixedTierCounts(count){
  if(!Number.isSafeInteger(count)||count<1)fail('malformed-count','count must be a positive integer');
  const raw=TIER_IDS.map(id=>({id,value:count*CALIBRATION.mixedShares[id]}));
  const counts=Object.fromEntries(raw.map(r=>[r.id,Math.floor(r.value)]));
  let seats=count-TIER_IDS.reduce((s,id)=>s+counts[id],0);
  const tie={standard:0,challenge:1,basic:2};
  const order=[...raw].sort((a,b)=>
    (b.value-Math.floor(b.value))-(a.value-Math.floor(a.value))||tie[a.id]-tie[b.id]);
  for(let i=0;seats>0;i=(i+1)%order.length,seats--)counts[order[i].id]++;
  return counts;
}

// --- deterministic hashing / seeded shuffle (same family as PL-APP-002) ---
function hashText(text){let h1=0xdeadbeef,h2=0x41c6ce57;
  for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);
    h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
  h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
  return ((h2>>>0).toString(16).padStart(8,'0')+(h1>>>0).toString(16).padStart(8,'0'));}
function rng(seedText){let a=parseInt(hashText(seedText).slice(0,8),16)>>>0;
  return ()=>{a=(a+0x6d2b79f5)>>>0;let t=a;
    t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;};}
function shuffled(list,seedText){const out=[...list],rand=rng(seedText);
  for(let i=out.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));
    [out[i],out[j]]=[out[j],out[i]];}return out;}
export function normalizeSeed(seed){
  if(seed===undefined||seed===null||seed==='')return 'pl-app-003-sg';
  if(typeof seed!=='string'||seed.length>64)fail('malformed-seed','seed must be short text');
  return seed.trim()||'pl-app-003-sg';}

const fmt=n=>Number(n).toLocaleString('en-SG');
const expr=(a,b,v='x')=>`${a===1?'':a===-1?'-':a}${v}${b===0?'':b>0?' + '+b:' - '+Math.abs(b)}`;
const CONTEXTS=[
  {thing:'stickers',unit:'number',money:false},{thing:'marbles',unit:'number',money:false},
  {thing:'pupils in a school',unit:'number',money:false},
  {thing:'litres of water in a tank',unit:'litres',money:false},
  {thing:'books in a library',unit:'number',money:false},
  {thing:'dollars in a savings account',unit:'SGD',money:true},
  {thing:'dollars for a bicycle',unit:'SGD',money:true},
  {thing:'dollars for a laptop',unit:'SGD',money:true},
];
const money=n=>'$'+fmt(n);

// Parameter tables per tier. Basic: friendly percents, tens/hundreds.
// Standard: hundreds, 15/35/45% style. Challenge: thousands, less friendly
// percents / two-step interpretation. All answers are exact integers.
const PCT={basic:[10,20,25,50,5,40,30,60,75,80,15,35],
  standard:[15,35,45,12,18,24,36,48,65,85,55,95],
  challenge:[12,18,24,36,48,15,35,45,65,85,125,112]};
const WHOLE={basic:[80,120,160,200,240,300,400,500,600,800,200,400],
  standard:[240,300,400,500,600,750,800,900,1000,1200,600,800],
  challenge:[1250,1500,2400,2500,3000,3750,4000,5000,6000,7500,4000,5000]};
// Adjust whole so part = whole*pct/100 is an integer for every pairing used.
function wholeFor(tier,i,pct){let w=WHOLE[tier][i%WHOLE[tier].length];
  while((w*pct)%100!==0)w+=50;return w;}

function makeItem(objectiveId,tier,index,{stem,answer,unit='number',format='numeric',
  solution,hint,approach,steps,scale,params}){
  const obj=objectiveById.get(objectiveId);
  const canonical=[CALIBRATION.version,objectiveId,tier,JSON.stringify(params)].join('|');
  const itemId=`pl003-${objectiveId}@v1:${hashText(canonical)}`;
  const calibration={version:CALIBRATION.version,tier,tierLabel:tierLabel(tier),
    objectiveId,objectiveLabel:obj.label,steps,scale,internalLabelOnly:true};
  return Object.freeze({subtopic:objectiveId,tier,
    publicItem:Object.freeze({adapterVersion:3,familyId:'pl-app-003-calibrated',
      familyVersion:1,locale:'en-SG',topic:obj.topic,
      objectiveId:'provisional.sg-p6.pl-app-003.'+objectiveId,format,unit,
      status:'experimental-not-for-release',itemId,stem,calibration}),
    privateItem:Object.freeze({itemId,sourceItemId:itemId,answer:String(answer),
      solution,hint,unit,approach,calibration})});
}

function buildPool(){
  const pool=[];
  for(const tier of TIER_IDS)for(let i=0;i<12;i++){
    const ctx=CONTEXTS[(i+(tier==='basic'?0:tier==='standard'?3:5))%CONTEXTS.length];
    const pct=PCT[tier][i];
    // 1) find whole given part + percent
    {const whole=wholeFor(tier,i,pct),part=whole*pct/100;
     const partText=ctx.money?money(part):fmt(part);
     pool.push(makeItem('pct-find-whole',tier,i,{
       stem:`${partText} ${ctx.money?'is':ctx.thing.includes('litres')?'is':'are'} ${pct}% of the total number of ${ctx.thing}. Find the total.`,
       answer:whole,unit:ctx.unit,steps:tier==='basic'?2:3,
       scale:whole>=1000?'thousands':whole>=100?'hundreds':'tens',
       params:{whole,pct,ctx:ctx.thing},
       hint:'The part matches that many units out of 100 units. Find 1 unit first.',
       approach:`Bar model: whole bar = 100 units. ${pct} units = ${partText}, so 1 unit = ${fmt(part)} ÷ ${pct} = ${fmt(part/pct)}, and 100 units = ${fmt(whole)}.`,
       solution:`${pct}% → ${fmt(part)}; 1% → ${fmt(part)} ÷ ${pct} = ${fmt(part/pct)}; 100% → ${fmt(whole)}.`}));}
    // 2) percentage increase/decrease: find the percent (vs amount)
    {const whole=wholeFor(tier,i+2,pct),change=whole*pct/100,up=pct>=100||i%2===0;
     const next=up?whole+change:whole-change;
     const a=ctx.money?money(whole):fmt(whole),b=ctx.money?money(next):fmt(next);
     pool.push(makeItem('pct-change-percent',tier,i,{
       stem:`The ${ctx.money?'price':'number'} changed from ${a} to ${b}. Find the percentage ${up?'increase':'decrease'}. Give your answer as a percentage.`,
       answer:pct,unit:'%',steps:3,scale:whole>=1000?'thousands':'hundreds',
       params:{whole,pct,up,ctx:ctx.thing},
       hint:'First find the change amount, then compare it with the original (100%).',
       approach:`Bar model: original = 100 units = ${a}. Change = ${fmt(change)}; ${fmt(change)} ÷ ${fmt(whole)} × 100% = ${pct}%.`,
       solution:`Change = ${fmt(Math.abs(next-whole))}; ${fmt(change)} ÷ ${fmt(whole)} × 100% = ${pct}%.`}));}
    // 3) increase/decrease amount: find the amount, not the new total
    {const whole=wholeFor(tier,i+4,pct),change=whole*pct/100,up=pct>=100||i%2===1;
     const a=ctx.money?money(whole):fmt(whole);
     pool.push(makeItem('pct-change-amount',tier,i,{
       stem:`A ${ctx.money?'price of':'quantity of'} ${a} ${up?'increases':'decreases'} by ${pct}%. By how much does it ${up?'increase':'decrease'}? Give the amount of the ${up?'increase':'decrease'}, not the new total.`,
       answer:change,unit:ctx.unit,steps:2,scale:whole>=1000?'thousands':'hundreds',
       params:{whole,pct,up,ctx:ctx.thing},
       hint:'You only need the change part of the bar, not the whole new bar.',
       approach:`Bar model: original = 100 units = ${a}; 1 unit = ${fmt(whole/100)}; the ${up?'extra':'removed'} ${pct} units = ${pct} × ${fmt(whole/100)} = ${fmt(change)}.`,
       solution:`${pct}% of ${fmt(whole)} = ${pct} ÷ 100 × ${fmt(whole)} = ${fmt(change)}.`}));}
    // 4) simplify linear expressions without brackets
    {const s=tier==='basic'?1:tier==='standard'?2:4;
     const a=(2+(i%5))*s,b=(1+(i%4))*s,c=(3+(i%6))*s,d=((i%7)-3)*s;
     const v=['x','y','m','n'][i%4];
     const stemExpr=`${a}${v} + ${b} + ${c}${v} ${d>=0?'+ '+d:'- '+Math.abs(d)}`;
     pool.push(makeItem('alg-simplify',tier,i,{
       stem:`Simplify ${stemExpr}.`,answer:expr(a+c,b+d,v),format:'expression',
       unit:'expression',steps:2,scale:tier==='challenge'?'larger coefficients':'small coefficients',
       params:{a,b,c,d,v},
       hint:`Collect the ${v} terms together and the number terms together.`,
       approach:`Units: ${a} units of ${v} and ${c} units of ${v} make ${a+c} units of ${v}; numbers ${b} and ${d} make ${b+d}.`,
       solution:`${a}${v} + ${c}${v} = ${a+c}${v}; ${b} ${d>=0?'+':'-'} ${Math.abs(d)} = ${b+d}; simplified: ${expr(a+c,b+d,v)}.`}));}
    // 5) substitution (Standard/Challenge: two unknowns or larger values)
    {const s=tier==='basic'?1:tier==='standard'?3:12;
     const a=2+(i%6),b=(1+(i%5))*s,x=(3+(i%7))*s;
     if(tier==='basic'||i%2===0){
       pool.push(makeItem('alg-substitution',tier,i,{
         stem:`If x = ${fmt(x)}, find the value of ${expr(a,b)}.`,
         answer:a*x+b,steps:2,scale:x>=100?'hundreds':x>=10?'tens':'ones',
         params:{a,b,x},hint:'Substitute the value, then multiply before adding.',
         approach:`Units: ${a} groups of ${fmt(x)} plus ${fmt(b)} more.`,
         solution:`${a} × ${fmt(x)} + ${fmt(b)} = ${fmt(a*x)} + ${fmt(b)} = ${fmt(a*x+b)}.`}));
     }else{
       const c=2+(i%4),y=(2+(i%6))*s;
       pool.push(makeItem('alg-substitution',tier,i,{
         stem:`If x = ${fmt(x)} and y = ${fmt(y)}, find the value of ${a}x + ${c}y ${b>=0?'+ '+fmt(b):'- '+fmt(-b)}.`,
         answer:a*x+c*y+b,steps:3,scale:x>=100?'hundreds':'tens',
         params:{a,b,c,x,y},hint:'Substitute both values first, then multiply, then add.',
         approach:`Units: ${a} groups of ${fmt(x)}, ${c} groups of ${fmt(y)}, then adjust by ${fmt(b)}.`,
         solution:`${a} × ${fmt(x)} + ${c} × ${fmt(y)} + ${fmt(b)} = ${fmt(a*x)} + ${fmt(c*y)} + ${fmt(b)} = ${fmt(a*x+c*y+b)}.`}));
     }}
    // 6) linear equations, whole-number coefficients
    {const s=tier==='basic'?1:tier==='standard'?4:15;
     const a=2+(i%7),x=(3+(i%9))*s,b=(1+(i%8))*s,minus=i%3===2;
     const rhs=minus?a*x-b:a*x+b;
     pool.push(makeItem('alg-linear-equations',tier,i,{
       stem:`Solve ${a}x ${minus?'-':'+'} ${fmt(b)} = ${fmt(rhs)}. Find x.`,
       answer:x,steps:2,scale:rhs>=1000?'thousands':rhs>=100?'hundreds':'tens',
       params:{a,b,x,minus},hint:'Undo the addition/subtraction first, then divide.',
       approach:`Units/bar model: ${a} equal units ${minus?'with '+fmt(b)+' removed':'plus '+fmt(b)} make ${fmt(rhs)}, so ${a} units = ${fmt(minus?rhs+b:rhs-b)} and 1 unit = ${fmt(x)}.`,
       solution:`${a}x = ${fmt(rhs)} ${minus?'+':'-'} ${fmt(b)} = ${fmt(minus?rhs+b:rhs-b)}; x = ${fmt(minus?rhs+b:rhs-b)} ÷ ${a} = ${fmt(x)}.`}));}
    // 7) unknown interpretation in context
    {const s=tier==='basic'?1:tier==='standard'?5:20;
     const per=(2+(i%5))*s,fixed=(3+(i%6))*s,n=(4+(i%8))*s;
     const total=per*n+fixed,askN=i%2===1;
     pool.push(makeItem('alg-unknown-interpretation',tier,i,{
       stem:askN
         ?`A club charges a $${fmt(fixed)} joining fee plus $${fmt(per)} per session. Mei paid $${fmt(total)} in total. Let n be the number of sessions. The total cost is ${per}n + ${fixed}. Find n.`
         :`A club charges a $${fmt(fixed)} joining fee plus $${fmt(per)} per session. Let n be the number of sessions, so the total cost in dollars is ${per}n + ${fixed}. Mei attends ${fmt(n)} sessions. How much does she pay in total, in dollars?`,
       answer:askN?n:total,unit:'SGD',steps:askN?3:2,
       scale:total>=1000?'thousands':total>=100?'hundreds':'tens',
       params:{per,fixed,n,askN},
       hint:askN?'n counts sessions; undo the joining fee, then divide by the per-session charge.'
               :'n counts sessions; multiply the per-session charge by n, then add the joining fee.',
       approach:`Units: n is the number of sessions (not dollars). ${per} dollars per session × ${fmt(n)} sessions, plus the one-off $${fmt(fixed)} fee.`,
       solution:askN?`${per}n = ${fmt(total)} - ${fmt(fixed)} = ${fmt(total-fixed)}; n = ${fmt(total-fixed)} ÷ ${per} = ${fmt(n)} sessions.`
                    :`${per} × ${fmt(n)} + ${fmt(fixed)} = ${fmt(per*n)} + ${fmt(fixed)} = ${fmt(total)} dollars.`}));}
  }
  return pool;
}
export const CALIBRATED_POOL=Object.freeze(buildPool());
export function poolSummary(){
  const byTier={},byObjective={},byTierObjective={};
  for(const item of CALIBRATED_POOL){
    byTier[item.tier]=(byTier[item.tier]??0)+1;
    byObjective[item.subtopic]=(byObjective[item.subtopic]??0)+1;
    const k=item.tier+'/'+item.subtopic;byTierObjective[k]=(byTierObjective[k]??0)+1;}
  return {total:CALIBRATED_POOL.length,byTier,byObjective,byTierObjective};
}

// Selection. Modes: mixed | basic | standard | challenge | percentage |
// algebra | objective:<id>. Mixed/topic/objective use the 30/50/20 tier
// allocation; a single-tier mode is tier-specific. If the requested
// tier/objective slice cannot fill count without repeats, adjacent tiers
// fill the remainder and every substitution is reported in meta.fallback
// (transparent fallback — never silent).
export function selectCalibrated({seed,mode='mixed',count=14}={}){
  if(!Number.isSafeInteger(count)||count<4||count>28)
    fail('malformed-selection','count must be between 4 and 28');
  const seedText=normalizeSeed(seed);
  let objectives=OBJECTIVES.map(o=>o.id),tierCounts;
  if(mode==='mixed')tierCounts=mixedTierCounts(count);
  else if(TIER_IDS.includes(mode))tierCounts={basic:0,standard:0,challenge:0,[mode]:count};
  else if(mode==='percentage'||mode==='algebra'){
    objectives=OBJECTIVES.filter(o=>o.topic===mode).map(o=>o.id);
    tierCounts=mixedTierCounts(count);}
  else if(typeof mode==='string'&&mode.startsWith('objective:')){
    const id=mode.slice('objective:'.length);
    if(!objectiveById.has(id))fail('unknown-objective','unknown objective: '+id.slice(0,60));
    objectives=[id];tierCounts=mixedTierCounts(count);}
  else fail('malformed-selection','unknown mode: '+String(mode).slice(0,60));

  // Slot plan: objectives cycle (seeded order) so coverage is even; tier
  // quotas are exact. Pairing rotates so no objective is locked to one tier.
  const objOrder=shuffled(objectives,seedText+'|objectives|'+mode);
  const tierSlots=shuffled(TIER_IDS.flatMap(t=>Array(tierCounts[t]).fill(t)),
    seedText+'|tiers|'+mode+'|'+count);
  const buckets=new Map();
  for(const item of CALIBRATED_POOL){
    const k=item.tier+'/'+item.subtopic;
    if(!buckets.has(k))buckets.set(k,[]);
    buckets.get(k).push(item);}
  for(const [k,list] of buckets)buckets.set(k,shuffled(list,seedText+'|'+k));
  const cursor=new Map(),used=new Set(),items=[],fallback=[];
  const take=(tier,objectiveId)=>{
    const k=tier+'/'+objectiveId,list=buckets.get(k)??[];
    let c=cursor.get(k)??0;
    while(c<list.length&&used.has(list[c].publicItem.itemId))c++;
    if(c>=list.length){cursor.set(k,c);return null;}
    cursor.set(k,c+1);used.add(list[c].publicItem.itemId);return list[c];};
  for(let slot=0;slot<count;slot++){
    const objectiveId=objOrder[slot%objOrder.length],tier=tierSlots[slot];
    let item=take(tier,objectiveId);
    if(!item)for(const alt of CALIBRATION.fallbackOrder[tier]){
      item=take(alt,objectiveId);
      if(item){fallback.push({slot,objectiveId,requestedTier:tier,usedTier:alt,
        itemId:item.publicItem.itemId,
        reason:'requested tier slice exhausted without repeats'});break;}}
    if(!item)fail('selection-exhausted','calibrated pool cannot fill count without repeats');
    items.push(item);
  }
  const actualTierCounts={basic:0,standard:0,challenge:0};
  for(const item of items)actualTierCounts[item.tier]++;
  return {items,meta:Object.freeze({calibrationVersion:CALIBRATION.version,
    seed:seedText,mode,count,requestedTierCounts:tierCounts,actualTierCounts,
    objectivesCovered:[...new Set(items.map(i=>i.subtopic))],
    fallback:Object.freeze(fallback)})};
}

// --- grading: numeric with unit handling, and linear-expression equivalence ---
const UNIT_ALIASES={'%':['%','percent','percentage'],'SGD':['$','dollars','dollar','sgd'],
  'litres':['litres','litre','l'],'number':[],'expression':[]};
export function parseLinearExpression(text){
  if(typeof text!=='string')return null;
  const t=text.trim().toLowerCase().replace(/×/g,'').replace(/\s+/g,'');
  if(!t||/[()^*/]/.test(t))return null;
  const parts=t.replace(/-/g,'+-').split('+').filter(Boolean);
  let coeff=0,constant=0,variable=null;
  for(const part of parts){
    const m=part.match(/^(-?\d*)([a-z])?$/)??part.match(/^(-?\d+)$/);
    if(!m)return null;
    if(m[2]){if(variable&&variable!==m[2])return null;variable=m[2];
      coeff+=m[1]===''?1:m[1]==='-'?-1:parseInt(m[1],10);}
    else constant+=parseInt(m[1],10);
  }
  return {coeff,constant,variable};
}
export function markCalibrated(privateItem,format,input){
  if(!privateItem||typeof privateItem.answer!=='string')
    fail('malformed-private-item','private item malformed');
  if(input===null||input===undefined)return 'blank';
  if(typeof input!=='string'||input.length>256)return 'invalid';
  const text=input.trim();if(!text)return 'blank';
  if(format==='expression'){
    const got=parseLinearExpression(text),want=parseLinearExpression(privateItem.answer);
    if(!got||!want||got.variable!==want.variable)return 'invalid';
    return got.coeff===want.coeff&&got.constant===want.constant?'correct':'incorrect';
  }
  if(format!=='numeric')fail('unknown-format','unknown format');
  const m=text.replace(/,/g,'').match(/^(\$)?\s*(-?\d+(?:\.\d+)?)\s*([a-z%$]*)$/i);
  if(!m)return 'invalid';
  const unitToken=(m[1]?'$':m[3]).toLowerCase(),expected=privateItem.unit??'number';
  if(m[1]&&m[3])return 'invalid';
  if(unitToken&&!(UNIT_ALIASES[expected]??[]).includes(unitToken))return 'invalid';
  // Exact decimal comparison via scaled integers (answers are integers).
  const scale=s=>{const [a,b='']=s.split('.');
    return {v:BigInt(a.replace('-','')+b)*(a.startsWith('-')?-1n:1n),d:b.length};};
  const g=scale(m[2]),w=scale(privateItem.answer),d=Math.max(g.d,w.d);
  return g.v*10n**BigInt(d-g.d)===w.v*10n**BigInt(d-w.d)?'correct':'incorrect';
}
export const CALIBRATED_FEEDBACK=Object.freeze({
  correct:'Correct.',
  incorrect:'Not correct — review the hint and try again.',
  blank:'No answer given.',
  invalid:'Answer format not accepted. Give a number (with its unit if asked), or a simplified expression like 5x + 3.'});
