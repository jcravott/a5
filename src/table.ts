import { Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { GameStore } from './game-store';
import { DiscPiece } from './disc';
import { active, available, discs, fallbackStarter, MAX_PLAYERS, MIN_PLAYERS, pickDisc, readyCount, revealTargets, STARTING_DISCS, totalPlaced, unrevealed } from './rules';
import type { Action, DiscType } from './rules';

@Component({ selector: 'app-table', imports: [RouterLink, DiscPiece, NgTemplateOutlet], templateUrl: './table.html' })
export class Table {
  readonly store = inject(GameStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly mode = signal<'public' | 'place' | 'bid'>('public');
  readonly placementPlayer = signal(0);
  readonly selected = signal<number | null>(null);
  readonly bid = signal(1);
  readonly nextStarter = signal<number | undefined>(undefined);
  readonly error = signal('');
  readonly designs = discs;
  readonly startingDiscCount = STARTING_DISCS.length;
  readonly playerRange = `${MIN_PLAYERS}–${MAX_PLAYERS}`;
  readonly total = totalPlaced;
  readonly unrevealed = unrevealed;
  readonly active = active;
  readonly fallbackStarter = fallbackStarter;
  readonly readyCount = readyCount;
  readonly targets = revealTargets;
  readonly canPlace = (player: Parameters<typeof available>[0]) => available(player).length > 0;
  readonly selection = computed(() => {
    const game = this.store.game();
    if (!game || game.leader === null) return null;
    const valid = revealTargets(game);
    if (valid.includes(game.leader)) return game.leader;
    const selected = this.selected();
    return selected !== null && valid.includes(selected) ? selected : null;
  });

  @HostListener('window:pagehide')
  lock() {
    this.mode.set('public');
    this.error.set('');
  }

  @HostListener('document:visibilitychange')
  onVisibility() {
    if (document.hidden && this.mode() !== 'bid') this.lock();
  }

  cancelEntry() {
    this.lock();
    this.focusScreen();
  }

  chooseDisc(player: number) {
    this.placementPlayer.set(player);
    this.error.set('');
    this.mode.set('place');
    this.focusScreen();
  }

  place(type: DiscType) {
    const game = this.store.game();
    if (this.mode() !== 'place' || !game) return;
    const player = this.placementPlayer();
    const disc = pickDisc(game.players[player], type);
    if (!disc) {
      this.error.set(type === 'skull' ? 'You do not have a Skull remaining.' : 'You do not have any Flowers remaining.');
      return;
    }
    this.dispatch(game.phase === 'initial' ? {type:'placeInitial', player, disc} : {type:'place', disc});
  }

  bidScreen() {
    const game = this.store.game();
    if (!game) return;
    this.bid.set(game.bid + 1);
    this.mode.set('bid');
    this.focusScreen();
  }

  dispatch(action: Action) {
    if (!this.store.act(action)) return;
    this.lock();
    this.nextStarter.set(undefined);
    if (action.type !== 'reveal' || this.store.game()?.phase !== 'reveal') this.selected.set(null);
    if (action.type !== 'reveal' || this.store.game()?.phase !== 'reveal') this.focusScreen();
  }

  private focusScreen() {
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('[data-screen]')?.focus());
  }
}
