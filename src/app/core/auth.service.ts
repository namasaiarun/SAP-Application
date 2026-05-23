import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, map, Observable, of, tap } from 'rxjs';
import { LoginPayload, User } from './models';

const sessionKey = 'access-portal-user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly currentUser = signal<User | null>(null);
  readonly initialized = signal(false);

  constructor(private readonly http: HttpClient, private readonly router: Router) {}

  restoreSession(): Promise<void> {
    const raw = localStorage.getItem(sessionKey);
    if (!raw) {
      this.initialized.set(true);
      return Promise.resolve();
    }

    try {
      this.currentUser.set(JSON.parse(raw) as User);
    } catch {
      localStorage.removeItem(sessionKey);
    }

    this.initialized.set(true);
    return Promise.resolve();
  }

  login(payload: LoginPayload): Observable<User> {
    return this.http.post<{ user: User }>('/api/auth/login', payload).pipe(
      map(response => response.user),
      tap(user => this.setSession(user))
    );
  }

  refreshUser(delayMs = 0): Observable<User | null> {
    return this.http.get<{ user: User }>(`/api/me?delayMs=${delayMs}`).pipe(
      map(response => response.user),
      tap(user => this.setSession(user)),
      catchError(() => of(null))
    );
  }

  logout(): void {
    localStorage.removeItem(sessionKey);
    this.currentUser.set(null);
    void this.router.navigateByUrl('/login');
  }

  private setSession(user: User): void {
    localStorage.setItem(sessionKey, JSON.stringify(user));
    this.currentUser.set(user);
  }
}
