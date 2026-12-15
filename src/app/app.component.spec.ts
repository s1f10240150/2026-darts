import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  it('スコアボードだけを表示する', async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent] }).compileComponents();
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-scoreboard')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('app-prize-calculator')).toBeNull();
  });
});
