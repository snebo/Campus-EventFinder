import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable, delay, map, shareReplay } from 'rxjs';

import { EventDetails, TrendingDetails } from '../../shared/models/event.model';

export interface MockUser {
  id: string;
  fullName: string;
  email: string;
  password: string;
  memberType?: string;
  department?: string;
  interests?: string[];
  token: string;
}

export interface MockUserEvents {
  attended: string[];
  rsvpd: string[];
  saved: string[];
}

export interface MockEventsData {
  events: EventDetails[];
  trending: TrendingDetails[];
  userEvents: Record<string, MockUserEvents>;
}

interface MockDb {
  users: MockUser[];
  events?: EventDetails[];
  trending?: TrendingDetails[];
  userEvents?: Record<string, MockUserEvents>;
}

interface CreateUserValue {
  fullName: string;
  email: string;
  password: string;
  memberType?: string;
  department?: string;
  interests?: string[];
}

interface UpdateProfileValue {
  fullName: string;
  email: string;
  department?: string;
}

interface UpdateInterestsValue {
  interests: string[];
}

const DB_URL = 'assets/mock/db.json';
const MOCK_DELAY_MS = 400;
const USERS_STORAGE_KEY = 'eventfindr.users';
const USER_EVENTS_STORAGE_KEY = 'eventfindr.user-events';

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * In-memory mock backend for auth endpoints, backed by `assets/mock/db.json`.
 * The fetched users are cached in memory for the lifetime of the app — this
 * is the seam where a real backend would later be swapped in. Anything added
 * via `createUser` is lost on a full page reload since it is never written
 * back to disk.
 */
@Injectable({ providedIn: 'root' })
export class MockApiService {
  private readonly users = signal<MockUser[]>([]);
  private readonly events = signal<EventDetails[]>([]);
  private readonly trending = signal<TrendingDetails[]>([]);
  private readonly userEvents = signal<Record<string, MockUserEvents>>({});
  private rawLoad$: Observable<void> | null = null;

  constructor(private readonly http: HttpClient) { }

  load(): Observable<void> {
    return this.ensureLoaded().pipe(delay(MOCK_DELAY_MS));
  }

  getEventsData(): Observable<MockEventsData> {
    return this.ensureLoaded().pipe(
      map(() => ({ events: this.events(), trending: this.trending(), userEvents: this.userEvents() })),
      delay(MOCK_DELAY_MS),
    );
  }

  findUserByEmail(email: string): Observable<MockUser | undefined> {
    return this.ensureLoaded().pipe(
      map(() => this.users().find((user) => user.email === email)),
      delay(MOCK_DELAY_MS),
    );
  }

  createUser(value: CreateUserValue): Observable<MockUser> {
    return this.ensureLoaded().pipe(
      map(() => {
        const user: MockUser = {
          id: generateId('user'),
          token: generateId('token'),
          interests: [],
          ...value,
        };
        const normalized = this.normalizeUser(user);
        this.users.set([...this.users(), normalized]);
        this.persistUsers();
        return normalized;
      }),
      delay(MOCK_DELAY_MS),
    );
  }

  validateCredentials(email: string, password: string): Observable<MockUser | null> {
    return this.ensureLoaded().pipe(
      map(() => this.users().find((user) => user.email === email && user.password === password) ?? null),
      delay(MOCK_DELAY_MS),
    );
  }

  getUserById(userId: string): MockUser | undefined {
    return this.users().find((user) => user.id === userId);
  }

  updateUserProfile(userId: string, value: UpdateProfileValue): Observable<MockUser> {
    return this.ensureLoaded().pipe(
      map(() => {
        const users = this.users();
        const userIndex = users.findIndex((user) => user.id === userId);

        if (userIndex < 0) {
          throw new Error('USER_NOT_FOUND');
        }

        const emailInUse = users.some((user) => user.email === value.email && user.id !== userId);
        if (emailInUse) {
          throw new Error('EMAIL_IN_USE');
        }

        const updatedUser: MockUser = {
          ...users[userIndex],
          fullName: value.fullName,
          email: value.email,
          department: value.department ?? users[userIndex].department,
        };

        const nextUsers = [...users];
        nextUsers[userIndex] = updatedUser;
        this.users.set(nextUsers);
        this.persistUsers();

        return updatedUser;
      }),
      delay(MOCK_DELAY_MS),
    );
  }

