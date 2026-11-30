// This file can be replaced during build by using the `fileReplacements` array.
// `ng build` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

export const environment = {
  production: false,
  // Mesma origem também em desenvolvimento: o ng serve repassa /api via proxy.conf.json,
  // o que permite cookie de sessão SameSite=Strict sem CORS.
  apiUrl: '/api'
};
