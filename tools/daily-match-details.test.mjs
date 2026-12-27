import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const src=readFileSync(new URL('../src/app/core/helpers/daily-match-details.ts',import.meta.url),'utf8');
const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {dailyMatchDetails, dailySupplement, consensusRecord, archiveSimulation, retainedAnnualInputs}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const row={matchTPId:51,tournamentEventTPId:18,player1TPId:8,player2TPId:6,player1Name:'Swan',player2Name:'Gadecki',
    player1Rank:'157',dateTime:'2026-11-28T00:00:00',tournamentTypeName:'WTA',tournamentEventName:'Adelaide'};
test('daily estimates follow the correct player, not the result, without populating issued fields',()=>{
    const d=dailyMatchDetails(row);
    for (const token of ['simulation','wpnn-display','wpnn-original']) {
        const m={...row,qualityReason:'held;'+token+'-v4.9=0.75'};
        for(const result of ['20','02',null]) {
            const v=dailySupplement({...m,result},d);
            assert.deepEqual(v.pair,[.75,.25]);
            assert.equal(v.retrospective,token!=='wpnn-original');
        }
        assert.deepEqual(dailySupplement(m,{...d,m004:6,m005:8}).pair,[.25,.75]);
        for(const change of [{matchTPId:1},{tournamentEventTPId:11},{player1TPId:2},{locked:true},{dateTime:'2026-11-29'}])
            assert.equal(dailySupplement({...m,...change},d),null);
        assert.equal(d.m655,undefined);
    }
    for(const text of ['none','1.0','0.0','0.6;extra'])assert.equal(archiveSimulation({qualityReason:';simulation-v4.9='+text}),undefined);
});
test('guarded six-input consensus has its own identity, orientation and provenance',()=>{
    const d=dailyMatchDetails(row);
    const rec={schema:'rally49.consensus-inputs.v1',event:18,match:51,left:6,right:8,day:'2026-11-28',probabilityLeft:.75,
        kind:'annual',gradingAllowed:false,inputs:{Blend43:.25,Blend44:.75,Selective45:.5,Surface46:.4,Level47:0,Experience48:1}};
    const read=changes=>consensusRecord({...d,rally49Details:{...rec,...changes}});
    assert.deepEqual(read({}).probabilities,[.25,.75]);
    assert.deepEqual(read({}).rows[0].pair,[.75,.25]);
    assert.equal(read({}).note,'predictionTrace.retrospective');
    assert.equal(read({kind:'stored'}).note,'predictionTrace.unknown');
    for(const changes of [{event:7},{left:1},{right:6},{day:'2026-12-01'},{match:55},{gradingAllowed:true},
        {inputs:{}},{inputs:{...rec.inputs,Blend44:NaN}},{probabilityLeft:1}])assert.equal(read(changes),null);
});
test('a separate annual input record needs both player axes and the exact archived fixture',()=>{
    const d=dailyMatchDetails(row);
    const n={v:'annual-161-v1:WTA:2026',warning:'history',c:161,axis:{leftPlayerTPId:6,rightPlayerTPId:8},
        f:{a:Object.fromEntries(Array.from({length:161},(_,i)=>[i,null]))}};
    const receipt={day:'2026-11-28',id:51,event:18,players:[8,6],p:.72,stamp:'display',n};
    assert.ok(retainedAnnualInputs(row,d,receipt));
    for (const change of [{id:1},{day:'2026-11-29'},{event:1},{players:[1,6]},{n:{...n,axis:null}},{n:{...n,c:160}}])
        assert.ok(!retainedAnnualInputs(row,d,{...receipt,...change}));
    assert.equal(d.m655,undefined);
});
test('normal details can load independent player histories before any match export',()=>{
    const d=dailyMatchDetails(row);
    assert.deepEqual([d.m001,d.t.t01,d.m004,d.m005,d.p1.p02,d.m006,d.p2.p02],[51,18,8,6,'Swan',157,'Gadecki']);
    assert.equal(d.t.t13,'WTA');assert.equal(d.m656,false);
    for(const k of ['m012','m013','m655','n','q'])assert.equal(d[k],undefined);
});
test('retains score orientation and rejects incomplete or ambiguous player identity',()=>{
    const d=dailyMatchDetails({...row,isFinished:true,result:'02',resultDetails:'3:6 1:6'});
    assert.deepEqual([d.m010,d.m011,d.m004,d.m005],['02','3:6 1:6',8,6]);
    for(const change of [{player1TPId:6},{player2TPId:0},{tournamentEventTPId:0},{dateTime:''}])
        assert.equal(dailyMatchDetails({...row,...change}),null);
});
