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
export const trackingOnly = params => [...params.keys()].every(k=>/^(utm_[a-z_]+|gclid|fbclid)$/.test(k));
