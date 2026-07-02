import { Component, input, output } from '@angular/core';

import { EventSummary } from '../../../shared/models/event.model';
import { formatEventDateTime } from '../../../shared/utils/event-display.util';
import { ImagePlaceholderComponent } from '../../../shared/ui/image-placeholder/image-placeholder.component';

@Component({
  selector: 'app-related-event-card',
  imports: [ImagePlaceholderComponent],
  templateUrl: './related-event-card.component.html',
  styleUrl: './related-event-card.component.scss',
})
export class RelatedEventCardComponent {
  event = input.required<EventSummary>();

  clicked = output<string>();

  protected formatWhen(event: EventSummary): string {
    return formatEventDateTime(event);
  }

  onClick(): void {
    this.clicked.emit(this.event().id);
  }
}
