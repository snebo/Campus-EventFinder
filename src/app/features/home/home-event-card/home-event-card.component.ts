import { Component, computed, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

import { EventSummary } from '../../../shared/models/event.model';
import { formatEventDate } from '../../../shared/utils/event-display.util';
import { ButtonComponent } from '../../../shared/ui/button/button.component';
import { ImagePlaceholderComponent } from '../../../shared/ui/image-placeholder/image-placeholder.component';

@Component({
  selector: 'app-home-event-card',
  imports: [ButtonComponent, ImagePlaceholderComponent, LucideAngularModule],
  templateUrl: './home-event-card.component.html',
  styleUrl: './home-event-card.component.scss',
})
export class HomeEventCardComponent {
  event = input.required<EventSummary>();

  rsvpClick = output<string>();
  bookmarkToggle = output<string>();
  cardClick = output<string>();

  protected readonly displayDate = computed(() => formatEventDate(this.event()));

  onCardClick(): void {
    this.cardClick.emit(this.event().id);
  }
}
