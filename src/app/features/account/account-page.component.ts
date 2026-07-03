import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { ButtonComponent } from '../../shared/ui/button/button.component';
import { AuthSession } from '../auth/data-access/auth.models';
import { EventsService } from '../events/data-access/events.service';
import { ProfileHeaderComponent } from '../../shared/ui/profile-header/profile-header.component';
import { EditTextInputComponent } from '../../shared/ui/edit-text-input/edit-text-input.component';
import { TooltipComponent } from '../../shared/ui/tooltip/tooltip.component';
import { TooltipVariant } from '../../shared/ui/tooltip/tooltip.component';
import { TextDataComponent } from '../../shared/ui/text-data/text-data.component';
import { LucideAngularModule, ChevronDown } from 'lucide-angular';
import { AuthService } from '../auth/data-access/auth.service';

@Component({
  selector: 'app-account-page',
  imports: [
    ButtonComponent,
    ProfileHeaderComponent,
    EditTextInputComponent,
    TooltipComponent,
    TextDataComponent,
    LucideAngularModule,
  ],
  templateUrl: './account-page.component.html',
  styleUrl: './account-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountPageComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly eventsService = inject(EventsService);
  private readonly router = inject(Router);
  protected ChevronDown = ChevronDown;

  protected readonly currentUser: AuthSession['user'] | null = this.authService.getSession()?.user ?? null;
  protected readonly fullName = signal(this.currentUser?.fullName ?? '');
  protected readonly email = signal(this.currentUser?.email ?? '');
  protected readonly department = signal(
    this.currentUser?.department ?? 'Computer Engineering • 200lv • Unilag',
  );
  protected readonly interests = signal<string[]>([...(this.currentUser?.interests ?? [])]);
  protected readonly interestDraft = signal('');
  protected readonly activityData = signal([
    { Topic: 'Attended', Value: 0 },
    { Topic: 'Saved', Value: 0 },
    { Topic: 'RSVP', Value: 0 },
  ]);

  private readonly feedbackMessage = signal<string | null>(null);
  protected readonly feedbackVariant = signal<TooltipVariant>('info');
  protected readonly feedbackVisible = computed(() => this.feedbackMessage() !== null);
  protected readonly feedbackText = computed(() => this.feedbackMessage() ?? '');

  avatar = signal('/assets/images/profile_image.png');
  protected readonly currentPassword = signal('');
  protected readonly newPassword = signal('');
  protected readonly confirmPassword = signal('');
  protected readonly isSavingProfile = signal(false);
  protected readonly isSavingInterests = signal(false);
  protected readonly isSavingPassword = signal(false);

  isPersonalInfoAccordionOpen = false;
  isSecurityInfoAccordionOpen = false;

  ngOnInit(): void {
    if (!this.currentUser) {
      return;
    }

    this.eventsService.getCurrentActivitySummary().subscribe((summary) => {
      this.activityData.set([
        { Topic: 'Attended', Value: summary.attended },
        { Topic: 'Saved', Value: summary.saved },
        { Topic: 'RSVP', Value: summary.rsvpd },
      ]);
    });
  }

  togglePersonalInfoAccordion() {
    this.isPersonalInfoAccordionOpen = !this.isPersonalInfoAccordionOpen;
  }
  toggleSecurityInfoAccordion() {
    this.isSecurityInfoAccordionOpen = !this.isSecurityInfoAccordionOpen;
  }

  signOut(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }

  async onSaveProfile(): Promise<void> {
    this.isSavingProfile.set(true);
    try {
      const session = await this.authService.updateProfile({
        fullName: this.fullName(),
        email: this.email(),
        department: this.department(),
      });
      this.fullName.set(session.user.fullName);
      this.email.set(session.user.email);
      this.department.set(session.user.department ?? this.department());
      this.setFeedback('Profile updated.');
    } catch (error) {
      this.setFeedback(this.readErrorMessage(error), 'error');
    } finally {
      this.isSavingProfile.set(false);
    }
  }

  onInterestDraftInput(event: Event): void {
    this.interestDraft.set((event.target as HTMLInputElement).value);
  }

  addInterest(): void {
    const next = this.interestDraft().trim();
    if (!next) {
      this.setFeedback('Enter an interest before adding it.', 'error');
      return;
    }

    const existing = this.interests().some((interest) => interest.toLowerCase() === next.toLowerCase());
    if (existing) {
      this.setFeedback('That interest is already added.', 'error');
      return;
    }

    this.interests.update((current) => [...current, next]);
    this.interestDraft.set('');
    this.clearFeedback();
  }

  removeInterest(interest: string): void {
    this.interests.update((current) => current.filter((entry) => entry !== interest));
  }

  async onSaveInterests(): Promise<void> {
    this.isSavingInterests.set(true);
    try {
      const session = await this.authService.updateInterests(this.interests());
      this.interests.set(session.user.interests ?? []);
      this.setFeedback('Interests updated.');
    } catch (error) {
      this.setFeedback(this.readErrorMessage(error), 'error');
    } finally {
      this.isSavingInterests.set(false);
    }
  }

  async onUpdatePassword(): Promise<void> {
    if (this.newPassword() !== this.confirmPassword()) {
      this.setFeedback('New passwords do not match.', 'error');
      return;
    }

    if (!this.currentPassword().trim() || !this.newPassword().trim()) {
      this.setFeedback('Enter your current password and a new password.', 'error');
      return;
    }

    this.isSavingPassword.set(true);
    try {
      await this.authService.updatePassword({
        currentPassword: this.currentPassword(),
        newPassword: this.newPassword(),
      });

      this.currentPassword.set('');
      this.newPassword.set('');
      this.confirmPassword.set('');
      this.setFeedback('Password updated.');
    } catch (error) {
      this.setFeedback(this.readErrorMessage(error), 'error');
    } finally {
      this.isSavingPassword.set(false);
    }
  }

  onEditAvatar() {
    this.setFeedback('Avatar editing is coming soon.');
  }

  onServerErrorDismiss(): void {
    this.clearFeedback();
  }

  private setFeedback(message: string, variant: TooltipVariant = 'info'): void {
    this.feedbackVariant.set(variant);
    this.feedbackMessage.set(message);
  }

  private clearFeedback(): void {
    this.feedbackMessage.set(null);
  }

  private readErrorMessage(error: unknown): string {
    if (typeof error === 'object' && error !== null && 'message' in error) {
      const message = (error as { message?: unknown }).message;
      if (typeof message === 'string') {
        return message;
      }
    }

    return 'Unable to update account right now.';
  }
}
