import { goToSection, requestSection, takeRequestedSection } from './go-to-section';

describe('sections without # in the address', () => {
  afterEach(() => history.replaceState(null, '', location.pathname));

  it('takes the section from an old #library address and clears it', () => {
    history.replaceState(null, '', '#library');
    expect(takeRequestedSection()).toBe('library');
    expect(location.href).not.toContain('#');
    expect(takeRequestedSection()).toBe('');
  });

  it('remembers a section that has not loaded yet, once', () => {
    history.replaceState({ navigationId: 2 }, '');
    expect(goToSection('library')).toBe(false);
    requestSection('library');
    expect(takeRequestedSection()).toBe('library');
    expect(history.state).toEqual({ navigationId: 2 });
  });

  it('scrolls to the section and leaves no tabindex behind', () => {
    const section = document.body.appendChild(document.createElement('section'));
    section.id = 'target';
    section.scrollIntoView = vi.fn();
    expect(goToSection('target')).toBe(true);
    expect(section.scrollIntoView).toHaveBeenCalled();
    expect(section.hasAttribute('tabindex')).toBe(false);
    section.remove();
  });
});
