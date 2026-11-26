import { newMemberOf } from '@crgolden/modules/testing';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { AxeWcagTags } from './axe-constants.js';
import { nodeButtonId, nodeButtonIdPrefix } from '../../src/a11y/focus';
import { escapeKey } from '../../src/a11y/useEscapeBack';
import { inviteRingId } from '../../src/chrome/ChildButtons';
import { CssAnimationNone, MediaReducedMotion } from './css-constants.js';
import { backButtonId, closeButtonId, titleId } from '../../src/chrome/CaptionPanel';
import { Given, Then, When } from './fixtures.js';
import { branchPathsUnder, randomEndItemChain } from './tree-data.js';
import { UiEventsEnterKey } from './ui-events-constants.js';

const ROOT_PATH = '/';

const byId = (id: string): string => `[id="${id}"]`;

async function offeredNodeIds(page: Page): Promise<string[]> {
  const ids = await page
    .locator(`main [id^="${nodeButtonIdPrefix}"]`)
    .evaluateAll((buttons) => buttons.map((button) => button.id));
  return ids.map((id) => id.slice(nodeButtonIdPrefix.length));
}

async function openNode(page: Page, nodeId: string): Promise<void> {
  const button = page.locator(byId(nodeButtonId(nodeId)));
  await button.focus();
  await page.keyboard.press(UiEventsEnterKey);
  await expect(button).toHaveCount(0);
}

Given('the visitor has opened an item below the top level', async ({ page, ctx }) => {
  await openNode(page, ROOT_PATH);
  const chosen = newMemberOf(await offeredNodeIds(page));
  await openNode(page, chosen);
  ctx.cameFromNodeId = chosen;
});

async function openChainToEndItem(page: Page): Promise<string> {
  const trail = randomEndItemChain();
  for (const nodeId of trail) {
    await openNode(page, nodeId);
  }
  const endItem = trail.at(-1);
  if (endItem === undefined) {
    throw new Error('The chain to an end item was empty.');
  }
  return endItem;
}

Given('the visitor has opened an end item', async ({ page, ctx }) => {
  await openNode(page, ROOT_PATH);
  ctx.endItemNodeId = await openChainToEndItem(page);
});

When('the visitor goes back', async ({ page }) => {
  await page.locator(byId(backButtonId)).focus();
  await page.keyboard.press(UiEventsEnterKey);
});

When('the visitor presses Escape', async ({ page }) => {
  await page.keyboard.press(escapeKey);
});

async function inviteAnimationName(page: Page): Promise<string> {
  return page
    .locator(byId(inviteRingId(ROOT_PATH)))
    .evaluate((ring) => getComputedStyle(ring).animationName);
}

Given('the visitor prefers reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: MediaReducedMotion });
});

Then('the top level pulses to invite a click', async ({ page }) => {
  await expect(page.locator(byId(inviteRingId(ROOT_PATH)))).toBeAttached();
  expect(await inviteAnimationName(page)).not.toBe(CssAnimationNone);
});

Given('the visitor has opened the top level', async ({ page }) => {
  await openNode(page, ROOT_PATH);
});

When('the visitor closes the top level', async ({ page }) => {
  await page.locator(byId(closeButtonId)).focus();
  await page.keyboard.press(UiEventsEnterKey);
});

Then('focus is on the top level', async ({ page }) => {
  await expect(page.locator(byId(nodeButtonId(ROOT_PATH)))).toBeFocused();
});

Then('every item that can be opened pulses', async ({ page }) => {
  const openable = branchPathsUnder(ROOT_PATH);
  await expect(page.locator(openable.map((nodeId) => byId(inviteRingId(nodeId))).join(', '))).toHaveCount(
    openable.length,
  );
});

Then('the top level holds still', async ({ page }) => {
  await expect(page.locator(byId(inviteRingId(ROOT_PATH)))).toBeAttached();
  expect(await inviteAnimationName(page)).toBe(CssAnimationNone);
});

Then('the page has no accessibility violations', async ({ page }) => {
  const results = await new AxeBuilder({ page }).withTags([...AxeWcagTags]).analyze();
  expect(results.violations).toEqual([]);
});

Then("focus is on the opened item's title", async ({ page }) => {
  await expect(page.locator(byId(titleId))).toBeFocused();
});

Then('focus is on the item the visitor came from', async ({ page, ctx }) => {
  await expect(page.locator(byId(nodeButtonId(ctx.cameFromNodeId)))).toBeFocused();
});

Then('the visitor is offered nothing further to open', async ({ page, ctx }) => {
  await expect(page.locator(byId(titleId))).toBeFocused();
  await expect(page.locator(byId(nodeButtonId(ctx.endItemNodeId)))).toHaveCount(0);
  expect(await offeredNodeIds(page)).toEqual([]);
});
