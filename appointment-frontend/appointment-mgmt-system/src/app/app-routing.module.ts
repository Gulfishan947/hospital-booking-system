import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './feature/auth/login/login.component';
import { StaffDashboardComponent } from './feature/dashboard/staff/staff-dashboard.component';
import { DoctorDashboardComponent } from './feature/dashboard/doctor/doctor-dashboard.component';
import { AdminDashboardComponent } from './feature/dashboard/admin/admin-dashboard.component';
import { LandingComponent } from './feature/landing/landing.component';
import { RoleGuard } from './service/role.guard';

const routes: Routes = [
  { path: '', pathMatch: 'full', component: LandingComponent },
  { path: 'landing', component: LandingComponent },
  { path: 'login', component: LoginComponent },
  { path: 'staff', component: StaffDashboardComponent, canActivate: [RoleGuard], data: { role: 'STAFF' } },
  { path: 'doctor', component: DoctorDashboardComponent, canActivate: [RoleGuard], data: { role: 'DOCTOR' } },
  { path: 'admin', component: AdminDashboardComponent, canActivate: [RoleGuard], data: { role: 'ADMIN' } },
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
