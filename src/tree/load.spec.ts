import { afterEach, describe, expect, it, vi } from 'vitest';
import { newPathSegment, newText } from '@crgolden/modules/testing';
import { FetchGlobalName, HttpStatusOk } from '../http-constants';
import {
  CSV_COLUMNS,
  DATA_URL,
  LoadFailureKinds,
  buildHierarchy,
  loadTree,
  toRows,
} from './load';
import type { Row } from './load';

const ROOT_PATH = '/';
const BLANK = ' ';

const newRow = (path: string): Row => ({ path, label: newText(), description: null });

const newCells = (path: string): readonly string[] => [path, newText(), newText(), newText()];

const asCsv = (rows: readonly (readonly string[])[]): string =>
  [CSV_COLUMNS.join(','), ...rows.map((row) => row.join(','))].join('\n');

const respondWith = (body: string) => {
  vi.stubGlobal(FetchGlobalName, () =>
    Promise.resolve(new Response(body, { status: HttpStatusOk })),
  );
};

const failWith = (reason: string) => {
  vi.stubGlobal(FetchGlobalName, () => Promise.reject(new Error(reason)));
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('toRows', () => {
  it('maps a whitespace description to null rather than to an empty string', () => {
    const raw = [{ path: ROOT_PATH, label: newText(), description: BLANK }];

    const rows = toRows(raw);

    expect(rows[0]?.description).toBeNull();
  });

  it('drops a row whose path is whitespace, since it can never be placed', () => {
    const raw = [{ path: ROOT_PATH, label: newText() }, { path: BLANK, label: newText() }];

    const rows = toRows(raw);

    expect(rows.map((row) => row.path)).toEqual([ROOT_PATH]);
  });
});

describe('buildHierarchy', () => {
  it('sizes every top-level branch the same whatever number of end items it holds', () => {
    const crowded = `/${newPathSegment()}`;
    const sparse = `/${newPathSegment()}`;
    const rows = [
      newRow(ROOT_PATH),
      newRow(crowded),
      newRow(`${crowded}/${newPathSegment()}`),
      newRow(`${crowded}/${newPathSegment()}`),
      newRow(`${crowded}/${newPathSegment()}`),
      newRow(sparse),
    ];

    const root = buildHierarchy(rows);

    expect(root.find((node) => node.id === crowded)?.value).toBeCloseTo(
      root.find((node) => node.id === sparse)?.value ?? Number.NaN,
    );
  });

  it('keeps the file order of the top-level branches, since none outweighs another', () => {
    const first = `/${newPathSegment()}`;
    const second = `/${newPathSegment()}`;
    const rows = [
      newRow(ROOT_PATH),
      newRow(first),
      newRow(second),
      newRow(`${second}/${newPathSegment()}`),
      newRow(`${second}/${newPathSegment()}`),
    ];

    const root = buildHierarchy(rows);

    expect(root.children?.[0]?.id).toBe(first);
  });

  it('sorts siblings inside a branch so the one holding more end items comes first', () => {
    const branch = `/${newPathSegment()}`;
    const heavy = `${branch}/${newPathSegment()}`;
    const light = `${branch}/${newPathSegment()}`;
    const rows = [
      newRow(ROOT_PATH),
      newRow(branch),
      newRow(light),
      newRow(heavy),
      newRow(`${heavy}/${newPathSegment()}`),
      newRow(`${heavy}/${newPathSegment()}`),
    ];

    const root = buildHierarchy(rows);

    expect(root.find((node) => node.id === branch)?.children?.[0]?.id).toBe(heavy);
  });
});

describe('loadTree', () => {
  it('reports the fetch kind when the file cannot be read', async () => {
    failWith(newText());

    const loading = loadTree(DATA_URL);

    await expect(loading).rejects.toMatchObject({ failure: { kind: LoadFailureKinds.fetch } });
  });

  it('reports the empty kind when the file carries a header and no rows', async () => {
    respondWith(asCsv([]));

    const loading = loadTree(DATA_URL);

    await expect(loading).rejects.toMatchObject({ failure: { kind: LoadFailureKinds.empty } });
  });

  it('reports the stratify kind when a child names a repeated path as its parent', async () => {
    const repeated = `/${newPathSegment()}`;
    respondWith(
      asCsv([
        newCells(ROOT_PATH),
        newCells(repeated),
        newCells(repeated),
        newCells(`${repeated}/${newPathSegment()}`),
      ]),
    );

    const loading = loadTree(DATA_URL);

    await expect(loading).rejects.toMatchObject({ failure: { kind: LoadFailureKinds.stratify } });
  });

  it('reports the stratify kind when a second root row leaves the rows with two roots', async () => {
    respondWith(asCsv([newCells(ROOT_PATH), newCells(ROOT_PATH)]));

    const loading = loadTree(DATA_URL);

    await expect(loading).rejects.toMatchObject({ failure: { kind: LoadFailureKinds.stratify } });
  });

  it('builds the tree when a repeated path has nothing beneath it to make it ambiguous', async () => {
    const repeated = `/${newPathSegment()}`;
    respondWith(asCsv([newCells(ROOT_PATH), newCells(repeated), newCells(repeated)]));

    const root = await loadTree(DATA_URL);

    expect(root.children).toHaveLength(2);
  });

  it('returns the root when the rows do form a tree', async () => {
    respondWith(asCsv([newCells(ROOT_PATH), newCells(`/${newPathSegment()}`)]));

    const root = await loadTree(DATA_URL);

    expect(root.id).toBe(ROOT_PATH);
  });
});
