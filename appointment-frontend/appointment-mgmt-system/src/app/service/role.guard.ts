import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService, UserRole } from './auth.service';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot, _state: RouterStateSnapshot): boolean | UrlTree {
    const expected: UserRole | undefined = route.data?.['role'] as UserRole | undefined;
    const user = this.auth.getUser();
    if (!user) return this.router.parseUrl('/login');
    if (expected && user.role !== expected) {
      // Allow ADMIN to access any protected route
      if (user.role === 'ADMIN') return true;
      // Redirect mismatched roles to their own dashboard
      if (user.role === 'DOCTOR') return this.router.parseUrl('/doctor');
      if (user.role === 'STAFF') return this.router.parseUrl('/staff');
      return this.router.parseUrl('/login');
    }
    return true;
  }
}


