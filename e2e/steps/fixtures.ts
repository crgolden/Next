import { createBdd, test as base } from 'playwright-bdd';
import { ScenarioContext } from './scenario-context.js';

export const test = base.extend<{ ctx: ScenarioContext }>({
  ctx: async ({}, use) => {
    await use(new ScenarioContext());
  },
});

export const { Given, When, Then } = createBdd(test);
