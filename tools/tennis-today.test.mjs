import test from 'node:test';
import assert from 'node:assert/strict';
import {createTennisToday,dailyCards} from '../server/tennis-today-feed.mjs';
import {renderToday} from '../server/tennis-today-page.mjs';
import {closestPool,closestAt} from '../server/tennis-today-closest.mjs';
const day='2026-11-27', key='20261127', at=Date.parse(day+'T15:00:00Z');
const instant=n=>new Date(n).toISOString();
const m={id:20,names:['A','B'],start:instant(at+3600000),grid:{eventId:7,title:'Tournament',tour:'ATP',players:[{id:31,rank:'21'},{id:32,rank:'29'}],forecast:{p:.73,at:instant(at-10000)}}};
const f={day,schema:'bonzobyte.public-fixtures.v1',zone:'Europe/Zagreb',observedAt:instant(at-5000),matches:[m]};
const row=[20,null,32,31,7,'2:0','6:4 6:1'];
const archiveRow={matchTPId:20,matchId:444,player1TPId:32,player2TPId:31,player1Name:'B',player2Name:'A',tournamentEventTPId:7,tournamentEventName:'Tournament',tournamentTypeName:'ATP'};
const pending={...archiveRow,isFinished:false};
test('last known and changed hours are display data, not a new upcoming prediction',()=>{
 const fallback={...m,start:null,displayStart:m.start,displayStartSeenAt:instant(at-1000)},draw={...f,matches:[fallback]};
 const input={day,f:draw,a:null,r:null,s:null};
 assert.equal(+dailyCards(input)[0].time,Date.parse(m.start));
 assert.deepEqual(closestPool({...input,results:[]}),[]);
 const timed={...input,a:{matches:[pending]},s:{observedAt:instant(at-2000),slots:[[20,31,32,instant(at+2000)]]}};
 assert.equal(+dailyCards(timed)[0].time,Date.parse(m.start));
 assert.equal(+dailyCards({...timed,s:{...timed.s,observedAt:instant(at)}})[0].time,at+2000);
});
const clip=(override={})=>closestPool({day,f,a:{matches:[pending]},results:[],...override});
test('spotlight rejects a result in either roster, estimates, unknown/contradictory time or identity',()=>{
 assert.equal(clip()[0].p,.73); // still aligned with announced A, B, not archive B, A.
 for(const change of [{isFinished:true},{resultDetails:'RET'},{resultText:'W/O'},{player2TPId:99},{tournamentEventTPId:8}])
   assert.deepEqual(clip({a:{matches:[{...pending,...change}]}}),[]);
 for(const results of [[{rows:[row]},null],[null,{rows:[row]}]])assert.deepEqual(clip({results}),[]);
 for(const patch of [{start:null},{start:day},{start:'2026-11-27T23:15:00Z'},{grid:{...m.grid,estimate:.501,forecast:undefined}},
   {grid:{...m.grid,forecast:{p:.5,at:m.start}}},{grid:{...m.grid,linkMatchId:445}}])
   assert.deepEqual(clip({f:{matches:[{...m,...patch}]}}),[]);
 assert.deepEqual(clip({s:{slots:[[20,31,32,instant(at+1)]]}}),[]);
});
test('all announced fixtures compete; exact ties, symmetric odds, time and ID tie breakers',()=>{
 const item=(id,p,start=at+10000)=>({...m,id,start:instant(start),grid:{...m.grid,forecast:{p,at:instant(at-1000)}}});
 const pool=clip({f:{matches:[item(20,.73),item(100,.49),item(98,.51),item(200,.5,at+5000)]}});
 assert.equal(closestAt(pool,at).id,200);assert.equal(closestAt(pool,at+5000).id,98);
 assert.equal(closestAt(pool,at+10000),null);assert.equal(closestAt(pool,at-2000),null);
 const html=renderToday([],null,new Date(at),closestAt(pool,at));
 assert.match(html,/<summary>See Rally’s prediction<\/summary>/);assert.match(html,/<dt>A<\/dt><dd>50.00%/);
 assert.match(html,/#match-details-200/);
});
test('reused schedule data never keeps a spotlight past its start',async()=>{
 const serve=createTennisToday();let reads=0;
 const fetcher=async url=>{
   if(url.includes('/fixtures/')){reads++;return Response.json({...f,matches:[{...m,start:instant(at+5000)}]});}
   return new Response(null,{status:404});
 };
 const read=async now=>(await serve({now,request:new Request('https://bonzobyte.com/tennis-today'),backend:'https://example.test',fetcher,headers:{}})).text();
 assert.match(await read(at),/<summary>See Rally’s prediction/);
 assert.match(await read(at+5000),/No upcoming match with both/);assert.equal(reads,1);
});
test('all three card states use their own stable namespace and original Zagreb day',()=>{
 const now=new Date(at);
 const render=(a,f,r,when=now)=>renderToday(dailyCards({day,a,f,r}),r,when);
 assert.match(render(null,f,null),/href="\/matches\?day=2026-11-27">View schedule/);
 assert.match(render(null,{...f,matches:[{...m,grid:{...m.grid,linkMatchId:444}}]},null),/href="\/matches\?day=2026-11-27#match-id-444"/);
 assert.match(render(null,f,null,new Date(at+7200000)),/Result not yet available<\/p><a class="view-match"/);
 const a={matches:[{...archiveRow,isFinished:true,resultText:'2:0'}]};
 assert.match(render(a,f,null),/href="\/matches\?day=2026-11-27#match-id-444"/);
});
test('align scores, sets and saved forecasts to the roster, reject wrong event or match',()=>{
 const cards=(a,rr)=>dailyCards({day,a,f,r:{rows:[rr]}});
 assert.equal(cards(null,row)[0].sets,'4:6 1:6');
 const a={matches:[archiveRow]}, rr=[20,444,32,31,7,'2:0','6:4 6:1'];
 assert.equal(cards(a,rr)[0].score,'2:0');assert.ok(Math.abs(cards(a,rr)[0].grid.forecast.p-.27)<1e-8);
 assert.equal(cards(a,[20,445,...rr.slice(2)])[0].score,'');
 assert.equal(cards(null,[20,null,32,31,8,...row.slice(5)])[0].score,'');
 assert.equal(cards({matches:[{...archiveRow,isFinished:true,resultText:'2:1',resultDetailsText:'2:1 6:4 2:6 6:1'}]},rr)[0].score,'2:1');
});
test('same URL progresses from a scheduled match to a final without redeploying, and resets at Zagreb midnight',async()=>{
 let hasScore=false;
 const fetcher=async url=>{
   if(url.includes('/fixtures/')) return Response.json(f);
   if(url.endsWith('announced-'+key+'.json')&&hasScore) return Response.json({day:key,schema:'bonzobyte.announced-results.v1',observedAt:instant(at),rows:[row]});
   return new Response(null,{status:404});
 };
 const serve=createTennisToday();
 const go=(now,method='GET')=>serve({now,request:new Request('https://bonzobyte.com/tennis-today',{method}),backend:'https://backend.invalid',fetcher,headers:{}});
 assert.match(await (await go(at)).text(),/Model favourite: <strong>A/);
 hasScore=true;const res=await go(at+61000);assert.equal(res.status,200);const html=await res.text();assert.match(html,/Final: 0–2/);assert.doesNotMatch(html,/Model favourite:/);
 assert.equal(await (await go(at+65000,'HEAD')).text(),'');
 assert.equal((await go(Date.parse(day+'T23:00:03Z'))).status,503);
});
