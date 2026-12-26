export function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function parsePage(query, defaultLimit) {
  return {
    limit: Math.min(Math.max(Math.trunc(Number(query.limit)) || defaultLimit, 1), 100),
    offset: Math.max(Math.trunc(Number(query.offset)) || 0, 0)
  };
}

export function searchFilter(q) {
  if (!q) return {};
  return { OR: ['word', 'translation'].map((field) => ({ [field]: { contains: q, mode: 'insensitive' } })) };
}
