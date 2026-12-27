import type { Match } from '../models/tennis.model';
import type { MatchDetailsRaw } from '../models/match-details.model';

/** Daily display only. Never feed an archive supplement into scoring or stored predictions. */
export function archiveSimulation(match: Partial<Match>): number | undefined {
    const raw = /;(?:simulation|wpnn-display|wpnn-original)-v4\.9=(0\.\d+(?:e-\d+)?)$/.exec(match.qualityReason ?? '')?.[1];
    const value = Number(raw);
    return value > 0 && value < 1 ? value : undefined;
}

export function dailyOrientation(m: Partial<Match>, d: MatchDetailsRaw): 0 | 1 | -1 {
    if (!d || !m.matchTPId || d.m001 !== m.matchTPId || !m.tournamentEventTPId || d.t?.t01 !== m.tournamentEventTPId ||
        !m.player1TPId || !m.player2TPId || m.player1TPId === m.player2TPId) return 0;
    if (d.m004 === m.player1TPId && d.m005 === m.player2TPId) return 1;
    return d.m004 === m.player2TPId && d.m005 === m.player1TPId ? -1 : 0;
}

/** Mirror the grid's v4.9 supplement on the detail header's player axis. */
export function dailySupplement(m: Partial<Match>, d: MatchDetailsRaw) {
    const axis = dailyOrientation(m, d);
    const p = archiveSimulation(m);
    if (!axis || m.locked || p == null || !m.dateTime || m.dateTime.slice(0, 10) !== d.m003?.slice(0, 10)) return null;
    return {
        pair: (axis === 1 ? [p, 1 - p] : [1 - p, p]) as [number, number],
        retrospective: !m.qualityReason?.includes(';wpnn-original-v4.9='),
    };
}

/** A guarded, independent annual input receipt can survive after the daily
 * forecast is no longer available. This check grants no publication status. */
export function retainedAnnualInputs(m: Partial<Match>, d: MatchDetailsRaw, receipt: {
    day: string; id: number; event: number; players: number[]; stamp: string; p: number;
    n: NonNullable<MatchDetailsRaw['n']>; kind?: string;
}): boolean {
    const n = receipt.n;
    const pair = (a?: number, b?: number) => (a === d.m004 && b === d.m005) || (a === d.m005 && b === d.m004);
    return !!dailyOrientation(m,d) && !m.locked && !receipt.kind && !d.n && !d['rally49Details'] &&
        d.m003?.slice(0,10) === receipt.day && m.dateTime?.slice(0,10) === receipt.day &&
        receipt.id === d.m001 && receipt.event === d.t?.t01 && receipt.players.length === 2 &&
        pair(receipt.players[0], receipt.players[1]) && pair(n?.axis?.leftPlayerTPId, n?.axis?.rightPlayerTPId) &&
        receipt.p > 0 && receipt.p < 1 && (receipt.stamp === 'display' || Number.isFinite(Date.parse(receipt.stamp))) &&
        /^annual-161-v1:(ATP|WTA):20\d\d$/.test(n?.v ?? '') && !!n.warning && n.c === 161 &&
        !!n.f?.a && Object.keys(n.f.a).length === 161;
}

const COMPONENTS = ['Blend43','Blend44','Selective45','Surface46','Level47','Experience48'] as const;

/** A separate consensus record, never an old 161-input vector or a grading source. */
export function consensusRecord(d: MatchDetailsRaw) {
    const v = d['rally49Details'];
    if (v?.schema !== 'rally49.consensus-inputs.v1' || v.gradingAllowed !== false ||
        !['annual','stored','display'].includes(v.kind) || v.match !== d.m001 || v.event !== d.t?.t01 ||
        !v.day || v.day !== d.m003?.slice(0,10) || !d.m004 || !d.m005 || d.m004 === d.m005 ||
        !((v.left === d.m004 && v.right === d.m005) || (v.left === d.m005 && v.right === d.m004))) return null;
    const valid = (p: number) => Number.isFinite(p) && p >= 0 && p <= 1;
    if (!valid(v.probabilityLeft) || v.probabilityLeft === 0 || v.probabilityLeft === 1 ||
        !v.inputs || Object.keys(v.inputs).length !== COMPONENTS.length ||
        !COMPONENTS.every(k => valid(v.inputs[k]))) return null;
    const pair = (p: number): [number, number] => v.left === d.m004 ? [p, 1-p] : [1-p, p];
    return {
        probabilities: pair(v.probabilityLeft),
        note: v.kind === 'stored' ? 'predictionTrace.unknown' : 'predictionTrace.retrospective',
        rows: COMPONENTS.map(name => ({ name, pair: pair(v.inputs[name]) }))
    };
}

/** Use the daily row as the identity for the normal details renderer. Never
 * manufacture archive-only statistics, market prices or neural-network inputs. */
export function dailyMatchDetails(m:Partial<Match>):MatchDetailsRaw|null {
    const a=m.player1TPId,b=m.player2TPId,e=m.tournamentEventTPId,id=m.matchTPId;
    if(!a||!b||a===b||!e||!id||![a,b,e,id].every(n=>Number.isSafeInteger(n)&&n>0)||
        !m.dateTime||!m.player1Name||!m.player2Name)return null;
    const player=(side:1|2)=>({p01:side===1?a:b,p02:(side===1?m.player1Name:m.player2Name)!,
        p03:(side===1?m.player1CountryTPId:m.player2CountryTPId)??0,p07:0,
        p04:(side===1?m.player1CountryISO3:m.player2CountryISO3)??'',
        p05:(side===1?m.player1CountryISO2:m.player2CountryISO2)??'',
        p06:(side===1?m.player1CountryFull:m.player2CountryFull)??''});
    return {m001:id,m003:m.dateTime,m004:a,m005:b,
        m006:Number(m.player1Rank)||undefined,m007:Number(m.player2Rank)||undefined,m008:m.player1Seed,m009:m.player2Seed,
        m010:m.result||'',m011:m.resultDetails||'',isFinished:m.isFinished===true,m656:m.isFinished===true,
        m019:m.surfaceId??0,m020:m.surface,m021:0,m022:m.roundName,p1:player(1),p2:player(2),
        t:{t01:e,t02:m.tournamentEventName??'',t03:m.tournamentEventCountryTPId??0,t04:m.tournamentEventCountryISO3??'',
            t05:m.tournamentEventCountryISO2??'',t06:m.tournamentEventCountryFull??'',t07:0,t08:'',t09:'',t10:0,t11:'',
            t12:0,t13:m.tournamentTypeName??'',t15:m.tournamentLevelId??0,t16:m.tournamentLevelName??''}};
}
