export const ferreroPath = '/price-iz-arhive/juan-carlos-ferrero-roland-garros-2003';
export const ferreroTitle = 'Juan Carlos Ferrero i pet mečeva iz Cheon-Jua';

// Men's singles, surface Match TS, end of 2003-06-08. Counts are rated clay matches through that date.
const rows = [
    ['Juan Carlos Ferrero', '37,16', 146],
    ['Lee Chang-hoon', '36,74', 5],
    ['Kim Young-jun', '36,66', 7],
    ['Carlos Moyá', '36,02', 277],
    ['Gustavo Kuerten', '35,79', 182],
    ['Guillermo Coria', '35,69', 139],
    ['Chung Hee-seok', '35,46', 6],
    ['Andy Roddick', '35,22', 47],
    ['Michael Kosta', '35,06', 3],
    ['Gastón Gaudio', '34,84', 201],
];

export const ferreroStory = `<!doctype html>
<html lang="hr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${ferreroTitle} | Roland Garros 2003. · BonzoByte</title>
<meta name="description" content="Tko je bio najbliži Juanu Carlosu Ferreru na zemlji kad je osvojio Roland Garros 2003.? Deset igrača, njihove TS ocjene i priča o pet pobjeda daleko od Pariza.">
<link rel="canonical" href="https://bonzobyte.com${ferreroPath}">
<style>
:root{color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#f7f8f2;color:#1e322b;font:1.06rem/1.65 system-ui,sans-serif}
nav,main,footer{max-width:44rem;margin:auto;padding:1rem clamp(1rem,4vw,2rem)}nav,footer,aside{font-size:.94rem}a{color:#205c47;text-underline-offset:.18em}
header,aside,footer{border-top:1px solid #a5b4a3}h1,h2{font-family:Georgia,serif;font-weight:normal;line-height:1.15;text-wrap:balance;color:#102b20}h1{font-size:clamp(2.15rem,6vw,3.55rem);margin:.5rem 0 1.4rem}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:.95rem}caption{text-align:left;font-weight:650;margin-bottom:.5rem}th,td{text-align:left;padding:.45rem .25rem;border-bottom:1px solid #c9d3c7}tbody th{font-weight:normal}tbody tr:first-child{background:#e8eee1;font-weight:700}tbody tr:first-child th{font-weight:700}tr>:nth-child(n+3){text-align:right}aside{margin-top:2rem}footer{padding-bottom:2.5rem}
</style></head><body><nav aria-label="Navigacija"><a href="/?lang=hr#archive-stories">← Priče iz arhive</a></nav>
<main><article><header><p>Priče iz arhive · Br. 3</p><h1>${ferreroTitle}</h1></header>
<p>Počelo je s jednim slovom. Razgovarali smo o Davidu Ferreru, a iz sjećanja je izronio Juan Carlos Ferrero. Kad već imamo arhivu, zašto ne bismo otvorili baš onu nedjelju kad je podigao pehar u Parizu?</p>
<p>Bilo je to 8. lipnja 2003. Godinu prije Ferrero je u finalu izgubio od Alberta Coste. Ovaj put našli su se kolo ranije: Ferrero je dobio polufinale, a u nedjelju je Martinu Verkerku prepustio samo šest gemova: <strong>6:1, 6:3, 6:2</strong>. Tako završava <a href="https://www.protennislive.com/posting/2003/520/mds.pdf">službeni ždrijeb Roland Garrosa</a>. A kako je te večeri izgledala naša ljestvica na zemlji?</p>
<table><caption>BonzoByteovih deset najboljih na zemlji nakon finala · 8. lipnja 2003.</caption><thead><tr><th scope="col">Mj.</th><th scope="col">Igrač</th><th scope="col">TS</th><th scope="col">Mečevi na zemlji</th></tr></thead><tbody>
${rows.map(([name,ts,count],i)=>`<tr><td>${i+1}.</td><th scope="row">${name}</th><td>${ts}</td><td>${count}</td></tr>`).join('\n')}
</tbody></table>
<h2>Pet pobjeda, deset setova</h2>
<p>Ferrero je prvi. A čovjek do njega, <strong>Lee Chang-hoon</strong>, zaostaje samo <strong>0,42 TS boda</strong>. Za objašnjenje njegova mjesta treba otići iz Pariza u Cheon-Ju. Ondje je, od 26. travnja do 4. svibnja, upisano svih pet Leejevih ocijenjenih mečeva na zemlji. Dobio ih je svih pet bez izgubljenog seta. Najtjesnije je bilo protiv An Jae-sunga: 7:6, 7:6.</p>
<p>Drugo mjesto je stvarno mjesto na ovoj ljestvici. Ali pet rezultata ne govori nam o Leeju koliko 146 govori o Ferreru. Pogledamo li samo igrače s barem deset ocijenjenih mečeva na zemlji, prvi iza Ferrera je <strong>Carlos Moyá</strong>: TS 36,02 nakon 277 mečeva. Za njim dolaze Gustavo Kuerten pa Guillermo Coria.</p>
<p>Na pitanje tko je te nedjelje stajao preko puta Ferrera odgovor je, naravno, Verkerk. Ali da nismo otvorili ljestvicu, nikad se ne bismo s pariškog finala vratili na dva tie-breaka koja je Lee odigrao šest tjedana ranije.</p>
</article><aside aria-label="Metoda i izvori"><p><strong>Kako čitati ljestvicu.</strong> Za svakog igrača uzeli smo njegovu posljednju BonzoByteovu TS ocjenu za ishod pojedinačnog meča na zemlji do kraja 8. lipnja 2003., uključujući finale. U poredak ulaze igrači s barem jednim ocijenjenim mečem na zemlji i barem jednim ocijenjenim mečem na bilo kojoj podlozi u posljednja 52 tjedna. Poredak određuje nezaokružena ocjena, bez odbitka zbog nesigurnosti. Posljednji stupac broji sve dotad ocijenjene mečeve na zemlji u našoj arhivi, ne samo one iz posljednje godine. Ovo nije službena ATP ljestvica ni prognoza finala.</p>
<p><a href="/players">Istraži arhivu igrača</a> · <a href="/players/compare">Usporedi dva igrača</a></p></aside></main>
<footer>Prethodna priča: <a href="/price-iz-arhive/mario-ancic-na-travi">Mario Ančić na travi: peti prije Wimbledona</a></footer></body></html>`;
