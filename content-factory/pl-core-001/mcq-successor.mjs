// PL-CORE-001 successor percentage MCQ — QUARANTINED RESEARCH-ONLY (Round 3).
// Bias gate NO-GO: this module is NOT reachable through adapter.mjs default
// family selection/generate/session (adapter rejects sg-p6-na2-mcq-core).
// Import it only explicitly for research/tests/evidence. Do not tune it or
// lower the 0.30 bias ceiling; frozen R8 is the harness MCQ fixture.
// Same stem/percentages as frozen R8 (d27d38cc): "p% of a number is A. What is the number?",
// p in {10,20,25,40,50}, 40 items per seed. Unlike R8, at least 2 of 3 distractors are exact
// misconception values (PL-CF-013 taxonomy M1-M9) and at most 1 is an M10 arithmetic neighbour.
// Private per-option classification is returned separately and must never be exposed publicly.
// Known result (see REPORT.md): misconception target met, option-only bias gate FAILS (>0.30),
// so this family is NO-GO and frozen R8 is retained. Do not relax thresholds to pass it.
import {createHmac} from 'node:crypto';

const gcd=(a,b)=>b?gcd(b,a%b):a;

export const SUCCESSOR_STATUS='quarantined-research-only-no-go';
export const MISCONCEPTIONS=Object.freeze({
  M1:'Part-as-whole: returns the given part A',
  M2:'Complement amount: finds (100-p)% amount W-A instead of the whole',
  M4:'Add-on increase: increases A by p% instead of inverting',
  M5:'Complement-percent inverse: treats A as (100-p)% of the whole',
  M6:'Additive/percentage-point: adds the percentage number to the part',
  M6b:'Additive complement: adds (100-p) to the part',
  M7:'Unit-percent stop / place-value slip: W/10',
  M8a:'Benchmark substitution: 2A (assumes 50%)',
  M8b:'Benchmark substitution: 4A (assumes 25%)',
  M8c:'Benchmark substitution: 4A/3 (assumes 75%)',
  M9:'Whole-plus-part: W+A',
  M10:'Arithmetic-slip neighbour (non-diagnostic, capped at 1 of 3)',
});

function misconceptionPool(p,W){
  const A=p*W/100;
  const candidates=[
    ['M1',A],['M2',W-A],['M4',A*(100+p)/100],
    ['M5',p===50?null:100*A/(100-p)],
    ['M6',A+p],['M6b',A+100-p],['M7',W/10],
    ['M8a',2*A],['M8b',4*A],['M8c',4*A/3],['M9',W+A],
  ];
  // Exact integer values only; no rounding of a misconception value.
  return candidates.filter(([,v])=>v!==null&&Number.isSafeInteger(v)&&v>0&&v!==W);
}

function combinations(a,k,start=0,prefix=[]){
  if(k===0)return [prefix];
  const out=[];
  for(let i=start;i<=a.length-k;i++)out.push(...combinations(a,k-1,i+1,[...prefix,a[i]]));
  return out;
}

function distanceRank(values,W){
  const sum=values.reduce((a,b)=>a+b,0);
  const d=Math.abs(4*W-sum);
  const others=values.filter(v=>v!==W).map(v=>Math.abs(4*v-sum));
  if(others.includes(d))return -1; // tie at answer: reject, as R8
  return others.filter(x=>x<d).length;
}

// Cue score: penalises option sets where any detector rule (or its complement)
// would succeed well above the 0.25 random baseline. Small divisors weighted
// because the gate is on the maximum rule, not the mean.
function cueScore(values,W){
  let score=0;
  const pair=(n,answerMatches)=>{
    const c=answerMatches?1/n:(n===0?0.25:0);
    const cc=answerMatches?(n===4?0.25:0):1/(4-n);
    return (c+cc-1/3)+2*(Math.abs(c-0.25)+Math.abs(cc-0.25));
  };
  const answerIndex=values.indexOf(W);
  for(let d=2;d<=500;d++){
    const hits=values.map(v=>v%d===0);
    score+=(d<=10?12:d<=30?4:d<=100?2:1)*pair(hits.filter(Boolean).length,hits[answerIndex]);
  }
  for(let d=0;d<10;d++){
    const hits=values.map(v=>v%10===d);
    score+=6*pair(hits.filter(Boolean).length,hits[answerIndex]);
  }
  for(let d=1;d<=5;d++){
    const hits=values.map(v=>String(v).length===d);
    score+=pair(hits.filter(Boolean).length,hits[answerIndex]);
  }
  const mean=values.reduce((a,b)=>a+b,0)/4;
  for(const pick of [Math.min,Math.max]){
    const target=pick(...values.map(x=>Math.abs(x-mean)));
    const hits=values.map(v=>Math.abs(v-mean)===target);
    score+=pair(hits.filter(Boolean).length,hits[answerIndex]);
  }
  return score;
}

