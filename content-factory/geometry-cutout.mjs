import {buildBounded} from './bounded-family.mjs';
const outer=Array.from({length:9},(_,i)=>[24+4*i,18+2*i]);
const cutWidths=[6,8,10,12,14,16,18,20,22,24,56],cutHeights=[4,5,6,7,8,9,10,11,12,18,34];
export const family={
 id:'rectangular-corner-cutout-area',revision:1,country:'SG',curriculum:'2021-primary-cohort',grade:6,subject:'mathematics',locale:'en-SG',
 objective:'PL-001 P5/P6 L-shaped composite area',
 sourceIds:Array.from({length:9},(_,i)=>'sg-p6-geo-'+String(28+i).padStart(3,'0')),
 provenance:'Original Pocket LaoShi draft anchors; educational review and curriculum confirmation pending',
 cognitiveDemand:'procedural composite area',difficulty:'uncalibrated',marks:null,
 domain:{outer,cutWidths,cutHeights,unit:'cm',answerUnit:'cm²',corner:'top-right'}
};
export function* domain(){for(const [w,h] of outer)for(const x of cutWidths)for(const y of cutHeights)yield [w,h,x,y];}
export function evaluate(p){
 if(!Array.isArray(p)||p.length!==4||!p.every(Number.isSafeInteger))throw Error('invalid parameters');
 const [w,h,x,y]=p;
 if(!outer.some(q=>q[0]===w&&q[1]===h)||!cutWidths.includes(x)||!cutHeights.includes(y))throw Error('outside domain');
 if(x>=w||y>=h)return {reason:'cutout-not-strictly-contained'};
 const area=w*h-x*y;
 return {item:{id:'cf-sg-p6-cutout-area-v1-'+p.join('-'),parameters:p.slice(),status:'experimental-not-for-release',format:'numeric',
 stem:'A rectangular sheet is '+w+' cm wide and '+h+' cm high. A rectangle '+x+' cm wide and '+y+' cm high is removed from its top-right corner. Find the remaining area in cm².',
 answer:String(area),unit:'cm²',hint:'Find the area of the whole sheet, then subtract the area removed.',
 solution:{whole:w*h,removed:x*y,remaining:area,steps:[w+' × '+h+' = '+w*h+' cm²',x+' × '+y+' = '+x*y+' cm²',w*h+' − '+x*y+' = '+area+' cm²']},
 diagram:{kind:'lShape',width:w,height:h,cutWidth:x,cutHeight:y,unit:'cm',origin:'top-left',vertices:[[0,0],[w-x,0],[w-x,y],[w,y],[w,h],[0,h]],alt:'Rectangle '+w+' cm wide by '+h+' cm high with a '+x+' cm wide by '+y+' cm high top-right corner removed.'}}};
}
export const build=(seed='cf002b')=>buildBounded({family,domain:domain(),evaluate,seed});
