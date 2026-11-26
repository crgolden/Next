import { csvParseRows, stratify } from 'd3';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HEADER = ['path', 'label', 'description', 'source'];
const file = fileURLToPath(new URL('../public/data.csv', import.meta.url));
const failures = [];

const rows = csvParseRows(readFileSync(file, 'utf8')).filter((row) => row.length > 1 || row[0] !== '');
const [header, ...body] = rows;

if (header === undefined) {
  failures.push('the file has no header row');
} else if (header.join(',') !== HEADER.join(',')) {
  failures.push(`header is "${header.join(',')}", expected "${HEADER.join(',')}"`);
}

const width = HEADER.length;
body.forEach((row, index) => {
  const line = index + 2;
  if (row.length !== width) {
    failures.push(
      `line ${line} has ${row.length} fields, expected ${width}: a comma inside an unquoted value splits the row (${row[0]})`,
    );
  }
  if ((row[0] ?? '').trim() === '') {
    failures.push(`line ${line} has a blank path`);
  }
});

const seen = new Map();
body.forEach((row, index) => {
  const path = row[0];
  if (seen.has(path)) {
    failures.push(`path ${path} appears on lines ${seen.get(path)} and ${index + 2}`);
  } else {
    seen.set(path, index + 2);
  }
});

if (!seen.has('/')) {
  failures.push('no root row: exactly one row must have the path "/"');
}

if (failures.length === 0) {
  const records = body.map((row) => ({ path: row[0], label: row[1], description: row[2] }));
  try {
    const root = stratify().path((row) => row.path)(records);
    const leaves = root.leaves().length;
    const depth = root.height;
    console.log(`data.csv: ${records.length} rows, ${leaves} end items, ${depth + 1} levels`);
  } catch (cause) {
    failures.push(`the rows do not form a tree: ${cause.message}`);
  }
}

if (failures.length > 0) {
  for (const failure of failures) {
    console.error(`FAIL ${failure}`);
  }
  process.exit(1);
}

console.log('data.csv is well formed');
