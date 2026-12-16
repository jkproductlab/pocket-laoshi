'use strict';
const $=id=>document.getElementById(id);
const bank=[];
function add(topic,i,q,a,h,s){bank.push({id:topic+'-'+i,topic,q,a,h,s});}
for(let i=1;i<=10;i++){
let p=10*(i+2),d=10+i*2;add('Percentage',i,'A bag costs $'+p+'. A '+d+'% discount applies. What is the sale price in dollars?',p*(100-d)/100,'Find the discount first.',p+' × '+d+'/100 = '+p*d/100+' dollars discount. Subtract from '+p+' to get '+p*(100-d)/100+'.');
let n=8*(i+5);add('Fractions',i,'A tank has '+n+' litres. Three eighths is used. How many litres remain?',n*5/8,'Find the remaining fraction.', '1 − 3/8 = 5/8. '+n+' × 5/8 = '+n*5/8+'.');
let u=i+3;add('Ratio',i,'Boys and girls are in the ratio 3:5. There are '+8*u+' students. How many boys?',3*u,'Find one unit.','8 units = '+8*u+'. One unit = '+u+'. Three units = '+3*u+'.');
let v=20+i*5,t=i+1;add('Speed',i,'A car travels at '+v+' km/h for '+t+' hours. Find the distance in km.',v*t,'Use speed and time.',v+' × '+t+' = '+v*t+' km.');
let l=i+8,w=i+3;add('Area and perimeter',i,'A rectangle is '+l+' cm long and '+w+' cm wide. Find its area in square cm.',l*w,'Multiply length by width.',l+' × '+w+' = '+l*w+' square cm.');
add('Volume',i,'A cuboid measures '+l+' cm by '+w+' cm by 4 cm. Find its volume in cubic cm.',l*w*4,'Multiply all three dimensions.',l+' × '+w+' × 4 = '+l*w*4+'.');
add('Average',i,'Find the average of '+(i+2)+', '+(i+5)+' and '+(i+8)+'.',i+5,'Add then divide by three.','Sum = '+(3*i+15)+'. Divide by 3 = '+(i+5)+'.');
add('Algebra',i,'Solve 3x + 7 = '+(3*i+7)+'. Find x.',i,'Subtract 7 from both sides.','3x = '+3*i+'. Divide by 3: x = '+i+'.');
add('Decimals',i,'Calculate '+(i+0.25)+' + 2.5.',i+2.75,'Align decimal points.',(i+0.25)+' + 2.50 = '+(i+2.75)+'.');
let angle=20+5*i;add('Angles',i,'Two angles in a triangle are '+angle+'° and 65°. Find the third angle in degrees.',115-angle,'Angles in a triangle total 180°.', '180 − '+angle+' − 65 = '+(115-angle)+'°.');
}
if(bank.length!==100||new Set(bank.map(q=>q.id)).size!==100||bank.some(q=>!Number.isFinite(q.a)||!q.s))throw Error('Invalid question bank');
let history={};try{history=JSON.parse(localStorage.getItem('pocket-laoshi-v1')||'{}')||{}}catch{}
let queue=[],answers=[],pos=0,mode='',timer=null,deadline=0,marked=false;
function save(){try{localStorage.setItem('pocket-laoshi-v1',JSON.stringify(history))}catch{}}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function screen(id){for(const s of ['home','quiz','results'])$(s).hidden=s!==id}
function stats(){const h=Object.values(history);$('stats').textContent=h.length+' / 100 questions attempted · '+h.filter(x=>x.correct).length+' currently correct'}
function start(m){mode=m;let pool=m==='revision'?bank.filter(q=>history[q.id]&&!history[q.id].correct):m==='exam'?bank:bank.filter(q=>$('topic').value==='All topics'||q.topic===$('topic').value);if(!pool.length){alert('No mistakes to revise yet. Try practice first.');return}queue=shuffle(pool).slice(0,m==='exam'?20:10);answers=[];pos=0;deadline=Date.now()+1800000;screen('quiz');render();if(m==='exam')timer=setInterval(tick,1000)}
function tick(){let sec=Math.max(0,Math.ceil((deadline-Date.now())/1000));$('status').textContent='Mock exam · '+(pos+1)+' / '+queue.length+' · '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');if(!sec)finish()}
function render(){marked=false;let q=queue[pos];$('status').textContent=mode+' · '+(pos+1)+' / '+queue.length;if(mode==='exam')tick();$('progress').style.width=((pos+1)/queue.length*100)+'%';$('question').textContent=q.q;$('answer').value='';$('answer').disabled=false;$('feedback').textContent='';$('feedback').className='';$('answer').className='';$('hint').hidden=mode==='exam';$('check').hidden=false;$('check').textContent=mode==='exam'?'Save and continue':'Check answer';$('next').hidden=true}
function record(){let q=queue[pos],value=$('answer').valueAsNumber,correct=Math.abs(value-q.a)<1e-8;answers.push({q,value,correct});history[q.id]={correct};save();return correct}
function advance(){pos++;if(pos>=queue.length)finish();else render()}
function finish(){clearInterval(timer);timer=null;screen('results');$('score').textContent=answers.filter(a=>a.correct).length+' / '+queue.length+' correct ('+answers.length+' answered)';$('review').replaceChildren();for(const q of queue){let a=answers.find(x=>x.q.id===q.id);let p=document.createElement('p');p.className='review '+(a?(a.correct?'correct':'incorrect'):'');p.textContent=(a?(a.correct?'✓ Correct':'✗ Incorrect')+' · Your answer: '+a.value:'Unanswered')+' — '+q.q+' Answer: '+q.a+'. '+q.s;$('review').append(p)}stats()}
$('answerform').onsubmit=e=>{e.preventDefault();if(marked)return;if(mode==='exam'&&Date.now()>=deadline){finish();return}let correct=record();if(mode==='exam'){advance();return}marked=true;$('answer').disabled=true;$('check').hidden=true;$('hint').hidden=true;$('next').hidden=false;const feedback=$('feedback');feedback.className=correct?'correct':'incorrect';$('answer').className=feedback.className;const heading=document.createElement('strong');heading.textContent=correct?'✓ Correct!':'✗ Incorrect — keep practising';const detail=document.createElement('div');detail.textContent=(correct?'':'Correct answer: '+queue[pos].a+'\n')+'Worked solution:\n'+queue[pos].s;feedback.replaceChildren(heading,detail);feedback.scrollIntoView({block:'nearest',behavior:'auto'})};
$('hint').onclick=()=>{$('feedback').className='';$('feedback').textContent='Hint: '+queue[pos].h};$('next').onclick=advance;$('finish').onclick=()=>{if(confirm('End this session and see results?'))finish()};$('back').onclick=()=>screen('home');$('practice').onclick=()=>start('practice');$('exam').onclick=()=>start('exam');$('revision').onclick=()=>start('revision');for(const t of ['All topics',...new Set(bank.map(q=>q.topic))]){let o=document.createElement('option');o.textContent=t;$('topic').append(o)}stats();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
