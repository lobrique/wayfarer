import "server-only";

export const normalizeName = (name: string) => name.trim().toLowerCase();

export function findByName<T>(rows: readonly T[], nameOf: (row: T) => string, name: string) {
  const key = normalizeName(name);
  return rows.find((row) => normalizeName(nameOf(row)) === key);
}
