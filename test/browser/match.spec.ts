import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
const rules = (page: Page) => page.getByRole('link', { name: 'Rules and match history' });
const lobby = (page: Page) => button(page, 'Return to Lobby');
const resume = (page: Page) => page.getByRole('link', {name:'Resume Game'});

async function setup(page: Page, names = ['Ari', 'Bo', 'Chen']) {
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.goto('/');
  await expect(button(page, 'Start Game')).toBeDisabled();
  await expect(page.getByLabel('Player name')).toHaveCount(0);
  for (const name of names) {
    await button(page, '＋ Add Player').click();
    await page.getByLabel('Player name').fill(name);
    await button(page, 'Done').click();
  }
  if (names.length === 7) await expect(button(page, '＋ Add Player')).toBeDisabled();
  await button(page, 'Start Game').click();
  await expect(heading(page, 'Initial Disc Placement')).toBeVisible();
}

async function initial(page: Page, name: string, disc = 'Flower') {
  await button(page, 'Choose Disc for ' + name).click();
  await expect(heading(page, name)).toBeVisible();
  await expect(page.locator('.choices button')).toHaveCount(2);
  await button(page, disc).click();
  await expect(heading(page, 'Initial Disc Placement')).toBeVisible();
  await expect(button(page, 'Choose Disc for ' + name)).toHaveCount(0);
}

async function bid(page: Page, action: 'Start Bidding' | 'Raise Bid', amount: number) {
  await button(page, action).click();
  await expect(heading(page, action)).toBeVisible();
  const slider = page.getByRole('slider', {name:'Bid amount'});
  const min = Number(await slider.getAttribute('min'));
  await slider.press('Home');
  for (let value = min; value < amount; value++) await slider.press('ArrowRight');
  await button(page, 'Confirm Bid of ' + amount).click();
}

test('out-of-order checklist restores after reload and a complete match archives', async ({page}) => {
  await setup(page);
  await expect(button(page, 'Begin Round')).toBeDisabled();
  await initial(page, 'Chen');
  await page.reload();
  await expect(page.getByText('1 of 3 players ready')).toBeVisible();
  await initial(page, 'Bo');
  await button(page, 'Choose Disc for Ari').click();
  await rules(page).click();
  await page.getByRole('link', {name:'Back to game'}).click();
  await expect(heading(page, 'Initial Disc Placement')).toBeVisible();
  await initial(page, 'Ari');

  await button(page, 'Begin Round').click();
  await expect(heading(page, 'Ari')).toBeVisible();
  await expect(page.locator('app-disc')).toHaveCount(0);
  await bid(page, 'Start Bidding', 1);
  await expect(page.getByText('Highest Bid', {exact:true})).toBeVisible();
  await button(page, 'Pass').click();
  await button(page, 'Pass').click();
  await button(page, 'Reveal Disc').click();
  await expect(heading(page, 'Challenge Succeeded!')).toBeVisible();
  await expect(page.getByText('Ari · 1/2 successful challenges')).toBeVisible();
  await button(page, 'Next Round').click();

  for (const name of ['Ari', 'Bo', 'Chen']) await initial(page, name);
  await button(page, 'Begin Round').click();
  await expect(heading(page, 'Ari')).toBeVisible();
  await bid(page, 'Start Bidding', 1);
  await button(page, 'Pass').click();
  await button(page, 'Pass').click();
  await button(page, 'Reveal Disc').click();
  await expect(heading(page, 'Ari wins ReSkull!')).toBeVisible();
  await page.getByRole('link', {name:'View Match History'}).click();
  await expect(page.getByText('Ari won', {exact:true})).toBeVisible();
  await page.reload();
  await expect(page.getByText('Ari won', {exact:true})).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();

  await setup(page);
  await initial(page, 'Bo', 'Skull');
  await lobby(page).click();
  await expect(heading(page, 'Saved Game')).toBeVisible();
  await button(page, 'Delete saved game').click();
  await expect(page.getByRole('dialog', {name:'Delete saved game?'})).toBeVisible();
  await button(page, 'Cancel').click();
  await expect(resume(page)).toBeVisible();
  await button(page, 'Delete saved game').click();
  await button(page, 'Delete Game').click();
  await expect(heading(page, 'Saved Game')).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Checking for a saved game…')).toHaveCount(0);
  await expect(heading(page, 'Saved Game')).toHaveCount(0);
  await rules(page).click();
  await expect(page.getByText('Ari won', {exact:true})).toBeVisible();
});

test('public bidding raises, confirms a maximum, and reveals multiple opponent stacks', async ({page}) => {
  await setup(page);
  for (const name of ['Ari', 'Bo', 'Chen']) await initial(page, name);
  await button(page, 'Begin Round').click();
  await button(page, 'Place Disc').click();
  await button(page, 'Flower').click();
  await expect(heading(page, 'Bo')).toBeVisible();
  await bid(page, 'Start Bidding', 1);
  await expect(page.locator('.bidding .player-name')).toHaveText(['Bo', 'Chen']);
  await bid(page, 'Raise Bid', 2);
  await button(page, 'Pass').click();
  await expect(page.locator('.bidding .player-name')).toHaveText(['Chen', 'Bo']);
  await bid(page, 'Raise Bid', 4);
  await expect(heading(page, 'Bo is Revealing')).toBeVisible();
  await expect(button(page, 'Ari, 2 unrevealed')).toBeDisabled();
  await button(page, 'Reveal Disc').click();
  await expect(button(page, 'Reveal Disc')).toBeDisabled();
  await button(page, 'Ari, 2 unrevealed').click();
  await button(page, 'Reveal Disc').click();
  await expect(page.locator('.revealed-disc.latest [role=img]')).toHaveAttribute('aria-label', 'Rose');
  await button(page, 'Chen, 1 unrevealed').click();
  await button(page, 'Reveal Disc').click();
  await button(page, 'Ari, 1 unrevealed').click();
  await button(page, 'Reveal Disc').click();
  await expect(heading(page, 'Challenge Succeeded!')).toBeVisible();
  await expect(page.getByText('Bo · 1/2 successful challenges')).toBeVisible();
});

