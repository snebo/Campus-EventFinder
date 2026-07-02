import { Component, ChangeDetectionStrategy, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';

import { HOME_FILTER_CHIPS, HomeFilterId } from '../../shared/models/home-filters.const';
import { EventSummary, TrendingDetails } from '../../shared/models/event.model';
import { ChipComponent } from '../../shared/ui/chip/chip.component';
import { RsvpSuccessModalComponent } from '../../shared/ui/rsvp-success-modal/rsvp-success-modal.component';
import { SearchBarComponent } from '../../shared/ui/search-bar/search-bar.component';
import { EventsService } from '../events/data-access/events.service';
import { HomeEventCardComponent } from './home-event-card/home-event-card.component';

@Component({
  selector: 'app-home-page',
  imports: [
    SearchBarComponent,
    ChipComponent,
    HomeEventCardComponent,
    RsvpSuccessModalComponent,
    LucideAngularModule,
  ],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePageComponent implements OnInit {
  private readonly eventsService = inject(EventsService);
  private readonly router = inject(Router);

  protected readonly filterChips = HOME_FILTER_CHIPS;

  protected readonly activeFilter = signal<HomeFilterId>('today');
  protected readonly upcomingEvents = signal<EventSummary[]>([]);
  protected readonly trendingEvents = signal<TrendingDetails[]>([]);
  protected readonly showRsvpSuccessModal = signal(false);

  ngOnInit(): void {
    this.loadEvents();
  }

  onSearchSubmit(query: string): void {
    void this.router.navigate(['/search'], { queryParams: { q: query || null } });
  }

  onSelectFilter(filterId: HomeFilterId): void {
    this.activeFilter.set(filterId);
    const chip = HOME_FILTER_CHIPS.find((entry) => entry.id === filterId);
    if (!chip) {
      return;
    }

    const queryParams: Record<string, string | null> = {
      date: chip.date ?? null,
      category: chip.category ?? null,
    };
    void this.router.navigate(['/search'], { queryParams });
  }

  onOpenEvent(id: string): void {
    void this.router.navigate(['/events', id]);
  }

  onRsvp(id: string): void {
    const event = [...this.trendingEvents(), ...this.upcomingEvents()].find((entry) => entry.id === id);
    const wasRsvpd = event?.rsvpStatus === 'rsvpd';

    this.eventsService.toggleRsvp(id);
    this.loadEvents();

    if (!wasRsvpd) {
      this.showRsvpSuccessModal.set(true);
    }
  }

  onBookmarkToggle(id: string): void {
    this.eventsService.toggleBookmark(id);
    this.loadEvents();
  }

  onCloseRsvpSuccessModal(): void {
    this.showRsvpSuccessModal.set(false);
  }

  onAddToCalendar(): void {
    this.showRsvpSuccessModal.set(false);
  }

  private loadEvents(): void {
    this.eventsService.getTrendingEvents(6).subscribe((trending) => this.trendingEvents.set(trending));
    this.eventsService.getUpcomingEvents(6).subscribe((events) => this.upcomingEvents.set(events));
  }
}
