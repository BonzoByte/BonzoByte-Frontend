import reviewed from './reviewed-player-names.json';
import type { Match, PlayerIndex } from '../models/tennis.model';
import type { MatchDetailsRaw } from '../models/match-details.model';
import type { PlayerDetailsRaw } from '../models/player-details.model';

type History = typeof reviewed[number];
const byTp = new Map<number,History>(reviewed.map(entry => [entry.playerTPId,entry]));
const fold = (s:string) => s.trim().normalize('NFC').toLowerCase();
function identity(id:unknown, name:unknown) {
  const h = typeof id === 'number' && byTp.get(id);
  return h && typeof name === 'string' && h.names.some(n => fold(n.name) === fold(name)) ? h : null;
}
// "from" is the first verified display date, not a legal name-change date.
// Undated matches and dates before that cutover retain the original archive spelling.
export function matchSpelling(id:unknown,name:string|undefined,at:unknown):string|undefined {
  const h=identity(id,name);
  if (!h || typeof at!=='string' || !/^\d{4}-\d{2}-\d{2}(?:$|T| )/.test(at)) return name;
  return [...h.names].reverse().find(n=>n.from && n.from<=at.slice(0,10))?.name ?? name;
}
export function formerNames(id:unknown,name:unknown):string[] {
  return identity(id,name)?.names.slice(0,-1).map(n=>n.name) ?? [];
}
function current(id:unknown,name:string):string {
  const names=identity(id,name)?.names;
  return names?.[names.length-1].name ?? name;
}
export function indexSpelling(p:PlayerIndex):PlayerIndex {
  if (!byTp.has(p.playerTPId) || !p.playerName) return p;
  const name=current(p.playerTPId,p.playerName);
  return name===p.playerName?p:{...p,playerName:name};
}
export function profileSpelling(p:PlayerDetailsRaw):PlayerDetailsRaw {
  if (!p || !byTp.has(p.d001)) return p;
  const name=current(p.d001,p.d002);
  return name===p.d002?p:{...p,d002:name};
}
function label(original:string|undefined,oldName:string|undefined,newName:string|undefined) {
  if (!original || !oldName || !newName || oldName===newName) return original;
  if (original===oldName) return newName;
  return original.startsWith(oldName+' ')?newName+original.slice(oldName.length):original;
}
export function matchNames(m:Match):Match {
  const a=matchSpelling(m.player1TPId,m.player1Name,m.dateTime);
  const b=matchSpelling(m.player2TPId,m.player2Name,m.dateTime);
  if (a===m.player1Name && b===m.player2Name) return m;
  return {...m,...(a!==m.player1Name?{player1Name:a,...(m.player1Label?{player1Label:label(m.player1Label,m.player1Name,a)}:{})}:{}),
    ...(b!==m.player2Name?{player2Name:b,...(m.player2Label?{player2Label:label(m.player2Label,m.player2Name,b)}:{})}:{})};
}
export function detailNames(d:MatchDetailsRaw):MatchDetailsRaw {
  if (!d) return d;
  const side=(p:MatchDetailsRaw['p1'],id:number)=> {
    if (!p || p.p01!==id) return p;
    const name=matchSpelling(id,p.p02,d.m003);
    return name && name!==p.p02?{...p,p02:name}:p;
  };
  const p1=side(d.p1,d.m004),p2=side(d.p2,d.m005);
  return p1===d.p1 && p2===d.p2?d:{...d,p1,p2};
}
