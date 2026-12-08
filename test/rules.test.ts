import test from 'node:test';
import assert from 'node:assert/strict';
import { active, available, createGame, pickDisc, play, revealTargets, STARTING_DISCS } from '../src/rules.ts';
import type { Action, Disc, Game } from '../src/rules.ts';

const names = ['Ari', 'Bo', 'Chen'];
const game = () => createGame(names, () => 0);
const begin = { type: 'beginRound' } as const;
const placeFor = (player: number, disc: Disc): Action => ({ type: 'placeInitial', player, disc });

function run(g: Game, ...actions: Action[]) {
  for (const action of actions) g = play(g, action);
  return g;
}

function initial(g: Game, ...discs: Disc[]) {
  const seats = active(g);
  assert.equal(seats.length, discs.length);
  return run(g, ...seats.map((player, index) => placeFor(player, discs[index])), begin);
}
const place = (disc: Disc): Action => ({ type: 'place', disc });
const bid = (amount: number): Action => ({ type: 'bid', amount });
const reveal = (player: number): Action => ({ type: 'reveal', player });
const pass = { type: 'pass' } as const;
const lose = { type: 'loseRandomDisc' } as const;
const done = { type: 'acknowledge' } as const;
const next = { type: 'nextRound' } as const;

test('any player can place once and Begin Round preserves the chosen starter', () => {
  let g = createGame(names, () => 0.8);
  assert.equal(g.turn, 2);
  assert.equal(play(g, bid(1)), g);
  assert.equal(play(g, begin), g);
  g = play(g, placeFor(1, 'rose'));
  assert.equal(play(g, placeFor(1, 'skull')), g);
  g = run(g, placeFor(0, 'pink'), placeFor(2, 'sunflower'));
  assert.equal(g.phase, 'initial');
  assert.equal(play(g, bid(1)), g);
  g = play(g, begin);
  assert.equal(g.phase, 'adding');
  assert.equal(g.turn, 2);
  assert.throws(() => createGame(['A', 'a', 'B']), /unique/);
});

test('unused discs are unique and additional placements preserve the order', () => {
  let g = initial(game(), 'pink', 'rose', 'sunflower');
  assert.equal(play(g, place('pink')), g);
  g = run(g, place('skull'), place('sunflower'), place('rose'));
  assert.deepEqual(available(g.players[0]), ['rose', 'sunflower']);
  assert.deepEqual(g.players[0].stack, ['pink', 'skull']);
  assert.equal(g.turn, 0);
});

test('Flower selects among unused flowers and missing types yield no disc', () => {
  const p = game().players[0];
  assert.equal(pickDisc(p, 'flower', () => 0), 'pink');
  assert.equal(pickDisc(p, 'flower', () => .99), 'sunflower');
  p.discs = ['pink', 'rose'];
  p.stack = ['pink'];
  assert.equal(pickDisc(p, 'flower', () => 0), 'rose');
  assert.equal(pickDisc(p, 'skull'), undefined);
  p.stack.push('rose');
  assert.equal(pickDisc(p, 'flower'), undefined);
});

test('bids must increase within the placed total and passed players stay out', () => {
  let g = run(initial(game(), 'pink', 'rose', 'sunflower'), place('rose'), place('pink'), place('pink'));
  for (const amount of [0, -1, 7, 1.2]) assert.equal(play(g, bid(amount)), g);
  g = run(g, bid(1), pass, bid(2));
  assert.equal(g.turn, 0);
  assert.equal(play(g, bid(2)), g);
  assert.equal(play(g, place('skull')), g);
  g = run(g, bid(3), bid(6));
  assert.deepEqual(g.passed, [1]);
  assert.equal(g.phase, 'reveal');
  assert.equal(g.leader, 2);
});

test('own stack first, top down, then opponent stacks may be switched', () => {
  let g = run(initial(game(), 'pink', 'rose', 'sunflower'),
    place('rose'), place('sunflower'), place('pink'), bid(5), pass, pass);
  assert.deepEqual(revealTargets(g), [0]);
  assert.equal(play(g, reveal(1)), g);
  g = run(g, reveal(0), reveal(0), reveal(1), reveal(2), reveal(1));
  assert.deepEqual(g.reveals.map(r => r.disc), ['rose', 'pink', 'sunflower', 'pink', 'rose']);
  assert.equal(g.phase, 'result');
  assert.equal(g.players[0].points, 1);
});

test('stops when a low bid is met, resets stacks, and wins on the second success', () => {
  let g = run(initial(game(), 'skull', 'pink', 'pink'),
    place('rose'), place('rose'), place('rose'), bid(1), pass, pass, reveal(0));
  assert.equal(g.reveals.length, 1);
  g = run(g, next);
  assert.ok(g.players.every(p => p.stack.length === 0));
  assert.equal(g.starter, 0);
  g = run(initial(g, 'pink', 'rose', 'sunflower'), bid(1), pass, pass, reveal(0));
  assert.equal(g.phase, 'finished');
  assert.equal(g.winner, 0);
});

