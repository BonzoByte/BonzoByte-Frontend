import type { Match } from '../models/tennis.model';
import type { PlayerTsHistoryRaw, PlayerTsHistoryPointRaw } from '../models/player-details.model';

export const modes = ['M','SM','GSM'] as const;
export type Mode = typeof modes[number];
export const surfaces = { ALL: '', S1: 'carpet', S2: 'clay', S3: 'grass', S4: 'hard' } as const;
export type Scope = keyof typeof surfaces;

// The same Gaussian performance model used for the WP curves in Match Details.
export function ratingProbability(mu1:number, sd1:number, mu2:number, sd2:number):number {
  const beta = 4.1666666667;
  const x = (mu1-mu2) / Math.sqrt(2*beta*beta+sd1*sd1+sd2*sd2) / Math.SQRT2;
  if (!x) return 0.5;
  const t = 1 / (1 + 0.3275911*Math.abs(x));
  const erf = 1 - (((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x);
  return (1 + Math.sign(x)*erf)/2;
}

export function comparisonName(name:string):string {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/ł/g,'l');
}

export function snapshot(id:number, history:PlayerTsHistoryRaw|null, matches:Match[], scope:Scope, before:string, today:string) {
  // Dates in older draws may be day- or week-precision. Never infer a start time.
  const allowed = (day:string) => /^\d{4}-\d{2}-\d{2}$/.test(day) && (before ? day < before : day <= today);
  const points: Partial<Record<Mode,PlayerTsHistoryPointRaw>> = {};
  for (const mode of modes) {
    if (!history || history.p !== id) continue;
    for (const point of history.s[`${mode}_${scope}`] ?? []) {
      const day = point?.d?.slice(0,10);
      if (!day || !allowed(day) || !Number.isFinite(point.t) || !Number.isFinite(point.s) || point.s <= 0) continue;
      // Same-day order is the producer's order, not the external match ID.
      if (!points[mode] || day >= points[mode]!.d.slice(0,10)) points[mode] = point;
    }
  }
  let wins=0, losses=0;
  const tours=new Set<string>(), seen=new Set<number>();
  for (const m of matches) {
    if (!allowed(m.dateTime?.slice(0,10) ?? '') || !m.isFinished || m.calculationEligible !== true ||
        (m.player1TPId!==id && m.player2TPId!==id) || !Number.isSafeInteger(m.matchTPId) || seen.has(m.matchTPId)) continue;
    const score=String(m.result??'').trim().match(/^([0-3])\s*[:\-]?\s*([0-3])$/);
    if(!score || !/^(20|21|30|31|32|02|12|03|13|23)$/.test(score[1]+score[2])) continue;
    seen.add(m.matchTPId);
    tours.add(m.tournamentTypeName?.trim().toUpperCase() || '?');
    if (scope!=='ALL' && m.surface?.trim().toLowerCase()!==surfaces[scope]) continue;
    if ((score[1]>score[2]) === (m.player1TPId===id)) wins++; else losses++;
  }
  const tour=tours.size===1 ? [...tours][0] : null;
  return { id, points, wins, losses, tour: tour==='ATP'||tour==='WTA' ? tour : null };
}
export type Snapshot = ReturnType<typeof snapshot>;
export function compareSnapshots(a:Snapshot,b:Snapshot,mode:Mode):number|null {
  const left=a.points[mode], right=b.points[mode];
  return a.id!==b.id && a.tour && a.tour===b.tour && left && right
    ? ratingProbability(left.t,left.s,right.t,right.s) : null;
}
