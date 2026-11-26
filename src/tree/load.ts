import { csv, stratify } from 'd3';
import type { HierarchyNode } from 'd3';

export const DATA_URL = 'data.csv';

export const CSV_COLUMNS = ['path', 'label', 'description', 'source'] as const;

export interface Row {
  path: string;
  label: string | null;
  description: string | null;
}

export const LoadFailureKinds = {
  empty: 'empty',
  stratify: 'stratify',
  fetch: 'fetch',
} as const;

export type LoadFailure =
  | { kind: typeof LoadFailureKinds.empty }
  | { kind: typeof LoadFailureKinds.stratify; detail: string }
  | { kind: typeof LoadFailureKinds.fetch };

export class LoadError extends Error {
  readonly failure: LoadFailure;

  constructor(failure: LoadFailure, message: string) {
    super(message);
    this.name = 'LoadError';
    this.failure = failure;
  }
}

const blankToNull = (value: string | undefined): string | null => {
  if (value === undefined) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
};

export const toRows = (raw: readonly Record<string, string | undefined>[]): Row[] =>
  raw
    .map((entry) => ({
      path: blankToNull(entry['path']),
      label: blankToNull(entry['label']),
      description: blankToNull(entry['description']),
    }))
    .filter((entry): entry is Row & { path: string } => entry.path !== null);

const topLevelBranchOf = (node: HierarchyNode<Row>): HierarchyNode<Row> =>
  node.ancestors().at(-2) ?? node;

const equalTopLevelWeights = (root: HierarchyNode<Row>): Map<Row | null, number> =>
  new Map(
    root.leaves().map((leaf) => [leaf.data, 1 / topLevelBranchOf(leaf).leaves().length]),
  );

export const buildHierarchy = (rows: readonly Row[]): HierarchyNode<Row> => {
  const build = stratify<Row>().path((row) => row.path);
  const root = build(rows as Row[]);
  const weights = equalTopLevelWeights(root);
  return root
    .sum((row) => weights.get(row) ?? 0)
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
};

export const loadTree = async (url: string): Promise<HierarchyNode<Row>> => {
  let raw: Record<string, string | undefined>[];
  try {
    raw = (await csv(url)) as unknown as Record<string, string | undefined>[];
  } catch {
    throw new LoadError({ kind: LoadFailureKinds.fetch }, `The tree could not be loaded from ${url}.`);
  }

  const rows = toRows(raw);
  if (rows.length === 0) {
    throw new LoadError({ kind: LoadFailureKinds.empty }, `${url} has no rows.`);
  }

  try {
    return buildHierarchy(rows);
  } catch (cause) {
    const detail = cause instanceof Error ? cause.message : String(cause);
    throw new LoadError({ kind: LoadFailureKinds.stratify, detail }, detail);
  }
};
