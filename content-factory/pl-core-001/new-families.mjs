// PL-CORE-001 bounded representative families (experimental, development-only).
// At most two further families per brief: one SG P6 Standard algebra, one TH P3
// Thai-first time. Objective mapping is provisional and educator review is pending;
// no curriculum certification is claimed. Original wording throughout.

export const SG_ALGEBRA_ID='sg-p6-algebra-core';
export const SG_ALGEBRA_OBJECTIVE='Provisional SG P6 Standard algebra: evaluate an expression and solve a simple equation in one unknown';
export const TH_TIME_ID='th-p3-time-core';
export const TH_TIME_OBJECTIVE='Provisional TH P3 time word problems (2551/2560 working regime; indicator unmapped pending educator confirmation)';

// SG algebra: 4 templates x 50 = 200 items, integer answers, unit "number".
export function buildSgAlgebra(){
  const rows=[];
  for(let t=0;t<4;t++)for(let i=0;i<50;i++){
    let stem,answer,hint,solution;
    if(t===0){ // evaluate ax+b
      const a=2+(i%8),x=3+Math.floor(i/8),b=1+(i%7);
      stem=`If x = ${x}, find the value of ${a}x + ${b}.`;
      answer=a*x+b;hint=`Substitute x = ${x}, then multiply before adding.`;
      solution=`${a} × ${x} + ${b} = ${answer}`;
    }else if(t===1){ // solve ax+b=c
      const a=2+(i%7),x=4+Math.floor(i/7),b=2+(i%9),c=a*x+b;
      stem=`${a}x + ${b} = ${c}. Find x.`;
      answer=x;hint=`Subtract ${b} from both sides, then divide by ${a}.`;
      solution=`${a}x = ${c} − ${b} = ${c-b}; x = ${c-b} ÷ ${a} = ${x}`;
    }else if(t===2){ // solve ax-b=c
      const a=3+(i%6),x=5+Math.floor(i/6),b=1+(i%8),c=a*x-b;
      stem=`${a}x − ${b} = ${c}. Find x.`;
      answer=x;hint=`Add ${b} to both sides, then divide by ${a}.`;
      solution=`${a}x = ${c} + ${b} = ${c+b}; x = ${c+b} ÷ ${a} = ${x}`;
    }else{ // two-step word problem with unknown
      const a=2+(i%5),x=6+Math.floor(i/5),b=3+(i%6),c=a*x+b;
      stem=`A number is multiplied by ${a} and then ${b} is added. The result is ${c}. What is the number?`;
      answer=x;hint=`Work backwards: subtract ${b}, then divide by ${a}.`;
      solution=`(${c} − ${b}) ÷ ${a} = ${x}`;
    }
    if(!Number.isSafeInteger(answer)||answer<=0)throw Error('algebra domain');
    rows.push({id:`cf-sg-p6-algebra-core-v1-${t}-${i}`,stem,answer:String(answer),unit:'number',hint,solution,template:t});
  }
  return rows;
}

// Independent oracle: parses only the rendered stem.
export function sgAlgebraOracle(stem){
  let m;
  if((m=/^If x = (\d+), find the value of (\d+)x \+ (\d+)\.$/.exec(stem)))
    return Number(m[2])*Number(m[1])+Number(m[3]);
  if((m=/^(\d+)x \+ (\d+) = (\d+)\. Find x\.$/.exec(stem))){
    const a=Number(m[1]),b=Number(m[2]),c=Number(m[3]);
    if((c-b)%a!==0)throw Error('oracle non-integer');
    return (c-b)/a;
  }
  if((m=/^(\d+)x − (\d+) = (\d+)\. Find x\.$/.exec(stem))){
    const a=Number(m[1]),b=Number(m[2]),c=Number(m[3]);
    if((c+b)%a!==0)throw Error('oracle non-integer');
    return (c+b)/a;
  }
  if((m=/^A number is multiplied by (\d+) and then (\d+) is added\. The result is (\d+)\. What is the number\?$/.exec(stem))){
    const a=Number(m[1]),b=Number(m[2]),c=Number(m[3]);
    if((c-b)%a!==0)throw Error('oracle non-integer');
    return (c-b)/a;
  }
  throw Error('oracle stem');
}

const thTime=(h,m)=>String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+' น.';

