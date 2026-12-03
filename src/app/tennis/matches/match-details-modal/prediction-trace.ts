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
// The explorer partitions the archive by meaning, never by whether a value is present.
export function traceSection(g: TraceGroup, k: string): string {
  if (g === 'context') {
    if (/^(Round_|Tournament)/.test(k)) return 'draw';
    if (/^(Surface|Prob)/.test(k)) return 'court';
    if (/^(StrengthMeanTS|Event_Prize)/.test(k)) return 'field';
    if (/^(Home|(?:P[12]|Tour)_Continent|P[12]_CrossContinent)/.test(k)) return 'travel';
  }
  if (g === 'history') {
    const m = k.match(/^P[12][WLT]([YMW]?)S?$/);
    if (m) return ({Y:'year', M:'month', W:'week'} as Record<string,string>)[m[1]] ?? 'career';
    if (/^(PreMatch_|Form|Experience_)/.test(k)) return 'form';
  }
  if (g === 'wp') {
    if (/^WP_(AVG|SPR)_G|^WP(M|SM|GSM|Pondered)?$/.test(k)) return 'global';
    if (/^WP_(AVG|SPR)_S|^WP(M|SM|GSM|Pondered)?S$/.test(k)) return 'surface';
  }
  if (g === 'rating') {
    if (/^WPw_/.test(k)) return 'precision';
    if (/^[ZT]_TS/.test(k)) return 'comparison';
  }
  if (/^(ts5l|h2h|rating)$/.test(g)) {
    if (k === 'TS5L_S_Available') return 'coverage';
    if (/^H2HRecency/.test(k)) return 'meetings';
    const track = k.match(/^TS5L_(?:G|S|H|HS)_(M|SM|GSM)_/)?.[1]
      ?? k.match(/^P[12](?:Mean|SD)(GSM|SM|M)S?$/)?.[1];
    if (track) return ({M:'match',SM:'sets',GSM:'games'} as Record<string,string>)[track];
  }
  return 'more';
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
  // Annual materializer and its training-only transformations, not the legacy SQL formulas.
  if(k==='Event_Prize_QYear')return [t('Prize-money band','Razred nagradnog fonda'),t('Bands 1–4 use quartile boundaries learned from training events. Despite the historical name, this is not a ranking against all events in the match year.','Razredi od 1 do 4 određuju se prema kvartilima iz podataka za treniranje. Unatoč starom nazivu, turnir se ne rangira prema svim turnirima iz godine meča.')];
  if(k==='Event_Prize_Log')return [t('Log prize money','Logaritamski nagradni fond'),t('The input is log10(1 + prize money). An unknown or zero prize is not treated as a known positive amount.','Ulaz je log10(1 + nagradni fond). Nepoznat fond ili nula ne smatraju se poznatim pozitivnim iznosom.')];
  if(k==='StrengthMeanTS')return [t('Strength of the known field','Snaga poznatih sudionika'),t('Uses the first pre-match ratings of the entrants already observed at this event, including the two known players. It does not look ahead to the eventual field.','Koristi početne rejtinge dotad poznatih sudionika turnira, uključujući ove dvije osobe. Ne koristi konačni popis sudionika iz kasnijih kola.')];
  if(k==='WP'||k==='WPS')return [t('Mean P1 win estimate','Prosječna procjena pobjede P1'),t('Mean of the match, set–match and game–set–match rating estimates for P1. This is a model input, not the final probability.','Prosjek triju rejting-procjena za P1: meč, set–meč i gem–set–meč. To je ulaz modela, ne konačna vjerojatnost.')];
  if(/^P[12](Mean|SD)(GSM|SM|M)S?$/.test(k))return [t('Baseline TrueSkill input','Ulaz osnovnog TrueSkilla'),t('Shown on the model’s 0–1 scale using shared training bounds for P1 and P2. It is not a win probability. Mean describes strength; SD describes rating uncertainty.','Prikaz je na ljestvici modela 0–1, sa zajedničkim granicama iz treninga za P1 i P2. Nije vjerojatnost pobjede. Mean označava snagu, a SD nesigurnost rejtinga.')];
  m=k.match(/^H2HRecency(180|365)_Diff$/);
  if(m)return [t('Recent head-to-head advantage','Prednost u međusobnim susretima'),t('Looks back '+m[1]+' days and gives more weight to newer meetings. Positive favours P1 and negative favours P2. No earlier meetings gives neutral zero; ambiguous timing gives a missing value.','Gleda prethodnih '+m[1]+' dana i daje veću težinu novijim susretima. Pozitivno ide u prilog P1, negativno P2. Bez međusobnih susreta vrijednost je nula; ako vrijeme nije pouzdano, vrijednost nedostaje.')];
  if(k==='Experience_AgeDiff'||k==='Experience_AgeDiff_T')return [t('Age difference','Dobna razlika'),t('Age of P1 minus age of P2 in years. This compares age, not number of matches played.','Dob P1 minus dob P2 u godinama. Uspoređuje se dob, a ne broj odigranih mečeva.')+(k.endsWith('_T')?t(' The stored input is tanh(difference / 8).',' Spremljeni ulaz je tanh(razlika / 8).'):'')];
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
