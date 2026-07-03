import { AuthService } from '../auth/data-access/auth.service';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { ButtonComponent } from '../../shared/ui/button/button.component';
import { AuthSession } from '../auth/data-access/auth.models';
import { ProfileHeaderComponent } from '../../shared/ui/profile-header/profile-header.component';
import { EditTextInputComponent } from '../../shared/ui/edit-text-input/edit-text-input.component';
import { TooltipComponent } from '../../shared/ui/tooltip/tooltip.component';
import { TooltipVariant } from '../../shared/ui/tooltip/tooltip.component';
import { TextDataComponent } from '../../shared/ui/text-data/text-data.component';
import { LucideAngularModule, ChevronDown } from 'lucide-angular';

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
export class AccountPageComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  protected ChevronDown = ChevronDown;

  private readonly feedbackMessage = signal<string | null>(null);
  protected readonly feedbackVariant = signal<TooltipVariant>('info');
  protected readonly feedbackVisible = computed(() => this.feedbackMessage() !== null);
  protected readonly feedbackText = computed(() => this.feedbackMessage() ?? '');

  department = signal('Computer Engineering • 200lv • Unilag');
  avatar = signal('/assets/images/profile_image.png');

  protected readonly currentUser: AuthSession['user'] | null =
    this.authService.getSession()?.user ?? null;

  fullName = signal(this.currentUser?.fullName ?? '');
  email = signal(this.currentUser?.email ?? '');

  currentPassword = signal('');
  newPassword = signal('');
  confirmPassword = signal('');


  protected eventData = signal([
    { Topic: 'Attended', Value: 13 },
    { Topic: 'Saved', Value: 3 },
    { Topic: 'RSVP', Value: 5 },
  ]);
  protected interests    = signal(['Tech', 'Music', 'Sports']);

  isPersonalInfoAccordionOpen = false;
  isSecurityInfoAccordionOpen = false;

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
    try {
      await this.authService.updateProfile({
        fullName: this.fullName(),
        email: this.email(),
      });
      this.setFeedback('Profile updated.');
    } catch (error) {
      this.setFeedback(this.readErrorMessage(error), 'error');
    }
  }

  async onUpdatePassword(): Promise<void> {
    if (this.newPassword() !== this.confirmPassword()) {
      this.setFeedback('New passwords do not match.', 'error');
      return;
    }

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
