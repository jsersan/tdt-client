import { isDevMode } from '@angular/core';

// En desarrollo se usa la ruta relativa (el proxy de `ng serve` la envía al backend local).
// En producción: URL del backend desplegado, sin barra final. Usa '' si el propio backend sirve también el frontend.
export const API_BASE = isDevMode() ? '' : 'hhttps://tdt-server.vercel.app/';
