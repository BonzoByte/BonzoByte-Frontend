import type { Match } from '../models/tennis.model';

export function knownSurface(surface?: string): string | null {
    const key = surface?.trim().toLowerCase();
    return key && ['clay', 'grass', 'hard', 'carpet'].includes(key) ? key : null;
}

export interface SurfaceRecord { wins: number; losses: number; count: number }

/** Snapshot at the start of the fixture day; archived starts do not establish finish times. */
export function lastFiveOnSurface(rows: readonly Match[], player: number, before: string, fixture: number, surface: string): SurfaceRecord {
    const completed = rows.filter(m => knownSurface(m.surface) === surface && m.calculationEligible !== false &&
        (!m.qualityStatus || ['Validated', 'Incomplete'].includes(m.qualityStatus)) &&
        Number.isSafeInteger(m.matchTPId) && m.matchTPId > 0 &&
        /^\d{4}-\d{2}-\d{2}(?:T|$)/.test(m.dateTime ?? '') &&
        !/\b(?:w\s*\/?\s*o|walkover|ret(?:ired|irement)?|def(?:ault(?:ed)?)?|abandoned)\b/i.test(m.resultDetails ?? ''));
    const last = fixtureForm(completed, player, before, fixture)
        .sort((a,b) => b.match.dateTime.localeCompare(a.match.dateTime) || b.id-a.id)
        .slice(0,5);
    const wins = last.filter(row => row.won).length;
    return { wins, losses: last.length-wins, count: last.length };
}

/** Use completed, scored days strictly before the fixture (same-day order is not reliable).
 * Scores below are always oriented to the player whose form is being shown. */
export function fixtureForm(rows: readonly Match[], player: number, before: string, fixture: number) {
    const seen=new Set<number>();
    return rows.flatMap(m=>{
        const date=m.dateTime?.slice(0,10), a=m.player1TPId===player, b=m.player2TPId===player;
        const score=/^([0-3]):?([0-3])$/.exec(String(m.result??'').trim());
        if(!m.isFinished||!date||date>=before||!score||a===b||m.matchTPId===fixture||seen.has(m.matchTPId))return [];
        const x=Number(score[a?1:2]),y=Number(score[a?2:1]);
        if(Math.max(x,y)<2||x===y)return [];
        seen.add(m.matchTPId);
        return [{match:m,id:m.matchTPId,date,opponent:a?m.player2Name:m.player1Name,opponentId:a?m.player2TPId:m.player1TPId,
            won:x>y,score:x+':'+y}];
    }).sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
}
