# A5
## Authors
Names: James Cravotta

Emails: jcravott@uci.edu

Group number: 110

Note: the README template uses the word "app" to mean the "website" OR "mobile app" you build for this project.

## Project Basics
1. What framework(s) did you use?

I used Angular and TypeScript to create ReSkull, a browser-based version of the board game Skull designed for 3–6 players (7 with expansion) sharing a single device.

2. How can we run your app? Let us know any packages that need to be installed, what folder to start in, and either what file to open or what command(s) to run.

With Node.js 24 and npm installed, open a terminal in the project directory (the folder containing package.json). Run 'npm ci' followed by 'npm start', and open http://localhost:4200 in a browser.

The app does not require a separate webserver, database, or emulator. For a production build, run npm run build. The output is in dist/skull/browser.

3. How long, in hours, did it take you to complete this assignment?

7 hours

4. What online resources did you consult when completing this assignment? List specific URLs, and cite example queries given to any AI tools.

The professor's starter repository: https://github.com/travislindenreid/a5

I also consulted the English rules for Skull (Skull_EnP.pdf) - https://skull-and-roses.com/pdf/Skull_EnP.pdf

Additionally I consulted the Board Game Geek pages for both the game and the expansion: 
Skull: (https://boardgamegeek.com/boardgame/92415/skull) 
Skull: Aztec(https://boardgamegeek.com/boardgame/346093/skull-aztec)

Finally, I utilized OpenAI's ChatGPT to help with implementation, UI design, debugging, and testing. 
An example prompt I gave ChatGPT was to ask it to create an interactive mockup of the player cards displaying both remaining disc counts and victory points, with two different layouts (inline and stacked). 
This was to help me visualize and decide upon which layout to implement. I ended up choosing the stacked layout.

5. What classmates or other individuals did you consult as part of this assignment? What did you discuss?

I did not contact any classmates or other individuals for this assignment. I completed it individually.

## Requirements
### Overall
6. How many assignment points do you believe you completed (replace the *'s with your numbers)?

11/10
- 1/1 Styling
- 1/1 Re-used Component
- 1/1 Multiple pages
- 2/2 Interactivity
- 3/3 Advanced feature
- 2/2 Use of design/ accessibility principle (1 base + 1 bonus)
- 1/2 Overall compelling submission (1 base + 1 bonus)

I think the app meets all of the base requirements, as well as the bonus point for implementing multiple design principles. Hopefully the amount of work put into making the game fully playable and making the interface easy to use could count towards the other bonus point as well.

### Part 1: Styling
7. In a couple of sentences, describe what **styling** you applied to your app to differentiate it from your framework's default components. Make sure to point out your colors, font, and other CSS property.

I used a dark green and gold color scheme to give the app somewhat of a tabletop game aesthetic, based off of the official expansion for the game, known as Skull: Aztec. I used the Cinzel font for the ReSkull logo and a more readable font for the rest of the app. 
I also used custom rounded player cards, buttons, borders, spacing, and colors to differentiate between the different gameplay states.

### Part 2: Basic features
In a couple of sentences each, describe your app's ...

8. re-usable components.

The DiscPiece component is reused throughout the app to display the different Flowers and Skull. It is used on the rules page, when players choose or lose a disc, and when discs are revealed during gameplay.

9. pages.

There are three main pages: the lobby, the game itself, and the Rules & Match History page. The lobby lets users set up a new game or resume a saved one, and the rules page lets them look up the rules and view previous games and player statistics.

10. interactive feature(s).

Players can enter their names, secretly place discs, add to their stacks, make bids, pass, and reveal discs. The app handles the turn order, keeps track of each player's points and remaining discs, and determines when a player has won or been eliminated.

### Part 3: Advanced feature
11. What advanced feature did your app implement? In **about a paragraph**, describe the feature, making sure to justify how it meaningfully impacts the user experience.

I implemented persistent data storage using IndexedDB. The app automatically saves the current state of the game, including the players, their remaining discs, points, stacks, current turn, and progress through a challenge. This lets players refresh the page or return to the lobby and resume the game without having to start over. Additionally, completed games are saved separately, allowing users to view previous matches and see statistics such as how many games each person has played and won. I thought this was particularly important for a game played with multiple people on a single device, since losing the current game would mean everyone would have to start over.

### Part 4: Design & accessibility
12. In about a paragraph, describe the design or accessibility principle that your app demonstrates, making sure to justify both **WHY that principle mattered** to prioritize for your app specifically, and HOW that principle is demonstrated in your app's functionality.

I primarily focused on good mobile design and responsive site design. Since the game is meant to be played by passing a device between players, I wanted the app to be easy to use on a phone without requiring much scrolling or navigating between screens. I made the buttons large, simplified the different gameplay screens so that only the relevant actions are shown, and used separate private screens for choosing and losing discs. Player cards display the number of points and discs each player has so that everyone can quickly see the state of the game.

I designed the app around the iPhone SE's layout as this is one of the smallest possible viewport layouts, though it uses responsive design to fit every other device.

I also wanted the app to work on a laptop or desktop, so the layout adjusts to different screen sizes and keeps the gameplay area centered on wider screens. The game also uses descriptive button labels, visible keyboard focus indicators, and text alongside colors to make the interface easier to understand.
