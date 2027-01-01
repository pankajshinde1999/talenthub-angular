import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { shareReplay } from 'rxjs';

export interface City {
  name: string;
  state: string;
  lat: number;
  lng: number;
}

/** Static list of Indian cities with coordinates (no paid maps / geocoding API). */
@Injectable({ providedIn: 'root' })
export class CitiesService {
  private readonly http = inject(HttpClient);
  readonly all$ = this.http.get<City[]>('assets/data/cities.json').pipe(shareReplay(1));
}