  updateUserInterests(userId: string, value: UpdateInterestsValue): Observable<MockUser> {
    return this.ensureLoaded().pipe(
      map(() => {
        const users = this.users();
        const userIndex = users.findIndex((user) => user.id === userId);

        if (userIndex < 0) {
          throw new Error('USER_NOT_FOUND');
        }

        const updatedUser: MockUser = {
          ...users[userIndex],
          interests: [...new Set(value.interests.map((interest) => interest.trim()).filter(Boolean))],
        };

        const nextUsers = [...users];
        nextUsers[userIndex] = updatedUser;
        this.users.set(nextUsers);
        this.persistUsers();

        return updatedUser;
      }),
      delay(MOCK_DELAY_MS),
    );
  }

  updateUserPassword(userId: string, currentPassword: string, newPassword: string): Observable<MockUser> {
    return this.ensureLoaded().pipe(
      map(() => {
        const users = this.users();
        const userIndex = users.findIndex((user) => user.id === userId);

        if (userIndex < 0) {
          throw new Error('USER_NOT_FOUND');
        }

        const currentUser = users[userIndex];
        if (currentUser.password !== currentPassword) {
          throw new Error('INVALID_CURRENT_PASSWORD');
        }

        const updatedUser: MockUser = {
          ...currentUser,
          password: newPassword,
        };

        const nextUsers = [...users];
        nextUsers[userIndex] = updatedUser;
        this.users.set(nextUsers);
        this.persistUsers();

        return updatedUser;
      }),
      delay(MOCK_DELAY_MS),
    );
  }

  updateUserEvents(userId: string, value: MockUserEvents): void {
    const store = this.userEvents();
    this.userEvents.set({
      ...store,
      [userId]: this.normalizeUserEvents(value),
    });
    this.persistUserEvents();
  }

  private ensureLoaded(): Observable<void> {
    if (!this.rawLoad$) {
      this.rawLoad$ = this.http.get<MockDb>(DB_URL).pipe(
        map((db) => {
          const persistedUsers = this.readPersistedUsers();
          const mergedUsers = this.mergeUsers(db.users, persistedUsers);
          this.users.set(mergedUsers);
          this.events.set(db.events ?? []);
          this.trending.set(db.trending ?? []);
          this.userEvents.set(this.mergeUserEvents(db.userEvents ?? {}, this.readPersistedUserEvents()));
        }),
        shareReplay(1),
      );
    }
    return this.rawLoad$;
  }

  private normalizeUser(user: MockUser): MockUser {
    return {
      ...user,
      interests: user.interests ?? [],
    };
  }

  private normalizeUserEvents(value: Partial<MockUserEvents> | undefined): MockUserEvents {
    return {
      attended: [...new Set(value?.attended ?? [])],
      rsvpd: [...new Set(value?.rsvpd ?? [])],
      saved: [...new Set(value?.saved ?? [])],
    };
  }

  private mergeUsers(seedUsers: MockUser[], persistedUsers: MockUser[]): MockUser[] {
    const merged = new Map(seedUsers.map((user) => [user.id, this.normalizeUser(user)] as const));

    for (const user of persistedUsers) {
      merged.set(user.id, this.normalizeUser(user));
    }

    return [...merged.values()];
  }

  private mergeUserEvents(
    seedEvents: Record<string, MockUserEvents>,
    persistedEvents: Record<string, MockUserEvents>,
  ): Record<string, MockUserEvents> {
    const merged: Record<string, MockUserEvents> = {};
    const userIds = new Set([...Object.keys(seedEvents), ...Object.keys(persistedEvents)]);

    for (const userId of userIds) {
      merged[userId] = this.normalizeUserEvents({
        ...seedEvents[userId],
        ...persistedEvents[userId],
      });
    }

    return merged;
  }

  private readPersistedUsers(): MockUser[] {
    return this.readJson<MockUser[]>(USERS_STORAGE_KEY) ?? [];
  }

  private readPersistedUserEvents(): Record<string, MockUserEvents> {
    return this.readJson<Record<string, MockUserEvents>>(USER_EVENTS_STORAGE_KEY) ?? {};
  }

  private persistUsers(): void {
    window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(this.users()));
  }

  private persistUserEvents(): void {
    window.localStorage.setItem(USER_EVENTS_STORAGE_KEY, JSON.stringify(this.userEvents()));
  }

  private readJson<T>(key: string): T | null {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }
}
