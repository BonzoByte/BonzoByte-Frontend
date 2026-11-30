export const goranPath = '/price-iz-arhive/goran-ivanisevic-wimbledon-2001';
export const goranTitle = 'Goran Ivanišević: pozivnica za Wimbledon, šesto mjesto na travi';

// End-of-day men's singles grass Match TS; only display values are rounded.
const before = [
    ['Pete Sampras','39,32'], ['Lleyton Hewitt','37,24'], ['Mark Philippoussis','34,80'],
    ['Todd Martin','34,73'], ['Taylor Dent','34,72'], ['Goran Ivanišević','34,67'],
];
const after = [['Pete Sampras','38,87'], ['Lleyton Hewitt','37,08'], ['Goran Ivanišević','35,16']];
const table = (caption,rows) => `<table><caption>${caption}</caption><thead><tr><th scope="col">Mj.</th><th scope="col">Igrač</th><th scope="col">TS na travi</th></tr></thead><tbody>
${rows.map(([name,ts],i)=>`<tr><td>${i+1}.</td><th scope="row">${name}</th><td>${ts}</td></tr>`).join('\n')}
</tbody></table>`;

export const goranStory = `<!doctype html>
<html lang="hr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${goranTitle} | Wimbledon 2001. · BonzoByte</title>
<meta name="description" content="Tko je na travi bio ispred Gorana Ivaniševića uoči Wimbledona 2001., a tko nakon finala s Patom Rafterom? Dvije ljestvice iz BonzoByteove arhive.">
<link rel="canonical" href="https://bonzobyte.com${goranPath}">
<style>
:root{color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#f7f8f2;color:#1e322b;font:1.06rem/1.65 system-ui,sans-serif}
nav,main,footer{max-width:44rem;margin:auto;padding:1rem clamp(1rem,4vw,2rem)}nav,footer,aside{font-size:.94rem}a{color:#205c47;text-underline-offset:.18em}
header,aside,footer{border-top:1px solid #a5b4a3}h1,h2{font-family:Georgia,serif;font-weight:normal;line-height:1.15;text-wrap:balance;color:#102b20}h1{font-size:clamp(2.15rem,6vw,3.55rem);margin:.5rem 0 1.4rem}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:.95rem;margin:1.25rem 0 1.75rem}caption{text-align:left;font-weight:650;margin-bottom:.5rem}th,td{text-align:left;padding:.45rem .25rem;border-bottom:1px solid #c9d3c7}tbody th{font-weight:normal}tbody tr:last-child{background:#e8eee1;font-weight:700}tbody tr:last-child th{font-weight:700}tr>:last-child{text-align:right}aside{margin-top:2rem}footer{padding-bottom:2.5rem}
</style></head><body><nav aria-label="Navigacija"><a href="/?lang=hr#archive-stories">← Priče iz arhive</a></nav>
<main><article><header><p>Priče iz arhive · Br. 4</p><h1>${goranTitle}</h1></header>
<p>Triput je Goran Ivanišević igrao finale Wimbledona. Kad se 2001. vratio po četvrto, bio je 125. na službenoj svjetskoj ljestvici. Trebala mu je <a href="https://www.wimbledon.com/en_GB/about/history/2000s">pozivnica organizatora</a> da uopće uđe u glavni ždrijeb. Ali kakav je to bio autsajder kad se igralo baš na travi?</p>
<p>Vratili smo našu ljestvicu na nedjelju 24. lipnja, prije prvog kola. Pete Sampras bio je prvi, Lleyton Hewitt drugi. Sljedeća četiri igrača dijelilo je samo 0,13 TS boda od prvog do posljednjeg. Posljednji od te četvorice bio je Goran, odmah iza Taylora Denta.</p>
${table('Uoči prvog kola · 24. lipnja 2001.',before)}
<h2>Od 0:6 protiv Henmana do 9:7 protiv Raftera</h2>
<p>U polufinalu protiv Tima Henmana Goran je izgubio treći set 0:6. Da je izgubio i četvrti, priča bi tu završila. Umjesto toga dobio je tie-break 7:5, pa peti set 6:3. U njegovu zapisu na travi upravo je to pobjeda koja mu je ocjenu podigla na <strong>35,16</strong>.</p>
<p>U ponedjeljak 9. srpnja preko mreže ga je čekao Pat Rafter. Opet pet setova, ovaj put bez tie-breaka: <strong>6:3, 3:6, 6:3, 2:6, 9:7</strong>. U <a href="https://assets.wimbledon.com/archive/draws/pdfs/draws/2001_MS_A4.pdf">službenom ždrijebu Wimbledona</a> ostao je samo jedan pobjednik. Na našoj travnatoj ljestvici te su večeri ispred njega ostala dva igrača.</p>
${table('Nakon finala · 9. srpnja 2001.',after)}
<p>Zašto Goran nema viši TS nego poslije Henmana? Arhiva bilježi svih sedam pobjeda, ali samo su četiri ušle u izračun njegove ocjene. Protivnici u tim mečevima bili su Carlos Moyá, Andy Roddick, Marat Safin i Tim Henman. Rezultat finala s Rafterom je zabilježen; <strong>finale nije promijenilo TS</strong>. Zato je treće mjesto odgovor na pitanje gdje je Goran bio nakon finala, a ne koliko mu je bodova donio posljednji servis.</p>
<p>Na početku mu je trebala pozivnica, na kraju više nije bilo važno tko je ispred njega. Sampras i Hewitt ostali su prvi i drugi na našoj ljestvici. Pehar je otišao Goranu.</p>
</article><aside aria-label="Metoda i izvori"><p><strong>Kako čitati ove presjeke.</strong> Za kraj svakog od dva dana uzeli smo posljednju dostupnu BonzoByteovu TS ocjenu za ishod pojedinačnog meča na travi. Igrač mora imati barem jedan ocijenjeni meč na travi i barem jedan ocijenjeni meč na bilo kojoj podlozi u posljednja 52 tjedna. Redamo po nezaokruženoj ocjeni, bez odbitka zbog nesigurnosti. To nije službena ATP ljestvica niti prognoza finala. Datumi turnira su službeni; datumi pojedinih kola u našoj starijoj arhivi približni su.</p>
<p><a href="/players">Istraži arhivu igrača</a> · <a href="/players/compare">Usporedi dva igrača</a></p></aside></main>
<footer>Prethodna priča: <a href="/price-iz-arhive/juan-carlos-ferrero-roland-garros-2003">Juan Carlos Ferrero i pet mečeva iz Cheon-Jua</a></footer></body></html>`;
