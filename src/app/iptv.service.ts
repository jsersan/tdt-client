import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, forkJoin, of } from 'rxjs';
import { environment } from '../environments/environment';

export interface Country { name: string; code: string; flag: string }
export interface Category { id: string; name: string }
export interface Channel { id: string; name: string; country: string; categories: string[]; is_nsfw?: boolean; closed?: string | null; logo?: string }
export interface Stream { channel: string | null; url: string; quality?: string | null; referrer?: string | null; user_agent?: string | null }
interface Logo { channel: string; url: string }

// Categorías de iptv-org en español; las que no estén aquí conservan el nombre original.
const CATEGORIES_ES: Record<string, string> = {
  animation: 'Animación', auto: 'Motor', business: 'Negocios', classic: 'Clásicos', comedy: 'Comedia',
  cooking: 'Cocina', culture: 'Cultura', documentary: 'Documentales', education: 'Educación',
  entertainment: 'Entretenimiento', family: 'Familia', general: 'Generalista', interactive: 'Interactivo',
  kids: 'Infantil', legislative: 'Parlamentos', lifestyle: 'Estilo de vida', movies: 'Cine', music: 'Música',
  news: 'Noticias', outdoor: 'Aire libre', public: 'Servicio público', relax: 'Relax', religious: 'Religión',
  science: 'Ciencia', series: 'Series', shop: 'Teletienda', sports: 'Deportes', travel: 'Viajes', weather: 'El tiempo',
};

// Países en español con la API estándar del navegador (iptv-org usa "UK" en lugar de "GB").
const regionNames = (() => { try { return new Intl.DisplayNames(['es'], { type: 'region', fallback: 'none' }); } catch { return null; } })();
const countryEs = (c: Country) => { try { return regionNames?.of(c.code === 'UK' ? 'GB' : c.code) ?? c.name; } catch { return c.name; } };

@Injectable({ providedIn: 'root' })
export class IptvService {
  private http = inject(HttpClient);
  readonly loading = signal(true);
  readonly error = signal('');
  private allCountries = signal<Country[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly channels = signal<Channel[]>([]);
  private streams = signal(new Map<string, Stream[]>());
  private logos = signal(new Map<string, string>());

  /** Canales jugables por país. */
  readonly counts = computed(() => {
    const m = new Map<string, number>();
    for (const c of this.channels()) m.set(c.country, (m.get(c.country) ?? 0) + 1);
    return m;
  });
  readonly countries = computed(() => this.allCountries().filter(c => this.counts().has(c.code)));

  constructor() { this.load(); }

  load() {
    this.loading.set(true);
    this.error.set('');
    const get = <T>(f: string) => this.http.get<T[]>(`${environment.apiUrl}/api/iptv/${f}`);
    forkJoin({
      countries: get<Country>('countries'),
      categories: get<Category>('categories'),
      channels: get<Channel>('channels'),
      streams: get<Stream>('streams'),
      logos: get<Logo>('logos').pipe(catchError(() => of([] as Logo[]))),
    }).subscribe({
      next: d => {
        const byChannel = new Map<string, Stream[]>();
        for (const s of d.streams) if (s.channel) (byChannel.get(s.channel) ?? byChannel.set(s.channel, []).get(s.channel)!).push(s);
        const logos = new Map<string, string>();
        for (const l of d.logos) if (!logos.has(l.channel)) logos.set(l.channel, l.url);
        this.streams.set(byChannel);
        this.logos.set(logos);
        this.allCountries.set(d.countries.map(c => ({ ...c, name: countryEs(c) })).sort((a, b) => a.name.localeCompare(b.name, 'es')));
        this.categories.set(d.categories.map(k => ({ ...k, name: CATEGORIES_ES[k.id] ?? k.name })).sort((a, b) => a.name.localeCompare(b.name, 'es')));
        this.channels.set(
          d.channels
            .filter(c => !c.is_nsfw && !c.closed && byChannel.has(c.id))
            .map(c => ({ ...c, categories: c.categories ?? [] }))
            .sort((a, b) => a.name.localeCompare(b.name, 'es')),
        );
        this.loading.set(false);
      },
      error: () => { this.error.set('No se pudieron cargar los canales. Comprueba que el backend está en marcha.'); this.loading.set(false); },
    });
  }

  streamsFor(id: string): Stream[] { return this.streams().get(id) ?? []; }
  logoFor(c: Channel): string | undefined { return this.logos().get(c.id) ?? c.logo; }
}
