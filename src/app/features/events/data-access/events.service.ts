import { Injectable, inject, signal } from '@angular/core';
import { Observable, map, of, shareReplay, tap } from 'rxjs';

import { MockApiService, MockUserEvents } from '../../../core/data-access/mock-api.service';
import { EventDateFilter } from '../../../shared/models/date-filters.const';
import { EventDetails, EventSummary, TrendingDetails } from '../../../shared/models/event.model';
import { AuthService } from '../../auth/data-access/auth.service';
import { EventCategory } from '../../../shared/models/categories.const';

interface EventsStore {
  events: EventDetails[];
  trending: TrendingDetails[];
  userEvents: Record<string, MockUserEvents>;
}

export interface ActivitySummary {
  attended: number;
  rsvpd: number;
  saved: number;
}

export interface EventsFilters {
  category?: EventCategory;
  query?: string;
  date?: EventDateFilter;
  location?: string;
}

export interface ScheduleGroup {
  dateLabel: string;
  events: EventSummary[];
}

export type ScheduleTab = 'attended' | 'rsvpd' | 'saved' | 'history';

@Injectable({ providedIn: 'root' })
export class EventsService {
  private readonly mockApi = inject(MockApiService);
  private readonly authService = inject(AuthService);

  private readonly store = signal<EventsStore | null>(null);
  private load$: Observable<void> | null = null;

  getEvents(filters?: EventsFilters): Observable<EventSummary[]> {
    return this.read(() => {
      let result = this.allWithUserState();

      const category = filters?.category;
      if (category) {
        result = result.filter((event) => event.category === category);
      }

      const query = filters?.query?.trim().toLowerCase();
      if (query) {
        result = result.filter((event) => event.title.toLowerCase().includes(query));
      }

      if (filters?.date === 'today') {
        const today = this.todayIso();
        result = result.filter((event) => event.date === today);
      }

      const location = filters?.location;
      if (location) {
        result = result.filter((event) => event.location === location);
      }

      return this.sortByDateAsc(result);
    });
  }

  getUpcomingEvents(limit?: number): Observable<EventSummary[]> {
    return this.read(() => {
      const today = this.todayIso();
      const upcoming = this.sortByDateAsc(this.allWithUserState().filter((event) => this.isOnOrAfter(event, today)));
      return limit != null ? upcoming.slice(0, limit) : upcoming;
    });
  }

  getTrendingEvents(limit?: number): Observable<TrendingDetails[]> {
    return this.read(() => {
      const trending = this.store()!.trending.map((event) => this.withUserState(event));
      return limit != null ? trending.slice(0, limit) : trending;
    });
  }

  getEventById(id: string): Observable<EventDetails | undefined> {
  return this.read(() => {
    const store = this.store();
    if (!store) return undefined;

    const event =
      store.events.find((candidate) => candidate.id === id) ??
      store.trending.find((candidate) => candidate.id === id);

    return event ? this.withUserState(event) : undefined;
  });
}

  getEventLocations(): Observable<string[]> {
    return this.read(() => {
      const locations = new Set<string>();
      for (const event of this.allWithUserState()) {
        if (event.location) {
          locations.add(event.location);
        }
      }
      return [...locations].sort((a, b) => a.localeCompare(b));
    });
  }

  getCurrentActivitySummary(): Observable<ActivitySummary> {
    return this.read(() => {
      const { attended, rsvpd, saved } = this.currentUserEvents();
      return {
        attended: attended.length,
        rsvpd: rsvpd.length,
        saved: saved.length,
      };
    });
  }

  getScheduleEvents(tab: ScheduleTab): Observable<ScheduleGroup[]> {
    return this.read(() => {
      const listKey = tab === 'attended' || tab === 'history' ? 'attended' : tab;
      const ids = new Set(this.currentUserEvents()[listKey]);

      let events = this.allWithUserState().filter((event) => ids.has(event.id));

      if (tab === 'attended' || tab === 'history') {
        events = this.sortByDateDesc(events);
      } else {
        const today = this.todayIso();
        events = this.sortByDateAsc(events.filter((event) => this.isOnOrAfter(event, today)));
      }

      return this.groupByMonth(events);
    });
  }

  getRelatedEvents(excludeId: string, category?: string, limit = 4): Observable<EventSummary[]> {
    return this.read(() => {
      const today = this.todayIso();
      return this.sortByDateAsc(
        this.allWithUserState().filter(
          (event) =>
            event.id !== excludeId &&
            this.isOnOrAfter(event, today) &&
            (!category || event.category === category),
        ),
      ).slice(0, limit);
    });
  }

  toggleBookmark(id: string): void {
    this.toggleMembership('saved', id);
  }

  toggleRsvp(id: string): void {
    this.toggleMembership('rsvpd', id);
  }

  markAttended(id: string): void {
    this.setMembership('attended', id, true);
  }

  unmarkAttended(id: string): void {
    this.setMembership('attended', id, false);
  }

  createEvent(eventData: Omit<EventDetails, 'id'>): Observable<EventDetails> {
    return this.read(() => {
      const store = this.store();
      if (!store) {
        throw new Error('Events store is not initialized');
      }
      const newId = `evt-${Math.floor(Math.random() * 1000000)}`;
      const newEvent: EventDetails = {
        id: newId,
        ...eventData,
      };

      this.store.set({
        ...store,
        events: [newEvent, ...store.events],
      });

      return newEvent;
    });
  }

  // --- internals -----------------------------------------------------------

  private read<T>(project: () => T): Observable<T> {
    return this.ensureLoaded().pipe(map(project));
  }

