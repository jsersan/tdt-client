// Desarrollo (`ng serve`). Con apiUrl vacío las peticiones van a /api en el mismo origen
// y proxy.conf.json las reenvía a http://localhost:3000 (backend local: `npm start` en tdt-server).
// Para probar contra el backend de Vercel desde local, pon aquí 'https://tdt-server.vercel.app'
// (y añade http://localhost:4200 a ALLOWED_ORIGINS en el backend).
export const environment = {
  production: false,
  apiUrl: '',
};
