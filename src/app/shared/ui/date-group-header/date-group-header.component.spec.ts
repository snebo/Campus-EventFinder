import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { DateGroupHeaderComponent } from './date-group-header.component';

describe('DateGroupHeaderComponent', () => {
  let fixture: ComponentFixture<DateGroupHeaderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DateGroupHeaderComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DateGroupHeaderComponent);
  });

  function label(): HTMLElement {
    return fixture.debugElement.query(By.css('span')).nativeElement as HTMLElement;
  }

  it('renders the month label with a trailing divider line', () => {
    fixture.componentRef.setInput('label', 'JUNE');
    fixture.detectChanges();

    expect(label().textContent?.trim()).toBe('JUNE');
    expect(label().classList.contains('uppercase')).toBe(true);
    expect(fixture.debugElement.query(By.css('div.h-px'))).toBeTruthy();
  });
});
