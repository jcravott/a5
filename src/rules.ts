export const discs = {
  pink: { emoji: '🌸', name: 'Pink Flower' },
  rose: { emoji: '🌹', name: 'Rose' },
  sunflower: { emoji: '🌻', name: 'Sunflower' },
  skull: { emoji: '💀', name: 'Skull' },
} as const;

export type Disc = keyof typeof discs;
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 7;
export const STARTING_DISCS = Object.keys(discs) as Disc[];

type Phase = 'initial' | 'adding' | 'bidding' | 'reveal' | 'penalty' | 'receipt' | 'starter' | 'result' | 'finished';

export interface Player {
  name: string;
  discs: Disc[];
  stack: Disc[];
  points: number;
}

export interface Challenge {
  round: number;
  challenger: number;
  bid: number;
  reveals: { player: number; disc: Disc }[];
  outcome: 'success' | 'failure';
}

export interface Game {
  version: 1;
  id: string;
  players: Player[];
  round: number;
  starter: number;
  turn: number;
  phase: Phase;
  bid: number;
  leader: number | null;
  passed: number[];
  reveals: Challenge['reveals'];
  challenges: Challenge[];
  lossChoices: Disc[];
  lost: Disc | null;
  nextStarter: number | null;
  winner: number | null;
  completed: string | null;
}

export type Action =
  | { type: 'place'; disc: Disc }
  | { type: 'placeInitial'; player: number; disc: Disc }
  | { type: 'beginRound' }
  | { type: 'bid'; amount: number }
  | { type: 'pass' }
  | { type: 'reveal'; player: number }
  | { type: 'lose'; index: number }
  | { type: 'acknowledge' }
  | { type: 'chooseStarter'; player: number }
  | { type: 'nextRound' };

export const nameKey = (name: string) => name.trim().normalize('NFKC').toLowerCase();

export function createGame(names: string[], random = Math.random): Game {
  const cleaned = names.map(name => name.trim());
  if (cleaned.length < MIN_PLAYERS || cleaned.length > MAX_PLAYERS ||
      cleaned.some(name => !name || name.length > 28) ||
      new Set(cleaned.map(nameKey)).size !== cleaned.length) {
    throw new Error(`Enter ${MIN_PLAYERS}–${MAX_PLAYERS} unique player names.`);
  }
  const starter = Math.floor(random() * cleaned.length);
  return {
    version: 1, id: Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join(''),
    round: 1, starter, turn: starter, phase: 'initial',
    players: cleaned.map(name => ({ name, discs: [...STARTING_DISCS], stack: [], points: 0 })),
    bid: 0, leader: null, passed: [], reveals: [], challenges: [], lossChoices: [], lost: null,
    nextStarter: null, winner: null, completed: null,
  };
}

export const active = (g: Game) => g.players.flatMap((p, i) => p.discs.length ? [i] : []);
export const available = (p: Player) => p.discs.filter(disc => !p.stack.includes(disc));
export const readyCount = (g: Game) => active(g).filter(i => g.players[i].stack.length === 1).length;
export type DiscType = 'flower' | 'skull';
export function pickDisc(player: Player, type: DiscType, random = Math.random): Disc | undefined {
  const choices = available(player).filter(disc => (disc === 'skull') === (type === 'skull'));
  return choices[Math.floor(random() * choices.length)];
}
export const unrevealed = (g: Game, player: number) =>
  g.players[player].stack.length - g.reveals.filter(item => item.player === player).length;
export const totalPlaced = (g: Game) => g.players.reduce((sum, p) => sum + p.stack.length, 0);
export const revealTargets = (g: Game) => g.phase !== 'reveal' || g.leader === null ? [] :
  unrevealed(g, g.leader) ? [g.leader] : active(g).filter(i => unrevealed(g, i) > 0);

function clockwise(g: Game, from: number, eligible: number[]): number {
  for (let step = 1; step <= g.players.length; step++) {
    const player = (from + step) % g.players.length;
    if (eligible.includes(player)) return player;
  }
  throw new Error('No eligible player.');
}

function continueBid(g: Game, from: number) {
  const eligible = active(g).filter(i => i !== g.leader && !g.passed.includes(i));
  if (!eligible.length || g.bid === totalPlaced(g)) {
    g.phase = 'reveal';
    g.turn = g.leader!;
  } else {
    g.phase = 'bidding';
    g.turn = clockwise(g, from, eligible);
  }
}

