import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { AppointmentComponent } from './feature/appointment/appointment.component';
import { NavbarComponent } from './component/navbar/navbar.component';

import {HttpClientModule} from "@angular/common/http"
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { LoginComponent } from './feature/auth/login/login.component';
import { StaffDashboardComponent } from './feature/dashboard/staff/staff-dashboard.component';
import { DoctorDashboardComponent } from './feature/dashboard/doctor/doctor-dashboard.component';
import { AdminDashboardComponent } from './feature/dashboard/admin/admin-dashboard.component';
import { LandingComponent } from './feature/landing/landing.component';

@NgModule({
  declarations: [
    AppComponent,
    AppointmentComponent,
    NavbarComponent,
    LoginComponent,
    StaffDashboardComponent,
    DoctorDashboardComponent,
    AdminDashboardComponent,
    LandingComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule, 
    HttpClientModule, 
    ReactiveFormsModule,
    FormsModule
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
