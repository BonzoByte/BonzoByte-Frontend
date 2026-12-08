import { karlovic, renderEditions } from './archive-karlovic.mjs';

// Validated archival match 143301 / 822279791, release 10df74174b3bb8fae3d7c8cad8407e7bba4fee6e6595e7536974a61d644666b2.
// match-details pre-match grass means m108/m110; independently identical to the last M_S3 points
// for 436116 (19 June) and 434305 (13 June). Do not use the post-match m104/m106.
const ivo=30.103676679163012, lleyton=37.359593844343685;
const ts=(n,lang)=>n.toLocaleString(lang==='hr'?'hr-HR':'en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
export const snails={
    hr:{
        path:'/price-iz-arhive/dok-sam-ja-skupljao-puzeve',
        title:'Dok sam ja skupljao puževe, Ivo je izbacio prvog nositelja',
        section:'Priče iz arhive',number:'Br. 8',locale:'hr_HR',other:'Read in English',sources:'Izvori',
        description:'Wimbledon 2003. Karlović je izgubio prvi set od Hewitta. Kod mene je prestala kiša i učinilo mi se da je to dobar trenutak za otići po puževe.',
        paragraphs:[
            'Ne sjećam se rezultata pri kojem sam ustao od televizora. Sjećam se zašto sam ustao: kod mene je prestala kiša. Kad poslije kiše po livadama oko kuće iziđu vinogradarski puževi, ideš ih skupljati. A meni se činilo da na televiziji ionako više nemam što čekati.',
            'Bio je 23. lipnja 2003., prvi dan Wimbledona. Lleyton Hewitt izišao je na središnji teren braniti naslov. Ivo Karlović do tog je terena morao preko kvalifikacija. Bio mu je to prvi meč u glavnom ždrijebu nekog Grand Slama, a prvi set otišao je Hewittu 6:1. Navijao sam za Ivu, ali nisam vidio kako bi on to mogao okrenuti. Otišao sam na livadu.',
            'Evo kojeg mi je poena danas najviše žao. U drugom setu Hewitt vodi 5:4, ima set-loptu i dočekao je drugi servis. Krene po paraleli. Promašaj za nekoliko centimetara. Malo poslije igraju tie-break i Ivo ga dobiva 7:5. Sad njih dvojica imaju po set.',
            'Kad sam se nakon par sati vratio kući, Ivo je već dobio i treći i četvrti. <strong>1:6, 7:6 (7:5), 6:3, 6:4.</strong> Prvi nositelj ispao je odmah u prvom kolu. Najdraži tenisač dobije takav meč, a ja, koji sam mogao gledati sve do kraja, skupljam puževe.',
            'Da sam ostao pred televizorom, možda bih danas pamtio posljednji servis. Ovako mi svaki put kad netko spomene Karlovića i Hewitta na pamet padne ona mokra livada. Još mi je krivo što nisam ostao.',
        ],
        note:{heading:'Koliki je Ivo bio autsajder?',text:`U BonzoByteovoj rekonstrukciji Hewitt je prije prvog servisa imao <strong>${ts(lleyton,'hr')} TS</strong> na travi, Karlović <strong>${ts(ivo,'hr')} TS</strong>. Razlika je bila <strong>${ts(lleyton-ivo,'hr')} bodova</strong> u Hewittovu korist. TS je ovdje ocjena snage prema dotadašnjim ishodima mečeva na travi, a ne postotak pobjede. U nju nije ušao ni prvi set ovog meča, a kamoli konačni rezultat. To je današnji pogled u arhivu, ne prognoza objavljena 2003.`},
        labels:['Službeni ždrijeb i rezultat (Wimbledon)','Izvještaj s meča i Hewittov opis set-lopte (The Guardian)','Meč u BonzoByteovoj arhivi'],
    },
    en:{
        path:'/stories-from-the-archive/while-i-was-out-collecting-snails',
        title:'While I was out collecting snails, Ivo knocked out the top seed',
        section:'Stories from the archive',number:'No. 8',locale:'en_GB',other:'Čitaj na hrvatskom',sources:'Sources',
        description:'Wimbledon, 2003. Karlović had lost the first set to Hewitt. Back home the rain had stopped, and I thought I’d found a good time to go looking for snails.',
        paragraphs:[
            'I couldn’t tell you the score when I got up from the TV. I can tell you why I got up: the rain had stopped at home. That’s when the big edible snails come out in the meadows around our house, and that’s when you go looking for them. I didn’t think I’d miss much on the tennis.',
            'It was 23 June 2003, the opening day of Wimbledon. Lleyton Hewitt walked out on Centre Court to defend his title. Ivo Karlović had come through qualifying to get there. It was his first singles match in the main draw of a major, and Hewitt took the first set 6–1. I was rooting for Ivo. I just couldn’t see a way back for him. Off I went.',
            'There’s one point in particular I wish I’d seen. Hewitt leads 5–4 in the second, has a set point and gets a second serve to hit. He goes down the line. Out by a few centimetres. A little later they’re playing a tie-break, and Ivo takes it 7–5. A set apiece.',
            'By the time I got home a couple of hours later, Ivo had won the third and the fourth as well. <strong>1–6, 7–6 (7–5), 6–3, 6–4.</strong> The top seed was out in the first round. My favourite player had just won a match like that, and I’d spent the afternoon picking up snails.',
            'Had I stayed in front of the TV, perhaps I’d remember the last serve. As it is, whenever someone mentions Karlović and Hewitt, the first thing I see is that wet meadow. I still wish I’d stayed.',
        ],
        note:{heading:'How much of an underdog was Ivo?',text:`In BonzoByte’s historical reconstruction, Hewitt’s grass rating before the first serve was <strong>${ts(lleyton,'en')} TS</strong> to Karlović’s <strong>${ts(ivo,'en')} TS</strong>. That’s a <strong>${ts(lleyton-ivo,'en')}-point</strong> gap in Hewitt’s favour. TS here measures strength using earlier match results on grass; it isn’t a win percentage. Neither the first set nor the eventual result went into those two ratings. This is a look back through the archive, not a forecast issued in 2003.`},
        labels:['Official draw and score (Wimbledon)','Match report and Hewitt’s account of the set point (The Guardian)','The match in the BonzoByte archive'],
    },
};
for(const lang of ['hr','en']){
    const previous=karlovic[lang];
    snails[lang].note.text+=` ${lang==='hr'?'O Ivi sam pisao i u priči':'My other story about Ivo:'} <a href="${previous.path}">${previous.title}</a>.`;
}
export const snailsStories=renderEditions(snails,[
    'https://assets.wimbledon.com/archive/draws/pdfs/draws/2003_MS_A4.pdf',
    'https://www.theguardian.com/sport/2003/jun/24/tennis.wimbledon200311',
    '/matches/id/143301',
]);
