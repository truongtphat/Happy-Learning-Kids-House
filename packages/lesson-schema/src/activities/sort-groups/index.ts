import { checkUniqueIds } from '../checks';
import { defineFormat } from '../contract';
import { sortGroupsAnswer } from './answer';
import { sortGroupsSchema } from './schema';

export const sortGroupsFormat = defineFormat({
  schema: sortGroupsSchema,
  findProblems: ({ groups, items }, report) => {
    checkUniqueIds(groups, 'groups', 'duplicate group id', report);
    checkUniqueIds(items, 'items', 'duplicate item id', report);
    const groupIds = new Set(groups.map(({ id }) => id));
    items.forEach(({ group }, index) => {
      if (!groupIds.has(group)) report(['items', index, 'group'], 'unknown group');
    });
    const usedIds = new Set(items.map(({ group }) => group));
    if (groups.some(({ id }) => !usedIds.has(id)))
      report(['groups'], 'must not have an empty group');
  },
  answer: sortGroupsAnswer,
});
