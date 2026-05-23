import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AccessRecord, User, UserPayload } from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private readonly http: HttpClient) {}

  records(delayMs: number) {
    return this.http.get<{ records: AccessRecord[] }>(`/api/records?delayMs=${delayMs}`);
  }

  users(delayMs: number) {
    return this.http.get<{ users: User[] }>(`/api/users?delayMs=${delayMs}`);
  }

  createUser(payload: UserPayload, delayMs: number) {
    return this.http.post<{ user: User }>('/api/users', { ...payload, delayMs });
  }

  updateUser(id: string, payload: Partial<UserPayload>, delayMs: number) {
    return this.http.patch<{ user: User }>(`/api/users/${id}`, { ...payload, delayMs });
  }

  deleteUser(id: string, delayMs: number) {
    return this.http.delete<void>(`/api/users/${id}?delayMs=${delayMs}`);
  }
}
