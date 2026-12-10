import { Component, computed, inject, signal } from '@angular/core';
import { Channel, IptvService } from './iptv.service';
import { Player } from './player';

const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

@Component({ selector: 'app-root', imports: [Player], templateUrl: './app.html', styleUrl: './app.css' })
export class App {
  protected svc = inject(IptvService);
  protected year = new Date().getFullYear();
  protected bars = ['#c4c4c4', '#d8cf2c', '#2bb4c8', '#35b24a', '#b43ab0', '#d03a3a', '#2a3fd0'];
  protected country = signal('ES');
  protected countryQ = signal('');
  protected category = signal('');
  protected query = signal('');
  protected selected = signal<Channel | null>(null);

  protected shownCountries = computed(() => {
    const q = norm(this.countryQ());
    return this.svc.countries().filter(c => !q || norm(c.name).includes(q));
  });
  private inCountry = computed(() => this.svc.channels().filter(c => c.country === this.country()));
  protected categoriesHere = computed(() => {
    const ids = new Set(this.inCountry().flatMap(c => c.categories));
    return this.svc.categories().filter(k => ids.has(k.id));
  });
  protected shownChannels = computed(() => {
    const q = norm(this.query()), k = this.category();
    return this.inCountry().filter(c => (!k || c.categories.includes(k)) && (!q || norm(c.name).includes(q)));
  });

  protected pickCountry(code: string) {
    this.country.set(code);
    this.category.set('');
    this.query.set('');
    this.selected.set(null);
  }
  protected value(e: Event) { return (e.target as HTMLInputElement).value; }
  protected hide(e: Event) { (e.target as HTMLElement).style.visibility = 'hidden'; }
}
