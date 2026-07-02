import { Location } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Calendar,
  CalendarPlus,
  CircleCheck,
  ExternalLink,
  Image,
  LoaderCircle,
  LucideAngularModule,
  MapPin,
  Share2,
  User,
  Users,
  X,
  Check,
} from 'lucide-angular';

import { EventDetails, EventSummary } from '../../shared/models/event.model';
import { EventsService } from '../events/data-access/events.service';
import { EventDetailsPageComponent } from './event-details-page.component';

const EVENT: EventDetails = {
  id: 'evt-01',
  title: 'Global Tech Innovation Summit 2024',
  category: 'academic',
  imageUrl: 'https://example.com/evt-01.jpg',
  date: '2026-10-12',
  dateLabel: 'OCT 12',
  timeLabel: '9:00 AM - 5:00 PM',
  location: 'Metropolitan Center, Hall A',
  description: 'A full-day summit on AI and sustainable technology.',
  organizer: 'NextGen Labs',
  attendanceCount: 120,
  registrationOpen: true,
  isBookmarked: false,
  rsvpStatus: undefined,
};

const RELATED: EventSummary[] = [
  { id: 'evt-02', title: 'Fintech Workshop', date: '2026-10-15', timeLabel: '10:00 AM' },
];

describe('EventDetailsPageComponent', () => {
  let fixture: ComponentFixture<EventDetailsPageComponent>;
  const eventsService = {
    getEventById: vi.fn(),
    getRelatedEvents: vi.fn().mockReturnValue(of(RELATED)),
    toggleRsvp: vi.fn(),
    toggleBookmark: vi.fn(),
  };
  const location = { back: vi.fn() };
  let current: EventDetails | undefined;
  let router: Router;
  let navigate: ReturnType<typeof vi.spyOn>;

  async function setup(initial: EventDetails | undefined, id = 'evt-01'): Promise<void> {
    current = initial;
    eventsService.getEventById.mockImplementation(() => of(current));
    eventsService.getRelatedEvents.mockReturnValue(of(RELATED));
    eventsService.toggleRsvp.mockClear();
    eventsService.toggleBookmark.mockClear();
    location.back.mockClear();

    await TestBed.configureTestingModule({
      imports: [
        EventDetailsPageComponent,
        LucideAngularModule.pick({
          ArrowLeft,
          Bookmark,
          BookmarkCheck,
          Calendar,
          CalendarPlus,
          CircleCheck,
          ExternalLink,
          Image,
          LoaderCircle,
          MapPin,
          Share2,
          User,
          Users,
          X,
          Check,
        }),
      ],
      providers: [
        provideRouter([]),
        { provide: EventsService, useValue: eventsService },
        { provide: ActivatedRoute, useValue: { snapshot: { params: { id } } } },
        { provide: Location, useValue: location },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(EventDetailsPageComponent);
    fixture.detectChanges();
  }

  function rsvpButton(): HTMLElement {
    return fixture.debugElement.queryAll(By.css('app-button button'))[0].nativeElement as HTMLElement;
  }

  it('renders "Event not found" for an unknown id', async () => {
    await setup(undefined);
    expect(fixture.debugElement.query(By.css('[data-testid="event-not-found"]'))).toBeTruthy();
  });

  it('goes back via Location when the back button is clicked', async () => {
    await setup(EVENT);
    (fixture.debugElement.query(By.css('button[aria-label="Go back"]')).nativeElement as HTMLElement).click();
    expect(location.back).toHaveBeenCalledTimes(1);
  });

  it('renders hero, category badge, metadata, about, location, and related events', async () => {
    await setup(EVENT);
    expect((fixture.debugElement.query(By.css('h1')).nativeElement as HTMLElement).textContent?.trim()).toBe(
      'Global Tech Innovation Summit 2024',
    );
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('About the event');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Location');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Related events');
    expect(fixture.debugElement.queryAll(By.css('app-related-event-card')).length).toBe(1);
  });

  it('shows RSVP success modal after registering', async () => {
    await setup(EVENT);
    eventsService.toggleRsvp.mockImplementation(() => (current = { ...current!, rsvpStatus: 'rsvpd' }));

    rsvpButton().click();
    fixture.detectChanges();

    expect(eventsService.toggleRsvp).toHaveBeenCalledWith('evt-01');
    expect(fixture.debugElement.query(By.css('[data-testid="rsvp-success-modal"]'))).toBeTruthy();
  });

  it('toggles bookmark via the save event button', async () => {
    await setup(EVENT);
    eventsService.toggleBookmark.mockImplementation(() => (current = { ...current!, isBookmarked: true }));

    const saveButton = fixture.debugElement.queryAll(By.css('app-button button')).find((btn) =>
      (btn.nativeElement as HTMLElement).textContent?.includes('Save Event'),
    );
    (saveButton!.nativeElement as HTMLElement).click();
    fixture.detectChanges();

    expect(eventsService.toggleBookmark).toHaveBeenCalledWith('evt-01');
  });

  it('navigates to a related event when its card is clicked', async () => {
    await setup(EVENT);
    fixture.debugElement.query(By.css('app-related-event-card')).componentInstance.clicked.emit('evt-02');
    expect(navigate).toHaveBeenCalledWith(['/events', 'evt-02']);
  });
});
