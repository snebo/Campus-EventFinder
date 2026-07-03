import { Injectable } from '@angular/core';

import { environment } from '../../../environments/environment';

const GOOGLE_MAPS_DIRECTIONS_BASE_URL = 'https://www.google.com/maps/dir/';

@Injectable({ providedIn: 'root' })
export class MapsService {
  getStaticMapUrl(address: string): string {
    const location = address.trim();
    if (!location) {
      return '';
    }

    const params = new URLSearchParams({
      center: location,
      zoom: '14',
      size: '400x250',
      maptype: 'roadmap',
      markers: `color:red|${location}`,
      key: environment.maps.staticMapsApiKey,
    });

    return `${environment.maps.staticMapsBaseUrl}?${params.toString()}`;
  }

  getGoogleDirectionsUrl(address: string): string {
    const destination = address.trim();
    if (!destination) {
      return '';
    }

    const params = new URLSearchParams({
      api: '1',
      destination,
    });

    return `${GOOGLE_MAPS_DIRECTIONS_BASE_URL}?${params.toString()}`;
  }
}
