import { Component, ElementRef, effect, inject, signal, ViewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { GameStore } from './game-store';
import { MAX_PLAYERS, MIN_PLAYERS, nameKey } from './rules';
import type { Game } from './rules';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  templateUrl: './home.html',
})
export class Home {
  readonly store = inject(GameStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly names = signal<string[]>([]);
  readonly entry = signal(false);
  readonly error = signal('');
  readonly deleting = signal(false);
  readonly minPlayers = MIN_PLAYERS;
  readonly maxPlayers = MAX_PLAYERS;
  @ViewChild('nameField') set field(el: ElementRef<HTMLInputElement> | undefined) { el?.nativeElement.focus(); }
  @ViewChild('addButton') addButton?: ElementRef<HTMLButtonElement>;
  @ViewChild('startButton') startButton?: ElementRef<HTMLButtonElement>;
  @ViewChild('confirmDialog') dialog!: ElementRef<HTMLDialogElement>;
  pending: 'discard' | 'replace' = 'discard';

  constructor() {
    if (this.route.snapshot.queryParamMap.get('edit') !== '1') return;
    const prefill = effect(() => {
      if (this.store.loading()) return;
      const game = this.store.game();
      if (game?.round === 1 && game.phase === 'initial') {
        this.names.set(game.players.map(player => player.name));
      }
      prefill.destroy();
    });
  }

  add(event: Event, value: string) {
    event.preventDefault();
    const name = value.trim();
    if (!name) return this.error.set('Enter a name to continue.');
    if (this.names().some(existing => nameKey(existing) === nameKey(name))) {
      return this.error.set('That name is already at the table.');
    }
    if (this.names().length >= this.maxPlayers || name.length > 28) return;
    this.names.update(names => [...names, name]);
    this.closeEntry();
  }

  closeEntry() {
    this.entry.set(false);
    this.error.set('');
    setTimeout(() => (this.addButton?.nativeElement.disabled ?
      this.startButton?.nativeElement : this.addButton?.nativeElement)?.focus());
  }

  remove(index: number) {
    this.names.update(names => names.filter((_, i) => i !== index));
    this.addButton?.nativeElement.focus();
  }

  confirm(action: 'discard' | 'replace') {
    this.pending = action;
    this.dialog.nativeElement.showModal();
  }

  handleDialogCancel(event: Event) {
    if (this.deleting()) event.preventDefault();
  }

  async apply() {
    if (this.pending === 'discard') {
      this.deleting.set(true);
      try {
        await this.store.discard();
      } finally {
        this.deleting.set(false);
        this.dialog.nativeElement.close();
        this.addButton?.nativeElement.focus();
      }
    } else {
      this.dialog.nativeElement.close();
      this.start();
    }
  }

  savedNames(game: Game) {
    return game.players.map(player => player.name).join(', ');
  }

  start() {
    this.store.start(this.names());
    void this.router.navigateByUrl('/game');
  }
}
