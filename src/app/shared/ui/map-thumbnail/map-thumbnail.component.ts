import { Component, computed, effect, input, signal } from '@angular/core';

import { MapsService } from '../../data-access/maps.service';

@Component({
  selector: 'app-map-thumbnail',
  standalone: true,
  imports: [],
  templateUrl: './map-thumbnail.component.html',
  styleUrl: './map-thumbnail.component.scss',
})
export class MapThumbnailComponent {
  // Example parent usage:
  // currentEvent = signal({ address: 'Jelili Omotola Hall, University of Lagos' });
  // <app-map-thumbnail [location]="currentEvent().address" />
  location = input.required<string>();

  protected readonly imageLoaded = signal(false);
  protected readonly imageFailed = signal(false);
  protected readonly hasLocation = computed(() => this.location().trim().length > 0);
  protected readonly staticMapUrl = computed(() =>
    this.hasLocation() ? this.mapsService.getStaticMapUrl(this.location()) : '',
  );
  protected readonly directionsUrl = computed(() =>
    this.hasLocation() ? this.mapsService.getGoogleDirectionsUrl(this.location()) : '',
  );
  protected readonly showImage = computed(() => this.hasLocation() && !this.imageFailed());

  constructor(private readonly mapsService: MapsService) {
    effect(() => {
      this.location();
      this.imageLoaded.set(false);
      this.imageFailed.set(false);
    });
  }

  onImageLoad(): void {
    this.imageLoaded.set(true);
  }

  onImageError(): void {
    this.imageFailed.set(true);
  }
}
