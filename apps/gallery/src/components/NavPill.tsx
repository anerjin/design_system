/**
 * Background pill of the current nav item. It is its own element (not the link's background)
 * so a View Transition can glide it from the old item to the new one — see `.nav-pill` in
 * styles.css. Renders nothing for inactive items.
 */
export function NavPill({ on }: { on: boolean }) {
  return on ? <span className="nav-pill" aria-hidden="true" /> : null;
}
