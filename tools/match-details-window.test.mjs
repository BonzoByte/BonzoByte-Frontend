import assert from 'node:assert/strict';
import {test} from 'node:test';
import {build} from 'esbuild';
// Bundle the same TS helpers Angular uses (including its extensionless imports).
const {outputFiles}=await build({entryPoints:['src/app/core/helpers/match-details-access.ts'],platform:'node',bundle:true,format:'esm',write:false});
const {evaluateMatchAccess:access}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const scoresJs=await build({entryPoints:['src/app/core/helpers/provisional-match-result.ts'],platform:'node',bundle:true,format:'esm',write:false});
const {readProvisionalScores,provisionalMatchResult}=await import('data:text/javascript;base64,'+Buffer.from(scoresJs.outputFiles[0].contents).toString('base64'));
const unknown={dateTime:'2026-11-28T00:00:00.002',sourceTimePrecision:'date',isFinished:false};
const check=(row,zone,iso,user=null)=>access(row,user,zone,Date.parse(iso));
test('confirmed announced final unlocks only the matching untimed fixture; never changes grading or an explicit server lock',()=>{
  const day='20261202',now=Date.parse('2026-12-02T16:30:00Z'),zone='Europe/Zagreb';
  const row=Object.freeze({...unknown,dateTime:'2026-12-02T00:00:00',matchTPId:827573806,matchId:null,
    tournamentEventTPId:235323,player1TPId:679760,player2TPId:750473,plannedStartUtc:null});
  const packet={schema:'bonzobyte.announced-results.v1',day,observedAt:'2026-12-02T15:00:00.000Z',
    rows:[[row.matchTPId,null,row.player1TPId,row.player2TPId,row.tournamentEventTPId,'2:0','6:0 6:2']]};
  const decision=(m,p=packet)=>access(m,null,zone,now,undefined,!!provisionalMatchResult(m,readProvisionalScores(p,day,now,true),now)).reason;
  assert.equal(decision(row),'finished');
  assert.equal(decision({...row,player1TPId:row.player2TPId,player2TPId:row.player1TPId}),'finished');
  assert.equal(decision({...row,locked:true}),'server-locked');
  for(const other of [{matchTPId:1},{player2TPId:1},{tournamentEventTPId:1},{matchId:1},{qualityStatus:'Held'}])
    assert.equal(decision({...row,...other}),'unknown-time-locked');
  assert.equal(decision(row,{...packet,rows:[] }),'unknown-time-locked');
  assert.equal(decision(row,{...packet,rows:[[...packet.rows[0].slice(0,5),'1:0','6:0']]}),'unknown-time-locked');
  assert.equal(decision({...row,isFinished:1},{...packet,rows:[] }),'finished');
  assert.equal(row.isFinished,false);
  assert.equal(row.plannedStartUtc,null);
});
test('date without a clock: open at local midnight, no invented match result or start',()=>{
  for(const user of [null,{entitlements:{hasTrial:false,isPremium:false}}]){
    for(const dateTime of ['2026-11-28','2026-11-28T00:00:00.002']){
      const row={...unknown,dateTime};
      assert.equal(check(row,'Europe/Zagreb','2026-11-28T22:59:59.999Z',user).locked,true);
      assert.equal(check(row,'Europe/Zagreb','2026-11-28T23:00:00Z',user).reason,'archive');
      assert.equal(check(row,'America/New_York','2026-11-28T23:00:00Z',user).locked,true);
      assert.equal(check(row,'Asia/Tokyo','2026-11-28T15:00:00Z',user).reason,'archive');
      assert.equal(check(row,'Europe/Zagreb','2026-11-27T12:00:00Z',user).locked,true);
    }
  }
});
test('23- and 25-hour days end at civil midnight, not after 24 elapsed hours',()=>{
  for(const [dateTime,until] of [['2026-03-29','2026-03-29T22:00:00Z'],['2026-10-25','2026-10-25T23:00:00Z']]){
    const row={...unknown,dateTime}, t=Date.parse(until);
    assert.equal(access(row,null,'Europe/Zagreb',t-1).locked,true);
    assert.equal(access(row,null,'Europe/Zagreb',t).locked,false);
  }
});
test('timed match: two-hour boundary across midnight; verified reschedule overrides stale archive date',()=>{
  const row={...unknown,plannedStartChecked:true,plannedStartUtc:'2026-12-01T00:30:00.000Z'};
  for(const zone of ['Europe/Zagreb','Asia/Tokyo','America/New_York']){
    assert.equal(check(row,zone,'2026-11-30T22:29:59.999Z').locked,true);
    assert.equal(check(row,zone,'2026-11-30T22:30:00Z').locked,false);
  }
  const wall={dateTime:'2026-12-01T16:00:00',sourceTimePrecision:'minute'};
  assert.equal(check(wall,'Asia/Tokyo','2026-12-01T12:59:59Z').locked,true);
  assert.equal(check(wall,'Asia/Tokyo','2026-12-01T13:00:00Z').locked,false);
});
test('completed, member and server decisions; synthetic midnight does not grant access',()=>{
  const today='2026-11-28T05:00:00Z', zone='Europe/Zagreb';
  assert.equal(check({...unknown,isFinished:true},zone,today).reason,'finished');
  for(const user of [{isAdmin:true},{entitlements:{isPremium:true}},{entitlements:{hasTrial:true}}])
    assert.equal(check(unknown,zone,today,user).reason,'privileged');
  assert.equal(check({...unknown,sourceTimePrecision:null,dateTime:'2026-11-28T00:00:00.002Z'},zone,today).locked,true);
  assert.equal(check({...unknown,dateTime:'2026-02-30'},zone,today).locked,true);
  assert.equal(check({...unknown,locked:true},zone,'2026-12-01T00:00:00Z').reason,'server-locked');
  assert.equal(check({...unknown,plannedStartUtc:'2026-11-28T00:00:00Z',plannedStartChecked:true},zone,'2026-11-27T22:00:00Z').locked,false);
});
