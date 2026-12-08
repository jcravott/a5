RESKULL
IN4MATX 133 · Assignment A5

ReSkull is an Angular bluffing game for 3–7 players sharing one device. The
assignment brief and the supplied Skull rulebook informed the mechanics.
ReSkull uses the student's prototype as its visual reference. Each player
starts with a Pink Flower, Rose, Sunflower, and Skull. The Flowers have the
same effect in play.

RUN LOCALLY
  From the repository root, with Node.js 24 and npm:
    npm ci
    npm start

  Open http://localhost:4200 in a modern browser. For a phone on the same
  network, run npm start -- --host 0.0.0.0 and open the computer's local IP
  address with port 4200. The browser saves data separately per origin.

  Production build:
    npm run build

  Output is in dist/skull/browser. Serve that directory through an HTTP
  static server. The Angular router uses hash URLs so the host does not
  need route fallbacks.

PLAY AND NAVIGATION
  Lobby: Add 3–7 unique names in clockwise seating order. Add Player opens
  a separate entry screen. Start Game picks the first starter at random.
  Saved Game shows the round, player count, and roster. Resume Game returns
  to the saved match. Delete and replacement require confirmation, and
  neither removes completed history. The home icon in the header saves
  the current match before returning to the lobby.
  The first round's checklist links back to setup to edit the roster before
  bidding begins. Applying edits replaces the first round's placements.

  Game: Place one hidden disc per active player in any order. Begin Round
  unlocks when everyone is ready and starts with the predetermined player.
  During public turns choose Place Disc or Start Bidding. Disc selection
  opens a private view. Choosing Flower picks a random unused Flower.
  Bidding stays public. Use the slider to choose a legal bid, or pass.

  The highest bidder reveals their own stack top down before selecting
  opponent stacks. Each press of Reveal Disc reveals one top disc. A Skull
  stops the challenge. The Challenger privately presses Randomly Lose Disc.
  ReSkull randomly removes one of their remaining discs, including placed
  discs. This replaces the tabletop disc selection process. The private
  result shows the exact lost disc, and Continue advances the match.
  An opponent whose lone disc is the revealed Skull is also eliminated.
  Two successful challenges or being the last player with discs wins.

  The question mark opens the separate Rules & Match History route. From
  there players can return to their match or open setup and save options.

DESIGN AND ACCESSIBILITY
  The interface uses dark green panels, gold emphasis, a Cinzel wordmark,
  and system typography for controls. Phone layouts use a single column.
  The wider desktop layout centers the play area and gives controls more
  space. Visible focus rings, button names, range labels, status messages,
  and a skip link support keyboard and screen-reader use. Native dialogs
  support Escape and contain focus. Text accompanies emoji and status
  colors. The reveal effect respects reduced-motion settings.

ANGULAR AND INDEXEDDB
  Setup, Game, and Rules & Match History are standalone Angular routes.
  DiscPiece is reused in the rules, in private disc selection and loss,
  and in public reveal and result screens. rules.ts owns game transitions.
  GameStore holds the current game in a signal and queues IndexedDB writes.
  storage.ts validates the versioned save and reads game history and stats.

  The save includes hidden stacks, the initial placement checklist, bids,
  challenge progress, and pending penalties. Private screens are temporary
  UI state for placements. An unfinished loss result resumes on the
  marked private result screen. Its contents stay off the lobby and history.
  The game saves when state changes. Completing a game archives its public
  results and removes the unfinished save in one transaction. Statistics
  count played games, wins, and successful challenges by player name.

  Local storage is specific to the browser profile and origin. Clearing
  site data deletes the save and history. There is no synchronization
  between tabs or devices, and developer tools can inspect local game data.

VERIFICATION
    npm test
    npm run build
    npx playwright install chromium
    npm run test:browser

  To use installed Microsoft Edge in PowerShell:
    $env:PLAYWRIGHT_CHANNEL = 'msedge'
    npm run test:browser

  Automated checks exercise 40 seeded games and verify setup gating, random
  Flower selection, bid limits, top-down reveals, loss, elimination, both
  victory conditions, and IndexedDB archive and restoration. Browser
  coverage includes desktop and phone layouts, a complete match, refresh
  and navigation, public bidding, multi-stack reveals, private disc loss,
  and a Skull that is no longer available.

RESOURCES AND AI ASSISTANCE
  Rules: supplied Skull_EnP.pdf, Skull by Hervé Marly, English rule pages
  10–15. Official text and artwork are not distributed with the project.
  The student supplied the ReSkull mockups designed with ChatGPT. OpenAI
  Codex implemented and revised the Angular code, styles, tests, and this
  documentation from those mockups and the assignment brief.
  Tools: Angular, Playwright, fake-indexeddb, and Cinzel via Fontsource
  (SIL Open Font License). Emoji use the device's installed emoji font.

SUBMISSION
  The source ZIP has the Angular project and lockfile at its root and
  excludes Git metadata, dependencies, caches, and build/test output.
  The student records the demonstration video separately.