test('blind penalty and Challenger receipt remain private through refresh', async ({page}) => {
  await setup(page);
  await initial(page, 'Chen');
  await initial(page, 'Bo', 'Skull');
  await initial(page, 'Ari');
  await button(page, 'Begin Round').click();
  await bid(page, 'Start Bidding', 3);
  await button(page, 'Reveal Disc').click();
  await button(page, 'Bo, 1 unrevealed').click();
  await button(page, 'Reveal Disc').click();
  await expect(heading(page, 'Challenge Failed!')).toBeVisible();
  await button(page, 'Choose Disc Privately').click();
  await expect(page.locator('.private-screen app-disc')).toHaveCount(0);
  await button(page, 'Disc 1').click();
  await expect(page.getByText(/^You lost/)).toHaveCount(0);
  await button(page, 'Show Lost Disc').click();
  await expect(page.getByText('You lost a Flower')).toBeVisible();
  await page.reload();
  await expect(page.getByText(/^You lost/)).toHaveCount(0);
  await button(page, 'Show Lost Disc').click();
  await expect(page.getByText('You lost a Flower')).toBeVisible();
  await button(page, 'Continue').click();
  await expect(heading(page, 'Initial Disc Placement')).toBeVisible();
  await expect(page.getByText('Round 2')).toBeVisible();
  await expect(page.locator('app-disc')).toHaveCount(0);
});

test('a lost Skull stays unavailable and the warning exists only during selection', async ({page}) => {
  await setup(page);
  await initial(page, 'Ari', 'Skull');
  await initial(page, 'Bo');
  await initial(page, 'Chen');
  await button(page, 'Begin Round').click();
  await bid(page, 'Start Bidding', 3);
  await button(page, 'Reveal Disc').click();
  await button(page, 'Choose Disc Privately').click();
  await button(page, 'Skull').click();
  await button(page, 'Show Lost Disc').click();
  await expect(page.getByText('You lost a Skull')).toBeVisible();
  await button(page, 'Continue').click();
  await button(page, 'Choose Disc for Ari').click();
  await button(page, 'Skull').click();
  await expect(page.getByRole('alert')).toHaveText('You do not have a Skull remaining.');
  await button(page, 'Cancel').click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await initial(page, 'Ari');
});

test('keyboard entry and responsive card layout', async ({page}, testInfo) => {
  await page.setViewportSize({width: 360, height: 800});
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  const add = button(page, '＋ Add Player');
  await add.focus();
  await page.keyboard.press('Enter');
  const name = page.getByLabel('Player name');
  await expect(name).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toHaveText('Enter a name to continue.');
  await name.fill('Ari');
  await page.keyboard.press('Enter');
  await expect(add).toBeFocused();

  await setup(page);
  await page.screenshot({path: testInfo.outputPath('initial-phone.png'), fullPage: true});
  await page.setViewportSize({width: 1280, height: 900});
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(1280);
  const card = await page.locator('app-root').boundingBox();
  expect(card!.width).toBeLessThan(700);
  expect(Math.abs(card!.x + card!.width / 2 - 640)).toBeLessThan(2);
  await page.screenshot({path: testInfo.outputPath('initial-desktop.png'), fullPage: true});

  await initial(page, 'Ari');
  await page.getByRole('link', {name:'Edit Players'}).click();
  await expect(page.getByRole('button', {name:'Remove Ari'})).toBeVisible();
  await button(page, 'Start Game').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await resume(page).click();
  await expect(page.getByText('1 of 3 players ready')).toBeVisible();
});

test('seven-player game returns to the lobby and resumes during placement, bidding and reveal', async ({page}) => {
  const names = ['Ari', 'Bo', 'Chen', 'Dante', 'Emerson', 'Fatima', 'Gabriella-Winter-Solstice'];
  await page.setViewportSize({width: 360, height: 800});
  await setup(page, names);
  await initial(page, names[6]);
  await lobby(page).click();
  const saved = page.getByRole('region', {name:'Saved Game'});
  await expect(saved).toContainText('Round 1');
  await expect(saved).toContainText('7 Players — ' + names.join(', '));
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.reload();
  await resume(page).click();
  await expect(page.getByText('1 of 7 players ready')).toBeVisible();

  for (const name of names.slice(0, 6)) await initial(page, name);
  await button(page, 'Begin Round').click();
  await bid(page, 'Start Bidding', 1);
  await button(page, 'Pass').click();
  await lobby(page).click();
  await resume(page).click();
  await expect(page.locator('.bidding .player-name')).toHaveText(['Ari', 'Chen']);
  await bid(page, 'Raise Bid', 7);
  await expect(heading(page, 'Chen is Revealing')).toBeVisible();
  await button(page, 'Reveal Disc').click();
  await lobby(page).click();
  await resume(page).click();
  await page.reload();
  await expect(heading(page, 'Chen is Revealing')).toBeVisible();
  await expect(page.getByText('1 / 7', {exact:true})).toBeVisible();
  for (const name of names.filter(name => name !== 'Chen')) {
    await button(page, name + ', 1 unrevealed').click();
    await button(page, 'Reveal Disc').click();
  }
  await expect(heading(page, 'Challenge Succeeded!')).toBeVisible();
  await button(page, 'Next Round').click();
  await lobby(page).click();
  await expect(saved).toContainText('Round 2');
});
