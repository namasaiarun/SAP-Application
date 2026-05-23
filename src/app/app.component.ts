import { Component, computed } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    @if (ready()) {
      <router-outlet />
    } @else {
      <main class="splash">
        <div class="pulse"></div>
      </main>
    }
  `
})
export class AppComponent {
  readonly ready = computed(() => this.auth.initialized());

  constructor(private readonly auth: AuthService) {}
}
