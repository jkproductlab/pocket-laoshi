import {weeklyAchievements} from './weekly.mjs';
// Local educational achievement ledger. Not currency, not a redemption balance.
import {dayKey,missionProgress} from './mission.mjs';
export const MISSION_POINTS=20;
const validDay=d=>{if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;const t=Date.parse(d+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===d};
export function loadPoints(raw){
 const out={schema:1,days:[]};try{const v=JSON.parse(raw);if(v?.schema!==1||!Array.isArray(v.days))return out;
 return {schema:1,days:[...new Set(v.days.filter(validDay))].sort()};
 }catch{return out}
}
export function serializePoints(ledger){return JSON.stringify({schema:1,days:ledger.days})}
export function pointsSummary(ledger,now=Date.now()){
 const days=ledger.days.filter(validDay),unique=new Set(days);
 return {points:unique.size*MISSION_POINTS+weeklyAchievements([...unique],now).points,learningDays:unique.size,today:unique.has(dayKey(now))?MISSION_POINTS:0};
}
export function awardMission(ledger,mission,now=Date.now()){
 const today=dayKey(now);
 if(!mission||mission.day!==today||!missionProgress(mission).complete||ledger.days.includes(today))return ledger;
 // Do not issue additional rewards when a device clock moves backwards.
 if(ledger.days.some(d=>d>today))return ledger;
 return {schema:1,days:[...ledger.days,today].sort()};
}
// Merge independent saved day events, so reloading does not re-award completed days.
export function mergePoints(a,b){return {schema:1,days:[...new Set([...a.days,...b.days].filter(validDay))].sort()}}
