import { Component, inject, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, Router, RouterLink, RouterOutlet, withHashLocation, withInMemoryScrolling } from '@angular/router';
import { Home } from './home';
import { Table } from './table';
import { Guide } from './guide';
import { GameStore } from './game-store';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: `
    <a class="skip" href="#main" (click)="skip($event)">Skip to content</a>
    <header class="topbar">
      <span class="brand">
        <svg class="brand-mark" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18"
          fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 3a8 8 0 0 0-8 8c0 3 1.8 5.4 4 6v3h8v-3c2.2-.6 4-3 4-6a8 8 0 0 0-8-8Z"/>
          <circle cx="8.8" cy="11.4" r="1.4" fill="currentColor" stroke="none"/>
          <circle cx="15.2" cy="11.4" r="1.4" fill="currentColor" stroke="none"/>
          <path d="M12 14v1m-1.5 5v-2.4m3 2.4v-2.4"/>
        </svg>
        ReSkull
      </span>
      <nav class="header-actions" aria-label="ReSkull navigation">
        <button class="header-icon" type="button" aria-label="Return to Lobby" [attr.aria-busy]="returning()"
          [disabled]="returning()" (click)="returnToLobby()">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
            <path d="m3 11 9-8 9 8M5 10v10h5v-6h4v6h5V10"/>
          </svg>
        </button>
        <a class="header-icon rules-link" routerLink="/guide" aria-label="Rules and match history"><span aria-hidden="true">?</span></a>
      </nav>
    </header>
    <main id="main" tabindex="-1"><router-outlet /></main>
  `,
})
class App {
  private readonly store = inject(GameStore);
  private readonly router = inject(Router);
  readonly returning = signal(false);

  async returnToLobby() {
    if (this.returning()) return;
    this.returning.set(true);
    try {
      if (await this.store.saveBeforeLeaving()) {
        await this.router.navigateByUrl('/');
        document.getElementById('main')?.focus({preventScroll: true});
      }
    } finally {
      this.returning.set(false);
    }
  }

  skip(event: Event) {
    event.preventDefault();
    document.getElementById('main')?.focus();
  }
}

bootstrapApplication(App, {
  providers: [provideZonelessChangeDetection(), provideRouter([
    { path: '', component: Home, title: 'ReSkull' },
    { path: 'game', component: Table, title: 'Game · ReSkull' },
    { path: 'guide', component: Guide, title: 'Rules & Match History · ReSkull' },
    { path: '**', redirectTo: '' },
  ], withHashLocation(), withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'top' }))],
}).catch(console.error);
