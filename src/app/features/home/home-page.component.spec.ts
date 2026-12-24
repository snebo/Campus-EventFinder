import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import {
  Bookmark,
  BookmarkCheck,
  Calendar,
  Image,
  LoaderCircle,
  LucideAngularModule,
  MapPin,
  Search,
  TrendingUp,
  X,
  Check,
} from 'lucide-angular';

import { EventSummary, TrendingDetails } from '../../shared/models/event.model';
import { EventsService } from '../events/data-access/events.service';
import { HomePageComponent } from './home-page.component';

const UPCOMING: EventSummary[] = [
  {
    id: 'evt-01',
    title: 'Annual Tech Symposium',
    date: '2026-11-15',
    dateLabel: 'NOV 15',
    location: 'Hall A',
  },
];

const TRENDING: TrendingDetails[] = [
  {
    id: 'trnd-01',
    title: 'UNILAG Convocation Ceremony',
    date: '2026-01-20',
    dateLabel: 'JAN 20',
    location: 'J.F. Ade Ajayi Auditorium',
    attendeeLabel: '500+ Going',
    when: 'JAN 20',
  },
];

describe('HomePageComponent', () => {
  let fixture: ComponentFixture<HomePageComponent>;
  let router: Router;
  let navigate: ReturnType<typeof vi.spyOn>;
  const eventsService = {
    getUpcomingEvents: vi.fn().mockReturnValue(of(UPCOMING)),
    getTrendingEvents: vi.fn().mockReturnValue(of(TRENDING)),
    toggleRsvp: vi.fn(),
    toggleBookmark: vi.fn(),
  };

  beforeEach(async () => {
    eventsService.getUpcomingEvents.mockReturnValue(of(UPCOMING));
    eventsService.getTrendingEvents.mockReturnValue(of(TRENDING));

    await TestBed.configureTestingModule({
      imports: [
        HomePageComponent,
        LucideAngularModule.pick({ Bookmark, BookmarkCheck, Calendar, Image, LoaderCircle, MapPin, Search, TrendingUp, X, Check }),
      ],
      providers: [
        provideRouter([]),
        { provide: EventsService, useValue: eventsService },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(HomePageComponent);
    fixture.detectChanges();
  });

  function chips() {
    return fixture.debugElement.queryAll(By.css('app-chip'));
  }

  it('renders search label, filter chips, and both event sections', () => {
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Search');
    expect(chips().length).toBe(4);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Trending Events');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Upcoming Events');
    expect(fixture.debugElement.queryAll(By.css('app-home-event-card')).length).toBe(2);
  });

  it('selects Today by default and navigates with date filter', () => {
    expect(chips()[0].componentInstance.selected()).toBe(true);
    chips()[1].componentInstance.clicked.emit();
    expect(navigate).toHaveBeenCalledWith(['/search'], {
      queryParams: { date: null, category: 'academic' },
    });
  });

  it('navigates to /search with q param on search submit', () => {
    fixture.debugElement.query(By.css('app-search-bar')).componentInstance.submit.emit('jazz');
    expect(navigate).toHaveBeenCalledWith(['/search'], { queryParams: { q: 'jazz' } });
  });

  it('shows RSVP success modal after RSVPing from a card', () => {
    fixture.debugElement.query(By.css('app-home-event-card')).componentInstance.rsvpClick.emit('trnd-01');
    fixture.detectChanges();
    expect(eventsService.toggleRsvp).toHaveBeenCalledWith('trnd-01');
    expect(fixture.debugElement.query(By.css('[data-testid="rsvp-success-modal"]'))).toBeTruthy();
  });

  it('navigates to /events/{id} on card click', () => {
    fixture.debugElement.query(By.css('app-home-event-card')).componentInstance.cardClick.emit('trnd-01');
    expect(navigate).toHaveBeenCalledWith(['/events', 'trnd-01']);
  });
});
