import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { csvParse, stratify } from 'd3';
import { newMemberOf } from '@crgolden/modules/testing';

interface TreeRow {
  path: string;
  label: string;
  description: string;
  source: string;
}

const file = fileURLToPath(new URL('../../public/data.csv', import.meta.url));

const rows = csvParse(readFileSync(file).toString()) as unknown as TreeRow[];
const root = stratify<TreeRow>().path((row) => row.path)(rows);

const pathOf = (node: typeof root): string => {
  if (node.id === undefined) {
    throw new Error('Every stratified node carries its path as its id.');
  }
  return node.id;
};

const branchesUnder = (node: typeof root): readonly (typeof root)[] =>
  (node.children ?? []).filter((child) => (child.children?.length ?? 0) > 0);

const nodeAt = (path: string): typeof root => {
  const node = root.find((candidate) => candidate.id === path);
  if (node === undefined) {
    throw new Error(`No row in data.csv has the path ${path}.`);
  }
  return node;
};

export function randomBranchUnder(path: string): string {
  const branches = branchesUnder(nodeAt(path));
  if (branches.length === 0) {
    throw new Error(`Nothing under ${path} has children of its own to open.`);
  }
  return pathOf(newMemberOf(branches));
}

export function branchPathsUnder(path: string): readonly string[] {
  return branchesUnder(nodeAt(path)).map((branch) => pathOf(branch));
}

export function childPathsOf(path: string): readonly string[] {
  return (nodeAt(path).children ?? []).map((child) => pathOf(child));
}

export function randomEndItemChain(): readonly string[] {
  const leaf = newMemberOf(root.leaves());
  return leaf
    .ancestors()
    .reverse()
    .slice(1)
    .map((node) => pathOf(node));
}