function finish(g: Game, winner: number) {
  g.phase = 'finished';
  g.winner = winner;
  g.completed = new Date().toISOString();
}

function startNextRound(g: Game, starter: number) {
  for (const player of g.players) player.stack = [];
  g.round++;
  g.starter = g.turn = starter;
  g.phase = 'initial';
  g.bid = 0;
  g.leader = null;
  g.passed = [];
  g.reveals = [];
  g.nextStarter = null;
}

function shuffle(items: Disc[], random: () => number) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Invalid actions return the unchanged object so the UI and persistence ignore them.
export function play(current: Game, action: Action, random = Math.random): Game {
  const g = structuredClone(current);
  const p = g.players[g.turn];
  const leader = g.leader;
  switch (action.type) {
    case 'placeInitial': {
      if (g.phase !== 'initial' || !active(g).includes(action.player)) return current;
      const player = g.players[action.player];
      if (player.stack.length || !available(player).includes(action.disc)) return current;
      player.stack.push(action.disc);
      break;
    }
    case 'beginRound':
      if (g.phase !== 'initial' || readyCount(g) !== active(g).length) return current;
      g.phase = 'adding';
      g.turn = g.starter;
      break;
    case 'place':
      if (g.phase !== 'adding' || !available(p).includes(action.disc)) return current;
      p.stack.push(action.disc);
      g.turn = clockwise(g, g.turn, active(g));
      break;
    case 'bid':
      if (!['adding', 'bidding'].includes(g.phase) || !Number.isInteger(action.amount) ||
          action.amount <= g.bid || action.amount > totalPlaced(g)) return current;
      g.bid = action.amount;
      g.leader = g.turn;
      continueBid(g, g.turn);
      break;
    case 'pass':
      if (g.phase !== 'bidding') return current;
      g.passed.push(g.turn);
      continueBid(g, g.turn);
      break;
    case 'reveal': {
      if (leader === null || !revealTargets(g).includes(action.player)) return current;
      const disc = g.players[action.player].stack[unrevealed(g, action.player) - 1];
      g.reveals.push({ player: action.player, disc });
      if (disc !== 'skull' && g.reveals.length < g.bid) break;
      g.challenges.push({
        round: g.round, challenger: leader, bid: g.bid, reveals: [...g.reveals],
        outcome: disc === 'skull' ? 'failure' : 'success',
      });
      if (disc === 'skull') {
        const owner = g.players[action.player];
        if (action.player !== leader && owner.discs.length === 1) {
          owner.discs = [];
          const remaining = active(g);
          if (remaining.length === 1) {
            finish(g, remaining[0]);
            break;
          }
        }
        g.phase = 'penalty';
        g.turn = action.player;
        const stock = g.players[leader].discs;
        g.lossChoices = leader === action.player ? [...stock] : shuffle(stock, random);
      } else {
        g.players[leader].points++;
        g.nextStarter = leader;
        g.phase = 'result';
        if (g.players[leader].points === 2) finish(g, leader);
      }
      break;
    }
    case 'lose': {
      if (g.phase !== 'penalty' || leader === null || !Number.isInteger(action.index)) return current;
      const disc = g.lossChoices[action.index];
      if (!disc) return current;
      g.players[leader].discs = g.players[leader].discs.filter(item => item !== disc);
      g.nextStarter = g.players[leader].discs.length ? leader :
        g.turn !== leader && g.players[g.turn].discs.length ? g.turn : null;
      g.lost = disc;
      g.lossChoices = [];
      g.turn = leader;
      g.phase = 'receipt';
      break;
    }
    case 'acknowledge': {
      if (g.phase !== 'receipt') return current;
      g.lost = null;
      const remaining = active(g);
      if (remaining.length === 1) finish(g, remaining[0]);
      else if (g.nextStarter === null) g.phase = 'starter';
      else startNextRound(g, g.nextStarter);
      break;
    }
    case 'chooseStarter':
      if (g.phase !== 'starter' || !active(g).includes(action.player)) return current;
      startNextRound(g, action.player);
      break;
    case 'nextRound':
      if (g.phase !== 'result' || g.nextStarter === null) return current;
      startNextRound(g, g.nextStarter);
      break;
  }
  return g;
}
