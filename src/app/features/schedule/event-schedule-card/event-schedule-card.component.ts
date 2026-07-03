import { Component, computed, input, output } from '@angular/core';

import { EventSummary } from '../../../shared/models/event.model';
import {
  formatScheduleDetailLine,
  formatScheduleShortDate,
} from '../../../shared/utils/event-display.util';
import { ImagePlaceholderComponent } from '../../../shared/ui/image-placeholder/image-placeholder.component';

export type ScheduleCardTab = 'attended' | 'rsvpd' | 'saved' | 'history';

@Component({
  selector: 'app-event-schedule-card',
  imports: [ImagePlaceholderComponent],
  templateUrl: './event-schedule-card.component.html',
  styleUrl: './event-schedule-card.component.scss',
})
export class EventScheduleCardComponent {
  event = input.required<EventSummary>();
  scheduleTab = input<ScheduleCardTab>('rsvpd');

  cancelRsvp = output<string>();
  removeSaved = output<string>();

  protected readonly shortDateLabel = computed(() => formatScheduleShortDate(this.event()));
  protected readonly detailLine = computed(() => formatScheduleDetailLine(this.event()));
  protected readonly showAttended = computed(() => this.scheduleTab() === 'attended' || this.scheduleTab() === 'history');
  protected readonly showCancelRsvp = computed(() => this.scheduleTab() === 'rsvpd');
  protected readonly showRemoveSaved = computed(() => this.scheduleTab() === 'saved');

  onCancelRsvp(): void {
    this.cancelRsvp.emit(this.event().id);
  }

  onRemoveSaved(): void {
    this.removeSaved.emit(this.event().id);
  }
}
