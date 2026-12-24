import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Image, LucideAngularModule } from 'lucide-angular';

import { ScheduleGroup } from '../events/data-access/events.service';
import { EventsService } from '../events/data-access/events.service';
import { SchedulePageComponent } from './schedule-page.component';

const RSVPD_GROUPS: ScheduleGroup[] = [
  {
    dateLabel: 'JUNE',
    events: [
      {
        id: 'evt-01',
        title: 'Architecture Biennial',
        date: '2026-06-12',
        timeLabel: '6:00 PM',
        location: 'Metropolis Hall',
        rsvpStatus: 'rsvpd',
      },
    ],
  },
  {
    dateLabel: 'JULY',
    events: [
      {
        id: 'evt-03',
        title: 'Design Week',
        date: '2026-07-05',
        timeLabel: '4:00 PM',
        location: 'Studio Hall',
        rsvpStatus: 'rsvpd',
      },
    ],
  },
];

describe('SchedulePageComponent', () => {
  let fixture: ComponentFixture<SchedulePageComponent>;
  const eventsService = {
    getScheduleEvents: vi.fn(),
    toggleRsvp: vi.fn(),
    toggleBookmark: vi.fn(),
  };

  async function setup(initialGroups: ScheduleGroup[] = RSVPD_GROUPS): Promise<void> {
    eventsService.getScheduleEvents.mockImplementation((tab: string) =>
      of(tab === 'rsvpd' ? initialGroups : []),
    );

    await TestBed.configureTestingModule({
      imports: [SchedulePageComponent, LucideAngularModule.pick({ Image })],
      providers: [provideRouter([]), { provide: EventsService, useValue: eventsService }],
    }).compileComponents();

    fixture = TestBed.createComponent(SchedulePageComponent);
    fixture.detectChanges();
  }

  function tabs() {
    return fixture.debugElement.queryAll(By.css('button[role="tab"]'));
  }

  it('renders the schedule header and three tabs', async () => {
    await setup();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Your Schedule');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Manage your activities here');
    expect(tabs().map((tab) => (tab.nativeElement as HTMLElement).textContent?.trim())).toEqual([
      'ATTENDED',
      'RSVP',
      'SAVED',
    ]);
  });

  it('loads the rsvpd tab on init and renders month groups with cards', async () => {
    await setup();
    expect(eventsService.getScheduleEvents).toHaveBeenCalledWith('rsvpd');
    expect(fixture.debugElement.queryAll(By.css('app-date-group-header')).length).toBe(2);
    expect(fixture.debugElement.queryAll(By.css('app-event-schedule-card')).length).toBe(2);
    expect(fixture.debugElement.query(By.css('app-empty-state'))).toBeNull();
  });

  it('shows the RSVP empty state when the rsvpd list is empty', async () => {
    await setup([]);
    const empty = fixture.debugElement.query(By.css('app-empty-state'));
    expect(empty).toBeTruthy();
    expect((empty.nativeElement as HTMLElement).textContent).toContain("You haven't RSVP'd to any upcoming events yet.");
  });

  it('switches to the saved tab and re-fetches', async () => {
    await setup();
    tabs()[2].nativeElement.click();
    fixture.detectChanges();

    expect(eventsService.getScheduleEvents).toHaveBeenLastCalledWith('saved');
    expect(fixture.debugElement.queryAll(By.css('app-event-schedule-card')).length).toBe(0);
  });

  it('cancels an RSVP from a card action', async () => {
    await setup();
    fixture.debugElement.query(By.css('app-event-schedule-card')).componentInstance.cancelRsvp.emit('evt-01');
    expect(eventsService.toggleRsvp).toHaveBeenCalledWith('evt-01');
    expect(eventsService.getScheduleEvents.mock.calls.length).toBeGreaterThan(1);
  });
});
