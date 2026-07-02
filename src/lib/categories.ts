interface CategoryLike {
  id: string;
  parentId: string | null;
}

/**
 * Categories a transaction can actually be assigned to: children (specific
 * subcategories) plus root categories that have no children of their own.
 * Some Plaid primaries (e.g. Rent & Utilities) have no detailed
 * subcategories, so their root category is itself a valid leaf assignment —
 * excluding all roots would make those transactions' categories
 * unselectable/unrecoverable in the UI.
 */
export function selectableCategories<T extends CategoryLike>(categories: T[]): T[] {
  const parentIdsWithChildren = new Set(
    categories.filter((c) => c.parentId != null).map((c) => c.parentId)
  );
  return categories.filter((c) => c.parentId != null || !parentIdsWithChildren.has(c.id));
}
