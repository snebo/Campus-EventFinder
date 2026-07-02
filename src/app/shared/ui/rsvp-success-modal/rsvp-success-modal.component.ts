import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Check, LucideAngularModule, X } from 'lucide-angular';

import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'app-rsvp-success-modal',
  imports: [ButtonComponent, LucideAngularModule, RouterLink],
  templateUrl: './rsvp-success-modal.component.html',
  styleUrl: './rsvp-success-modal.component.scss',
})
export class RsvpSuccessModalComponent {
  open = input<boolean>(false);

  closed = output<void>();
  addToCalendar = output<void>();

  protected readonly CheckIcon = Check;

  onClose(): void {
    this.closed.emit();
  }

  onAddToCalendar(): void {
    this.addToCalendar.emit();
  }
}
