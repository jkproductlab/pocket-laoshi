// Draft format variants; preserve original numeric practice items and stable source IDs.
const sum=v=>v.reduce((s,n)=>s+n,0);
const clean=n=>Number.isFinite(n)?Number(n.toFixed(2)):NaN;
export function misconceptionOptions(q){
 const c=q.calculation,v=c.values??[],n=q.answer;
 const rules={
 addProduct:()=>[[ (c.x+c.y)*c.z,'Add before multiplying'],[c.x+c.y+c.z,'Add all three numbers'],[c.y*c.z,'Omit the first term'],[c.x+c.y*(c.z+1),'Use multiplier one too large'],[(c.x+c.y)*(c.z+1),'Increase multiplier after adding'],[c.x+c.y*(c.z-1),'Use multiplier one too small']],
 sumDivide:()=>[[c.a+c.b/c.c,'Ignore brackets'],[c.a+c.b,'Omit division'],[c.a/c.c,'Omit second term'],[(c.a+c.b)/(c.c+1),'Divide by one too many'],[c.a/(c.c+1)+c.b/c.c,'Increase first divisor by one'],[(c.a+c.b+ c.c)/c.c,'Add divisor before dividing']],
 convert:()=>[[c.a*10,'Multiply by 10 instead of 100'],[c.a/100,'Reverse conversion'],[c.a*1000,'Multiply by 1000'],[c.a*110,'Use 110 instead of 100'],[c.a*120,'Use 120 instead of 100'],[c.a*90,'Use 90 instead of 100']],
 linear:()=>[[c.c/c.a,'Ignore constant'],[c.c-c.b,'Omit division by coefficient'],[(c.c+c.b)/c.a,'Add instead of subtract'],[(c.c-c.b)/(c.a+1),'Use coefficient one too large'],[(c.c-2*c.b)/c.a,'Subtract constant twice'],[c.c/(c.a+1),'Ignore constant and increase coefficient']],
 product:()=>[[c.a/c.b,'Divide by denominator'],[c.a+c.b,'Add operands'],[c.b,'Count only one whole'],[c.a*(c.b+1),'Use one extra whole'],[(c.a+1)*c.b,'Use one extra group'],[(c.a+1)*(c.b+1),'Increase both factors'],[c.a*(c.b-1),'Use one fewer whole']],
 divide:()=>c.fractionOperands ? [[c.a*c.b,'Multiply instead of divide'],[c.a+c.b,'Add instead of divide'],[c.a,'Use dividend alone'],[c.b/c.a,'Reverse the division'],[(c.a+1)*c.b,'Increase dividend before multiplying'],[c.a*(c.b+1),'Increase divisor before multiplying']] : [[c.a*c.b,'Multiply instead of divide'],[c.a-c.b,'Subtract instead of divide'],[c.a,'Use dividend alone'],[c.a/(c.b+1),'Use divisor one too large'],[(c.a-c.b)/c.b,'Subtract divisor before dividing'],[c.a/(c.b+2),'Use divisor two too large']],
 multiply:()=>[[c.a+c.b,'Add rather than multiply'],[c.a,'Use first factor only'],[c.b,'Use second factor only'],[c.a*(c.b+1),'Use one extra group'],[(c.a+1)*c.b,'Increase rate by one'],[(c.a+1)*(c.b+1),'Increase both factors'],[c.a*(c.b-1),'Use one fewer group']],
 fractionRemaining:()=>[[c.n*c.k/c.d,'Find used amount'],[c.n/c.d,'Find one unit only'],[c.n-c.k,'Subtract numerator directly'],[c.n*(c.d-c.k+1)/c.d,'Use one extra part remaining'],[c.n,'Ignore fraction used'],[c.n*(c.d-c.k-1)/c.d,'Use one fewer part remaining']],
 whole:()=>[[c.n/c.k,'Find only one part'],[c.n*c.k/c.d,'Find fraction of given part'],[c.n*c.d,'Forget to divide by numerator'],[c.n+c.n/c.k,'Add one part to given part'],[c.n*(c.d+1)/c.k,'Use one extra part in whole'],[c.n*(c.d+2)/c.k,'Use two extra parts in whole'],[c.n*(c.d-1)/c.k,'Use one fewer part in whole']],
 percent:()=>[[c.n-c.n*c.p/100,'Find complementary percentage'],[c.n/100,'Find 1% only'],[c.p,'Use percentage alone'],[c.n+c.n*c.p/100,'Add percentage instead of taking part'],[c.n*c.p/10,'Use ten times percentage'],[c.n*c.p/100+c.n/10,'Add an extra tenth of the whole']],
 percentWhole:()=>[[c.part*c.p/100,'Multiply part by percentage'],[c.part/c.p,'Find 1% only'],[c.part,'Use given part as whole'],[c.part*(100+c.p)/100,'Add percentage to part'],[c.part*100/(100-c.p),'Use complementary percentage'],[c.part*100/(c.p-5),'Use five percent less'],[c.part*(100/c.p+1),'Add one extra whole'],[c.part*2,'Double the part'],[c.part*3,'Triple the part']],
 percentChange:()=>[[c.n*(100-c.p)/100,'Reverse direction of change'],[Math.abs(c.n*c.p/100),'Find change only'],[c.n,'Ignore change'],[c.n*(100+2*c.p)/100,'Apply change twice'],[c.n+c.p,'Add percentage points as amount']],
 ratioMissing:()=>[[c.known/c.a,'Find one unit'],[c.known*c.a/c.b,'Reverse ratio'],[c.known+c.b-c.a,'Treat ratio as additive'],[c.known+c.b,'Add second term to known amount'],[c.known*(c.a+c.b)/c.a,'Find combined total'],[c.known*(c.b+1)/c.a,'Use one extra ratio unit'],[c.known*(c.a+c.b)/c.b,'Scale combined ratio by second term']],
 ratioShare:()=>[[c.n/(c.a+c.b+c.c),'Find one unit'],[c.n*c.a/(c.a+c.b+c.c),'Choose first class'],[c.n*c.c/(c.a+c.b+c.c),'Choose third class'],[c.n/3,'Assume equal shares'],[c.n*(c.b+1)/(c.a+c.b+c.c),'Use one extra ratio unit'],[c.n*(c.a+c.b)/(c.a+c.b+c.c),'Combine first two classes'],[c.n*(c.b+2)/(c.a+c.b+c.c),'Use two extra ratio units'],[c.n*(c.b-1)/(c.a+c.b+c.c),'Use one fewer ratio unit']],
 circleArea:()=>[[44*c.r/7,'Use circumference'],[22*(2*c.r)**2/7,'Use diameter as radius'],[11*c.r*c.r/7,'Halve circle area'],[22*(c.r+1)**2/7,'Use radius one unit too large'],[22*(c.r+2)**2/7,'Use radius two units too large'],[22*(c.r-2)**2/7,'Use radius two units too small']],
 circ:()=>[[22*c.r/7,'Use radius as diameter'],[22*c.r*c.r/7,'Use area formula'],[88*c.r/7,'Double circumference'],[44*(c.r-1)/7,'Use radius one unit too small'],[44*(c.r+1)/7,'Use radius one unit too large'],[33*c.r/7,'Use three quarters of circumference']],
 sectorPerim:()=>[[44*c.r/7/c.part,'Omit straight edges'],[44*c.r/7/c.part+c.r,'Include one radius only'],[44*c.r/7+2*c.r,'Use full circular arc'],[44*c.r/7/c.part+4*c.r,'Count straight edges twice'],[44*c.r/7/c.part+6*c.r,'Count straight edges three times'],[44*c.r/7/c.part/2+2*c.r,'Halve the arc length']],
 rectSemi:()=>[[c.w*c.h,'Omit semicircle'],[c.w*c.h+22*(c.w/2)**2/7,'Use full circle'],[11*(c.w/2)**2/7,'Omit rectangle'],[c.w*(c.h+1)+11*(c.w/2)**2/7,'Use height one unit too large'],[c.w*(c.h+2)+11*(c.w/2)**2/7,'Use height two units too large'],[c.w*(c.h-1)+11*(c.w/2)**2/7,'Use height one unit too small']],
 cutout:()=>[[c.w*c.h,'Ignore cut-out'],[c.x*c.y,'Give removed area'],[c.w*c.h+c.x*c.y,'Add removed area'],[c.w*c.h-2*c.x*c.y,'Subtract cut-out twice'],[(c.w-1)*c.h-c.x*c.y,'Use width one unit too small'],[(c.w+1)*c.h-c.x*c.y,'Use width one unit too large']],
 height:()=>[[c.vol/c.l,'Divide by one base side'],[c.vol/c.w,'Divide by other base side'],[c.l*c.w,'Give base area'],[c.vol/((c.l+1)*c.w),'Use length one unit too large'],[c.vol/(c.l*(c.w+1)),'Use width one unit too large'],[c.vol/((c.l+1)*(c.w+1)),'Increase both base sides']],
 water:()=>[[c.l*c.w,'Omit depth'],[c.l*c.w*c.h/1000,'Convert to litres despite requested ml'],[c.l+c.w+c.h,'Add dimensions'],[c.l*c.w*(c.h+1),'Use one extra centimetre of depth'],[(c.l+c.w)*c.h*2,'Use perimeter instead of base area'],[(c.l+1)*c.w*c.h,'Use length one centimetre too large'],[c.l*(c.w+1)*c.h,'Use width one centimetre too large']],
 supplement:()=>[[c.x,'Assume angles equal'],[180-c.x/2,'Halve the given angle before subtracting'],[90+c.x/2,'Add half the given angle to 90°'],[Math.abs(90-c.x),'Use the difference from 90°'],[180-c.x/3,'Take a third of given angle before subtracting'],[(180-c.x)/2,'Halve the supplementary angle']],
 isosceles:()=>[[c.apex,'Use the vertex angle'],[90-c.apex,'Subtract the full apex from 90°'],[c.apex/2,'Halve the vertex angle'],[(180-c.apex)/3,'Divide remaining angles by three'],[90,'Assume a right angle'],[(180-c.apex)*3/4,'Take three quarters of remaining angle sum']],
 mean:()=>[[sum(v),'Give total'],[sum(v)/(v.length-1),'Divide by one fewer value'],[sum(v)/(v.length+1),'Divide by one extra value'],[(Math.min(...v)+Math.max(...v))/2,'Average only extremes'],[sum(v)/Math.max(1,v.length-2),'Divide by two fewer values'],[sum(v)/(v.length+2),'Divide by two extra values']],
 total:()=>[[c.mean+c.count,'Add instead of multiply'],[c.mean/c.count,'Divide instead of multiply'],[c.mean,'Give average only'],[c.mean*(c.count+1),'Count one extra group'],[(c.mean+1)*c.count,'Increase average by one'],[c.mean*(c.count+2),'Count two extra groups'],[c.mean*(c.count-1),'Count one fewer group']],
 missing:()=>[[c.mean*c.count,'Give full total'],[sum(c.known),'Give known total'],[c.mean,'Assume missing value equals mean'],[c.mean*(c.count-1)-sum(c.known),'Use one too few values in total'],[(c.mean-1)*c.count-sum(c.known),'Use mean one too small']],
 read:()=>v.map((x,i)=>[x,'Read '+(q.diagram?.labels[i]??'another entry')]),
 sum:()=>[[sum(v)/v.length,'Find average'],[Math.max(...v),'Use largest entry'],[sum(v)-v[0],'Omit first entry'],[sum(v)+Math.min(...v),'Count smallest entry twice'],[sum(v)+Math.max(...v),'Count largest entry twice']],
 difference:()=>[[v[c.a]+v[c.b],'Add instead of subtract'],[v[c.a],'Use larger value'],[v[c.b],'Use smaller value'],[Math.abs(v[c.a]-v[c.b])/2,'Halve the difference'],[Math.min(v[c.a],v[c.b])/2,'Halve the smaller value']],
 percentage:()=>[[v[c.index],'Give count instead of percentage'],[100-v[c.index]/sum(v)*100,'Use complementary share'],[v[c.index]/sum(v),'Omit multiplication by 100'],[v[c.index]/sum(v)*10,'Use ten instead of hundred']],
 pieCount:()=>[[c.values[c.index],'Use percentage as count'],[c.total-c.total*c.values[c.index]/100,'Find other groups'],[c.total/4,'Assume equal shares']],
 pieDiff:()=>[[c.total*c.values[c.a]/100,'Give first share only'],[c.total*c.values[c.b]/100,'Give second share only'],[c.values[c.a]-c.values[c.b],'Give percentage point difference'],[c.total*(c.values[c.a]+c.values[c.b])/100,'Add both shares']]
 };
 if(!rules[c.op])return [];
 const seen=new Set([clean(n)]),out=[];const angle=['supplement','isosceles'].includes(c.op);const count=(/\bfind (?:the )?(?:total )?number of\b/i.test(q.stem))||/how many/i.test(q.stem)&&!/how many (?:litres|millilitres|dollars|cents|kilograms|metres|centimetres|kilometres|square|degrees|percent|hours|minutes|seconds)/i.test(q.stem);const valid=x=>Number.isFinite(x)&&x>=0&&(!angle||(x>0&&x<180))&&(!count||Number.isInteger(x));
 for(const [value,reason] of rules[c.op]()){const x=clean(value);if(!valid(x)||seen.has(x)|| (c.fractionOperands&&Math.abs(value-x)>1e-9))continue;seen.add(x);out.push({value:x,reason})}
 return out;
}
export function makeMCQ(q,marks=1){if(q.format!=='numeric'||!['AO1','AO2'].includes(q.ao)||![1,2].includes(marks))return null;const pool=misconceptionOptions(q);let h=0;for(const ch of q.id)h=(h*31+ch.charCodeAt(0))>>>0;const wantAbove=h%4;const above=pool.filter(d=>d.value>q.answer),below=pool.filter(d=>d.value<q.answer);const distractors=[...above.slice(0,wantAbove),...below.slice(0,3-Math.min(wantAbove,above.length)),...above.slice(wantAbove),...below.slice(3-Math.min(wantAbove,above.length))].slice(0,3);if(distractors.length!==3)return null;if(clean(q.answer)!==q.answer)return null;const rows=[{value:q.answer,reason:'Correct answer'},...distractors];let seed=2166136261;for(const ch of q.id)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;const ordered=[...rows];for(let i=ordered.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=Math.floor(seed/4294967296*(i+1));[ordered[i],ordered[j]]=[ordered[j],ordered[i]]}const options=ordered.map((r,i)=>({id:'ABCD'[i],label:String(r.value),reason:r.reason}));return {...q,id:q.id+'-mcq',sourceId:q.id,format:'mcq',marks,answer:options[ordered.findIndex(r=>r.reason==='Correct answer')].id,numericAnswer:q.answer,options,paperEligibility:['p1'],qaStatus:'draft',provenance:q.provenance+'; generated misconception options, review pending'}}
export function makeStructured(q){if(q.format!=='numeric'||q.ao!=='AO3')return null;const c=q.calculation;let criteria;switch(c.op){
case 'reverseRemainder':criteria=[['Recognise fraction remaining after second donation',1],['Calculate first remainder',1],['Recognise fraction remaining after first donation',1],['Recover original total',1]];break;
case 'reversePercent':criteria=[['Identify final price as percentage of reduced price',1],['Calculate reduced price',1],['Reverse original discount',1],['Correct original price',1]];break;
case 'ratioAdd':criteria=[['Find difference in ratio units',1],['Calculate one unit',1],['Calculate original total',1],['Add both additional amounts and state final total',1]];break;
case 'rectSemiPerim':criteria=[['Find semicircle radius',1],['Calculate semicircular arc',1],['Identify external straight sides only',1],['Calculate total perimeter',1]];break;
case 'waterRise':criteria=[['Calculate base area',1],['Convert added ml to cubic centimetres',1],['Calculate increase in depth',1],['Calculate new depth',1]];break;
case 'exterior':criteria=[['Use triangle angle sum',1],['Use equality of base angles to calculate interior angle',1],['Use straight-line angle sum',1],['Calculate exterior angle',1]];break;
case 'combined':criteria=[['Calculate first group total',1],['Calculate second group total',1],['Combine totals and counts',1],['Calculate combined average',1]];break;
case 'increase':criteria=[['Read initial and final values',1],['Calculate increase',1],['Use initial value as denominator',1],['Calculate percentage increase',1]];break;
case 'pieReverse':criteria=[['Identify given percentage and number',1],['Determine total population',1],['Identify required percentage share',1],['Calculate required number',1]];break;
default:return null}
// One mark per distinct mathematical achievement; accept equivalent valid methods.
const evidence={
 reverseRemainder:()=>[`Identify ${c.e-c.l}/${c.e} of the first remainder as ${c.left}`,`Recover first remainder: ${c.left*c.e/(c.e-c.l)}`,`Recognise first remainder is ${c.d-c.k}/${c.d} of original`,`Recover original total: ${q.answer}`],
 reversePercent:()=>[`Recognise final amount is ${100+c.q}% of reduced price`,`Recover reduced price: ${Number((c.end*100/(100+c.q)).toFixed(2))}`,`Recognise reduced price is ${100-c.p}% of original`,`Recover original price: ${q.answer}`],
 ratioAdd:()=>c.differenceAfter ? [`Use unchanged difference after equal additions: ${c.b-c.a} original unit${c.b-c.a===1?'':'s'} represent${c.b-c.a===1?'s':''} ${c.delta}`,`Find one original unit: ${c.delta/(c.b-c.a)}`,`Find original combined amount: ${(c.a+c.b)*c.delta/(c.b-c.a)}`,`Correct final combined amount: ${q.answer}`] : [`Relate difference of ${c.b-c.a} unit${c.b-c.a===1?'':'s'} to ${c.delta}`,`Find one unit: ${c.delta/(c.b-c.a)}`,`Find original combined amount: ${(c.a+c.b)*c.delta/(c.b-c.a)}`,`Include both additions of ${c.k}; final total ${q.answer}`],
 rectSemiPerim:()=>[`Find radius: ${c.w/2}`,`Calculate semicircle arc: ${22/7*c.w/2}`,`Identify exposed straight length: ${c.w+2*c.h}`,`Combine arc and straight lengths: ${q.answer}`],
 waterRise:()=>[`Calculate base area: ${c.l*c.w} cm²`,`Use added volume ${c.vol} cm³ (1 ml = 1 cm³)`,`Calculate depth increase: ${c.vol/(c.l*c.w)} cm`,`Add initial depth ${c.start} cm to obtain ${q.answer} cm`],
 exterior:()=>[`Establish remaining interior angle sum: ${180-c.apex}°`,`Use equal base angles to obtain ${(180-c.apex)/2}°`,`Relate exterior and adjacent interior angles to 180°`,`Find exterior angle: ${q.answer}°`],
 combined:()=>[`Recover first group total: ${c.n1*c.m1}`,`Recover second group total: ${c.n2*c.m2}`,`Combine totals and group sizes: ${c.n1*c.m1+c.n2*c.m2} and ${c.n1+c.n2}`,`Divide combined total by combined count: ${q.answer}`],
 increase:()=>[`Identify initial ${c.values[c.b]} and final ${c.values[c.a]} values`,`Calculate increase: ${c.values[c.a]-c.values[c.b]}`,`Divide increase by initial value ${c.values[c.b]}`,`Express result as percentage: ${q.answer}%`],
 pieReverse:()=>[`Relate ${c.values[c.knownIndex]}% to ${c.known}`,`Recover total: ${c.known*100/c.values[c.knownIndex]}`,`Use target share ${c.values[c.index]}% of total`,`Calculate requested count: ${q.answer}`]
};
const detail=evidence[c.op]();
const rubric=criteria.map(([criterion,marks],i)=>({id:'r'+(i+1),criterion:detail[i],marks}));
return {...q,id:q.id+'-structured',sourceId:q.id,format:'structured',marks:4,paperEligibility:['p2'],rubric,reviewGuidance:'Provisional only. Award one mark per distinct demonstrated mathematical achievement. Accept equivalent methods; allow consistent follow-through after an earlier arithmetic error for subsequent method achievements, but the final accuracy mark requires the correct number or fraction in the answer field. Do not award the same achievement twice. A correct final answer without evidence earns the final accuracy mark only.',qaStatus:'draft',provenance:q.provenance+'; provisional human marking only'};}
export function formatVariants(bank){return {mcq:bank.map(q=>makeMCQ(q,q.ao==='AO1'?1:2)).filter(Boolean),structured:bank.map(makeStructured).filter(Boolean)}}
export function parseSGNumber(raw){if(typeof raw!=='string'&&typeof raw!=='number')return null;const s=String(raw).trim();if(!s)return null;const fraction=s.match(/^([+-]?\d+)\s*\/\s*(\d+)$/);const mixed=s.match(/^([+-]?\d+)\s+(\d+)\s*\/\s*(\d+)$/);let n;if(mixed){const w=Number(mixed[1]),a=Number(mixed[2]),b=Number(mixed[3]);if(!b||a>=b)return null;n=(mixed[1].startsWith('-')?-1:1)*(Math.abs(w)+a/b)}else if(fraction){if(Number(fraction[2])===0)return null;n=Number(fraction[1])/Number(fraction[2])}else{if(!/^[+-]?(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?|\.\d+)$/.test(s))return null;n=Number(s.replaceAll(',',''))}return Number.isFinite(n)?n:null}
// Presence is not proof of mathematical correctness. A human must inspect the working.
export function hasExamWorking(response={}){
 return !!(typeof response?.working==='string'&&response.working.trim())||response?.ink===true;
}
export function hasExamResponse(response={}){
 return !!(typeof response?.answer==='string'&&response.answer.trim())||hasExamWorking(response);
}
export function structuredReviewEligibility(q,response={}){
 if(q.format!=='structured'||q.marks!==4||!Array.isArray(q.rubric)||q.rubric.length!==4||
  q.rubric.some((r,i)=>r?.id!=='r'+(i+1)||r.marks!==1))throw Error('Invalid structured rubric');
 const allowed=hasExamWorking(response)?['r1','r2','r3']:[];
 const n=parseSGNumber(response?.answer);
 if(n!==null&&Number.isFinite(q.answer)&&Math.abs(n-q.answer)<=(q.tolerance??1e-9))allowed.push('r4');
 return allowed;
}
export function reviewStructured(q,selected,response={}){
 const allowed=structuredReviewEligibility(q,response);
 if(!Array.isArray(selected)||new Set(selected).size!==selected.length||selected.some(id=>!allowed.includes(id))||(allowed.includes('r4')&&!selected.includes('r4')))throw Error('Review criteria must match the submitted answer and working');
 return selected.length;
}
