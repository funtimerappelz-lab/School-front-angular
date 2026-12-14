import { Injectable } from '@angular/core';

export type UserRole = 'admin' | 'moderator' | 'student';

export interface DemoUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

interface DemoAccount extends DemoUser {
  password: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  { id: 1, name: 'School Admin', email: 'admin@school.demo', password: 'admin123', role: 'admin' },
  { id: 2, name: 'Campus Teacher', email: 'moderator@school.demo', password: 'mod123', role: 'moderator' },
  { id: 3, name: 'Student', email: 'student@school.demo', password: 'student123', role: 'student' },
];

const SESSION_KEY = 'student-portal-demo-user';

/** Client-side demo authentication. Replace with server-side auth before production use. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  signIn(email: string, password: string): DemoUser | null {
    const account = DEMO_ACCOUNTS.find((item) =>
      item.email.toLowerCase() === email.trim().toLowerCase() && item.password === password,
    );
    if (!account) return null;

    const { password: _password, ...user } = account;
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    return user;
  }

  currentUser(): DemoUser | null {
    try {
      const stored = localStorage.getItem(SESSION_KEY);
      if (!stored) return null;
      const user = JSON.parse(stored) as DemoUser;
      return DEMO_ACCOUNTS.some((account) => account.id === user.id && account.role === user.role) ? user : null;
    } catch {
      return null;
    }
  }

  updateProfile(profile: DemoUser): DemoUser | null {
    const current = this.currentUser();
    if (!current || current.id !== profile.id || current.role !== profile.role) return null;
    const updated = { ...current, name: profile.name.trim() || current.name };
    localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
    return updated;
  }

  signOut(): void {
    localStorage.removeItem(SESSION_KEY);
  }
}
