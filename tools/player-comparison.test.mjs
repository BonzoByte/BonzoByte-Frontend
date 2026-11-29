import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const js=ts.transpileModule(readFileSync(new URL('../src/app/core/helpers/player-comparison.ts',import.meta.url),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
const {snapshot,compareSnapshots,comparisonName,ratingProbability}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const p=(d,t,m=1)=>({d,t,m,s:3});
const history={p:1,s:{M_ALL:[p('2000-01-01',24,9),p('2000-01-01',26,2),p('2000-01-02',34)],M_S2:[p('2000-01-01',24)]}};
const m={dateTime:'2000-01-01',player1TPId:2,player2TPId:1,result:'02',calculationEligible:true,isFinished:true,tournamentTypeName:'ATP',surface:'clay',matchTPId:12};
const snap=(h=history,ms=[m],s='ALL',b='2000-01-02')=>snapshot(1,h,ms,s,b,'2000-01-02');
test('strict cutoff, latest includes today and last logical update wins ties',()=>{
 assert.equal(snap().points.M.t,26); assert.equal(snap(history,[m],'ALL','').points.M.t,34);
 assert.equal(snap(history,[m],'ALL','2000-01-01').points.M,undefined);
 assert.equal(snap({...history,p:3}).points.M,undefined);
});
test('scores oriented to player, scoped and counted once; invalid, future or pending excluded',()=>{
 const ms=[m,m,{...m,matchTPId:13,result:'2:1'},{...m,matchTPId:14,dateTime:'2000-01-02'},
 {...m,matchTPId:15,isFinished:false},{...m,matchTPId:16,calculationEligible:false},{...m,matchTPId:17,surface:'grass',result:'20'}];
 const a=snap(history,ms,'S2');assert.deepEqual([a.wins,a.losses,a.points.M.t],[1,1,24]);assert.equal(snap(history,ms,'S3').points.M,undefined);
});
test('pair does not need H2H; stays unscored when tours or history are not comparable',()=>{
 const a=snap(),b={...a,id:999,points:{M:p('1999-01-01',31)}};
 assert.ok(compareSnapshots(a,b,'M')<.5);
 assert.ok(Math.abs(compareSnapshots(a,b,'M')+compareSnapshots(b,a,'M')-1)<1e-10);
 assert.equal(ratingProbability(25,8,25,2),.5);
 for(const c of [a,{...b,points:{}},{...b,tour:'WTA'},{...b,tour:null}])assert.equal(compareSnapshots(a,c,'M'),null);
 assert.equal(comparisonName('Ančić'),comparisonName('Ancic'));
});
