'use strict';
const $=id=>document.getElementById(id);
const bank=[];
function add(topic,i,q,a,h,s){bank.push({id:topic+'-'+i,topic,q,a,h,s});}
for(let i=1;i<=10;i++){
let n=10000+i*1234;add('จำนวนนับ',i,'เลขโดดในหลักหมื่นของ '+n+' คือเลขอะไร',Math.floor(n/10000),'ดูหลักที่ห้าจากขวา',n+' มีเลข '+Math.floor(n/10000)+' อยู่ในหลักหมื่น');
let a=123+i*32,b=215+i*14;add('การบวก',i,'จงหาผลบวก '+a+' + '+b,a+b,'บวกตามค่าประจำหลัก',a+' + '+b+' = '+(a+b));
add('การลบ',i,'จงหาผลลบ '+(a+b)+' − '+b,a,'ลบตามค่าประจำหลัก',(a+b)+' − '+b+' = '+a);
let m=i+2;add('การคูณ',i,'มีสมุด '+m+' แพ็ก แพ็กละ 6 เล่ม มีสมุดทั้งหมดกี่เล่ม',m*6,'คูณจำนวนแพ็กด้วยจำนวนสมุดต่อแพ็ก',m+' × 6 = '+m*6+' เล่ม');
add('การหาร',i,'แบ่งลูกอม '+m*8+' เม็ด ให้เด็ก 8 คนเท่า ๆ กัน แต่ละคนได้กี่เม็ด',m,'หารด้วยจำนวนเด็ก',m*8+' ÷ 8 = '+m+' เม็ด');
let d=i+3;add('เศษส่วน',i,'พิซซ่าแบ่งเป็น '+d+' ชิ้นเท่า ๆ กัน กินไป 2 ชิ้น เศษส่วนของพิซซ่าที่เหลือมีตัวเศษเท่าไร (ใช้ตัวส่วน '+d+')',d-2,'นับจำนวนชิ้นที่เหลือ',d+' − 2 = '+(d-2)+' ดังนั้นเหลือ '+(d-2)+'/'+d);
add('แบบรูปของจำนวน',i,'จงเติมจำนวนถัดไป: '+i+', '+(i+5)+', '+(i+10)+', '+(i+15)+', …',i+20,'หาผลต่างของจำนวนที่ติดกัน',(i+15)+' + 5 = '+(i+20));
let price=10+i*5;add('เงิน',i,'มีเงิน 100 บาท ซื้อขนมราคา '+price+' บาท เหลือเงินกี่บาท',100-price,'นำเงินที่มีลบราคาขนม','100 − '+price+' = '+(100-price)+' บาท');
add('เวลา',i,i+' ชั่วโมง เท่ากับกี่นาที',i*60,'1 ชั่วโมงมี 60 นาที',i+' × 60 = '+i*60+' นาที');
add('ความยาว',i,i+' เมตร 25 เซนติเมตร เท่ากับกี่เซนติเมตร',i*100+25,'1 เมตรมี 100 เซนติเมตร',i+' × 100 + 25 = '+(i*100+25)+' เซนติเมตร');
add('น้ำหนัก',i,i+' กิโลกรัม เท่ากับกี่กรัม',i*1000,'1 กิโลกรัมมี 1,000 กรัม',i+' × 1000 = '+i*1000+' กรัม');
add('ปริมาตรและความจุ',i,i+' ลิตร เท่ากับกี่มิลลิลิตร',i*1000,'1 ลิตรมี 1,000 มิลลิลิตร',i+' × 1000 = '+i*1000+' มิลลิลิตร');
let s=i%2?3:4;add('รูปเรขาคณิต',i,'รูป'+(s===3?'สามเหลี่ยม':'สี่เหลี่ยม')+' จำนวน '+i+' รูปที่แยกจากกัน มีด้านรวมกันกี่ด้าน',s*i,'นับด้านของหนึ่งรูปแล้วคูณจำนวนรูป',s+' × '+i+' = '+s*i+' ด้าน');
add('การอ่านข้อมูล',i,'วันจันทร์ขายผลไม้ '+a+' ผล วันอังคารขาย '+b+' ผล สองวันขายรวมกี่ผล',a+b,'รวมจำนวนของทั้งสองวัน',a+' + '+b+' = '+(a+b)+' ผล');
add('โจทย์ปัญหา',i,'มีดินสอ '+m*5+' แท่ง แจกไป '+m+' แท่ง แล้วซื้อเพิ่ม 3 แท่ง ตอนนี้มีกี่แท่ง',m*4+3,'ลบจำนวนที่แจกก่อน แล้วบวกจำนวนที่ซื้อ',m*5+' − '+m+' + 3 = '+(m*4+3)+' แท่ง');
}
if(bank.length!==150||new Set(bank.map(q=>q.id)).size!==150||bank.some(q=>!Number.isFinite(q.a)||!q.s))throw Error('Invalid question bank');
let history={};try{history=JSON.parse(localStorage.getItem('pocket-laoshi-th-v1')||'{}')||{}}catch{}
let queue=[],answers=[],pos=0,mode='',timer=null,deadline=0,marked=false;
function save(){try{localStorage.setItem('pocket-laoshi-th-v1',JSON.stringify(history))}catch{}}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function screen(id){for(const s of ['home','quiz','results'])$(s).hidden=s!==id}
function stats(){const h=Object.values(history);$('stats').textContent=h.length+' / 150 ข้อที่ทำแล้ว · '+h.filter(x=>x.correct).length+' ข้อที่ตอบถูกล่าสุด'}
function start(m){mode=m;let pool=m==='revision'?bank.filter(q=>history[q.id]&&!history[q.id].correct):m==='exam'?bank:bank.filter(q=>$('topic').value==='ทุกหัวข้อ'||q.topic===$('topic').value);if(!pool.length){alert('ยังไม่มีข้อผิดให้ทบทวน ลองฝึกทำโจทย์ก่อน');return}queue=shuffle(pool).slice(0,m==='exam'?20:10);answers=[];pos=0;deadline=Date.now()+1800000;screen('quiz');render();if(m==='exam')timer=setInterval(tick,1000)}
function tick(){let sec=Math.max(0,Math.ceil((deadline-Date.now())/1000));$('status').textContent='ข้อสอบจำลอง · '+(pos+1)+' / '+queue.length+' · '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');if(!sec)finish()}
function render(){marked=false;let q=queue[pos];$('status').textContent=({practice:'ฝึกทำโจทย์',revision:'ทบทวน',exam:'ข้อสอบจำลอง'}[mode])+' · '+(pos+1)+' / '+queue.length;if(mode==='exam')tick();$('progress').style.width=((pos+1)/queue.length*100)+'%';$('question').textContent=q.q;$('answer').value='';$('answer').disabled=false;$('feedback').textContent='';$('feedback').className='';$('answer').className='';$('hint').hidden=mode==='exam';$('check').hidden=false;$('check').textContent=mode==='exam'?'บันทึกและไปต่อ':'ตรวจคำตอบ';$('next').hidden=true}
function record(){let q=queue[pos],value=$('answer').valueAsNumber,correct=Math.abs(value-q.a)<1e-8;answers.push({q,value,correct});history[q.id]={correct};save();return correct}
function advance(){pos++;if(pos>=queue.length)finish();else render()}
function finish(){clearInterval(timer);timer=null;screen('results');$('score').textContent=answers.filter(a=>a.correct).length+' / '+queue.length+' ข้อถูก ('+answers.length+' ข้อที่ตอบแล้ว)';$('review').replaceChildren();for(const q of queue){let a=answers.find(x=>x.q.id===q.id);let p=document.createElement('p');p.className='review '+(a?(a.correct?'correct':'incorrect'):'');p.textContent=(a?(a.correct?'✓ ถูกต้อง':'✗ ไม่ถูกต้อง')+' · คำตอบของคุณ: '+a.value:'ไม่ได้ตอบ')+' — '+q.q+' คำตอบ: '+q.a+'. '+q.s;$('review').append(p)}stats()}
$('answerform').onsubmit=e=>{e.preventDefault();if(marked)return;if(mode==='exam'&&Date.now()>=deadline){finish();return}let correct=record();if(mode==='exam'){advance();return}marked=true;$('answer').disabled=true;$('check').hidden=true;$('hint').hidden=true;$('next').hidden=false;const feedback=$('feedback');feedback.className=correct?'correct':'incorrect';$('answer').className=feedback.className;const heading=document.createElement('strong');heading.textContent=correct?'✓ ถูกต้อง!':'✗ ยังไม่ถูกต้อง ลองฝึกต่อไปนะ';const detail=document.createElement('div');detail.textContent=(correct?'':'คำตอบที่ถูกต้อง: '+queue[pos].a+'\n')+'วิธีทำ:\n'+queue[pos].s;feedback.replaceChildren(heading,detail);feedback.scrollIntoView({block:'nearest',behavior:'auto'})};
$('hint').onclick=()=>{$('feedback').className='';$('feedback').textContent='คำใบ้: '+queue[pos].h};$('next').onclick=advance;$('finish').onclick=()=>{if(confirm('จบการทำแบบฝึกหัดและดูผลหรือไม่?'))finish()};$('back').onclick=()=>screen('home');$('practice').onclick=()=>start('practice');$('exam').onclick=()=>start('exam');$('revision').onclick=()=>start('revision');for(const t of ['ทุกหัวข้อ',...new Set(bank.map(q=>q.topic))]){let o=document.createElement('option');o.textContent=t;$('topic').append(o)}stats();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
