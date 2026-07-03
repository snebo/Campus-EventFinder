import { Injectable, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';

import { MockApiService, MockUser } from '../../../core/data-access/mock-api.service';
import { AuthError, AuthSession, LoginFormValue, SignupFormValue } from './auth.models';

const SESSION_STORAGE_KEY = 'eventfindr.session';

const INVALID_CREDENTIALS_ERROR: AuthError = {
  message: 'Invalid email or password. Please try again.',
};

const EMAIL_IN_USE_ERROR: AuthError = {
  message: 'Email already in use',
  fieldErrors: { email: 'Email already in use' },
};

const INTERESTS_ERROR: AuthError = {
  message: "We couldn't update your interests. Please try again.",
};

const CURRENT_PASSWORD_ERROR: AuthError = {
  message: 'Current password is incorrect.',
  fieldErrors: { currentPassword: 'Current password is incorrect.' },
};

const NOT_SIGNED_IN_ERROR: AuthError = {
  message: 'You are not signed in.',
};

const SIGNUP_FAILED_ERROR: AuthError = {
  message: "We couldn't create your account. Please try again.",
};

const NETWORK_ERROR: AuthError = {
  message: "Can't reach the server. Please check your connection and try again.",
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly mockApi = inject(MockApiService);
  readonly session = signal<AuthSession | null>(this.loadSession());

  async login(value: LoginFormValue): Promise<AuthSession> {
    const user = await this.fetch(this.mockApi.validateCredentials(value.email, value.password), NETWORK_ERROR);

    if (!user) {
      throw INVALID_CREDENTIALS_ERROR;
    }

    return this.persistSession(user);
  }

  async signup(value: SignupFormValue): Promise<AuthSession> {
    const existing = await this.fetch(this.mockApi.findUserByEmail(value.email), NETWORK_ERROR);

    if (existing) {
      throw EMAIL_IN_USE_ERROR;
    }

    const user = await this.fetch(this.mockApi.createUser(value), SIGNUP_FAILED_ERROR);

    return this.persistSession(user);
  }

  getSession(): AuthSession | null {
    return this.session();
  }

  logout(): void {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    this.session.set(null);
  }

  async updateProfile(value: { fullName: string; email: string; department?: string }): Promise<AuthSession> {
    const session = this.getSession();

    if (!session) {
      throw NOT_SIGNED_IN_ERROR;
    }

    try {
      const user = await firstValueFrom(this.mockApi.updateUserProfile(session.user.id, value));
      return this.persistSession(user);
    } catch (error) {
      throw this.mapAccountError(error);
    }
  }

  async updateInterests(interests: string[]): Promise<AuthSession> {
    const session = this.getSession();

    if (!session) {
      throw NOT_SIGNED_IN_ERROR;
    }

    try {
      const user = await firstValueFrom(this.mockApi.updateUserInterests(session.user.id, { interests }));
      return this.persistSession(user);
    } catch {
      throw INTERESTS_ERROR;
    }
  }

  async updatePassword(value: { currentPassword: string; newPassword: string }): Promise<void> {
    const session = this.getSession();

    if (!session) {
      throw NOT_SIGNED_IN_ERROR;
    }

    try {
      await firstValueFrom(
        this.mockApi.updateUserPassword(session.user.id, value.currentPassword, value.newPassword),
      );
    } catch (error) {
      throw this.mapAccountError(error);
    }
  }

  private async fetch<T>(source: Observable<T>, onError: AuthError): Promise<T> {
    try {
      return await firstValueFrom(source);
    } catch {
      throw onError;
    }
  }

  private mapAccountError(error: unknown): AuthError {
    const message = error instanceof Error ? error.message : null;

    switch (message) {
      case 'EMAIL_IN_USE':
        return EMAIL_IN_USE_ERROR;
      case 'INVALID_CURRENT_PASSWORD':
        return CURRENT_PASSWORD_ERROR;
      case 'USER_NOT_FOUND':
        return NOT_SIGNED_IN_ERROR;
      default:
        return NETWORK_ERROR;
    }
  }

  private persistSession(user: MockUser): AuthSession {
    const session: AuthSession = {
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        memberType: user.memberType,
        department: user.department,
        interests: user.interests ?? [],
      },
      token: user.token,
    };
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    this.session.set(session);
    return session;
  }

  private loadSession(): AuthSession | null {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as AuthSession;
    } catch {
      return null;
    }
  }

   sendPasswordReset (_email: string): void {
    // MVP: no backend — caller shows success UI
   }

}
