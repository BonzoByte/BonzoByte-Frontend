// Presentation only. Never sort players, fill missing values or derive a prediction here.
export const TRACE_GROUPS = ['context','history','wp','rating','ts5l','h2h'] as const;
export type TraceGroup = typeof TRACE_GROUPS[number] | 'other';
export function traceGroup(k:string): TraceGroup {
  if (/^(H2H|TS5L_H)/.test(k)) return 'h2h';
  if (/^TS5L_[GS]_/.test(k)) return 'ts5l';
  if (/^(P[12](Mean|SD)|[ZT]_TS|WPw_)/.test(k)) return 'rating';
  if (/^WP/.test(k)) return 'wp';
  if (/^(P[12][WLT](?:[YMW]?S?)$|PreMatch_|Form|Experience_)/.test(k)) return 'history';
  if (/^(Round_|Tournament|Surface|Prob(?:Clay|Hard|Grass|Carpet)$|Home|Event_|StrengthMeanTS|(?:P[12]|Tour)_ContinentId|P[12]_CrossContinent)/.test(k)) return 'context';
  return 'other'; // New inputs remain visible without silently assigning a meaning.
}
export function traceTiming(warning?:string, publishedBeforeStart=false):'retrospective'|'unknown'|'prematch' {
  if (/\bretrospective\b/i.test(warning || '')) return 'retrospective';
  // A verified computation need not have been published before the match.
  if (publishedBeforeStart) return 'prematch';
  return 'unknown';
}
type Words=[string,string];
export function traceHelp(k:string,hr:boolean,annual:boolean):Words|undefined {
  const t=(en:string,ct:string)=>hr?ct:en;
  let m=k.match(/^P([12])([WLT])([YMW]?)(S?)$/);
  if(m && annual){
    const who='P'+m[1], what=({W:t('wins','pobjede'),L:t('losses','porazi'),T:t('matches played','odigrani mečevi')} as Record<string,string>)[m[2]];
    const days=({W:7,M:30,Y:365} as Record<string,number>)[m[3]];
    const when=days?t('last '+days+' days','zadnjih '+days+' dana'):t('all prior history','cijela prethodna povijest');
    const scope=m[4]?t('this surface','ova podloga'):t('all surfaces','sve podloge');
    return [who+' · '+what+' · '+when+' · '+scope,t('Based on eligible matches before this match. The input uses ln(1 + count), not the raw count.','Temelji se na prethodnim mečevima koji ulaze u izračun. Ulaz je ln(1 + broj), a ne izvorni broj.')];
  }
  m=k.match(/^TS5L_(G|S|H|HS)_(M|SM|GSM)_(WP|LeftMean|RightMean|LeftSD|RightSD)$/);
  if(m){
    const scope=({G:t('all surfaces','sve podloge'),S:t('this surface','ova podloga'),H:t('head-to-head','međusobni susreti'),HS:t('head-to-head on this surface','međusobni susreti na ovoj podlozi')} as Record<string,string>)[m[1]];
    const track=({M:t('match','meč'),SM:t('set + match','set + meč'),GSM:t('game + set + match','gem + set + meč')} as Record<string,string>)[m[2]];
    const side=m[3].startsWith('Right')?'P2':'P1';
    const term=m[3]==='WP'?t('win probability','vjerojatnost pobjede'):m[3].endsWith('SD')?t('rating uncertainty','nesigurnost rejtinga'):t('estimated strength','procijenjena snaga');
    return [side+' · '+term+' · '+track+' · '+scope,t('TS5L rating signal for '+scope+' ('+track+'). ','TS5L pokazatelj rejtinga: '+scope+' ('+track+'). ')+(m[3]==='WP'?t('An input to the final prediction, not the final probability.','Ulaz u završnu procjenu, a ne završna vjerojatnost.'):m[3].endsWith('SD')?t('A larger standard deviation means a less certain rating.','Veća standardna devijacija znači manje siguran rejting.'):t('The mean of the estimated rating before the match.','Srednja vrijednost procijenjenog rejtinga prije meča.'))];
  }
  if(k==='TS5L_S_Available') return [t('Known playing surface','Poznata podloga'),t('1 if the model recognises the surface, 0 otherwise. It is not a player rating.','1 ako model prepoznaje podlogu, inače 0. To nije rejting igrača.')];
  if(!annual)return undefined;
  m=k.match(/^(P1|P2|Tour)_ContinentId$/);
  if(m){const who=m[1]==='Tour'?t('Tournament','Turnir'):m[1];return [who+' · '+t('continent','kontinent'),t('Internal continent code for '+who+'. It identifies a region, not a rank or distance.','Interna oznaka kontinenta ('+who+'). Nije rang niti udaljenost.')];}
  m=k.match(/^(P[12])_CrossContinent_FromPrev$/);
  if(m)return [m[1]+' · '+t('change of continent','promjena kontinenta'),t('Compares the previous event’s continent with this one: 1 = different, 0 = same.','Uspoređuje kontinent prethodnog i ovog turnira: 1 = različit, 0 = isti.')];
  m=k.match(/^PreMatch_MinK_ge(2|5)$/);
  if(m)return [t('Both players have at least ','Oba igrača imaju barem ')+m[1]+t(' prior matches',' prethodnih mečeva'),t('1 if both players meet this history threshold before the match; otherwise 0.','1 ako oba igrača prije meča imaju toliko prethodnih prihvatljivih susreta; inače 0.')];
  if(k==='FormStd90_Diff')return [t('Difference in rating variability · 90 days','Razlika u promjenjivosti rejtinga · 90 dana'),t('Variation in P1’s post-match ratings over the preceding 90 days minus the same measure for P2.','Promjenjivost rejtinga P1 nakon odigranih mečeva u prethodnih 90 dana, umanjena za istu mjeru za P2.')];
  if(k==='HomeAdvantage_Diff'||k==='HomeAdvantage_T')return [t('Home-country difference','Razlika domaćeg terena'),t('P1’s home-country flag minus P2’s: +1 for P1 only, −1 for P2 only, 0 if equal.','Domaći teren P1 minus domaći teren P2: +1 samo za P1, −1 samo za P2, 0 ako su jednaki.')];
  if(k==='WPPonderedS'||k==='WPPondered')return [t('Blended win estimate','Kombinirana procjena pobjede')+' · '+(k.endsWith('S')?t('this surface','ova podloga'):t('all surfaces','sve podloge')),t('Combines P1’s match, set–match, and game–set–match rating estimates. This annual model weights the three equally.','Kombinira procjene za P1 na razini meča, seta i meča te gema, seta i meča. Ovaj godišnji model daje jednaku težinu svim trima.')];
  m=k.match(/^WP_(AVG|SPR)_([GS])(?:_Centered)?$/);
  if(m){const spread=m[1]==='SPR';return [(spread?t('Range of win estimates','Raspon procjena pobjede'):t('Centred mean win estimate','Centrirani prosjek procjena'))+' · '+(m[2]==='S'?t('this surface','ova podloga'):t('all surfaces','sve podloge')),spread?t('Largest minus smallest of three rating-based win estimates for P1. Larger means more disagreement.','Najveća minus najmanja od triju procjena za P1. Veći raspon znači veće neslaganje.'):t('Twice the mean of the three P1 estimates minus one; 0 represents an average estimate of 50%.','Dvostruki prosjek triju procjena za P1 umanjen za jedan; 0 predstavlja prosječnu procjenu od 50 %.')];}
  m=k.match(/^Prob(Clay|Hard|Grass|Carpet)$/);
  if(m){const surface=({Clay:t('clay','zemlja'),Hard:t('hard','tvrda'),Grass:t('grass','trava'),Carpet:t('carpet','tepih')} as Record<string,string>)[m[1]];return [t('Surface indicator: ','Oznaka podloge: ')+surface,t('1 for this surface, 0 for another recognised surface. Unknown is missing, not zero.','1 za ovu podlogu, 0 za drugu poznatu podlogu. Nepoznata podloga nije nula.')];}
  return undefined;
}
