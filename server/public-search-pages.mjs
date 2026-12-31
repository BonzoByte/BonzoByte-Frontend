// Only canonical, anonymous browsing destinations. Never infer eligibility from
// a missing auth cookie, an unfamiliar URL, or a crawler's user-agent.
export const searchPages = new Map([
    ['/matches', ['Tennis matches and results', 'Browse the tennis match grid by date or tournament, with scheduled matches and available results.']],
    ['/players', ['Tennis player archive', 'Find ATP and WTA players and explore their archived matches, ratings and performance.']],
    ['/players/compare', ['Compare two tennis players', 'Compare archived player ratings by surface or historical date, even if the players never met.']],
    ['/tournaments', ['Tennis tournament archive', 'Explore ATP and WTA tournaments and browse matches from the archive.']],
    ['/analytics', ['Tennis analytics', 'Explore tennis statistics from the BonzoByte match archive.']],
    ['/model-insights', ['Tennis model insights', 'Explore what the BonzoByte tennis model shows about players and matches.']],
    ['/simulation', ['Tennis model performance', 'Explore how the BonzoByte tennis model has performed against recorded match results.']],
    ['/community', ['Tennis community', 'Browse public tennis discussions about matches, equipment and playing the game.']],
    ['/popular', ['Popular on BonzoByte', 'Explore the tennis matches and players attracting attention on BonzoByte.']],
    ['/competition', ['BonzoByte leaderboard', 'Browse leaderboards for the BonzoByte tennis competitions.']],
    ['/tennis-break', ['Tennis Break', 'Take a break from the tennis archive and play Tennis Break.']],
    ['/fantasy', ['Fantasy tennis', 'Explore the BonzoByte fantasy tennis game and its rules.']],
    ['/privacy-policy', ['Privacy policy', 'Read how BonzoByte handles personal data and privacy choices.']],
    ['/matches/id/1937042', ['Yusuke Takahashi vs Ryuki Matsuda in Yokohama', 'Explore the archived Yokohama match featured in the BonzoByte story about winning with fewer games.']],
]);
export const searchEntry = p => '/search-entries/'+p.slice(1).replaceAll('/','--')+'.html';
const trackingKey = key => /^(utm_[a-z_]+|gclid|fbclid)$/.test(key);
export const trackingOnly = params => [...params.keys()].every(trackingKey);

// Keep the unbounded archive out of the static sitemap. Each route family
// shares an app entry, with the individual canonical URL supplied at request time.
export const archiveEntries = new Map([
    ['match', ['Tennis match details', 'Explore the players, tournament and available match results.']],
    ['player', ['Player match history', 'Browse this player’s matches, opponents and results.']],
    ['tournament', ['Tournament matches', 'Browse matches and results from this tournament.']],
    ['day', ['Daily tennis matches', 'Browse tennis matches and results for the selected date.']],
]);
export const archiveEntry = kind => '/search-entries/archive-' + kind + '.html';

export function publicDestination(path, params) {
    const route = /^\/(matches\/id|matches|players\/matches|tournaments\/matches)\/([1-9]\d{0,15})$/.exec(path);
    if (route && !Number.isSafeInteger(Number(route[2]))) return null;
    const match = route && route[1].startsWith('matches');
    let day;
    for (const [key,value] of params) {
        if (trackingKey(key)) continue;
        if (key === 'lang' && /^(en|hr|auto)$/.test(value) && params.getAll(key).length === 1) continue;
        if (match && key === 'view' && value === 'details' && params.getAll(key).length === 1) continue;
        if (path === '/matches' && key === 'day' && !day && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
            const date = new Date(value + 'T12:00:00Z');
            if (Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value) {
                day = value;
                continue;
            }
        }
        return null;
    }
    if (day) return { entry: archiveEntry('day'), canonical: path + '?day=' + day };
    if (searchPages.has(path)) return { entry: searchEntry(path) };
    if (!route) return null;
    const kind = match ? 'match' : route[1] === 'players/matches' ? 'player' : 'tournament';
    // The client resolves a legacy TPId to its real MatchId. Never guess it here.
    return { entry: archiveEntry(kind), canonical: route[1] === 'matches' ? null : path };
}