export function buildSuccessorMCQ(seed){
  if(!Buffer.isBuffer(seed)||seed.length!==32)throw Error('generation seed');
  const digest=s=>createHmac('sha256',seed).update(s).digest('hex');
  let counter=0;
  const rnd=()=>{const v=parseInt(digest('pl-core-001:'+(counter++)).slice(0,8),16)/2**32;return v;};
  const items=[];
  for(let n=0;n<40;n++)items.push({n,p:[10,20,25,40,50][n%5]});
  // Rank distribution: rank 0 is only feasible for p>=40 (only M9/M8b sit above W),
  // so exact 10/10/10/10 rank balance would concentrate rank 0 in those strata.
  // 7/11/11/11 keeps every pooled rank rule and its complement below 0.30.
  const rankNeed=[7,11,11,11];
  const order=[...items].sort(()=>rnd()-0.5);
  for(const it of order.filter(x=>x.p>=40)){if(rankNeed[0]>0){it.rank=0;rankNeed[0]--;}}
  for(const it of order){
    if(it.rank!==undefined)continue;
    const avail=[1,2,3].filter(r=>rankNeed[r]>0);
    const r=avail[Math.floor(rnd()*avail.length)];
    it.rank=r;rankNeed[r]--;
  }
  // Distance-rank targets follow the feasible rank->distance mapping:
  // rank1 is almost always closest-to-mean, rank0 second-farthest, etc.
  const distCount={};
  for(const it of order){
    distCount[it.rank]=(distCount[it.rank]||0)+1;
    it.dist=it.rank===0?2:it.rank===1?(it.p===50?1:0):it.rank===2?1:(distCount[it.rank]%2?3:2);
  }
  const posNeed=[10,10,10,10];
  const rows=[];
  for(const it of items){
    const {p,rank,dist}=it;
    const u=100/gcd(p,100);
    const base=u*Math.round((150+rnd()*1100)/u);
    const candidates=[];
    for(let wi=0;wi<140&&!(wi>=24&&candidates.length);wi++){
      const W=base+wi*u;
      if(W>1600)continue;
      const mis=misconceptionPool(p,W);
      const neighbourValues=[...new Set(
        [1,2,3,4,5,6,8,10,12].flatMap(k=>[W-k*u,W+k*u])
          .concat([5,10,15,20,25,50].flatMap(k=>[W-k,W+k])),
      )].filter(v=>v>0&&v!==W);
      const neighbours=neighbourValues.map(v=>['M10',v]);
      const triples=[];
      for(const m of combinations(mis,2))for(const nb of neighbours)triples.push([...m,nb]);
      for(const m of combinations(mis,3))triples.push(m);
      for(const t of triples){
        const vs=t.map(x=>x[1]);
        if(new Set(vs).size<3)continue;
        if(vs.filter(v=>v<W).length!==rank)continue;
        if(distanceRank([...vs,W],W)!==dist)continue;
        const mag=t.reduce((s,[,v])=>s+Math.abs(Math.log(v/W))+(String(v).length!==String(W).length?0.5:0),0);
        candidates.push({W,t,mag});
      }
    }
    if(!candidates.length)throw Error(`successor candidate unavailable p${p} rank${rank} dist${dist}`);
    candidates.sort((a,b)=>a.mag-b.mag);
    const byW={};
    for(const c of candidates)(byW[c.W]??=[]).push(c);
    const diverse=Object.values(byW).flatMap(a=>a.slice(0,15));
    const short=diverse.slice(0,400)
      .map(c=>({...c,score:cueScore([...c.t.map(x=>x[1]),c.W],c.W)*5+c.mag}));
    short.sort((a,b)=>a.score-b.score);
    const top=short.slice(0,Math.max(1,Math.floor(short.length*0.1)));
    const chosen=top[Math.floor(rnd()*top.length)];
    const W=chosen.W,A=p*W/100;
    const posAvail=[0,1,2,3].filter(x=>posNeed[x]>0);
    const pos=posAvail[Math.floor(rnd()*posAvail.length)];
    posNeed[pos]--;
    const id='sg-p6-na2-mcq-core-'+String(it.n+1).padStart(3,'0');
    const options=chosen.t.map(([code,v])=>({id:'o-'+digest(id+':'+v).slice(0,24),text:String(v),code}));
    const answer={id:'o-'+digest(id+':'+W).slice(0,24),text:String(W),code:'KEY'};
    options.splice(pos,0,answer);
    rows.push({
      id,
      stem:p+'% of a number is '+A+'. What is the number?',
      format:'single-select',
      percent:p,part:A,whole:W,
      options:options.map(({id:oid,text})=>({id:oid,text})),
      answer:answer.id,
      solution:A+' × 100 ÷ '+p+' = '+W,
      // Private classification: strip before any public use.
      privateOptionCodes:Object.fromEntries(options.map(o=>[o.id,o.code])),
    });
  }
  return rows;
}

export function successorOracle(row){
  const m=/^(\d+)% of a number is (\d+)\. What is the number\?$/.exec(row.stem);
  if(!m)throw Error('oracle stem');
  const p=Number(m[1]),A=Number(m[2]);
  if((100*A)%p!==0)throw Error('oracle non-integer');
  return 100*A/p;
}
