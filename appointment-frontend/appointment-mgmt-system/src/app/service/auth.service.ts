import { Injectable } from '@angular/core';
import { Router } from '@angular/router';

export type UserRole = 'STAFF' | 'DOCTOR' | 'ADMIN';

export interface UserSession {
  username: string;
  role: UserRole;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly storageKey = 'hbs.currentUser';
  constructor(private router: Router) {}

  setUser(username: string, role: UserRole): void {
    const user: UserSession = { username: username.trim(), role };
    localStorage.setItem(this.storageKey, JSON.stringify(user));
  }

  getUser(): UserSession | null {
    try {
      const raw = localStorage.getItem(this.storageKey);
      return raw ? (JSON.parse(raw) as UserSession) : null;
    } catch {
      return null;
    }
  }

  clear(): void {
    localStorage.removeItem(this.storageKey);
  }

  logout(): void {
    this.clear();
    // ensure any direct consumers that call logout without routing are redirected
    try { this.router.navigate(['/login']); } catch {}
  }

  isLoggedIn(): boolean {
    return !!this.getUser();
  }

  isStaff(): boolean {
    return this.getUser()?.role === 'STAFF';
  }

  isDoctor(): boolean {
    return this.getUser()?.role === 'DOCTOR';
  }

  isAdmin(): boolean {
    return this.getUser()?.role === 'ADMIN';
  }
}


