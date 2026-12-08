import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DiscPiece } from './disc';
import { GameStore } from './game-store';
import { MAX_PLAYERS, MIN_PLAYERS } from './rules';
import { playerStats } from './storage';

@Component({
  selector: 'app-guide',
  imports: [DatePipe, RouterLink, DiscPiece],
  template: `
    <div class="guide-grid">
      <section class="panel guide" aria-labelledby="rules-heading">
        <p class="eyebrow">How to play</p><h1 id="rules-heading">Rules</h1>
        <div class="inventory-row"><app-disc kind="pink" /><app-disc kind="rose" /><app-disc kind="sunflower" /><app-disc kind="skull" /></div>
        <p>Play with {{ playerRange }} players. Each starts with three interchangeable Flowers and one Skull. Win two challenges or be the last player with discs.</p>
        <ol class="rules-list">
          <li><strong>Set the stacks.</strong> Each player secretly places one disc in any order. When everyone is ready, select Begin Round. The starter then takes the first turn adding another disc or opening bidding.</li>
          <li><strong>Add or bid.</strong> Turns go clockwise. Once someone bids, placement stops. Raise the bid or pass for the rest of the round. A bid cannot exceed the number of discs placed.</li>
          <li><strong>Reveal.</strong> The highest bidder reveals their own stack first, top down. Then they can switch between opponents’ stacks, revealing one top disc at a time. Stop at the bid target or the first Skull.</li>
          <li><strong>Resolve the challenge.</strong> Reaching the target with Flowers earns a point. After revealing a Skull, the Challenger privately presses Randomly Lose Disc. Every disc they still own, including placed discs, is equally likely to be removed. Players without discs are out. An opponent whose last disc is the revealed Skull is also out.</li>
          <li><strong>Reset.</strong> Everyone takes back their surviving discs. The Challenger starts again if still in play. Otherwise the Skull owner starts if eligible. If they can’t start, the eliminated Challenger chooses an eligible player.</li>
        </ol>
        <a class="button primary" [routerLink]="store.game() ? '/game' : '/'">Back to {{ store.game() ? 'game' : 'setup' }}</a>
      </section>
      <section class="panel history" id="history" aria-labelledby="history-heading">
        <p class="eyebrow">On this device</p><h2 id="history-heading">Match history</h2>
        @if (store.notice()) { <p role="status" class="alert">{{ store.notice() }}</p> }
        @if (store.loading()) { <p role="status">Loading match history…</p> }
        @else if (!store.matches().length) { <p class="empty">Completed matches will appear here.</p> }
        @for (match of store.matches(); track match.id) {
          <details>
            <summary><strong>{{ match.players[match.winner].name }} won</strong><small>{{ match.completed | date:'medium' }} · {{ match.rounds }} rounds</small></summary>
            <p>{{ match.players.length }} players: @for (p of match.players; track p.name; let last = $last) { {{ p.name }} ({{ p.points }}/2){{ last ? '' : ', ' }} }</p>
            <ol>
              @for (c of match.challenges; track c.round) {
                <li>{{ match.players[c.challenger].name }} bid {{ c.bid }} and {{ c.outcome === 'success' ? 'succeeded' : 'failed' }} ({{ c.reveals.length }} revealed).</li>
              }
            </ol>
          </details>
        }
        @if (stats().length) {
          <h3>Player statistics</h3>
          <table>
            <caption class="sr-only">Totals across completed matches</caption>
            <thead><tr><th scope="col">Player</th><th scope="col">Played</th><th scope="col">Wins</th><th scope="col" aria-label="Successful challenges">Clears</th></tr></thead>
            <tbody>@for (p of stats(); track p.name) { <tr><th scope="row">{{ p.name }}</th><td>{{ p.played }}</td><td>{{ p.wins }}</td><td>{{ p.successes }}</td></tr> }</tbody>
          </table>
        }
        <a class="edit-link" routerLink="/">Game Setup & Save Options</a>
      </section>
    </div>
  `,
})
export class Guide {
  readonly store = inject(GameStore);
  readonly playerRange = `${MIN_PLAYERS}–${MAX_PLAYERS}`;
  readonly stats = computed(() => playerStats(this.store.matches()));
}
