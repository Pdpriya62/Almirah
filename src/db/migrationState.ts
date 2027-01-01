type Journal = { entries: { when: number }[] };

// 'new': empty database. 'pending': has data and needs a migration, so back it up first.
export function migrationState(lastApplied: number | null, journal: Journal): 'new' | 'current' | 'pending' {
  if (lastApplied === null) return 'new';
  const newest = Math.max(...journal.entries.map((e) => e.when));
  // Drizzle ignores this case, and an old app could then corrupt newer data.
  if (lastApplied > newest) throw new Error('The database was made by a newer version of Almari. Update the app.');
  return lastApplied < newest ? 'pending' : 'current';
}
