import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { ButtonComponent } from '../../shared/ui/button/button.component';
import { AuthSession } from '../auth/data-access/auth.models';
import { EventsService } from '../events/data-access/events.service';
import { AccountInterestsModalComponent } from './interests-modal/account-interests-modal.component';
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
    AccountInterestsModalComponent,
    TextDataComponent,
    LucideAngularModule,
  ],
  templateUrl: './account-page.component.html',
  styleUrl: './account-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountPageComponent implements OnInit {
  private static readonly DEFAULT_DEPARTMENT = 'Computer Engineering • 200lv • Unilag';
  private static readonly INACTIVE_BUTTON_CLASS = 'text-gray-400 border-gray-100 bg-[#cbd5e1] hover:bg-[#e2e8f0]';
  private static readonly ACTIVE_BUTTON_CLASS = 'text-white border-brand-dark bg-brand-dark hover:bg-brand-dark/90';

  private readonly authService = inject(AuthService);
  private readonly eventsService = inject(EventsService);
  private readonly router = inject(Router);
  protected ChevronDown = ChevronDown;

  protected readonly currentUser = computed<AuthSession['user'] | null>(() => this.authService.session()?.user ?? null);
  protected readonly savedFullName = signal(this.currentUser()?.fullName ?? '');
  protected readonly savedEmail = signal(this.currentUser()?.email ?? '');
  protected readonly savedDepartment = signal(this.currentUser()?.department ?? AccountPageComponent.DEFAULT_DEPARTMENT);
  protected readonly fullName = signal(this.savedFullName());
  protected readonly email = signal(this.savedEmail());
  protected readonly department = signal(this.savedDepartment());
  protected readonly savedInterests = signal<string[]>([...(this.currentUser()?.interests ?? [])]);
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
  protected readonly showInterestsModal = signal(false);

  protected readonly profileDirty = computed(
    () =>
      this.fullName().trim() !== this.savedFullName().trim() ||
      this.email().trim().toLowerCase() !== this.savedEmail().trim().toLowerCase() ||
      this.department().trim() !== this.savedDepartment().trim(),
  );
  protected readonly profileReady = computed(() => this.profileDirty() && this.isEmailValid(this.email()));
  protected readonly profileButtonClass = computed(() =>
    this.profileReady() ? AccountPageComponent.ACTIVE_BUTTON_CLASS : AccountPageComponent.INACTIVE_BUTTON_CLASS,
  );

  protected readonly passwordReady = computed(() => {
    const currentPassword = this.currentPassword().trim();
    const nextPassword = this.newPassword().trim();
    return currentPassword.length > 0 && nextPassword.length >= 8 && nextPassword === this.confirmPassword().trim();
  });
  protected readonly passwordButtonClass = computed(() =>
    this.passwordReady() ? AccountPageComponent.ACTIVE_BUTTON_CLASS : AccountPageComponent.INACTIVE_BUTTON_CLASS,
  );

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
    if (!this.profileReady()) {
      return;
    }

    this.isSavingProfile.set(true);
    try {
      const session = await this.authService.updateProfile({
        fullName: this.fullName(),
        email: this.email(),
        department: this.department(),
      });
      this.syncProfileFromSession(session.user);
      this.setFeedback('Profile updated.');
    } catch (error) {
      this.setFeedback(this.readErrorMessage(error), 'error');
    } finally {
      this.isSavingProfile.set(false);
    }
  }

  openInterestsModal(): void {
    this.showInterestsModal.set(true);
  }

  closeInterestsModal(): void {
    this.showInterestsModal.set(false);
  }

  async onSaveInterests(interests: string[]): Promise<void> {
    this.isSavingInterests.set(true);
    try {
      const session = await this.authService.updateInterests(interests);
      this.savedInterests.set(session.user.interests ?? []);
      this.showInterestsModal.set(false);
      this.setFeedback('Interests updated.');
    } catch (error) {
      this.setFeedback(this.readErrorMessage(error), 'error');
    } finally {
      this.isSavingInterests.set(false);
    }
  }

  async onUpdatePassword(): Promise<void> {
    if (!this.passwordReady()) {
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

  private syncProfileFromSession(user: AuthSession['user']): void {
    this.savedFullName.set(user.fullName);
    this.savedEmail.set(user.email);
    this.savedDepartment.set(user.department ?? AccountPageComponent.DEFAULT_DEPARTMENT);
    this.fullName.set(user.fullName);
    this.email.set(user.email);
    this.department.set(user.department ?? AccountPageComponent.DEFAULT_DEPARTMENT);
  }

  private isEmailValid(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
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
