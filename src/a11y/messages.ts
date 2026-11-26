export const rootNodeName = 'Top level';

export function nameOf(label: string | null, id: string): string {
  if (label !== null && label.trim().length > 0) {
    return label;
  }
  const segments = id.split('/').filter((segment) => segment.trim().length > 0);
  return segments.at(-1) ?? rootNodeName;
}

export function items(count: number): string {
  return `${count} ${count === 1 ? 'item' : 'items'}`;
}

export function openedMessage(rootLabel: string, childCount: number): string {
  return `${rootLabel} opened, ${items(childCount)}.`;
}

export function levelMessage(label: string, depth: number, childCount: number): string {
  return `${label}, level ${depth}, ${items(childCount)}.`;
}

export function childAria(label: string, childCount: number): string {
  return `${label}, ${childCount > 0 ? items(childCount) : 'no items'}`;
}

export function homeAria(rootLabel: string): string {
  return `Home: ${rootLabel}, closed`;
}

export function backAria(parentLabel: string): string {
  return `Back to ${parentLabel}`;
}

export function metaLine(closed: boolean, depth: number, childCount: number | null): string {
  if (closed) {
    return 'Closed · select to open';
  }
  return `Level ${depth} · ${childCount === null ? 'No items' : items(childCount)}`;
}

export function listAria(ownerLabel: string): string {
  return `Items in ${ownerLabel}`;
}

export function documentTitle(label: string, rootLabel: string, isRoot: boolean): string {
  return isRoot ? rootLabel : `${label} · ${rootLabel}`;
}
