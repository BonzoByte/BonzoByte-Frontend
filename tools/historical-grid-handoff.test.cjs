const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const ts = require('typescript');
const {of, EMPTY, throwError, firstValueFrom} = require('rxjs');

// Load the actual Angular-independent grid helpers in this test process only.
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(readFileSync(filename,'utf8'), {
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText,filename);
const {historicalGridHandoff} = require('../src/app/core/helpers/historical-grid-handoff.ts');
const {historicalGridEvidence: proofs} = require('../src/app/core/helpers/historical-grid-evidence.ts');
const {issuedGridGrade} = require('../src/app/core/helpers/issued-forecast-grade.ts');
const {summarizeTournamentForecasts} = require('../src/app/core/helpers/tournament-forecast-summary.ts');
const day = '2026-11-28', later = Date.parse('2026-12-03T12:00:00Z');
const canonical = {matchTPId:99,matchId:2,player1TPId:101,player2TPId:102};
const base = {matches:[canonical],archiveDays:[day],missingDays:[],unresolvedCount:0};
const get = (d=day,p=proofs,read=()=>of([canonical]),data=base,now=later) =>
    firstValueFrom(historicalGridHandoff(data,d,p,read,now));
const clone = () => structuredClone(proofs[0]);

test('one reviewed Nov 28 public final survives Dec 1+, original public favourite loses; no canonical result',async()=>{
    const calls=[], out=await get(day,proofs,d=>{calls.push(d);return of([canonical])});
    assert.deepEqual(calls,['2026-11-27',day,'2026-11-29']);
    assert.equal(proofs.length,1);
    assert.equal(out.matches.length,2);assert.equal(out.matches[0],canonical);
    const m=out.matches[1];
    assert.deepEqual([m.matchTPId,m.player1TPId,m.player2TPId,m.tournamentEventTPId],[827566083,582428,541488,235323]);
    assert.equal(m.matchId,null);assert.equal(m.isFinished,false);assert.equal(m.result,undefined);
    assert.equal(m.calculationEligible,false);assert.equal(m.predictionEligible,false);
    assert.equal(m.issuedGridPick.p1,0.48671142921860655);
    assert.deepEqual(m.issuedGridPick.publicFinal,{result:'2:0',sets:'6:0 6:0'});
    assert.equal(issuedGridGrade(m,m.issuedGridPick.publicFinal.result).outcome,'incorrect');
    const pending=()=>({issuedGridPick:{p1:.7,archivedWinner:null},isFinished:false});
    const counts=summarizeTournamentForecasts([pending(),pending(),pending(),{}, {},m],r=>issuedGridGrade(r,r.issuedGridPick?.publicFinal?.result));
    assert.deepEqual(counts,{total:6,finished:0,forecasts:4,graded:1,correct:0,pending:3,excluded:2,accuracy:0});
    assert.deepEqual(base.matches,[canonical]);
});

test('other dates, current/future, missing source archive or partial day: no guard requests',async()=>{
    const read=()=>assert.fail('unexpected network read');
    for(const d of ['2026-11-13','2026-11-27','2026-11-29','2026-12-01'])assert.equal(await get(d,proofs,read),base);
    for(const now of ['2026-11-27T12:00Z','2026-11-28T12:00Z'])assert.equal(await get(day,proofs,read,base,Date.parse(now)),base);
    for(const data of [{...base,archiveDays:['2026-11-27']},{...base,missingDays:[day]},{...base,matches:[]}])
        assert.equal(await get(day,proofs,read,data),data);
});

test('after-start, retrospective, late-publication or inconsistent pre-start witness cannot become a pick',async()=>{
    for(const change of [
        p=>{delete p.draw.grid.forecast;p.draw.grid.estimate=.49}, p=>p.before.p=.7, p=>p.draw.grid.forecast.p=NaN,
        p=>p.before.publicAt=p.before.plannedStart,p=>p.before.publicAt=p.draw.start,
        p=>p.before.issued=p.draw.grid.forecast.at=p.draw.start,p=>p.before.plannedStart=null,
        p=>p.before.players[0]=1,p=>p.before.event++,p=>p.before.fixture++,p=>p.gridReview.uniqueFinalDay='2026-11-27',
        p=>p.gridReview.fixture++,p=>p.gridReview.players.reverse(),p=>p.final.observedAt=p.before.publicAt,
        p=>p.final.observedAt='2027-01-01T00:00:00Z',p=>p.draw.start='2026-11-29T05:00:00Z'
    ]){const p=clone();change(p);assert.equal(await get(day,[p]),base);}
});

test('final must bind fixture/event/both players/day, with complete legal sets and no canonical ID',async()=>{
    for(const change of [p=>p.final.row[0]++,p=>p.final.row[1]=3,p=>p.final.row[2]++,p=>p.final.row[4]++,
        p=>p.final.day='2026-11-27',p=>p.final.row[5]='RET',p=>p.final.row[5]='1:2',
        ...['6:0','6:0 6:0 6:1','6:5 6:2','6:0(4) 6:0','5:0 6:0','6:0 0:6'].map(s=>p=>p.final.row[6]=s)
    ]){const p=clone();change(p);assert.equal(await get(day,[p]),base);}
    const reverse=clone();reverse.final.row=[827566083,null,541488,582428,235323,'0:2','0:6 0:6'];
    assert.deepEqual((await get(day,[reverse])).matches[1].issuedGridPick.publicFinal,{result:'2:0',sets:'6:0 6:0'});
});

test('canonical ID conflicts, swapped players, and possible aliases on either adjacent day always win',async()=>{
    for(const d of ['2026-11-27',day,'2026-11-29']){
        for(const m of [{...canonical,matchTPId:827566083},{...canonical,player1TPId:541488,player2TPId:582428},
            {...canonical,player1Name:'Katy Dunne',player2Name:'Kaylah McPhee'},
            {...canonical,player1TPId:582428,player2Name:'Katy Dunne'}]){
            assert.equal(await get(day,proofs,key=>of(key===d?[m]:[canonical])),base);
        }
    }
    const repeated=clone();repeated.day='2026-11-27';
    assert.equal(await get(day,[...proofs,repeated]),base);
    assert.equal(await get(day,[proofs[0],proofs[0]]),base);
    const alias=clone();alias.draw.id++;alias.final.row[0]++;alias.draw.grid.players.reverse();
    assert.equal(await get(day,[...proofs,alias]),base);
});

test('optional feed failure, incomplete identity, or empty completion returns the original unmodified grid',async()=>{
    for(const fail of [()=>throwError(()=>Error('404')),()=>{throw Error('offline')},()=>EMPTY,()=>of([]),()=>of([{}])]){
        assert.equal(await get(day,proofs,d=>d==='2026-11-29'?fail():of([canonical])),base);
    }
});
