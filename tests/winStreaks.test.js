// Run with: node --test tests/winStreaks.test.js
// Made-up managers and scores only, never live league data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { liveWinRun } from '../src/lib/utils/winStreaks.js';

// one game: a beats b unless scores are given
const game = (season, week, a, b, pa = 100, pb = 90, label = null) =>
    ({ season, week, a, pa, b, pb, playoff: label !== null, label });
const recap = (season, week, ...managers) => ({ season, week, standings: managers.map((manager) => ({ manager })) });
// ann wins weeks 1 to 3 of 2001, each against someone new
const threeWins = [game(2001, 1, 'ann', 'bob'), game(2001, 2, 'ann', 'cat'), game(2001, 3, 'ann', 'dov')];
const annAfter = (week, ...more) => liveWinRun([...threeWins, ...more], recap(2001, week, 'ann')).wins;

test('a semifinal loss ends the run', () => {
    assert.equal(annAfter(4, game(2001, 4, 'bob', 'ann', 100, 90, 'Semifinal')), 0);
});

test('a playoff win extends the run', () => {
    assert.equal(annAfter(4, game(2001, 4, 'ann', 'bob', 100, 90, 'Quarterfinal')), 4);
});

test('a bye week keeps the run and the next win extends it', () => {
    const others = game(2001, 4, 'bob', 'cat', 100, 90, 'Quarterfinal');
    assert.equal(annAfter(4, others), 3);
    assert.equal(annAfter(5, others, game(2001, 5, 'ann', 'bob', 100, 90, 'Semifinal')), 4);
});

test('a consolation win extends the run', () => {
    assert.equal(annAfter(4, game(2001, 4, 'ann', 'bob', 100, 90, 'Consolation')), 4);
});

test('a consolation loss ends the run', () => {
    assert.equal(annAfter(4, game(2001, 4, 'bob', 'ann', 100, 90, 'Consolation')), 0);
});

test('a tie ends the run for both sides', () => {
    const games = [...threeWins, game(2001, 3, 'eve', 'fay'), game(2001, 4, 'ann', 'eve', 95, 95)];
    assert.equal(liveWinRun(games, recap(2001, 4, 'ann')).wins, 0);
    assert.equal(liveWinRun(games, recap(2001, 4, 'eve')).wins, 0);
});

test('a row with missing scores or 0-0 is skipped', () => {
    for (const [pa, pb] of [[null, null], [null, 90], [100, null], [0, 0]]) {
        assert.equal(annAfter(4, game(2001, 4, 'ann', 'bob', pa, pb)), 3, `${pa}-${pb}`);
    }
});

test('a real score of 0 against points is still a game', () => {
    assert.equal(annAfter(4, game(2001, 4, 'ann', 'bob', 0, 90)), 0);
});

test('games after the recap week are ignored', () => {
    const later = [game(2001, 4, 'bob', 'ann'), game(2002, 1, 'bob', 'ann')];
    assert.equal(annAfter(3, ...later), 3);
    assert.equal(annAfter(2, ...later), 2);
});

test('a run carries across seasons', () => {
    const games = [...threeWins, game(2002, 1, 'ann', 'bob')];
    assert.equal(liveWinRun(games, recap(2002, 1, 'ann')).wins, 4);
});

test('the order of the rows does not matter', () => {
    const games = [game(2001, 1, 'bob', 'ann'), game(2001, 2, 'ann', 'bob'), game(2001, 10, 'ann', 'cat'), game(2002, 1, 'ann', 'dov')];
    for (const list of [games, [...games].reverse(), [games[2], games[0], games[3], games[1]]]) {
        const before = [...list];
        assert.equal(liveWinRun(list, recap(2002, 1, 'ann')).wins, 3);
        assert.deepEqual(list, before);
    }
});

test('the longest run wins, and level runs go to the higher in the standings', () => {
    const games = [...threeWins, game(2001, 1, 'eve', 'fay'), game(2001, 2, 'eve', 'fay'), game(2001, 3, 'eve', 'fay')];
    assert.deepEqual(liveWinRun(games, recap(2001, 3, 'fay', 'eve', 'ann')), { manager: 'eve', wins: 3 });
    assert.deepEqual(liveWinRun(games, recap(2001, 3, 'fay', 'ann', 'eve')), { manager: 'ann', wins: 3 });
    assert.deepEqual(liveWinRun(games.slice(0, 5), recap(2001, 3, 'eve', 'ann')), { manager: 'ann', wins: 3 });
});

test('empty input gives no run instead of an error', () => {
    assert.equal(liveWinRun([], undefined), null);
    assert.equal(liveWinRun(null, { season: 2001, week: 1, standings: null }), null);
    assert.deepEqual(liveWinRun([], recap(2001, 1, 'ann')), { manager: 'ann', wins: 0 });
});

test('a very long manager key works', () => {
    const long = 'x'.repeat(130);
    assert.deepEqual(liveWinRun([game(2001, 1, long, 'bob')], recap(2001, 1, long)), { manager: long, wins: 1 });
});

test('a new season sorts after the old one, whatever the week numbers', () => {
    // a week 1 loss after three wins the year before leaves no live streak
    assert.equal(liveWinRun([...threeWins, game(2002, 1, 'bob', 'ann')], recap(2002, 1, 'ann')).wins, 0);
});
