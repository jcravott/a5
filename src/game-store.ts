import { Injectable, signal } from '@angular/core';
import { createGame, play } from './rules';
import type { Action, Game } from './rules';
import { GameStorage } from './storage';
import type { Match } from './storage';

@Injectable({ providedIn: 'root' })
export class GameStore {
  private readonly storage = new GameStorage();
  private readonly current = signal<Game | null>(null);
  readonly game = this.current.asReadonly();
  readonly matches = signal<Match[]>([]);
  readonly loading = signal(true);
  readonly notice = signal('');
  private queue = Promise.resolve();

  constructor() {
    this.queue = this.storage.load().then(data => {
      this.current.set(data.game);
      this.matches.set(data.matches);
      if (data.invalid) this.notice.set('The saved match is incompatible. You can start a new game.');
    }).catch(() => this.notice.set('Local storage is unavailable. Play can continue in this tab.'))
      .finally(() => this.loading.set(false));
  }

  start(names: string[]) { this.update(createGame(names)); }

  async discard() {
    const game = this.game();
    if (game?.phase === 'finished') return;
    if (await this.persist(null) && this.game() === game) this.current.set(null);
  }

  async saveBeforeLeaving() {
    await this.queue;
    let game = this.game();
    while (game && game.phase !== 'finished') {
      if (!await this.persist(game)) return false;
      if (game === this.game()) return true;
      game = this.game();
    }
    await this.queue;
    return true;
  }

  act(action: Action) {
    const game = this.game();
    if (!game) return false;
    const next = play(game, action);
    if (next === game) return false;
    this.update(next);
    return true;
  }

  private update(game: Game | null) {
    this.current.set(game);
    void this.persist(game);
  }

  private persist(game: Game | null) {
    const result = this.queue.then(async () => {
      await this.storage.write(game);
      if (game?.completed) this.matches.set((await this.storage.load()).matches);
      this.notice.set('');
      return true;
    }).catch(() => {
      this.notice.set('This change could not be saved. Keep this tab open to continue.');
      return false;
    });
    this.queue = result.then(() => undefined);
    return result;
  }
}
