import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { createGame, play, STARTING_DISCS } from '../src/rules.ts';
import { GameStorage, playerStats } from '../src/storage.ts';

test('restores complete private state and atomically archives a completed match', async () => {
  const db = new IDBFactory();
  const store = new GameStorage(db);
  const game = play(createGame(['A', 'B', 'C'], () => 0), {type:'placeInitial', player:2, disc:'skull'});
  await store.write(game);
  const reopened = new GameStorage(db);
  assert.deepEqual((await reopened.load()).game, game);

  game.phase = 'finished';
  game.winner = 0;
  game.players[0].points = 2;
  game.completed = '2026-12-08T03:00:00.000Z';
  await reopened.write(game);
  const data = await store.load();
  assert.equal(data.game, null);
  assert.equal(data.matches.length, 1);
  assert.deepEqual(data.matches[0].players[0], {name:'A', points:2});
  assert.equal(playerStats(data.matches)[0].wins, 1);
  assert.ok(!('discs' in data.matches[0].players[0]));
});

test('rejects incompatible saves and preserves the history store when discarding', async () => {
  const store = new GameStorage(new IDBFactory());
  const game = createGame(['A', 'B', 'C'], () => 0);
  await store.write({...game, version: 2} as unknown as typeof game);
  assert.deepEqual(await store.load(), {game:null, invalid:true, matches:[]});
  await store.write(null);
  assert.equal((await store.load()).invalid, false);
});

test('restores a seven-player challenge with the maximum 28-disc bid', async () => {
  const db = new IDBFactory();
  const store = new GameStorage(db);
  const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  assert.throws(() => createGame([...names, 'H']), /3–7/);
  let game = createGame(names, () => 0);
  for (let player = 0; player < names.length; player++) {
    game = play(game, {type:'placeInitial', player, disc:'pink'});
  }
  game = play(game, {type:'beginRound'});
  for (const disc of STARTING_DISCS.slice(1)) {
    for (let player = 0; player < names.length; player++) game = play(game, {type:'place', disc});
  }
  game = play(game, {type:'bid', amount:28});
  assert.equal(game.phase, 'reveal');
  assert.equal(game.bid, 28);
  await store.write(game);
  assert.deepEqual(await new GameStorage(db).load(), {game, invalid:false, matches:[]});
});
