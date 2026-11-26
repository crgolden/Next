import { newPathSegment, newText } from '@crgolden/modules/testing';
import { expect, type Page } from '@playwright/test';
import { errorMessageId, failureKindAttribute } from '../../src/chrome/CaptionPanel';
import { CSV_COLUMNS, DATA_URL, LoadFailureKinds } from '../../src/tree/load';
import { Given, Then, When } from './fixtures.js';
import { CsvFieldSeparator, CsvRecordSeparator } from './csv-constants.js';
import { HttpCsvContentType, HttpStatusNotFound } from './http-constants.js';

const ROOT_PATH = '/';

const byId = (id: string): string => `[id="${id}"]`;
const dataFileRoute = (): string => `**/${DATA_URL}`;
const csvHeader = (): string => CSV_COLUMNS.join(CsvFieldSeparator);

async function serveContent(page: Page, body: string): Promise<void> {
  await page.route(dataFileRoute(), (route) => route.fulfill({ contentType: HttpCsvContentType, body }));
}

function rowFor(path: string): string {
  return [path, ...CSV_COLUMNS.slice(1).map(() => newText())].join(CsvFieldSeparator);
}

Given('the content is unavailable', async ({ page }) => {
  await page.route(dataFileRoute(), (route) => route.fulfill({ status: HttpStatusNotFound }));
});

Given('the content has no rows', async ({ page }) => {
  await serveContent(page, csvHeader());
});

Given('the content lists the same item twice', async ({ page }) => {
  const duplicatedPath = `${ROOT_PATH}${newPathSegment()}`;
  await serveContent(
    page,
    [
      csvHeader(),
      rowFor(ROOT_PATH),
      rowFor(duplicatedPath),
      rowFor(duplicatedPath),
      rowFor(`${duplicatedPath}/${newPathSegment()}`),
    ].join(CsvRecordSeparator),
  );
});

When('the visitor opens the explorer', async ({ page }) => {
  await page.goto(ROOT_PATH);
});

Then('the visitor is told the content could not be fetched', async ({ page }) => {
  await expect(page.locator(byId(errorMessageId))).toHaveAttribute(failureKindAttribute, LoadFailureKinds.fetch);
});

Then('the visitor is told there is no content yet', async ({ page }) => {
  await expect(page.locator(byId(errorMessageId))).toHaveAttribute(failureKindAttribute, LoadFailureKinds.empty);
});

Then('the visitor is told the content is not a tree', async ({ page }) => {
  await expect(page.locator(byId(errorMessageId))).toHaveAttribute(failureKindAttribute, LoadFailureKinds.stratify);
});
