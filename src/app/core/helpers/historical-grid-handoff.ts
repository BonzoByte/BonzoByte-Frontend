import { Observable, catchError, defaultIfEmpty, defer, forkJoin, map, of, timeout } from 'rxjs';
import { dayAt, shiftDay } from '../i18n/archive-day-window';
import type { UserDayArchive } from '../i18n/user-day-archive';
import type { Match } from '../models/tennis.model';
import { announcedMatches, type AnnouncedFixtures } from './announced-grid';
import { reversePublicScore } from './provisional-match-result';

type Draw = AnnouncedFixtures['matches'][number];
type Final = [fixture: number, canonical: null, left: number, right: number, event: number, result: string, sets: string];
export interface HistoricalGridProof {
    day: string;
    // Deliberate allowlist: a missing row in the archive is NOT clearance.
    gridReview: { uniqueFinalDay: string; fixture: number; event: number; players: [number, number] };
    draw: Draw;
    before: { fixture: number; event: number; players: [number, number]; p: number;
        issued: string; publicAt: string; plannedStart: string };
    final: { day: string; observedAt: string; row: Final };
}

const id = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n > 0;
const instant = (s: string | null) => s && /Z$/.test(s) ? Date.parse(s) : NaN;

// Reject partials, retirements, impossible sets and trailing sets after the match was won.
function completeFinal(result: string, sets: string): boolean {
    if (!/^(?:2:[01]|[01]:2|3:[012]|[012]:3)$/.test(result) || sets.length > 49) return false;
    const final = result.split(':').map(Number), target = Math.max(...final), wins = [0, 0];
    for (const set of sets.split(' ')) {
        const m = /^([0-7]):([0-7])(?:\((0|[1-9]\d?)\))?$/.exec(set);
        if (!m || wins.includes(target)) return false;
        const a = +m[1], b = +m[2], hi = Math.max(a,b), lo = Math.min(a,b);
        if (!(hi === 6 && lo <= 4 || hi === 7 && (lo === 5 || lo === 6)) || (m[3] && lo !== 6)) return false;
        wins[a > b ? 0 : 1]++;
    }
    return wins[0] === final[0] && wins[1] === final[1];
}

function admittedRow(proof: HistoricalGridProof, now: number): Match | null {
    const { day, draw, before, final } = proof, g = draw.grid, f = g?.forecast;
    const review = proof.gridReview;
    if (!review || review.uniqueFinalDay !== day || !g || !f || final.day !== day) return null;
    const [tp, canonical, a, b, event, result, sets] = final.row;
    const [left,right] = g.players.map(x => x.id), [first,second] = before.players;
    if (![tp,event,a,b,left,right].every(id) || left === right || canonical !== null ||
        review.fixture !== tp || review.event !== event || review.players[0] !== left || review.players[1] !== right ||
        tp !== draw.id || event !== g.eventId || tp !== before.fixture || event !== before.event ||
        !(first === left && second === right || first === right && second === left) ||
        !(a === left && b === right || a === right && b === left)) return null;
    const p = first === left ? before.p : 1 - before.p;
    if (!(p > 0 && p < 1) || p === .5 || !Number.isFinite(f.p) || Math.abs(f.p - p) > 1e-12) return null;
    const issued = instant(before.issued), published = instant(before.publicAt), planned = instant(before.plannedStart);
    const start = instant(draw.start), observed = instant(final.observedAt);
    if (!(issued === instant(f.at) && issued <= published && published < Math.min(planned,start) &&
        Math.max(planned,start) < observed && observed <= now) ||
        dayAt(planned,'Europe/Zagreb') !== day || dayAt(start,'Europe/Zagreb') !== day || !completeFinal(result,sets)) return null;
    const [row] = announcedMatches({day,matches:[draw]},day);
    const score = {result,sets};
    // Only the daily grid gets an issued card and a provisional result. Do not
    // manufacture a canonical ID, finished result, ROI input or eligible match.
    return {...row, predictionEligible:false, calculationEligible:false,
        // The evidence clocks are scheduled times, not a verified match start.
        // Like other date-only history, keep the row in its source calendar bucket.
        plannedStartUtc:null, plannedStartKind:null,
        issuedGridPick:{p1:p, archivedWinner:null, publicFinal:a === left ? score : reversePublicScore(score)}};
}

type Identity = Pick<Match,'matchTPId'|'player1TPId'|'player2TPId'|'player1Name'|'player2Name'>;
const nameKey = (s: string | undefined) => (s ?? '').normalize('NFD').replace(/\p{M}/gu,'')
    .toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).sort().join(' ');
function conflicts(x: Identity, y: Identity): boolean {
    if (x.matchTPId === y.matchTPId) return true;
    // Names can veto a possible alias; never use them to join a forecast or award a grade.
    const side = (a:number|undefined,b:number|undefined,an:string|undefined,bn:string|undefined) =>
        id(a) && a === b || !!nameKey(an) && nameKey(an) === nameKey(bn);
    return side(x.player1TPId,y.player1TPId,x.player1Name,y.player1Name) && side(x.player2TPId,y.player2TPId,x.player2Name,y.player2Name) ||
        side(x.player1TPId,y.player2TPId,x.player1Name,y.player2Name) && side(x.player2TPId,y.player1TPId,x.player2Name,y.player1Name);
}

/** An optional historical read may fail; it must never replace or hide the canonical day. */
export function historicalGridHandoff(data: UserDayArchive, day: string,
    proofs: readonly HistoricalGridProof[], readDay: (d: string) => Observable<Match[]>, now = Date.now()): Observable<UserDayArchive> {
    const today = dayAt(now,'Europe/Zagreb');
    if (day >= today || data.missingDays.length || !data.matches.length) return of(data);
    const candidates = proofs.filter(x => x.day === day && data.archiveDays.includes(x.day)).flatMap(x => {
        const row = admittedRow(x,now);
        if (!row || proofs.filter(other => {
            if (other.final.row[0] === row.matchTPId) return true;
            if (!other.draw.grid) return false;
            const [a,b] = other.draw.grid.players;
            return conflicts(row,{matchTPId:other.draw.id,player1TPId:a.id,player2TPId:b.id,
                player1Name:other.draw.names[0],player2Name:other.draw.names[1]});
        }).length !== 1) return [];
        return [{day:x.day,row}];
    });
    if (!candidates.length) return of(data);
    // The projected user-day omits some canonical rows. Inspect full source
    // buckets on either side as well, including reversed/rescheduled pairings.
    const guardDays = [...new Set(candidates.flatMap(x=>[shiftDay(x.day,-1),x.day,shiftDay(x.day,1)]))];
    return forkJoin(guardDays.map(d=>defer(()=>readDay(d)).pipe(timeout(8000)))).pipe(map(buckets=>{
        if (buckets.some(rows=>!rows.length || rows.some(m=>!id(m.matchTPId) || !id(m.player1TPId) || !id(m.player2TPId)))) return data;
        const canonical = [...data.matches,...buckets.flat()];
        const extras = candidates.map(x=>x.row).filter(row=>!canonical.some(m=>conflicts(row,m)));
        return extras.length ? {...data,matches:[...data.matches,...extras]} : data;
    }), defaultIfEmpty(data), catchError(()=>of(data)));
}
