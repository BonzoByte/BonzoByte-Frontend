// Only the public issued draw forecast, on its original player axis. Never use a display estimate.
const iso = value => typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,7})?Z$/.test(value) ? Date.parse(value) : NaN;
const zoneDay = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Zagreb'});
const recorded = value => value != null && !['','-','—'].includes(String(value).trim());
const samePair = (x,y,a,b) => x===a && y===b || x===b && y===a;
function byId(rows,id) {
  const grouped=new Map();
  for(const row of rows){const key=id(row);if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(row);}
  return grouped;
}
export function closestPool({day,f,a,s,results}) {
  const blocked = new Set(results.flatMap(r=>(r?.rows||[]).map(row=>row[0])));
  const archives = byId(a?.matches||[], m=>m.matchTPId);
  const slots = byId(s?.slots||[], row=>row[0]);
  return (f?.matches||[]).flatMap(m=>{
    const g=m.grid, forecast=g?.forecast, start=iso(m.start), issued=iso(forecast?.at), p=forecast?.p;
    if (!Number.isFinite(start) || zoneDay.format(start)!==day || !Number.isFinite(issued) || issued>=start ||
        !Number.isFinite(p) || p<=0 || p>=1 || blocked.has(m.id)) return [];
    const [x,y]=g.players.map(player=>player.id), matches=archives.get(m.id)||[], times=slots.get(m.id)||[];
    if(matches.length>1 || matches.some(row=>row.isFinished!==false || [row.result,row.resultDetails,row.resultText,row.resultDetailsText].some(recorded) ||
        row.tournamentEventTPId!==g.eventId || !samePair(x,y,row.player1TPId,row.player2TPId) ||
        (g.linkMatchId && row.matchId!==g.linkMatchId))) return [];
    if(times.some(([,a,b,t])=>!samePair(x,y,a,b) || iso(t)!==start)) return [];
    return [{id:m.id,canonical:matches[0]?.matchId??g.linkMatchId,names:m.names,title:g.title,tour:g.tour,start,issued,p}];
  });
}
export function closestAt(pool, now) {
  return pool.filter(m=>m.start>now && m.issued<=now).sort((a,b)=>
    // Decimal probabilities symmetric about .5 can differ by one floating-point bit.
    (Math.abs(Math.abs(a.p-.5)-Math.abs(b.p-.5))>Number.EPSILON ? Math.abs(a.p-.5)-Math.abs(b.p-.5) : 0)
    || a.start-b.start || a.id-b.id)[0]??null;
}