  private ensureLoaded(): Observable<void> {
    if (this.store()) {
      return of(undefined);
    }

    if (!this.load$) {
      this.load$ = this.mockApi.getEventsData().pipe(
      tap((data) =>
        this.store.set({
          events: data.events.map((event) => ({ ...event })),
          trending: data.trending.map((trending) => ({ ...trending })),
          userEvents: this.cloneUserEvents(data.userEvents),
        }),
      ),
        tap(() => this.normalizeAttendance()),
        map(() => undefined),
        shareReplay(1),
      );
    }

    return this.load$;
  }

  private allWithUserState(): EventSummary[] {
    return this.store()!.events.map((event) => this.withUserState(event));
  }

  private withUserState<T extends EventSummary>(event: T): T {
    const { rsvpd, saved } = this.currentUserEvents();
    return {
      ...event,
      isBookmarked: saved.includes(event.id),
      rsvpStatus: rsvpd.includes(event.id) ? 'rsvpd' : undefined,
    };
  }

  private currentUserEvents(): MockUserEvents {
    const userId = this.authService.getSession()?.user.id;
    const entry = userId ? this.store()?.userEvents[userId] : undefined;
    return entry ?? { attended: [], rsvpd: [], saved: [] };
  }

  private toggleMembership(list: keyof MockUserEvents, id: string): void {
    const userId = this.authService.getSession()?.user.id;
    const store = this.store();
    if (!userId || !store) {
      return;
    }

    const current = this.currentUserEvents();
    const exists = current[list].includes(id);
    const nextList = exists ? current[list].filter((entryId) => entryId !== id) : [...current[list], id];
    const next = { ...current, [list]: nextList } as MockUserEvents;

    this.store.set({
      events: store.events,
      trending: store.trending,
      userEvents: {
        ...store.userEvents,
        [userId]: next,
      },
    });
    this.mockApi.updateUserEvents(userId, next);
    this.normalizeAttendance();
  }

  private setMembership(list: keyof MockUserEvents, id: string, present: boolean): void {
    const userId = this.authService.getSession()?.user.id;
    const store = this.store();
    if (!userId || !store) {
      return;
    }

    const current = this.currentUserEvents();
    const hasEntry = current[list].includes(id);
    if (present === hasEntry) {
      return;
    }

    const nextList = present ? [...current[list], id] : current[list].filter((entryId) => entryId !== id);
    const next = { ...current, [list]: nextList } as MockUserEvents;

    this.store.set({
      events: store.events,
      trending: store.trending,
      userEvents: {
        ...store.userEvents,
        [userId]: next,
      },
    });
    this.mockApi.updateUserEvents(userId, next);
    this.normalizeAttendance();
  }

  private sortByDateAsc<T extends EventSummary>(events: T[]): T[] {
    return [...events].sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));
  }

  private sortByDateDesc<T extends EventSummary>(events: T[]): T[] {
    return [...events].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  }

  private groupByMonth(events: EventSummary[]): ScheduleGroup[] {
    const groups: ScheduleGroup[] = [];

    for (const event of events) {
      const label = this.monthLabel(event.date);
      const last = groups.at(-1);
      if (last && last.dateLabel === label) {
        last.events.push(event);
      } else {
        groups.push({ dateLabel: label, events: [event] });
      }
    }

    return groups;
  }

  private monthLabel(isoDate?: string): string {
    if (!isoDate) {
      return 'UNKNOWN';
    }

    return new Date(`${isoDate}T12:00:00`).toLocaleDateString('en-US', { month: 'long' }).toUpperCase();
  }

  private groupByDateLabel(events: EventSummary[]): ScheduleGroup[] {
    const groups: ScheduleGroup[] = [];

    for (const event of events) {
      const label = event.dateLabel ?? '';
      const last = groups.at(-1);
      if (last && last.dateLabel === label) {
        last.events.push(event);
      } else {
        groups.push({ dateLabel: label, events: [event] });
      }
    }

    return groups;
  }

  private isOnOrAfter(event: EventSummary, todayIso: string): boolean {
    return event.date != null && event.date >= todayIso;
  }

  private todayIso(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private cloneUserEvents(source: Record<string, MockUserEvents>): Record<string, MockUserEvents> {
    const clone: Record<string, MockUserEvents> = {};
    for (const [userId, entry] of Object.entries(source)) {
      clone[userId] = {
        attended: [...(entry.attended ?? [])],
        rsvpd: [...(entry.rsvpd ?? [])],
        saved: [...(entry.saved ?? [])],
      };
    }
    return clone;
  }

  private normalizeAttendance(): void {
    const store = this.store();
    if (!store) {
      return;
    }

    const today = this.todayIso();
    const nextUserEvents = this.cloneUserEvents(store.userEvents);
    let changed = false;

    for (const [userId, entry] of Object.entries(nextUserEvents)) {
      const rsvpdToMove = entry.rsvpd.filter((eventId) => {
        const event = store.events.find((candidate) => candidate.id === eventId) ?? store.trending.find((candidate) => candidate.id === eventId);
        return event?.date != null && event.date < today;
      });

      if (rsvpdToMove.length === 0) {
        continue;
      }

      changed = true;
      const attended = new Set(entry.attended);
      for (const eventId of rsvpdToMove) {
        attended.add(eventId);
      }

      nextUserEvents[userId] = {
        attended: [...attended],
        rsvpd: entry.rsvpd.filter((eventId) => !rsvpdToMove.includes(eventId)),
        saved: [...entry.saved],
      };

      this.mockApi.updateUserEvents(userId, nextUserEvents[userId]);
    }

    if (changed) {
      this.store.set({
        events: store.events,
        trending: store.trending,
        userEvents: nextUserEvents,
      });
    }
  }
}
