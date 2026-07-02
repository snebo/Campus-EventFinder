import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { Image, LucideAngularModule } from 'lucide-angular';

import { EventSummary } from '../../../shared/models/event.model';
import { EventScheduleCardComponent } from './event-schedule-card.component';

const EVENT: EventSummary = {
  id: 'evt-01',
  title: 'Architecture Biennial',
  date: '2026-06-12',
  dateLabel: 'JUN 12',
  timeLabel: '6:00 PM - 8:00 PM',
  location: 'Metropolis Hall',
  rsvpStatus: 'rsvpd',
};

describe('EventScheduleCardComponent', () => {
  let fixture: ComponentFixture<EventScheduleCardComponent>;
  let component: EventScheduleCardComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EventScheduleCardComponent, LucideAngularModule.pick({ Image })],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(EventScheduleCardComponent);
    component = fixture.componentInstance;
  });

  function render(event: EventSummary, scheduleTab: 'rsvpd' | 'saved' | 'history' = 'rsvpd'): void {
    fixture.componentRef.setInput('event', event);
    fixture.componentRef.setInput('scheduleTab', scheduleTab);
    fixture.detectChanges();
  }

  it('renders title, image date badge, location/time line, and cancel RSVP on the rsvpd tab', () => {
    render(EVENT);
    expect((fixture.debugElement.query(By.css('h3')).nativeElement as HTMLElement).textContent?.trim()).toBe(
      'Architecture Biennial',
    );
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('JUN 12');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Metropolis Hall • 18:00');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cancel RSVP');
  });

  it('shows remove saved on the saved tab', () => {
    render({ ...EVENT, rsvpStatus: 'saved' }, 'saved');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Remove saved');
  });

  it('emits cancelRsvp with the event id', () => {
    render(EVENT);
    let emitted: string | null = null;
    component.cancelRsvp.subscribe((id) => (emitted = id));

    (fixture.debugElement.query(By.css('button')).nativeElement as HTMLElement).click();
    expect(emitted).toBe('evt-01');
  });
});
