import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const src=read('../src/app/tennis/matches/match-details-modal/prediction-trace.ts');
const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {traceHelp,traceGroup,traceSection,traceTiming,TRACE_GROUPS}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
// Recorded column names only, not outcomes or values. Do not silently drop changed contracts.
const annualColumns=`Round_IsMainDraw Round_DepthFromFinal01 TournamentLevelId TournamentTypeId SurfaceId SurfaceSpeedIndex ProbClay ProbHard ProbGrass ProbCarpet Home_OneSideOnly HomeAdvantage_T Event_Prize_Log Event_Prize_QYear StrengthMeanTS StrengthMeanTS_Z StrengthMeanTS_T Event_Prize_Log_Z Event_Prize_Log_T SurfaceChange_Diff SurfacePrevStreak_Diff Experience_AgeDiff Experience_AgeDiff_T WP WPS WPPondered WPM WPSM WPGSM WPMS WPSMS WPGSMS P1MeanM P1MeanSM P1MeanGSM P1MeanMS P1MeanSMS P1MeanGSMS P2MeanM P2MeanSM P2MeanGSM P2MeanMS P2MeanSMS P2MeanGSMS P1SDM P1SDSM P1SDGSM P1SDMS P1SDSMS P1SDGSMS P2SDM P2SDSM P2SDGSM P2SDMS P2SDSMS P2SDGSMS Z_TSSd_G_Sum Z_TSSd_S_Sum Z_TSMean_G_Diff Z_TSMean_S_Diff T_TSMean_G_Diff T_TSMean_S_Diff WPw_G_TotalPrec WPw_S_TotalPrec WPw_G_TotalPrec_T WPw_S_TotalPrec_T H2HRecency180_Diff H2HRecency365_Diff P1_ContinentId P2_ContinentId Tour_ContinentId P1_CrossContinent_FromPrev P2_CrossContinent_FromPrev HomeAdvantage_Diff WPPonderedS WP_AVG_G_Centered WP_AVG_S_Centered WP_SPR_G WP_SPR_S P1W P1L P1T P1WY P1LY P1TY P1WM P1LM P1TM P1WW P1LW P1TW P1WS P1LS P1TS P1WYS P1LYS P1TYS P1WMS P1LMS P1TMS P1WWS P1LWS P1TWS P2W P2L P2T P2WY P2LY P2TY P2WM P2LM P2TM P2WW P2LW P2TW P2WS P2LS P2TS P2WYS P2LYS P2TYS P2WMS P2LMS P2TMS P2WWS P2LWS P2TWS PreMatch_MinK_ge2 PreMatch_MinK_ge5 FormStd90_Diff TS5L_G_M_WP TS5L_G_M_LeftMean TS5L_G_M_RightMean TS5L_G_M_LeftSD TS5L_G_M_RightSD TS5L_G_SM_WP TS5L_G_SM_LeftMean TS5L_G_SM_RightMean TS5L_G_SM_LeftSD TS5L_G_SM_RightSD TS5L_G_GSM_WP TS5L_G_GSM_LeftMean TS5L_G_GSM_RightMean TS5L_G_GSM_LeftSD TS5L_G_GSM_RightSD TS5L_S_M_WP TS5L_S_M_LeftMean TS5L_S_M_RightMean TS5L_S_M_LeftSD TS5L_S_M_RightSD TS5L_S_SM_WP TS5L_S_SM_LeftMean TS5L_S_SM_RightMean TS5L_S_SM_LeftSD TS5L_S_SM_RightSD TS5L_S_GSM_WP TS5L_S_GSM_LeftMean TS5L_S_GSM_RightMean TS5L_S_GSM_LeftSD TS5L_S_GSM_RightSD TS5L_S_Available`.split(' ');
const glossary=JSON.parse(read('../src/app/localization/nn/annual-161-glossary.json'));
test('every annual input remains reachable in one small, named section; unknown keys stay visible',()=>{
  const counts=new Map();
  for(const name of annualColumns){
    const g=traceGroup(name), s=traceSection(g,name);
    assert.notEqual(s,'more',name);
    for(const l of ['en','hr']) assert.ok(JSON.parse(read('../src/assets/i18n/'+l+'.json')).predictionTrace.sections[s],s);
    const key=g+'.'+s; counts.set(key,(counts.get(key)??0)+1);
  }
  assert.equal(Array.from(counts.values()).reduce((a,b)=>a+b),161);
  assert.ok(Math.max(...counts.values())<=12);
  assert.equal(traceSection('ts5l','TS5L_S_GSM_RightSD'),'games');
  assert.equal(traceSection('history','P1TWS'),'week');
  assert.equal(traceSection('wp','WPGSMS'),'surface');
  assert.equal(traceSection('other','future_input'),'more');
});
test('annual dictionary has exactly one entry per stored column, including the 31 tuned TrueSkill entries',()=>{
  assert.deepEqual(Object.keys(glossary).sort(),[...annualColumns].sort());
  assert.equal(annualColumns.filter(k=>k.startsWith('TS5L_')).length,31);
  assert.match(glossary.TS5L_S_GSM_RightSD.hr,/Nesigurnost rejtinga P2/);
  assert.match(glossary.TS5L_S_GSM_RightSD.en,/P2.*game–set–match.*this surface/);
  assert.match(glossary.Event_Prize_QYear.hr,/treninga/);
  assert.match(traceHelp('Event_Prize_QYear',false,true)[1],/training events/);
  assert.equal(traceHelp('Event_Prize_QYear',false,false),undefined);
});
for(const lang of ['en','hr'])test('all 161 stored annual columns have a group and an explanation: '+lang,()=>{
  const catalog=JSON.parse(read('../src/assets/i18n/'+lang+'.json'));
  assert.equal(new Set(annualColumns).size,161);
  assert.deepEqual(new Set(annualColumns.map(traceGroup)),new Set(TRACE_GROUPS));
  for(const name of annualColumns){
    const help=traceHelp(name,lang==='hr',true)??[catalog.nn.features[name]?.label,catalog.nn.features[name]?.shortDescription];
    assert.ok(help[0]&&help[1]&&glossary[name][lang]?.trim(),name);
  }
  assert.equal(traceGroup('TS5L_H_M_RightSD'),'h2h');
  assert.equal(traceGroup('P1WYS'),'history');
  assert.equal(traceGroup('new_unclassified_input'),'other');
  assert.match(traceHelp('P1WYS',lang==='hr',true)[0],/365/);
  assert.match(traceHelp('P1WYS',lang==='hr',true)[1],/ln\(1/);
  assert.equal(traceHelp('new_unclassified_input',false,true),undefined);
});
test('retrospective data never becomes a published pre-match forecast by default',()=>{
  assert.equal(traceTiming('Retrospective display estimate; not a scored pre-match pick.'),'retrospective');
  assert.equal(traceTiming('Retrospective annual reconstruction.'),'retrospective');
  for(const w of [undefined,'','Verified input vector','Not a published pre-match forecast','No guarantee of future performance.'])assert.equal(traceTiming(w),'unknown');
  assert.equal(traceTiming('Verified input',true),'prematch');
  assert.equal(traceTiming('Retrospective estimate',true),'retrospective');
});

const nativeJS=ts.transpileModule(read('../src/app/tennis/matches/match-details-modal/prediction-trace-localized.ts'),
  {compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {nativeTraceEntry,localizedArchiveNotes}=await import('data:text/javascript;base64,'+Buffer.from(nativeJS).toString('base64'));
const languages=[...read('../src/app/core/i18n/supported-languages.ts').matchAll(/\bcode: '([^']+)', locale:/g)].map(m=>m[1]);
const catalog=l=>JSON.parse(read('../src/assets/i18n/'+(l==='en-US'?'en':l)+'.json'));
const rootKeys=Object.keys(catalog('en').predictionTrace).filter(k=>k!=='sections');
test('the picker is covered, including both English regions',()=>{assert.equal(languages.length,17);assert.ok(languages.includes('en-US'));});
for(const l of languages)test('native Model labels, definitions, controls and archive caveats: '+l,()=>{
  const d=catalog(l),lookup=(path,p={})=>{
    const v=path.split('.').reduce((a,k)=>a?.[k],d);
    assert.ok(typeof v==='string'&&v.trim(),l+': '+path);
    const result=v.replace(/{{(\w+)}}/g,(_,k)=>{assert.ok(k in p,path+': '+k);return p[k];});
    return result;
  };
  for(const k of rootKeys)lookup('predictionTrace.'+k,{date:'2026-11-30'});
  for(const k of Object.keys(catalog('en').predictionTrace.sections))lookup('predictionTrace.sections.'+k);
  for(const k of annualColumns){
    const base=(l==='en'||l==='en-US'||l==='hr'), entry=base?traceHelp(k,l==='hr',true):nativeTraceEntry(k,true,lookup);
    const label=base?glossary[k][l==='hr'?'hr':'en']:(entry?.[0]??lookup('nn.features.'+k+'.label'));
    const help=entry?.[1]??lookup('nn.features.'+k+'.shortDescription');
    assert.ok(label.trim()&&help.trim(),k);
    assert.notEqual(label,k,l+': raw-only label for '+k);
    if(!base)assert.notEqual(help,catalogEN.nn.features[k]?.shortDescription,l+': untranslated '+k);
    assert.doesNotMatch(label+help,/undefined|\{\{|predictionTrace\.|nn\.features\./);
  }
  if(!['en','en-US','hr'].includes(l)){
    assert.equal(nativeTraceEntry('new_input',true,lookup),undefined);
    assert.equal(nativeTraceEntry('Event_Prize_QYear',false,lookup),undefined);
    assert.match(nativeTraceEntry('TS5L_HS_GSM_RightSD',false,lookup)[0],/P2/);
  }
});
const catalogEN=catalog('en');
test('only recognised notes are translated; unknown originals are retained',()=>{
  const map=s=>localizedArchiveNotes(s).map(x=>x.key);
  const dated=localizedArchiveNotes('Retrospective display estimate; not a scored pre-match pick. History through 2026-11-30. P1/P2 follows the model input axis.');
  assert.deepEqual(dated.map(x=>x.key),['notScored','historyDate','axisOrder']);
  assert.equal(dated[1].params.date,'2026-11-30');
  assert.deepEqual(map('Retrospective reconstruction; input axis is not winner-first. No guarantee of future performance.'),['retrospective','axisOrder','noGuarantee']);
  assert.deepEqual(map('Retrospective reconstruction, not live-recorded forecasts. Excluded outcomes are not imputed; no exact pre-match availability claim.'),['exclusions']);
  assert.deepEqual(map('Retrospective display estimate. Different caveat.'),[]);
});
