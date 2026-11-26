import { expect } from '@playwright/test';
import { homeButtonId, titleId } from '../../src/chrome/CaptionPanel';
import { nodeButtonId, nodeButtonIdPrefix } from '../../src/a11y/focus';
import { Given, Then, When } from './fixtures.js';
import { childPathsOf, randomBranchUnder } from './tree-data.js';

const HOME_URL = '/';
const ROOT_NODE_PATH = '/';

const byId = (id: string): string => `[id="${id}"]`;
const byNodePaths = (paths: readonly string[]): string =>
  paths.map((path) => byId(nodeButtonId(path))).join(', ');
const everyNodeButton = `main [id^="${nodeButtonIdPrefix}"]`;

Given('a visitor has the explorer open', async ({ page, ctx }) => {
  ctx.openedPath = ROOT_NODE_PATH;
  await page.goto(HOME_URL);
  await expect(page.locator(byId(titleId))).toBeVisible();
});

When('the visitor opens the top level', async ({ page }) => {
  const root = page.locator(byId(nodeButtonId(ROOT_NODE_PATH)));
  await root.click();
  await expect(root).toBeHidden();
});

When('the visitor opens a branch', async ({ page, ctx }) => {
  const path = randomBranchUnder(ctx.openedPath);
  const button = page.locator(byId(nodeButtonId(path)));
  await button.click();
  await expect(button).toBeHidden();
  ctx.openedPath = path;
});

When('the visitor returns to the top', async ({ page }) => {
  await page.locator(byId(homeButtonId)).click();
});

Then('the items offered are the ones inside that branch', async ({ page, ctx }) => {
  const inside = childPathsOf(ctx.openedPath);
  await expect(page.locator(byNodePaths(inside))).toHaveCount(inside.length);
  await expect(page.locator(everyNodeButton)).toHaveCount(inside.length);
});

Then('the top level is offered again', async ({ page }) => {
  await expect(page.locator(byId(nodeButtonId(ROOT_NODE_PATH)))).toBeVisible();
});
