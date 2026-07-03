import { Component, computed, effect, input, output, signal } from '@angular/core';

import { ButtonComponent } from '../../../shared/ui/button/button.component';
import { IconButtonComponent } from '../../../shared/ui/icon-button/icon-button.component';

@Component({
  selector: 'app-account-interests-modal',
  standalone: true,
  imports: [ButtonComponent, IconButtonComponent],
  templateUrl: './account-interests-modal.component.html',
  styleUrl: './account-interests-modal.component.scss',
})
export class AccountInterestsModalComponent {
  private static readonly INACTIVE_BUTTON_CLASS = 'text-gray-400 border-gray-100 bg-[#cbd5e1] hover:bg-[#e2e8f0]';
  private static readonly ACTIVE_BUTTON_CLASS = 'text-white border-brand-dark bg-brand-dark hover:bg-brand-dark/90';

  interests = input.required<string[]>();
  saving = input<boolean>(false);

  closed = output<void>();
  saved = output<string[]>();

  protected readonly draftInterests = signal<string[]>([]);
  protected readonly interestDraft = signal('');
  protected readonly addButtonClass = computed(() =>
    this.canAddInterest() ? AccountInterestsModalComponent.ACTIVE_BUTTON_CLASS : AccountInterestsModalComponent.INACTIVE_BUTTON_CLASS,
  );
  protected readonly saveButtonClass = computed(() =>
    this.hasChanges() ? AccountInterestsModalComponent.ACTIVE_BUTTON_CLASS : AccountInterestsModalComponent.INACTIVE_BUTTON_CLASS,
  );
  protected readonly canAddInterest = computed(() => {
    const next = this.interestDraft().trim();
    if (!next || this.saving()) {
      return false;
    }

    return !this.draftInterests().some((interest) => interest.toLowerCase() === next.toLowerCase());
  });
  protected readonly hasChanges = computed(
    () => this.normalize(this.draftInterests()).join('|') !== this.normalize(this.interests()).join('|'),
  );

  constructor() {
    effect(() => {
      this.interests();
      this.draftInterests.set(this.normalize(this.interests()));
      this.interestDraft.set('');
    });
  }

  onClose(): void {
    if (this.saving()) {
      return;
    }

    this.closed.emit();
  }

  onInterestDraftInput(event: Event): void {
    this.interestDraft.set((event.target as HTMLInputElement).value);
  }

  addInterest(): void {
    if (!this.canAddInterest()) {
      return;
    }

    const next = this.interestDraft().trim();
    this.draftInterests.update((current) => [...current, next]);
    this.interestDraft.set('');
  }

  removeInterest(interest: string): void {
    if (this.saving()) {
      return;
    }

    this.draftInterests.update((current) => current.filter((entry) => entry !== interest));
  }

  onSave(): void {
    if (!this.hasChanges() || this.saving()) {
      return;
    }

    this.saved.emit(this.normalize(this.draftInterests()));
  }

  private normalize(values: string[]): string[] {
    return values.map((value) => value.trim()).filter(Boolean);
  }
}
