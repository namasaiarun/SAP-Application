import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const user = inject(AuthService).currentUser();

  if (!user) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: {
        'x-user-id': user.id,
        'x-role': user.role
      }
    })
  );
};
