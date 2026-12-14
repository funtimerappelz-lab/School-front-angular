import { Component, input, output, signal } from '@angular/core';
import { DemoUser } from '../../services/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class ProfileComponent {
  readonly user = input.required<DemoUser>();
  readonly saved = output<DemoUser>();
  readonly back = output<void>();
  readonly signOut = output<void>();
  readonly editing = signal(false);
  readonly draftName = signal('');

  initials(): string {
    return this.user().name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
  }

  roleLabel(): string {
    return this.user().role.charAt(0).toUpperCase() + this.user().role.slice(1);
  }

  startEditing(): void {
    this.draftName.set(this.user().name);
    this.editing.set(true);
  }

  save(): void {
    const name = this.draftName().trim();
    if (!name) return;
    this.saved.emit({ ...this.user(), name });
    this.editing.set(false);
  }
}

