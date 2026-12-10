import { Component, ElementRef, OnDestroy, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import Hls from 'hls.js';
import { Stream } from './iptv.service';
import { environment } from '../environments/environment';

type Status = 'checking' | 'playing' | 'error';

@Component({
  selector: 'app-player',
  template: `
    <div class="frame">
      <video #v controls autoplay playsinline></video>
      @if (status() === 'checking') { <div class="cover">Comprobando el stream…</div> }
      @if (status() === 'error') {
        <div class="cover bad" role="alert">
          <strong>Stream no disponible</strong>
          <span>{{ reason() }}</span>
          @if (streams().length > 1) { <button (click)="play((idx() + 1) % streams().length)">Probar otro stream</button> }
        </div>
      }
    </div>
    @if (streams().length > 1) {
      <div class="tabs">
        @for (s of streams(); track $index) {
          <button [class.on]="$index === idx()" (click)="play($index)">Stream {{ $index + 1 }}{{ s.quality ? ' (' + s.quality + ')' : '' }}</button>
        }
      </div>
    }
  `,
  styles: `
    .frame { position: relative; aspect-ratio: 16/9; background: #000; border-radius: 6px; overflow: hidden; }
    video { width: 100%; height: 100%; display: block; }
    .cover { position: absolute; inset: 0; display: flex; flex-direction: column; gap: 10px; align-items: center; justify-content: center; text-align: center; padding: 16px; color: #fff; background: rgba(10, 16, 30, .82); }
    .bad strong { font-size: 1.15rem; }
    button { padding: 7px 12px; border: 1px solid var(--line); border-radius: 6px; background: #fff; cursor: pointer; }
    .tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .tabs .on { background: var(--ink); color: #fff; border-color: var(--ink); }
  `,
})
export class Player implements OnDestroy {
  readonly streams = input.required<Stream[]>();
  protected idx = signal(0);
  protected status = signal<Status>('checking');
  protected reason = signal('');
  private video = viewChild<ElementRef<HTMLVideoElement>>('v');
  private http = inject(HttpClient);
  private hls?: Hls;
  private run = 0;

  constructor() {
    effect(() => { this.streams(); untracked(() => this.play(0)); });
  }

  async play(i: number, viaProxy = false) {
    const token = ++this.run;
    const s = this.streams()[i];
    this.stop();
    this.idx.set(i);
    this.status.set('checking');
    if (!s) return this.fail('Este canal no tiene streams.', token);

    const qs = new URLSearchParams({ url: s.url });
    if (s.referrer) qs.set('referrer', s.referrer);
    if (s.user_agent) qs.set('ua', s.user_agent);
    try {
      const r = await firstValueFrom(this.http.get<{ ok: boolean; reason?: string }>(`${environment.apiUrl}/api/validate?${qs}`));
      if (token !== this.run) return;
      if (!r.ok) return this.fail(r.reason ?? 'El servidor del stream no responde.', token);
    } catch {
      return this.fail('No se pudo comprobar el stream. ¿Está el backend en marcha?', token);
    }
    // Proxy si exige cabeceras o es http (contenido mixto); si falla en directo (p. ej. CORS), se reintenta con proxy.
    const proxied = viaProxy || !!s.referrer || !!s.user_agent || s.url.startsWith('http:');
    this.attach(proxied ? `${environment.apiUrl}/api/proxy?${qs}` : s.url, i, proxied, token);
  }

  private attach(src: string, i: number, proxied: boolean, token: number) {
    const el = this.video()?.nativeElement;
    if (!el || token !== this.run) return;
    const onFail = (msg: string) => { if (token === this.run) proxied ? this.fail(msg, token) : this.play(i, true); };
    if (Hls.isSupported()) {
      const hls = (this.hls = new Hls());
      hls.on(Hls.Events.MANIFEST_PARSED, () => { this.status.set('playing'); el.play().catch(() => {}); });
      hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) onFail('El stream no responde o su formato no es compatible.'); });
      hls.loadSource(src);
      hls.attachMedia(el);
    } else if (el.canPlayType('application/vnd.apple.mpegurl')) {
      el.onloadedmetadata = () => this.status.set('playing');
      el.onerror = () => onFail('No se pudo reproducir el stream.');
      el.src = src;
    } else {
      this.fail('Tu navegador no soporta HLS.', token);
    }
  }

  private fail(msg: string, token: number) {
    if (token !== this.run) return;
    this.stop();
    this.reason.set(msg);
    this.status.set('error');
  }

  private stop() {
    this.hls?.destroy();
    this.hls = undefined;
    const el = this.video()?.nativeElement;
    if (el) { el.onerror = null; el.onloadedmetadata = null; el.removeAttribute('src'); el.load(); }
  }

  ngOnDestroy() { this.run++; this.stop(); }
}