// TH time v2 (Round 3 dedup): 4 templates x 50 = 200 items, 200 distinct stems, Thai-first, answer in minutes
// (template 3 answer in hours-and-minutes total minutes), unit "minute".
export function buildThTime(){
  const rows=[];
  const names=['มะลิ','ต้น','ฟ้า','นิด','แก้ว'];
  for(let t=0;t<4;t++)for(let i=0;i<50;i++){
    const name=names[i%names.length];
    let stem,answer,hint,solution;
    if(t===0){ // duration between two clock times, same morning
      const startH=7+(i%4),startM=(i*7)%60,dur=15+((i*11)%70);
      const endTotal=startH*60+startM+dur,endH=Math.floor(endTotal/60),endM=endTotal%60;
      stem=`กิจกรรมเริ่มเวลา ${thTime(startH,startM)} และจบเวลา ${thTime(endH,endM)} ใช้เวลาทั้งหมดกี่นาที`;
      answer=dur;hint='นับเวลาจากเวลาเริ่มถึงเวลาจบเป็นนาที';
      solution=`${thTime(endH,endM)} − ${thTime(startH,startM)} = ${dur} นาที`;
    }else if(t===1){ // end time expressed as minutes after the hour start
      const startH=8+(i%5),startM=(i*5)%45,dur=20+((i*13)%55);
      stem=`${name}เริ่มทำการบ้านเวลา ${thTime(startH,startM)} ใช้เวลา ${dur} นาที จะทำเสร็จกี่นาทีหลังจากเวลา ${thTime(startH,0)}`;
      answer=startM+dur;hint='นำนาทีที่เริ่มบวกกับเวลาที่ใช้';
      solution=`${startM} + ${dur} = ${answer} นาที`;
    }else if(t===2){ // hours+minutes to minutes; (h,m) pairs are distinct for
      // all 50 i (h block changes every 13, m step 7 is invertible mod 60),
      // so no duplicate rendered stems (Round 2: previously 170/200 unique).
      const h=1+Math.floor(i/13),m=(i*7)%60;
      stem=`${h} ชั่วโมง ${m} นาที เป็นเวลาทั้งหมดกี่นาที`;
      answer=h*60+m;hint='1 ชั่วโมงเท่ากับ 60 นาที';
      solution=`${h} × 60 + ${m} = ${answer} นาที`;
    }else{ // minutes to whole hours remainder: ask remaining minutes
      const total=65+((i*17)%180);
      stem=`${name}ใช้เวลาอ่านหนังสือ ${total} นาที คิดเป็น ${Math.floor(total/60)} ชั่วโมงกับอีกกี่นาที`;
      answer=total%60;hint='หารด้วย 60 แล้วดูเศษที่เหลือ';
      solution=`${total} = ${Math.floor(total/60)} × 60 + ${answer} นาที`;
    }
    if(!Number.isSafeInteger(answer)||answer<0)throw Error('time domain');
    rows.push({id:`cf-th-p3-time-core-v2-${t}-${i}`,stem,answer:String(answer),unit:'minute',hint,solution,template:t});
  }
  return rows;
}

// Independent oracle: parses only the rendered Thai stem.
export function thTimeOracle(stem){
  let m;
  if((m=/^กิจกรรมเริ่มเวลา (\d\d):(\d\d) น\. และจบเวลา (\d\d):(\d\d) น\. ใช้เวลาทั้งหมดกี่นาที$/.exec(stem)))
    return (Number(m[3])*60+Number(m[4]))-(Number(m[1])*60+Number(m[2]));
  if((m=/เริ่มทำการบ้านเวลา (\d\d):(\d\d) น\. ใช้เวลา (\d+) นาที จะทำเสร็จกี่นาทีหลังจากเวลา (\d\d):00 น\.$/.exec(stem))){
    if(m[1]!==m[4])throw Error('oracle hour mismatch');
    return Number(m[2])+Number(m[3]);
  }
  if((m=/^(\d+) ชั่วโมง (\d+) นาที เป็นเวลาทั้งหมดกี่นาที$/.exec(stem)))
    return Number(m[1])*60+Number(m[2]);
  if((m=/ใช้เวลาอ่านหนังสือ (\d+) นาที คิดเป็น (\d+) ชั่วโมงกับอีกกี่นาที$/.exec(stem))){
    const total=Number(m[1]);
    if(Math.floor(total/60)!==Number(m[2]))throw Error('oracle hour mismatch');
    return total%60;
  }
  throw Error('oracle stem');
}
