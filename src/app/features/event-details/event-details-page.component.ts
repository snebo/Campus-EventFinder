import { Location } from '@angular/common';
import { Component, ChangeDetectionStrategy, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';

import { EventDetails, EventSummary } from '../../shared/models/event.model';
import { formatEventDateTime, getCategoryLabel } from '../../shared/utils/event-display.util';
import { ButtonComponent } from '../../shared/ui/button/button.component';
import { EventBadgeComponent } from '../../shared/ui/event-badge/event-badge.component';
import { EventMetaRowComponent } from '../../shared/ui/event-meta-row/event-meta-row.component';
import { IconButtonComponent } from '../../shared/ui/icon-button/icon-button.component';
import { ImagePlaceholderComponent } from '../../shared/ui/image-placeholder/image-placeholder.component';
import { MapThumbnailComponent } from '../../shared/ui/map-thumbnail/map-thumbnail.component';
import { RsvpSuccessModalComponent } from '../../shared/ui/rsvp-success-modal/rsvp-success-modal.component';
import { EventsService } from '../events/data-access/events.service';
import { RelatedEventCardComponent } from './related-event-card/related-event-card.component';

@Component({
  selector: 'app-event-details-page',
  imports: [
    ImagePlaceholderComponent,
    EventBadgeComponent,
    EventMetaRowComponent,
    ButtonComponent,
    IconButtonComponent,
    MapThumbnailComponent,
    RelatedEventCardComponent,
    RsvpSuccessModalComponent,
    LucideAngularModule,
  ],
  templateUrl: './event-details-page.component.html',
  styleUrl: './event-details-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventDetailsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly eventsService = inject(EventsService);
  private readonly location = inject(Location);

  private readonly id = this.route.snapshot.params['id'] as string;

  protected readonly event = signal<EventDetails | undefined>(undefined);
  protected readonly relatedEvents = signal<EventSummary[]>([]);
  protected readonly loaded = signal(false);
  protected readonly showRsvpSuccessModal = signal(false);

  protected readonly categoryLabel = computed(() => getCategoryLabel(this.event()?.category));
  protected readonly dateTimeLabel = computed(() => {
    const ev = this.event();
    return ev ? formatEventDateTime(ev) : '';
  });
  protected readonly registrationStatus = computed(() =>
    this.event()?.registrationOpen === false ? 'Closed' : 'Open',
  );
  protected readonly rsvpLabel = computed(() =>
    this.event()?.rsvpStatus === 'rsvpd' ? 'Cancel Registration' : 'RSVP',
  );

  ngOnInit(): void {
    this.reload();
  }

  onBack(): void {
    this.location.back();
  }

  onToggleRsvp(): void {
    const wasRsvpd = this.event()?.rsvpStatus === 'rsvpd';
    this.eventsService.toggleRsvp(this.id);
    this.reload();

    if (!wasRsvpd) {
      this.showRsvpSuccessModal.set(true);
    }
  }

  onToggleBookmark(): void {
    this.eventsService.toggleBookmark(this.id);
    this.reload();
  }

  onOpenRelated(id: string): void {
    void this.router.navigate(['/events', id]);
  }

  onCloseRsvpSuccessModal(): void {
    this.showRsvpSuccessModal.set(false);
  }

  private reload(): void {
    this.eventsService.getEventById(this.id).subscribe((event) => {
      this.event.set(event);
      this.loaded.set(true);

      if (event) {
        this.eventsService.getRelatedEvents(event.id, event.category).subscribe((related) => {
          this.relatedEvents.set(related);
        });
      } else {
        this.relatedEvents.set([]);
      }
    });
  }
}
