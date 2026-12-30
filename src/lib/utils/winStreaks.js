// Winning runs for the newsletter's "straight wins" box.
// Plain functions with no $lib imports, so node can load this file for tests.

// A row counts once both scores are in; 0-0 is a game nobody has played yet.
const played = (g) => g.pa != null && g.pb != null && !(g.pa === 0 && g.pb === 0);

// The longest winning run still alive after the recap's week: { manager, wins }, or
// null with no standings. Every game played counts: regular season, playoffs,
// placement and consolation. A loss or a tie ends the run; a bye has no row, so it
// changes nothing. Runs carry across seasons. Level runs go to the higher in the standings.
export const liveWinRun = (games, recap) => {
    const upTo = (g) => g.season < recap?.season || (g.season === recap?.season && g.week <= recap?.week);
    const run = new Map();
    for (const g of (games || []).filter((g) => played(g) && upTo(g)).sort((a, b) => a.season - b.season || a.week - b.week)) {
        for (const [me, mp, op] of [[g.a, g.pa, g.pb], [g.b, g.pb, g.pa]]) run.set(me, mp > op ? (run.get(me) || 0) + 1 : 0);
    }
    return (recap?.standings || [])
        .map((s) => ({ manager: s.manager, wins: run.get(s.manager) || 0 }))
        .sort((x, y) => y.wins - x.wins)[0] || null;
};
