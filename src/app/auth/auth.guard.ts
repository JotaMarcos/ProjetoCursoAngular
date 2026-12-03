import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from './auth.service';
import { User } from './user';

/** Sem login: vai para /login e volta depois. Logado sem permissão: volta para a lista. */
export function requireUser(check: (user: User) => boolean = () => true): CanActivateFn {
  return async (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    await auth.ensureLoaded();

    const user = auth.user();
    if (!user) {
      return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    }
    return check(user) ? true : router.createUrlTree(['/courses']);
  };
}

export const canEditCourses = requireUser(user => user.role === 'admin' || user.role === 'editor');
/** Telas de entrada e cadastro: quem já entrou volta para a lista. */
export const isGuest: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.ensureLoaded();
  return auth.user() ? router.createUrlTree(['/courses']) : true;
};
export const isAdmin = requireUser(user => user.role === 'admin');

/** Aceita só caminhos internos: evita redirecionar para outro site após o login (CWE-601). */
export function safeReturnUrl(value: string | null): string {
  return value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') ? value : '/courses';
}
