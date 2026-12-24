import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { LoaderCircle, LogOut, LucideAngularModule, Pencil, X } from 'lucide-angular';

import { AuthService } from '../auth/data-access/auth.service';
import { EventsService } from '../events/data-access/events.service';
import { AccountPageComponent } from './account-page.component';

const SESSION = {
  user: { id: 'user-1', fullName: 'Ada Eze', email: 'ada.eze@unilag.edu.ng' },
  token: 'mock-token-user-1',
};

describe('AccountPageComponent', () => {
  let fixture: ComponentFixture<AccountPageComponent>;
  let router: { navigate: ReturnType<typeof vi.fn> };
  let authService: {
    session: ReturnType<typeof signal<typeof SESSION | null>>;
    logout: ReturnType<typeof vi.fn>;
    updateProfile: ReturnType<typeof vi.fn>;
    updatePassword: ReturnType<typeof vi.fn>;
  };

  async function setup(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [AccountPageComponent, LucideAngularModule.pick({ LoaderCircle, LogOut, Pencil, X })],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
        {
          provide: EventsService,
          useValue: { getCurrentActivitySummary: () => of({ attended: 0, saved: 0, rsvpd: 0 }) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();
  }

  beforeEach(() => {
    router = { navigate: vi.fn().mockResolvedValue(true) };
    authService = {
      session: signal<typeof SESSION | null>(SESSION),
      logout: vi.fn(),
      updateProfile: vi.fn().mockResolvedValue(SESSION),
      updatePassword: vi.fn().mockResolvedValue(undefined),
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('renders the current session values', async () => {
    await setup();

    expect(fixture.debugElement.query(By.css('app-profile-header'))).toBeTruthy();
    expect(
      (fixture.debugElement.query(By.css('[data-testid="account-full-name"]')).nativeElement as HTMLElement).textContent?.trim(),
    ).toBe('Ada Eze');
    expect(
      (fixture.debugElement.query(By.css('[data-testid="account-email"]')).nativeElement as HTMLElement).textContent?.trim(),
    ).toBe('ada.eze@unilag.edu.ng');
  });

  it('saves the edited personal information through AuthService', async () => {
    await setup();

    authService.updateProfile.mockResolvedValue({
      ...SESSION,
      user: { ...SESSION.user, fullName: 'Ada Eze-Okafor', email: 'ada.okafor@unilag.edu.ng' },
    });
    fixture.componentInstance['fullName'].set('Ada Eze-Okafor');
    fixture.componentInstance['email'].set('ada.okafor@unilag.edu.ng');

    await fixture.componentInstance['onSaveProfile']();
    fixture.detectChanges();

    expect(authService.updateProfile).toHaveBeenCalledWith({
      fullName: 'Ada Eze-Okafor',
      email: 'ada.okafor@unilag.edu.ng',
      department: 'Computer Engineering • 200lv • Unilag',
    });
    expect(
      (fixture.debugElement.query(By.css('[data-testid="account-full-name"]')).nativeElement as HTMLElement).textContent?.trim(),
    ).toBe('Ada Eze-Okafor');
    expect(
      (fixture.debugElement.query(By.css('[data-testid="account-email"]')).nativeElement as HTMLElement).textContent?.trim(),
    ).toBe('ada.okafor@unilag.edu.ng');
  });

  it('sends the password change to AuthService when the passwords match', async () => {
    await setup();

    fixture.componentInstance['currentPassword'].set('old-password');
    fixture.componentInstance['newPassword'].set('new-password');
    fixture.componentInstance['confirmPassword'].set('new-password');

    await fixture.componentInstance['onUpdatePassword']();

    expect(authService.updatePassword).toHaveBeenCalledWith({
      currentPassword: 'old-password',
      newPassword: 'new-password',
    });
  });

  it('does not call AuthService when the password confirmation does not match', async () => {
    await setup();

    fixture.componentInstance['currentPassword'].set('old-password');
    fixture.componentInstance['newPassword'].set('new-password');
    fixture.componentInstance['confirmPassword'].set('different-password');

    await fixture.componentInstance['onUpdatePassword']();

    expect(authService.updatePassword).not.toHaveBeenCalled();
  });

  it('logs out and navigates to /login when Sign Out is clicked', async () => {
    await setup();

    const signOutButton = fixture.debugElement
      .queryAll(By.css('app-button button'))
      .find((button) => (button.nativeElement as HTMLElement).textContent?.includes('Log Out'));

    expect(signOutButton).toBeTruthy();
    signOutButton!.nativeElement.click();

    expect(authService.logout).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('renders a graceful fallback without throwing when there is no session', async () => {
    authService.session.set(null);
    await setup();

    expect(fixture.debugElement.query(By.css('[data-testid="account-full-name"]'))).toBeNull();
    expect(fixture.debugElement.query(By.css('[data-testid="account-no-session"]'))).toBeTruthy();
  });
});
