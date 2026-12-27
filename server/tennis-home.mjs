import { sasaPath } from './archive-sasa.mjs';
import { ancicPath, ancicTitle } from './archive-ancic.mjs';
import { ferreroPath, ferreroTitle } from './archive-ferrero.mjs';
import { goranPath, goranTitle } from './archive-goran.mjs';
import { rainPath, rainTitle } from './archive-tri-poena.mjs';
import { gerryPath, gerryTitle } from './archive-gerry.mjs';
import { karlovic } from './archive-karlovic.mjs';
import { snails } from './archive-karlovic-hewitt.mjs';
const archive = [
    { path: sasaPath, hr: 'Kad je bilo 2:2, igrao je Saša', en: 'At 2–2, Saša played the decider', intro: 'storyIntro' },
    { path: ancicPath, hr: ancicTitle, en: 'Mario Ančić on grass: fifth before Wimbledon', intro: 'ancicIntro' },
    { path: ferreroPath, hr: ferreroTitle, en: 'Juan Carlos Ferrero and the five matches in Cheon-Ju', intro: 'ferreroIntro' },
    { path: goranPath, hr: goranTitle, en: 'Goran Ivanišević: a Wimbledon wild card, sixth on grass', intro: 'goranIntro' },
    { path: rainPath, hr: rainTitle, en: 'Three more points until the rain', intro: 'rainIntro' },
    { path: gerryPath, hr: gerryTitle, en: 'Gerry, I have no more rackets left.', intro: 'gerryIntro' },
    { path: karlovic.hr.path, enPath: karlovic.en.path, hr: karlovic.hr.title, en: karlovic.en.title, intro: 'karlovicIntro' },
    { path: snails.hr.path, enPath: snails.en.path, hr: snails.hr.title, en: snails.en.title, intro: 'snailsIntro' },
];
// Both the links and the reading guide work without booting the application.
const copy = {
    en: {
        title: 'BonzoByte – Tennis match predictions & player stats',
        description: 'Explore today’s ATP and WTA singles matches, see who the BonzoByte model favours and learn how to read its win probabilities.',
        heading: 'Who has the edge today?',
        intro: 'Explore the ATP and WTA singles schedule, see which player the model favours, and follow the results as they arrive.',
        today: 'Today’s matches', guide: 'How to read a prediction', grid: 'Full match grid',
        example: 'Example · before the match', a: 'Player A', b: 'Player B',
        question: 'What does a 60% favourite mean?',
        answer: 'The model favours Player A. If that estimate is well calibrated, A’s side would win about six out of ten matches with this same forecast. The other four wins belong to the underdog.',
        oddsTitle: 'From percentage to model odds',
        odds: 'Divide 1 by the estimated probability: 1 ÷ 0.60 ≈ 1.67 for A, and 1 ÷ 0.40 = 2.50 for B. These are model odds, not prices offered by a bookmaker.',
        chartsTitle: 'Look behind the number',
        charts: 'Open a match in the grid. TS shows how the players’ strength ratings changed over time; WP shows how the model’s estimated chances changed. Neither is an official tour ranking.',
        storyIntro: 'With Croatia and Norway tied at 2–2 in the 1994 Davis Cup, Saša Hiršzon took the court for the deciding match.',
        players: 'Explore the player archive',
        ancicIntro: 'Was Wimbledon 2004 Mario Ančić’s peak on grass? Our rankings take the story back to Surbiton.',
        ferreroIntro: 'Who was closest to Juan Carlos Ferrero on clay when he won Roland Garros in 2003? The second name on our list takes us far from Paris.',
        goranIntro: 'Goran Ivanišević needed a wild card for Wimbledon 2001. Who was ahead of him on grass before the first round, and who was still ahead after he beat Pat Rafter?',
        rainIntro: 'Key Biscayne, 1996. Why did Goran keep looking up at the sky against Agassi?',
        gerryIntro: 'Brighton, 2000. Smashing his third racket cost Goran a point. Why did he lose the match as well?',
        karlovicIntro: karlovic.en.description,
        snailsIntro: snails.en.description,
        note: 'From the tennis archive', privacy: 'Privacy', nav: 'Main navigation',
    },
    hr: {
        title: 'BonzoByte – Teniske prognoze i statistika igrača',
        description: 'Pogledaj današnje ATP i WTA mečeve, saznaj kome BonzoByte daje prednost i kako čitati vjerojatnost pobjede.',
        heading: 'Tko danas ima prednost?',
        intro: 'Pogledaj raspored pojedinačnih ATP i WTA mečeva, usporedi šanse protivnika i prati rezultate kako pristižu.',
        today: 'Današnji mečevi', guide: 'Kako čitati prognozu', grid: 'Svi mečevi',
        example: 'Primjer · prije meča', a: 'Igrač A', b: 'Igrač B',
        question: 'Što znači da favorit ima 60 % šanse?',
        answer: 'Model daje prednost igraču A. Ako je procjena dobra, u deset mečeva s takvom prognozom očekivali bismo oko šest pobjeda favorita i četiri pobjede autsajdera.',
        oddsTitle: 'Od postotka do modelske kvote',
        odds: 'Podijeli 1 s procjenom vjerojatnosti: 1 ÷ 0,60 ≈ 1,67 za igrača A, a 1 ÷ 0,40 = 2,50 za igrača B. To su kvote modela, ne ponuda kladionice.',
        chartsTitle: 'Pogledaj što stoji iza brojke',
        charts: 'Otvori detalje meča u tablici. TS prikazuje kako se mijenjala procjena snage igrača, a WP kako se mijenjala procjena njihovih šansi za pobjedu. Ni jedan grafikon nije službena rang-lista.',
        storyIntro: 'Saša Hiršzon donio je Hrvatskoj treći bod protiv Norveške u Davis Cupu 1994.',
        players: 'Istraži arhivu igrača',
        ancicIntro: 'Je li polufinale Wimbledona 2004. bilo i Ančićev vrhunac na našoj travnatoj ljestvici? Trag počinje u Surbitonu.',
        ferreroIntro: 'Tko je bio najbliži Ferreru na zemlji kad je osvojio Roland Garros 2003.? Drugo ime na našoj ljestvici vodi daleko od Pariza.',
        goranIntro: 'Wimbledon 2001.: tko je na travi bio ispred Gorana Ivaniševića uoči prvog kola, a tko nakon finala s Patom Rafterom?',
        rainIntro: 'Key Biscayne, 1996. Zašto je Goran protiv Agassija pogledavao u nebo?',
        gerryIntro: 'Brighton, 2000. Kad je razbio treći reket, Goran je izgubio poen. Zašto je onda izgubio i meč?',
        karlovicIntro: karlovic.hr.description,
        snailsIntro: snails.hr.description,
        note: 'Priča iz teniske arhive', privacy: 'Privatnost', nav: 'Glavna navigacija',
    },
};

