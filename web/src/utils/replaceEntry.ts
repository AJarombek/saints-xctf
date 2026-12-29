/**
 * Helper function for reducers whose state keeps entries by ID or name.
 * @author Andrew Jarombek
 * @since 12/29/2026
 */

/**
 * Replace one entry in a part of the state, and keep all others as they are.
 * @param state The state before the action.
 * @param key The part of the state to update.
 * @param id The ID or name that the entry is kept under.
 * @param entry The new entry. To keep fields of the previous entry, spread it into the new one.
 * @return The state after the action.
 */
export function replaceEntry<K extends string, S extends Record<K, Record<string, object>>>(
  state: S,
  key: K,
  id: number | string,
  entry: S[K][string],
): S {
  return { ...state, [key]: { ...state[key], [id]: entry } };
}
