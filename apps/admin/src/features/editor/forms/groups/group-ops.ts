import type { SortGroup, SortGroupsActivity, SortItem } from '@dreamylearn/lesson-schema';
import { PLACEHOLDER } from '@dreamylearn/lesson-schema/authoring';

export const MIN_GROUPS = 2;
export const MAX_GROUPS = 3;
export const MIN_SORT_ITEMS = 3;
export const MAX_SORT_ITEMS = 8;

type GroupsAndItems = Pick<SortGroupsActivity, 'groups' | 'items'>;

function freeId(entries: readonly { id: string }[], prefix: string): string {
  const usedIds = new Set(entries.map(({ id }) => id));
  let number = 1;
  while (usedIds.has(`${prefix}${number}`)) number += 1;
  return `${prefix}${number}`;
}

export function addGroup(groups: SortGroup[]): SortGroup[] {
  if (groups.length >= MAX_GROUPS) return groups;
  return [...groups, { id: freeId(groups, 'g'), label: PLACEHOLDER }];
}

/** Items of the removed group move to the first one left, so no text is lost. */
export function removeGroup({ groups, items }: GroupsAndItems, groupId: string): GroupsAndItems {
  const [first, ...others] = groups.filter(({ id }) => id !== groupId);
  if (!first || groups.length <= MIN_GROUPS) return { groups, items };
  return {
    groups: [first, ...others],
    items: items.map((item) => (item.group === groupId ? { ...item, group: first.id } : item)),
  };
}

export function addSortItem({ groups, items }: GroupsAndItems): SortItem[] {
  if (items.length >= MAX_SORT_ITEMS) return items;
  const isEmpty = ({ id }: SortGroup) => !items.some((item) => item.group === id);
  const group = (groups.find(isEmpty) ?? groups[0])?.id ?? '';
  return [...items, { id: freeId(items, 'i'), label: PLACEHOLDER, group }];
}

export function removeSortItem(items: SortItem[], itemId: string): SortItem[] {
  return items.length <= MIN_SORT_ITEMS ? items : items.filter(({ id }) => id !== itemId);
}
