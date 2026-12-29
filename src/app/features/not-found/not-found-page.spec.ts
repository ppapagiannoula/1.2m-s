import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';

describe('NotFoundPage', () => {
  it('answers an unknown address', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harness = await RouterTestingHarness.create('/no/such/page');
    const text = harness.routeNativeElement?.textContent;
    expect(text).toContain('There is no disc at this address');
    expect(text).toContain('Error 404');
    expect(text).toContain('DISC —');
  });
});
