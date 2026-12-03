// Translate the presentation, never the archived feature key, value, player order or timing.
type Lookup=(key:string,params?:Record<string,unknown>)=>string;
export function nativeTraceEntry(k:string,annual:boolean,t:Lookup):[string,string]|undefined {
  const part=(k:string,p?:Record<string,unknown>)=>t('predictionTrace.'+k,p);
  const term=(k:string,p?:Record<string,unknown>)=>part('terms.'+k,p);
  const hint=(k:string,p?:Record<string,unknown>)=>part('hints.'+k,p);
  const section=(k:string)=>part('sections.'+k);
  const md=(k:string)=>t('matchDetails.'+k);
  const scope=(surface:boolean)=>section(surface?'surface':'global');
  const track=(v:string)=>section(v==='M'?'match':v==='SM'?'sets':'games');
  const label=(...pieces:string[])=>pieces.join(' · ');
  let m=k.match(/^TS5L_(G|S|H|HS)_(M|SM|GSM)_(WP|LeftMean|RightMean|LeftSD|RightSD)$/);
  if(m){
    const who=m[3].startsWith('Right')?'P2':'P1', p=m[3]==='WP', sd=m[3].endsWith('SD');
    return [label(who,p?md('winProbability'):sd?term('uncertainty'):md('strength'),track(m[2]),
      m[1]==='H'?part('h2h'):m[1]==='HS'?term('scopeH2HSurface'):scope(m[1]==='S')),
      hint(p?'win':sd?'uncertainty':'strength')];
  }
  if(k==='TS5L_S_Available')return [term('knownSurface'),hint('knownSurface')];
  if(!annual)return undefined;
  m=k.match(/^P([12])([WLT])([YMW]?)(S?)$/);
  if(m)return [label('P'+m[1],m[2]==='T'?term('played'):md(m[2]==='W'?'wins':'losses'),
    section(({Y:'year',M:'month',W:'week'} as Record<string,string>)[m[3]]??'career'),scope(!!m[4])),hint('history')];
  m=k.match(/^(P[12])(Mean|SD)(GSM|SM|M)(S?)$/);
  if(m)return [label(m[1],m[2]==='SD'?term('uncertainty'):md('strength'),track(m[3]),scope(!!m[4])),hint('base')+' '+hint(m[2]==='SD'?'uncertainty':'strength')];
  m=k.match(/^WP(GSM|SM|M)(S?)$/);
  if(m)return [label('P1',md('winProbability'),track(m[1]),scope(!!m[2])),t('nn.features.'+k+'.shortDescription')+' '+hint('win')];
  if(/^(WP|WPS|WPPonderedS?)$/.test(k))return [label('P1',md('winProbability'),term(k.includes('Pondered')?'weighted':'mean'),scope(k.endsWith('S'))),hint('mean')];
  m=k.match(/^WP_(AVG|SPR)_([GS])(?:_Centered)?$/);
  if(m){const key=m[1]==='SPR'?'range':'centered';return [label('P1',md('winProbability'),term(key),scope(m[2]==='S')),hint(key)];}
  m=k.match(/^Prob(Clay|Hard|Grass|Carpet)$/);
  if(m)return [label(t('surfaces.'+m[1].toLowerCase()),'1 / 0'),hint('indicator')];
  m=k.match(/^H2HRecency(180|365)_Diff$/);
  if(m)return [label('H2H',term('days',{n:m[1]}),'P1 − P2'),hint('h2h')];
  m=k.match(/^(P[12]|Tour)_ContinentId$/);
  if(m)return [label(m[1]==='Tour'?t('common.tournament'):m[1],term('continent')),hint('continent')];
  m=k.match(/^(P[12])_CrossContinent_FromPrev$/);
  if(m)return [label(m[1],term('travel')),hint('travel')];
  m=k.match(/^PreMatch_MinK_ge(2|5)$/);
  if(m)return [label(term('limit'),'P1 & P2 ≥ '+m[1]),hint('limit',{n:m[1]})];
  if(k==='HomeAdvantage_Diff'||k==='HomeAdvantage_T')return [label(term('homeDiff'),'P1 − P2'),hint('home')];
  if(k==='Experience_AgeDiff'||k==='Experience_AgeDiff_T')return [label(term('age'),k.endsWith('_T')?'tanh(Δ / 8)':'P1 − P2'),hint('age')+(k.endsWith('_T')?' tanh(Δ / 8).':'')];
  if(k==='Event_Prize_Log')return [term('prizeLog'),hint('prizeLog')];
  if(k==='Event_Prize_QYear')return [label(term('prizeBand'),'1–4',term('training')),hint('prizeBand')];
  if(k==='StrengthMeanTS')return [term('fieldStrength'),hint('field')];
  if(k==='FormStd90_Diff')return [label(term('form90'),'P1 − P2'),hint('form90')];
  return undefined; // Other documented inputs use the locale's existing nn.features dictionary.
}
export interface TraceNote {key:string;params?:Record<string,string>}
export function localizedArchiveNotes(raw?:string):TraceNote[]{
  if(!raw)return [];
  const note=raw.trim(),date=/^Retrospective display estimate[.;] Not a scored pre-match pick\. History through (\d{4}-\d{2}-\d{2})\. P1\/P2 follows the model input axis\.?$/i.exec(note);
  if(date)return [{key:'notScored'},{key:'historyDate',params:{date:date[1]}},{key:'axisOrder'}];
  if(/^Retrospective display estimate[.;] Not a scored pre-match pick\.?$/i.test(note))return [{key:'notScored'}];
  if(/^Retrospective reconstruction, not live-recorded forecasts\. Excluded outcomes are not imputed; no exact pre-match availability claim\.?$/i.test(note))return [{key:'exclusions'}];
  if(/^Retrospective annual reconstruction\. Input P1\/P2 follows (the )?input axis, not winner-first display order\.?$/i.test(note))return [{key:'retrospective'},{key:'axisOrder'}];
  if(/^Retrospective annual reconstruction, not an untouched holdout\. These are the actual transformed model inputs; P1\/P2 names follow the input axis, not winner-first display order\.?$/i.test(note))return [{key:'reviewed'},{key:'axisOrder'}];
  if(/^Retrospective (annual )?reconstruction[.;] Input (P1\/P2 follows (the )?input )?axis (is not|,?not) winner-first(?: display order)?\.?(?: No guarantee of future performance\.)?$/i.test(note))
    return [{key:'retrospective'},{key:'axisOrder'},...(/No guarantee/i.test(note)?[{key:'noGuarantee'}]:[])];
  return []; // Unrecognised archive notes stay fully visible verbatim.
}
