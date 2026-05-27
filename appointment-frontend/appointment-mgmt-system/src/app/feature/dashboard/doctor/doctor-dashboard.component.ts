import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AppointmentService } from 'src/app/service/appointment.service';
import { AuthService } from 'src/app/service/auth.service';

type Availability = 'AVAILABLE' | 'NOT_AVAILABLE';

@Component({
  selector: 'app-doctor-dashboard',
  templateUrl: './doctor-dashboard.component.html',
  styleUrls: ['./doctor-dashboard.component.css']
})
export class DoctorDashboardComponent implements OnInit {
  doctorId: number | null = null;
  doctorName = 'Doctor 1';
  availability: Availability = 'AVAILABLE';

  constructor(private http: HttpClient, private appointmentService: AppointmentService, public auth: AuthService) {}

  ngOnInit(): void {
    // Load doctors and pick one that matches logged-in username; fallback to first
    const loggedIn = this.auth.getUser()?.username || '';
    console.log('Logged in user:', loggedIn);
    
    this.http.get<any[]>(`http://localhost:8080/api/doctors`).subscribe({
      next: (docs) => {
        console.log('Doctors loaded:', docs);
        const doc = docs.find(d => (d.name || '').toLowerCase() === loggedIn.toLowerCase())
          || docs.find(d => (d.name || '').toLowerCase() === this.doctorName.toLowerCase())
          || docs[0];
        if (doc) {
          this.doctorId = doc.id;
          this.availability = doc.availability;
          this.doctorName = doc.name;
          console.log('Selected doctor:', doc);
        } else {
          console.error('No doctor found');
        }
      },
      error: (error) => {
        console.error('Error loading doctors:', error);
      }
    });
  }

  setAvailability(status: Availability) {
    if (this.doctorId == null) {
      console.error('Doctor ID is null, cannot update availability');
      return;
    }
    
    console.log(`Setting availability to: ${status} for doctor ID: ${this.doctorId}`);
    
    this.http.put(`http://localhost:8080/api/doctors/${this.doctorId}/availability`, { status })
      .subscribe({
        next: (doc: any) => {
          console.log('Availability updated successfully:', doc);
          this.availability = doc.availability;
          this.appointmentService.notifyAvailabilityChanged();
        },
        error: (error) => {
          console.error('Error updating availability:', error);
          // You could add a user-facing error message here
        }
      });
  }

  complete(appointmentId: number) {
    this.appointmentService.updateStatus(appointmentId, 'COMPLETED').subscribe();
  }

  cancel(appointmentId: number) {
    this.appointmentService.updateStatus(appointmentId, 'CANCELLED').subscribe();
  }
}


