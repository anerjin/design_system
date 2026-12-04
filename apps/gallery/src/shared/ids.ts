/**
 * Ids for objects a gallery demo creates (cards, comments, files …).
 *
 * Never call `crypto.randomUUID()` in the gallery: it exists only in a secure context, so opening the
 * gallery from a LAN address over http makes it throw and the "add" action stops. These ids only need
 * to be unique within one page session.
 */
let counter = 0;

export function newId(prefix = 'id'): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}`;
}
