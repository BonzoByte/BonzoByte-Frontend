export const karlovic = {
    hr: {path:'/price-iz-arhive/div-sa-salate', title:'Div sa Šalate',
        section:'Priče iz arhive', number:'Br. 7', locale:'hr_HR', other:'Read in English', sources:'Izvori',
        description:'Ivo Karlović odservirao je 13.728 asova. Ali jedan ga navijač najradije pamti po onome što je s 42 godine došao napraviti u New Yorku.',
        paragraphs:[
            'Kad me netko pita tko je za mene najbolji hrvatski tenisač, kažem: Ivo Karlović. Znam da je bilo igrača s većim naslovima. Samo što ja na to pitanje ne odgovaram po naslovima.',
            'Ivo je jednom ispričao kako je kao klinac u Zagrebu čekao da se navečer isprazne tereni. Tenis je bio skup, a tako je ipak mogao trenirati. Jedino što u to doba često više nije imao s kim. Pa bi stao na osnovnu crtu i servirao. Satima.',
            'Godinama poslije protivnici su dobro znali što dolazi. To im najčešće nije puno pomagalo. ATP mu je upisao 13.728 asova. Samo ih je John Isner zabio više.',
            'Ali meni je od svih njegovih brojki najdraža jedna druga: <strong>42.</strong>',
            'S 37 je osvojio Newport i Los Cabos. S 39 je igrao finale u Puneu. A onda je 2021., s pune 42 godine, došao u New York igrati kvalifikacije za US Open. Trebale su mu tri pobjede da uopće uđe u glavni ždrijeb. Dobio je sve tri.',
            'I baš zato mi je uzor. Ne zbog toga što sa 42 možeš servirati as – malo tko može servirati kao on i s 22. Nego zato što mi je lako zamisliti koliko ti još mora biti stalo do tenisa da nakon svega što si osvojio uzmeš torbu i odeš igrati prvo kolo kvalifikacija.',
            'Kad se sjetim Ive, prvo mi na pamet padne servis. Ali kapu mu skidam zbog tog odlaska u kvalifikacije.',
        ],
        labels:['Ivo o odrastanju u Zagrebu (ATP)','ATP o asovima','ATP o naslovima i finalu u Puneu','US Open o kvalifikacijama 2021.']},
    en: {path:'/stories-from-the-archive/the-giant-from-salata', title:'The Giant from Šalata',
        section:'Stories from the archive', number:'No. 7', locale:'en_GB', other:'Čitaj na hrvatskom', sources:'Sources',
        description:'Ivo Karlović hit 13,728 aces. For one Croatian tennis fan, though, the number that stays with him is 42: the age Ivo took on US Open qualifying.',
        paragraphs:[
            'Ask me who the best Croatian tennis player is and I’ll say Ivo Karlović. I know others won bigger titles. That’s just not how I answer the question.',
            'Ivo once wrote about waiting for the courts in Zagreb to empty in the evenings when he was a kid. Tennis was expensive, but that way he could still practise. The trouble was that by then there was often nobody left to play with. So he’d stand on the baseline and serve. For hours.',
            'Years later, the man at the other end usually knew what was coming. It didn’t seem to do him much good. The ATP counted 13,728 aces off Karlović’s racket. Only John Isner hit more.',
            'Of all Ivo’s numbers, though, my favourite is <strong>42.</strong>',
            'At 37 he won Newport and Los Cabos. At 39 he made the final in Pune. Then in 2021, at 42, he went to New York to play the US Open qualifiers. He needed three wins just to get into the main draw. He won all three.',
            'That’s why I look up to him. It’s not that he could still hit an ace at 42. Hardly anyone can serve like that at 22. It’s how much you must still care about tennis to pack your bag, after everything you’ve won, and turn up for the first round of qualifying.',
            'When I think of Ivo, the serve is the first thing that comes to mind. But it’s that trip to qualifying that makes me take my hat off to him.',
        ],
        labels:['Ivo on growing up in Zagreb (ATP)','The ATP on his ace count','ATP career notes: titles and the Pune final','US Open: the 2021 qualifiers']},
};
const sources=[
    'https://www.atptour.com/en/news/ivo-karlovic-my-point-2019',
    'https://www.atptour.com/en/news/best-of-2024-retirements-part-1',
    'https://www.atptour.com/-/media/files/media-guide/2020/2020-atp-media-guide-player-bios-e-to-k.pdf#page=20',
    'https://www.usopen.org/en_US/news/articles/2021-08-27/2021_us_open_qualifying_day_3_cressy_loeb_eubanks_to_represent_us_in_main_draw.html',
];
const origin='https://bonzobyte.com';
function story(lang,editions,links){
    const c=editions[lang], alt=lang==='hr'?'en':'hr', other=editions[alt], url=origin+c.path;
    return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${c.title} | ${c.section} · BonzoByte</title><meta name="description" content="${c.description}"><link rel="canonical" href="${url}">
${Object.entries(editions).map(([l,s])=>`<link rel="alternate" hreflang="${l}" href="${origin+s.path}">`).join('\n')}
<meta property="og:type" content="article"><meta property="og:locale" content="${c.locale}"><meta property="og:locale:alternate" content="${other.locale}"><meta property="og:site_name" content="BonzoByte Tennis">
<meta property="og:title" content="${c.title}"><meta property="og:description" content="${c.description}"><meta property="og:url" content="${url}">
<style>
:root{color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#f7f8f2;color:#1e322b;font:1.06rem/1.65 system-ui,sans-serif}
nav,main,footer{max-width:44rem;margin:auto;padding:1rem clamp(1rem,4vw,2rem)}nav,footer{font-size:.94rem}nav{display:flex;justify-content:space-between;flex-wrap:wrap;gap:.5rem}a{color:#205c47;text-underline-offset:.18em}
header,footer{border-top:1px solid #a5b4a3}h1{font:normal clamp(2.15rem,6vw,3.55rem)/1.15 Georgia,serif;text-wrap:balance;color:#102b20;margin:.5rem 0 1.4rem}footer{padding-bottom:2.5rem}
</style></head><body><nav><a href="/?lang=${lang}#archive-stories">← ${c.section}</a><a href="${other.path}" hreflang="${alt}" lang="${alt}">${c.other}</a></nav>
<main><article><header><p>${c.section} · ${c.number}</p><h1>${c.title}</h1></header>
${c.paragraphs.map(p=>`<p>${p}</p>`).join('\n')}
</article>${c.note ? `<aside aria-labelledby="archive-note"><h2 id="archive-note">${c.note.heading}</h2><p>${c.note.text}</p></aside>` : ''}</main><footer><p>${c.sources}:</p><ul>${links.map((s,i)=>`<li><a href="${s}">${c.labels[i]}</a></li>`).join('')}</ul></footer></body></html>`;
}
export const renderEditions=(editions,links)=>Object.entries(editions).map(([lang,c])=>[c.path,story(lang,editions,links)]);
export const karlovicStories=renderEditions(karlovic,sources);