export function homeLanguage(explicit, accept = '') {
    if (explicit === 'hr' || explicit === 'en') return explicit;
    const choices = (accept || '').toLowerCase().split(',').map(item => {
        const [tag, quality = 'q=1'] = item.trim().split(/\s*;\s*/);
        return { lang: tag.split('-')[0], q: Number(quality.replace(/^q=/, '')) };
    }).filter(({ lang, q }) => (lang === 'en' || lang === 'hr') && q > 0 && q <= 1);
    return choices.sort((a,b) => b.q-a.q)[0]?.lang ?? 'en';
}

export const verificationTag = '<meta name="google-adsense-account" content="ca-pub-4843347326343521">';

export function tennisHome(lang) {
    const c = copy[lang], otherLang = lang === 'en' ? 'hr' : 'en';
    return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${c.title}</title><meta name="description" content="${c.description}"><meta name="robots" content="index, follow">
<link rel="canonical" href="https://bonzobyte.com/?lang=${lang}"><link rel="icon" href="/favicon.ico">
${verificationTag}
<style>
*{box-sizing:border-box}body{margin:0;background:#102829;color:#f8f5e9;font:1rem/1.55 system-ui,sans-serif}
main,nav,footer{width:min(100% - 2rem,64rem);margin:auto}nav,footer{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;padding:.8rem 0}
nav{border-bottom:1px solid #55706b}nav b{letter-spacing:.14em}nav span{display:flex;gap:1rem;flex-wrap:wrap}a{color:#e5f89e;text-underline-offset:.22em}
nav a,footer a{display:inline-flex;align-items:center;min-height:44px}a:focus-visible,section:focus-visible{outline:3px solid #fff18a;outline-offset:4px}
.hero{padding:clamp(2.2rem,6vw,4rem) 0}.kicker{font-weight:700;letter-spacing:.12em;text-transform:uppercase;font-size:.8rem;color:#d8ef93}
h1,h2{font-family:Georgia,serif;font-weight:normal;text-wrap:balance}h1{font-size:clamp(2.8rem,7vw,5.5rem);line-height:1.03;margin:.6rem 0}
.intro{font-size:1.15rem;max-width:56ch;color:#d5e2d9}.actions{display:flex;flex-wrap:wrap;gap:.75rem;margin-top:1.5rem}
.actions a{padding:.75rem 1.1rem;border:1px solid #a4bcaf;border-radius:.35rem;color:inherit;font-weight:650;text-decoration:none}
.actions a:first-child{background:#def09b;color:#132b24;border-color:#def09b}.actions a:hover{text-decoration:underline}
.guide{border-top:2px solid #cee681;padding:1.5rem 0 2.5rem;scroll-margin-top:1rem}.guide h2{font-size:clamp(1.9rem,4vw,2.8rem);line-height:1.1;margin:.25rem 0 1.5rem}
.example{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);align-items:center;gap:clamp(1rem,4vw,3rem)}
.score{border:1px solid #52706a;background:#193936;padding:1.25rem;border-radius:.5rem}.score p{margin:0 0 1rem}
.split{display:flex;justify-content:space-between;gap:1rem}.bar{height:.65rem;background:linear-gradient(to right,#def09b 60%,#8fc5d9 60%);margin-top:.6rem;border-radius:1rem}
h3{font-size:1.12rem;margin:0 0 .4rem}.guide p{max-width:70ch}.guide article p{margin:.25rem 0}.notes{display:grid;grid-template-columns:1fr 1fr;gap:2rem;margin:1.8rem 0}
footer{border-top:1px solid #55706b;font-size:.9rem}footer span{color:#c4d6ce}@media(max-width:40rem){.example,.notes{grid-template-columns:1fr}.notes{gap:1.1rem}.hero{padding:2rem 0}}
</style>
<script>/* Keep existing invitation fragments inside the account flow. */
const ref=new URLSearchParams(location.hash.slice(1)).get('ref');if(ref&&/^[a-f0-9]{64}$/.test(ref))location.replace('/register#ref='+ref);</script></head>
<body><nav aria-label="${c.nav}"><b>BONZOBYTE</b><span><a href="/matches">${c.grid}</a><a href="/?lang=${otherLang}" hreflang="${otherLang}" lang="${otherLang}">${otherLang === 'hr' ? 'Hrvatski' : 'English'}</a></span></nav>
<main><header class="hero"><div class="kicker">ATP / WTA · Public beta</div><h1>${c.heading}</h1><p class="intro">${c.intro}</p>
<div class="actions"><a href="/tennis-today">${c.today} <span aria-hidden="true">→</span></a><a href="#kako-citati-prognozu">${c.guide}</a></div></header>
<section id="kako-citati-prognozu" class="guide" tabindex="-1" aria-labelledby="guide-title"><h2 id="guide-title">${c.guide}</h2>
<div class="example"><div class="score"><p class="kicker">${c.example}</p><div class="split"><b>${c.a} · 60%</b><b>${c.b} · 40%</b></div><div class="bar" aria-hidden="true"></div></div>
<article><h3>${c.question}</h3><p>${c.answer}</p></article></div>
<div class="notes"><article><h3>${c.oddsTitle}</h3><p>${c.odds}</p></article><article><h3>${c.chartsTitle}</h3><p>${c.charts}</p></article></div>
<a href="/matches">${c.grid} →</a></section>
<section class="guide" aria-labelledby="archive-stories"><h2 id="archive-stories">${lang === 'hr' ? 'Priče iz arhive' : 'Stories from the archive'}</h2>
${archive.map(story => `<a href="${lang === 'en' && story.enPath ? story.enPath : story.path}" hreflang="${lang === 'en' && story.enPath ? 'en' : 'hr'}" lang="${lang}">${story[lang]}</a>${lang === 'en' && !story.enPath ? ' · In Croatian' : ''}
<p>${c[story.intro]}</p>`).join('\n')}
<a href="/players">${c.players}</a>
</section></main>
<footer><span>BonzoByte · Tennis in numbers</span><a href="/tennis-stats">${c.note}</a><a href="/privacy-policy">${c.privacy}</a></footer></body></html>`;
}
