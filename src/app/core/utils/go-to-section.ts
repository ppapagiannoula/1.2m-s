/** Scrolls to a section and lets the Tab key continue from there, without adding #section to the address. */
export function goToSection(id: string, behavior: ScrollBehavior = 'auto'): boolean {
  const section = document.getElementById(id);
  if (!section) return false;
  section.scrollIntoView({ behavior });
  // Focusable only for a moment: the browser remembers the place, and the section stays a plain element.
  section.tabIndex = -1;
  section.focus({ preventScroll: true });
  section.removeAttribute('tabindex');
  return true;
}

/** Remembers a section that has not loaded yet; the page takes it once it has. */
export function requestSection(id: string): void {
  history.replaceState({ ...history.state, section: id }, '');
}

/** The section this visit asked for, from a link followed before it had loaded, or an old #section address. Clears both. */
export function takeRequestedSection(): string {
  const { section, ...state } = history.state ?? {};
  const requested = section ?? location.hash.slice(1);
  if (requested) history.replaceState(state, '', location.pathname + location.search);
  return requested;
}
