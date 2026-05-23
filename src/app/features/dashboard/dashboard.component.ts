import { Component, OnInit, computed, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, forkJoin, of } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { AccessRecord, User, UserPayload, UserRole } from '../../core/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent implements OnInit {
  readonly delayMs = signal(1200);
  readonly records = signal<AccessRecord[]>([]);
  readonly users = signal<User[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly user = computed(() => this.auth.currentUser());
  readonly isAdmin = computed(() => this.user()?.role === 'Admin');
  readonly visibleAccess = computed(() => this.isAdmin() ? 'Organization wide' : 'Assigned records');
  readonly roles: UserRole[] = ['General User', 'Admin'];

  readonly form = this.fb.nonNullable.group({
    userId: ['', Validators.required],
    password: ['', Validators.required],
    name: ['', Validators.required],
    department: ['', Validators.required],
    role: ['General User' as UserRole, Validators.required],
    status: ['Active' as const, Validators.required]
  });

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');

    const records$ = this.api.records(this.delayMs());
    const users$ = this.isAdmin() ? this.api.users(this.delayMs()) : of({ users: [] });

    forkJoin({
      records: records$,
      users: users$
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: ({ records, users }) => {
          this.records.set(records.records);
          this.users.set(users.users);
        },
        error: error => this.error.set(error?.error?.message ?? 'Unable to load dashboard data')
      });
  }

  createUser(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.api
      .createUser(this.form.getRawValue() as UserPayload, this.delayMs())
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: ({ user }) => {
          this.users.update(users => [user, ...users]);
          this.form.reset({
            userId: '',
            password: '',
            name: '',
            department: '',
            role: 'General User',
            status: 'Active'
          });
        },
        error: error => this.error.set(error?.error?.message ?? 'Unable to create user')
      });
  }

  toggleStatus(user: User): void {
    const status = user.status === 'Active' ? 'Suspended' : 'Active';
    this.api.updateUser(user.id, { status }, this.delayMs()).subscribe({
      next: ({ user: updated }) => this.users.update(users => users.map(item => item.id === updated.id ? updated : item)),
      error: error => this.error.set(error?.error?.message ?? 'Unable to update user')
    });
  }

  deleteUser(user: User): void {
    this.api.deleteUser(user.id, this.delayMs()).subscribe({
      next: () => this.users.update(users => users.filter(item => item.id !== user.id)),
      error: error => this.error.set(error?.error?.message ?? 'Unable to delete user')
    });
  }

  logout(): void {
    this.auth.logout();
  }

}
