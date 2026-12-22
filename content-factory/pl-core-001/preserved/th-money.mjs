// PL-CORE-001 preserved copy: TH CF012.3F at ce475098ea4ce32250c5137d88f2c2796be0d005 (dev/pl-cf-012-th-money). Only canonical-ledger import path adjusted. Pin 1319701b40bb145ba90fe7299c3228d87aa891a44dbd97c01d17b57b4a5bdbdf.
import {buildCanonicalLedger} from '../../canonical-ledger.mjs';
export const thMoneyId='th-p3-money';
export const thMoneyObjective='Provisional TH P3 ค 2.1 ป.3/1 money word problems (2551/2560)';
export function buildThMoney(){
 const status='experimental-not-for-release';
 const domain=[];
 for(let t=0;t<4;t++)for(let i=0;i<10;i++)for(let j=0;j<5;j++)domain.push([t,i,j]);
 return buildCanonicalLedger({family:{id:thMoneyId,revision:1,objective:thMoneyObjective,status},domain,seed:'cf012-th',evaluate:parameters=>{
 const [t,i,j]=parameters;
 const a=21+7*i,b=8+3*j;
 const paid=a+b<100?100:200;
 const names=['มะลิ','ต้น','ฟ้า','นิด','แก้ว'];
 const name=names[(i+j)%names.length];
 let stem,answer,hint,solution;
 if(t===0){
 stem=name+'ซื้อสมุดราคา '+a+' บาท และดินสอราคา '+b+' บาท ต้องจ่ายเงินทั้งหมดกี่บาท';
 answer=a+b;hint='นำราคาสินค้าทั้งสองอย่างมาบวกกัน';solution=a+' + '+b+' = '+answer+' บาท';
 }else if(t===1){
 stem=name+'ซื้อสมุดราคา '+a+' บาท และดินสอราคา '+b+' บาท จ่ายเงิน '+paid+' บาท จะได้รับเงินทอนกี่บาท';
 answer=paid-a-b;hint='หาราคารวมก่อน แล้วนำเงินที่จ่ายมาลบด้วยราคารวม';solution=paid+' − ('+a+' + '+b+') = '+answer+' บาท';
 }else if(t===2){
 const saved=150+11*i;
 stem=name+'มีเงิน '+saved+' บาท ซื้อหนังสือราคา '+(a+b)+' บาท จะเหลือเงินกี่บาท';
 answer=saved-a-b;hint='นำเงินที่มีมาลบด้วยราคาหนังสือ';solution=saved+' − '+(a+b)+' = '+answer+' บาท';
 }else{
 stem='สมุดราคา '+a+' บาท ดินสอราคา '+b+' บาท สมุดแพงกว่าดินสอกี่บาท';
 answer=a-b;hint='นำราคาที่มากกว่าลบด้วยราคาที่น้อยกว่า';solution=a+' − '+b+' = '+answer+' บาท';
 }
 if(!Number.isSafeInteger(answer)||answer<=0)throw Error('invalid money domain');
 return {item:{id:'cf-th-p3-money-v1-'+parameters.join('-'),parameters,status,format:'numeric',unit:'THB',stem,answer:String(answer),hint,solution}};
 }});
}
