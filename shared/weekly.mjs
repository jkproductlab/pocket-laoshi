// Calendar-week goals from distinct completed local mission days; no streak penalties.
import {dayKey} from './mission.mjs';
export const WEEK_GOAL=5;
export const WEEK_POINTS=50;
export function weekStart(day){
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return null;
 const d=new Date(day+'T00:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==day)return null;
 d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));
 return d.toISOString().slice(0,10);
}
export function weeklyAchievements(days,now=Date.now()){
 const today=dayKey(now),groups=new Map();
 for(const day of new Set(days)){const week=weekStart(day);if(week===null||day>today)continue;if(!groups.has(week))groups.set(week,new Set());groups.get(week).add(day)}
 const start=weekStart(today),completed=groups.get(start)??new Set(),weeks=[...groups].filter(([,ds])=>ds.size>=WEEK_GOAL).map(([w])=>w).sort();
 const dates=Array.from({length:7},(_,i)=>{const d=new Date(start+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+i);return d.toISOString().slice(0,10)});
 return {week:start,days:completed.size,goal:WEEK_GOAL,complete:completed.size>=WEEK_GOAL,bonus:completed.size>=WEEK_GOAL?WEEK_POINTS:0,earnedWeeks:weeks.length,points:weeks.length*WEEK_POINTS,dates:dates.map(date=>({date,completed:completed.has(date)}))};
}
