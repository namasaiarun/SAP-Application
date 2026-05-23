import { Component, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { UserRole } from '../../core/models';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html'
})
export class LoginComponent {
  readonly roles: UserRole[] = ['General User', 'Admin'];
  readonly loading = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    userId: ['user', Validators.required],
    password: ['user123', Validators.required],
    role: ['General User' as UserRole, Validators.required],
    delayMs: [700, [Validators.required, Validators.min(0), Validators.max(5000)]]
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly auth: AuthService,
    private readonly router: Router
  ) {}

  useDemo(role: UserRole): void {
    this.form.patchValue(
      role === 'Admin'
        ? { userId: 'admin', password: 'admin123', role }
        : { userId: 'user', password: 'user123', role }
    );
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.auth
      .login(this.form.getRawValue())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl('/dashboard'),
        error: error => this.error.set(error?.error?.message ?? 'Login failed')
      });
  }
}
