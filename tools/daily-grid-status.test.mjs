import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';

const read = path => readFileSync(new URL('../src/app/'+path+'.ts',import.meta.url),'utf8');
const src = ts.createSourceFile('grid.ts',read('tennis/matches/matches.component'),ts.ScriptTarget.Latest);
const names = ['dailyModelGrade','hasRecordedResultData','hasResultQualityHold','isFinishedValue'];
const methods = src.statements.filter(ts.isClassDeclaration).flatMap(c=>Array.from(c.members))
    .filter(m=>ts.isMethodDeclaration(m)&&names.includes(m.name.getText(src)));
const helpers = ['daily-match-details','final-match-result','issued-forecast-grade','tournament-forecast-summary']
    .map(h=>read('core/helpers/'+h)).join('\n');
const code = helpers+'\nexport class Grid {\n'+methods.map(m=>m.getText(src)).join('\n')+'\n}';
const js=ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {Grid,summarizeTournamentForecasts,issuedGridGrade}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const grid=new Grid();
const base={isFinished:false,qualityStatus:'NotAssessed',calculationEligible:false};
const replay={...base,qualityReason:'no-issued-forecast;wpnn-display-v4.9=0.76'};
const grade=m=>grid.dailyModelGrade(m,undefined,'p1');
test('one issued and three display-only fixtures await results; no grading or publication implied',()=>{
    const s=summarizeTournamentForecasts([base,replay,replay,replay],grade);
    assert.deepEqual([s.pending,s.graded,s.accuracy],[4,0,null]);
    assert.deepEqual(issuedGridGrade(replay),{forecast:false,pending:false,outcome:null});
    for(const change of [{resultDetails:'3:2'},{isFinished:true},{qualityStatus:'NonRatedOutcome'},{qualityStatus:'NeedsReview'}])
        assert.equal(grade({...replay,...change}).pending,false);
    assert.equal(grid.dailyModelGrade(replay,'2:1','p1').pending,false);
});
test('a validated score and its correction get the same treatment regardless of winner',()=>{
    const hit={...replay,isFinished:true,qualityStatus:'Validated',calculationEligible:true,result:'21'};
    const miss={...hit,result:'12'};
    const summary=summarizeTournamentForecasts([hit,miss,{...hit,calculationEligible:false},replay],grade);
    assert.deepEqual([summary.finished,summary.graded,summary.correct,summary.pending,summary.excluded],[3,2,1,1,1]);
    assert.equal(grade(miss).outcome,'incorrect');
    assert.equal(issuedGridGrade(hit).forecast,false);
});
