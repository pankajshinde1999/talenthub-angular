import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface LatLng {
  lat: number;
  lng: number;
}

/** Browser Geolocation API wrapped in a cold Observable (one reading, then completes). */
@Injectable({ providedIn: 'root' })
export class GeolocationService {
  current(): Observable<LatLng> {
    return new Observable<LatLng>((sub) => {
      if (!('geolocation' in navigator)) {
        sub.error(new Error('Geolocation not supported'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (p) => {
          sub.next({ lat: +p.coords.latitude.toFixed(4), lng: +p.coords.longitude.toFixed(4) });
          sub.complete();
        },
        (err) => sub.error(err),
        { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
      );
    });
  }
}

/** Great-circle distance in km (used to pick the nearest known city). */
export function haversineKm(a: LatLng, b: LatLng): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}