test('random loss can remove a placed disc once and Continue clears the private result', () => {
  let g = run(initial(game(), 'pink', 'skull', 'rose'), bid(2), pass, pass, reveal(0));
  g = play(g, reveal(1), () => 0);
  assert.equal(g.turn, 0);
  assert.equal(g.phase, 'penalty');
  assert.equal(play(g, reveal(2)), g);
  const challengeLog = g.challenges;
  g = play(g, lose, () => 0);
  assert.equal(g.phase, 'receipt');
  assert.equal(g.turn, 0);
  assert.equal(g.lost, 'pink');
  assert.deepEqual(g.players[0].discs, ['rose', 'sunflower', 'skull']);
  assert.equal(play(g, lose, () => 0.99), g);
  assert.deepEqual(g.challenges, challengeLog);
  g = play(g, done);
  assert.equal(g.lost, null);
  assert.equal(g.phase, 'initial');
  assert.equal(g.round, 2);
  assert.equal(g.starter, 0);
  assert.ok(g.players.every(p => p.stack.length === 0));
  assert.equal(g.challenges[0].outcome, 'failure');
});

test('each owned disc has an equal interval in the random draw at every collection size', () => {
  for (let size = 1; size <= STARTING_DISCS.length; size++) {
    const g = game();
    const owned = STARTING_DISCS.slice(0, size);
    g.players[0].discs = owned;
    const pending = run(initial(g, 'pink', 'skull', 'rose'), bid(2), pass, pass, reveal(0), reveal(1));
    const draws = Array.from({length: 240}, (_, i) => play(pending, lose, () => (i + .5) / 240).lost);
    for (const disc of owned) assert.equal(draws.filter(drawn => drawn === disc).length, 240 / size);
  }
});

test('self elimination lets the Challenger select an eligible starter', () => {
  const g = game();
  g.players[0].discs = ['skull'];
  let state = initial(g, 'skull', 'pink', 'rose');
  assert.deepEqual(available(state.players[0]), []);
  assert.equal(play(state, place('pink')), state);
  state = run(state, bid(1), pass, pass, reveal(0), lose);
  assert.equal(state.phase, 'receipt');
  assert.equal(play(state, {type:'acknowledge', starter:0}), state);
  assert.equal(play(state, done).starter, 1);
  state = play(state, {type:'acknowledge', starter:2});
  assert.equal(state.phase, 'initial');
  assert.equal(state.turn, 2);
  assert.deepEqual(active(state), [1, 2]);
});

test('the last survivor wins when an opponent reveals their own sole Skull', () => {
  const g = game();
  g.players[0].discs = ['skull'];
  g.players[1].discs = [];
  const state = run(initial(g, 'skull', 'rose'), bid(1), pass, reveal(0), lose, done);
  assert.equal(state.phase, 'finished');
  assert.equal(state.winner, 2);
  assert.equal(state.lost, null);
  assert.ok(state.players.every(p => p.stack.length === 0));
});

test('revealing an opponent’s last Skull also eliminates its owner', () => {
  const g = game();
  g.players[1].discs = ['skull'];
  const state = run(initial(g, 'pink', 'skull', 'rose'), bid(2), pass, pass, reveal(0), reveal(1));
  assert.deepEqual(active(state), [0, 2]);
  assert.equal(state.phase, 'penalty');
});

test('the Skull owner starts after a Challenger loses their last disc to that opponent', () => {
  const g = game();
  g.players[0].discs = ['pink'];
  const bidding = initial(g, 'pink', 'skull', 'rose');
  const state = run(bidding, bid(2), pass, pass, reveal(0), reveal(1), lose, done);
  assert.deepEqual(active(state), [1, 2]);
  assert.equal(state.starter, 1);
  assert.equal(state.phase, 'initial');
  assert.equal(play(state, placeFor(0, 'pink')), state);
});

test('automated tables terminate with legal transitions across different sizes', () => {
  for (let seed = 1; seed <= 40; seed++) {
    let value = seed;
    const random = () => ((value = (1664525 * value + 1013904223) >>> 0) / 2 ** 32);
    const pick = <T>(options: T[]) => options[Math.floor(random() * options.length)];
    const size = 3 + seed % 5;
    let g = createGame(['A', 'B', 'C', 'D', 'E', 'F', 'G'].slice(0, size), random);
    const maxPlaced = size * STARTING_DISCS.length;
    // Each round removes a disc or awards a point. Within a round each disc can be
    // placed and revealed once, bids must rise, and each player can pass only once.
    const maxRounds = maxPlaced + size;
    const maxActions = maxRounds * (3 * maxPlaced + size + 4);
    for (let steps = 0; steps < maxActions && g.phase !== 'finished'; steps++) {
      const unused = available(g.players[g.turn]);
      const total = g.players.reduce((sum, p) => sum + p.stack.length, 0);
      let action: Action;
      switch (g.phase) {
        case 'initial': {
          const waiting = active(g).filter(i => !g.players[i].stack.length);
          const seat = pick(waiting);
          action = seat === undefined ? begin : placeFor(seat, pick(available(g.players[seat])));
          break;
        }
        case 'adding': action = unused.length && random() < .45 ? place(pick(unused)) : bid(pick([1, total])); break;
        case 'bidding': action = random() < .4 ? bid(g.bid + 1) : pass; break;
        case 'reveal': action = reveal(pick(revealTargets(g))); break;
        case 'penalty': action = lose; break;
        case 'receipt': action = done; break;
        case 'starter': action = { type: 'chooseStarter', player: pick(active(g)) }; break;
        case 'result': action = next; break;
      }
      const nextState = play(g, action, random);
      assert.notEqual(nextState, g);
      g = nextState;
    }
    assert.equal(g.phase, 'finished', 'seed ' + seed);
    assert.ok(g.round <= maxRounds);
    assert.notEqual(g.winner, null);
  }
});
