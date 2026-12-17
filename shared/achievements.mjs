// Permanent local milestones derived from completed mission days; no streak penalties.
import {pointsSummary} from './points.mjs';
import {weeklyAchievements} from './weekly.mjs';
export const BADGES=Object.freeze([
 {id:'first-steps',metric:'days',target:1},
 {id:'consistent-learner',metric:'days',target:5},
 {id:'weekly-champion',metric:'weeks',target:1},
 {id:'learning-habit',metric:'days',target:30},
 {id:'learning-star',metric:'points',target:1000}
].map(Object.freeze));
export function achievementProgress(ledger,now=Date.now()){
 const p=pointsSummary(ledger,now),w=weeklyAchievements(ledger.days,now);
 const values={days:p.learningDays,weeks:w.earnedWeeks,points:p.points};
 return BADGES.map(b=>({...b,value:Math.min(values[b.metric],b.target),earned:values[b.metric]>=b.target}));
}
