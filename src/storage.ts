import { discs, MAX_PLAYERS, MIN_PLAYERS, STARTING_DISCS } from './rules.ts';
import type { Game, Challenge } from './rules.ts';

export interface Match {
  id: string;
  players: { name: string; points: number }[];
  winner: number;
  completed: string;
  rounds: number;
  challenges: Challenge[];
}

function validGame(value: unknown): value is Game {
  if (!value || typeof value !== 'object') return false;
  const g = value as Game;
  if (g.version !== 1 || typeof g.id !== 'string' || !Array.isArray(g.players) ||
      g.players.length < MIN_PLAYERS || g.players.length > MAX_PLAYERS) return false;
  const index = (i: number) => Number.isInteger(i) && i >= 0 && i < g.players.length;
  const stock = (value: unknown) => Array.isArray(value) && value.length <= STARTING_DISCS.length &&
    new Set(value).size === value.length && value.every(d => Object.hasOwn(discs, d));
  const reveals = (value: unknown) => Array.isArray(value) && value.every(r =>
    r && index(r.player) && Object.hasOwn(discs, r.disc));
  return Number.isInteger(g.round) && g.round >= 1 &&
    ['initial', 'adding', 'bidding', 'reveal', 'penalty', 'receipt', 'starter', 'result'].includes(g.phase) &&
    index(g.turn) && index(g.starter) && (g.leader === null ? ['initial', 'adding'].includes(g.phase) : index(g.leader)) &&
    (g.nextStarter === null || index(g.nextStarter)) && g.winner === null && g.completed === null &&
    Number.isInteger(g.bid) && g.bid >= 0 && g.bid <= g.players.length * STARTING_DISCS.length &&
    g.players.every(p => p && typeof p.name === 'string' && p.name.trim() && stock(p.discs) && stock(p.stack) &&
      Number.isInteger(p.points) && p.points >= 0 && p.points < 2) &&
    Array.isArray(g.passed) && g.passed.every(index) &&
    (g.lost === null || Object.hasOwn(discs, g.lost)) && reveals(g.reveals) &&
    (g.phase !== 'receipt' || g.lost !== null) &&
    Array.isArray(g.challenges) && g.challenges.every(c => c && index(c.challenger) && reveals(c.reveals) &&
      Number.isInteger(c.round) && Number.isInteger(c.bid) && ['success', 'failure'].includes(c.outcome));
}

export class GameStorage {
  private opened?: Promise<IDBDatabase>;
  private readonly factory: IDBFactory;

  constructor(factory?: IDBFactory) {
    this.factory = factory ?? globalThis.indexedDB;
  }

  private open() {
    return this.opened ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = this.factory.open('petal-bluff', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('save');
        request.result.createObjectStore('matches', { keyPath: 'id' });
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => { db.close(); this.opened = undefined; };
        resolve(db);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('Close other game tabs to use saved data.'));
    }).catch(error => { this.opened = undefined; throw error; });
  }

  async load() {
    const db = await this.open();
    return new Promise<{ game: Game | null; invalid: boolean; matches: Match[] }>((resolve, reject) => {
      const tx = db.transaction(['save', 'matches']);
      const save = tx.objectStore('save').get('current');
      const matches = tx.objectStore('matches').getAll();
      tx.oncomplete = () => {
        let game: Game | null = null;
        if (validGame(save.result)) {
          game = save.result;
          // Older saves may contain unused manual selection data.
          delete (game as Game & {lossChoices?: unknown}).lossChoices;
          if (game.phase === 'penalty' && game.leader !== null) game.turn = game.leader;
        }
        resolve({ game, invalid: save.result !== undefined && !game,
          matches: (matches.result as Match[]).sort((a, b) => b.completed.localeCompare(a.completed)) });
      };
      tx.onabort = () => reject(tx.error);
    });
  }

  async write(game: Game | null) {
    const db = await this.open();
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(['save', 'matches'], 'readwrite');
      const save = tx.objectStore('save');
      if (game?.winner != null && game.completed) {
        const match: Match = {
          id: game.id, players: game.players.map(({ name, points }) => ({ name, points })),
          winner: game.winner, completed: game.completed, rounds: game.round,
          challenges: game.challenges,
        };
        tx.objectStore('matches').put(match);
        save.delete('current');
      } else if (game) save.put(game, 'current');
      else save.delete('current');
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  }
}

export function playerStats(matches: Match[]) {
  const stats = new Map<string, { name: string; played: number; wins: number; successes: number }>();
  for (const match of matches) match.players.forEach((p, i) => {
    const key = p.name.normalize('NFKC').toLowerCase();
    const row = stats.get(key) ?? { name: p.name, played: 0, wins: 0, successes: 0 };
    row.played++;
    row.wins += Number(i === match.winner);
    row.successes += p.points;
    stats.set(key, row);
  });
  return [...stats.values()].sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name));
}
