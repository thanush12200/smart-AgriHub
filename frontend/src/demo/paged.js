// One page of a list and the numbers around it, as the server gives them.
export function paged(items, query, usualLimit) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.max(1, Number.parseInt(query.limit, 10) || usualLimit);
  return {
    items: items.slice((page - 1) * limit, page * limit),
    meta: { total: items.length, page, limit, totalPages: Math.max(1, Math.ceil(items.length / limit)) }
  };
}
