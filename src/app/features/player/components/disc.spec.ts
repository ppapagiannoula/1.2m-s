import { TestBed } from '@angular/core/testing';
import { Disc } from './disc';

describe('Disc', () => {
  async function render(inputs: Record<string, unknown>) {
    const fixture = TestBed.createComponent(Disc);
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('fills the beads for elapsed time, as drawn at 02:25 of 05:49', async () => {
    const { el } = await render({ time: 145, duration: 349 });
    expect(el.querySelectorAll('circle.ink.bead')).toHaveLength(10);
    expect(el.textContent).toContain('t 02:25');
  });

  it('emits the clicked station only when interactive', async () => {
    const { fixture, el } = await render({ duration: 240, interactive: true });
    const stations: number[] = [];
    fixture.componentInstance.station.subscribe((n) => stations.push(n));
    el.querySelectorAll('.station')[5].dispatchEvent(new MouseEvent('click'));
    expect(stations).toEqual([6]);
  });

  it('says when there is no disc', async () => {
    const { el } = await render({ state: 'empty' });
    expect(el.textContent).toContain('No disc');
  });

  it('says so while the lid is open or the disc loads', async () => {
    const { fixture, el } = await render({ state: 'lidOpen', time: 145, duration: 349 });
    expect(el.textContent).toContain('Lid open, insert or remove the disc');
    expect(el.querySelectorAll('circle.ink.bead')).toHaveLength(0);
    fixture.componentRef.setInput('state', 'loading');
    await fixture.whenStable();
    expect(el.textContent).toContain('Loading…');
    expect(el.querySelectorAll('circle.ink.bead')).toHaveLength(3);
  });
});
