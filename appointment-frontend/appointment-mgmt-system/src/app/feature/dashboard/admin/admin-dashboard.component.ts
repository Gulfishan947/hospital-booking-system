import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AuthService } from 'src/app/service/auth.service';
import { AppointmentService } from 'src/app/service/appointment.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  registrationType: 'STAFF' | 'DOCTOR' = 'STAFF';
  approvals: any[] = [];
  successMessage = '';
  errorMessage = '';
  staffCount = 0;
  doctorCount = 0;
  registrationForm!: FormGroup;
  
  // Password visibility toggles
  showPassword = false;
  showConfirmPassword = false;
  showSecretAnswer = false;
  
  // Appointment display properties
  allAppointments: any[] = [];
  displayedAppointments: any[] = [];
  sortKey: string = 'id';
  sortDirection: string = 'asc';
  selectedStaffFilter: string = 'all';
  availableStaffMembers: string[] = [];
  
  // Doctor dashboard properties
  doctors: any[] = [];

  // Subscription for availability changes
  private availabilitySubscription: Subscription;

  constructor(
    private http: HttpClient, 
    public auth: AuthService, 
    private fb: FormBuilder,
    private appointmentService: AppointmentService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    // Subscribe to availability changes
    this.availabilitySubscription = this.appointmentService.availabilityChanged$.subscribe(() => {
      this.loadDoctors(); // Refresh doctors when availability changes
    });
  }

  ngOnInit(): void {
    // Ensure admin is set so they can access any dashboard
    const user = this.auth.getUser();
    if (!user || user.role !== 'ADMIN') {
      this.auth.setUser('Admin', 'ADMIN');
    }
    // Initialize registration form
    this.initRegistrationForm();
    // Load pending approvals on init
    this.loadApprovals();
    // Load user counts
    this.loadUserCounts();
    // Load appointments
    this.loadAppointments();
    // Load doctors
    this.loadDoctors();
    // React to section query param
    this.route.queryParamMap.subscribe(params => {
      const section = params.get('section');
      this.showRegistration = section === 'registration';
      this.showStaffSections = section === 'staff';
      this.showDoctorSections = section === 'doctor';
      this.showApprovals = section === 'approvals';
    });
  }

  // UI state for conditional sections
  showRegistration: boolean = false;
  showStaffSections: boolean = false;
  showDoctorSections: boolean = false;
  showApprovals: boolean = false;

  private initRegistrationForm() {
    this.registrationForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern('^[6-9]\\d{9}$')]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$')]],
      confirmPassword: ['', [Validators.required]],
      secretQuestion: ['CITY', [Validators.required]],
      secretQuestionAnswer: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  private passwordMatchValidator(form: FormGroup) {
    const password = form.get('password');
    const confirmPassword = form.get('confirmPassword');
    
    if (password && confirmPassword && password.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }
    
    if (confirmPassword && confirmPassword.errors?.['passwordMismatch']) {
      confirmPassword.setErrors(null);
    }
    
    return null;
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPasswordVisibility() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  toggleSecretAnswerVisibility() {
    this.showSecretAnswer = !this.showSecretAnswer;
  }

  loadUserCounts() {
    // Load staff count
    this.http.get<any[]>(`http://localhost:8080/api/admin/users/staff`).subscribe({
      next: (staff) => {
        this.staffCount = staff?.length || 0;
      },
      error: (err) => {
        console.error('Error loading staff count:', err);
        this.staffCount = 0;
      }
    });

    // Load doctor count
    this.http.get<any[]>(`http://localhost:8080/api/admin/users/doctors`).subscribe({
      next: (doctors) => {
        this.doctorCount = doctors?.length || 0;
      },
      error: (err) => {
        console.error('Error loading doctor count:', err);
        this.doctorCount = 0;
      }
    });
  }

  loadAppointments() {
    this.http.get<any[]>(`http://localhost:8080/api/appointments/admin/all`).subscribe({
      next: (appointments) => {
        this.allAppointments = appointments || [];
        this.displayedAppointments = appointments || [];
        // Extract unique staff members for filtering
        this.availableStaffMembers = [...new Set(appointments.map(app => app.staffMember))].sort();
        this.applySort();
      },
      error: (err) => {
        console.error('Error loading appointments:', err);
        this.allAppointments = [];
        this.displayedAppointments = [];
        this.availableStaffMembers = [];
      }
    });
  }

  filterByStaffMember() {
    if (this.selectedStaffFilter === 'all') {
      this.displayedAppointments = this.allAppointments || [];
    } else {
      this.displayedAppointments = (this.allAppointments || []).filter((app: any) => 
        app.staffMember === this.selectedStaffFilter
      );
    }
    this.applySort();
  }

  loadDoctors() {
    this.http.get<any[]>(`http://localhost:8080/api/doctors`).subscribe({
      next: (doctors) => {
        this.doctors = doctors || [];
        console.log('Doctors loaded in admin dashboard:', this.doctors);
        
        // Debug each doctor object
        this.doctors.forEach((doctor, index) => {
          console.log(`Doctor ${index + 1}:`, {
            id: doctor.id,
            name: doctor.name,
            availability: doctor.availability,
            availabilityStatus: doctor.availabilityStatus,
            allProperties: Object.keys(doctor),
            fullObject: doctor
          });
        });
        
        console.log('Available doctors count:', this.getAvailableDoctorsCount());
        console.log('Unavailable doctors count:', this.getUnavailableDoctorsCount());
      },
      error: (err) => {
        console.error('Error loading doctors:', err);
        this.doctors = [];
      }
    });
  }

  getAvailableDoctorsCount(): number {
    const availableCount = this.doctors.filter(doctor => this.getDoctorAvailabilityStatus(doctor) === 'AVAILABLE').length;
    console.log('Calculating available doctors count:', {
      totalDoctors: this.doctors.length,
      doctors: this.doctors,
      availableCount: availableCount
    });
    return availableCount;
  }

  getUnavailableDoctorsCount(): number {
    return this.doctors.filter(doctor => this.getDoctorAvailabilityStatus(doctor) === 'NOT_AVAILABLE').length;
  }

  getDoctorPatientCount(doctorName: string): number {
    return this.displayedAppointments.filter(appointment => appointment.doctorName === doctorName).length;
  }

  applySort() {
    if (this.sortKey && this.sortDirection) {
      this.displayedAppointments.sort((a, b) => {
        let aValue = a[this.sortKey];
        let bValue = b[this.sortKey];
        
        if (typeof aValue === 'string') {
          aValue = aValue.toLowerCase();
          bValue = bValue.toLowerCase();
        }
        
        if (this.sortDirection === 'asc') {
          return aValue > bValue ? 1 : -1;
        } else {
          return aValue < bValue ? 1 : -1;
        }
      });
    }
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'SCHEDULED':
        return 'bg-primary';
      case 'COMPLETED':
        return 'bg-success';
      case 'CANCELLED':
        return 'bg-danger';
      default:
        return 'bg-secondary';
    }
  }

  registerStaff(username: string, email: string, password: string, phone: string, secretQuestion: string, secretQuestionAnswer: string) {
    this.successMessage = '';
    this.errorMessage = '';
    this.http.post(`http://localhost:8080/api/admin/register/staff`, { username, email, password, phone, secretQuestion, secretQuestionAnswer }).subscribe({
      next: () => {
        this.successMessage = 'Registration successful';
        this.loadUserCounts(); // Refresh counts after successful registration
        this.resetForm(); // Reset form after successful registration
      },
      error: (err) => {
        this.errorMessage = (err?.error?.message) || 'Registration failed';
      }
    });
  }

  registerDoctor(username: string, email: string, password: string, phone: string, secretQuestion: string, secretQuestionAnswer: string) {
    this.successMessage = '';
    this.errorMessage = '';
    this.http.post(`http://localhost:8080/api/admin/register/doctor`, { username, email, password, phone, secretQuestion, secretQuestionAnswer }).subscribe({
      next: () => {
        // Ensure a Doctor entity exists with the same display name so staff can see it in dropdowns
        this.ensureDoctorExists(username);
        this.successMessage = 'Registration successful';
        this.loadUserCounts(); // Refresh counts after successful registration
        this.resetForm(); // Reset form after successful registration
      },
      error: (err) => {
        this.errorMessage = (err?.error?.message) || 'Registration failed';
      }
    });
  }

  private ensureDoctorExists(name: string) {
    const trimmed = (name || '').toString().trim();
    if (!trimmed) return;
    this.http.get<any[]>(`http://localhost:8080/api/doctors`).subscribe({
      next: (docs) => {
        const exists = (docs || []).some(d => (d.name || '').toLowerCase() === trimmed.toLowerCase());
        if (!exists) {
          this.http.post(`http://localhost:8080/api/doctors`, { name: trimmed }).subscribe({ 
            next: () => {},
            error: (err) => console.error('Error creating doctor entity:', err)
          });
        }
      },
      error: (err) => console.error('Error checking doctors:', err)
    });
  }

  registerSelected() {
    if (this.registrationForm.invalid) return;
    
    const formValue = this.registrationForm.value;
    const username = formValue.username;
    const email = formValue.email;
    const password = formValue.password;
    const phone = formValue.phone;
    const secretQuestion = formValue.secretQuestion;
    const secretQuestionAnswer = formValue.secretQuestionAnswer;
    
    if (this.registrationType === 'STAFF') {
      this.registerStaff(username, email, password, phone, secretQuestion, secretQuestionAnswer);
    } else {
      this.registerDoctor(username, email, password, phone, secretQuestion, secretQuestionAnswer);
    }
  }

  private resetForm() {
    this.registrationForm.reset();
    this.registrationType = 'STAFF'; // Reset to default selection
    this.showPassword = false;
    this.showConfirmPassword = false;
  }

  loadApprovals() {
    this.http.get<any[]>(`http://localhost:8080/api/approvals/pending`).subscribe(d => this.approvals = d || []);
  }

  approve(id: number) {
    this.http.post(`http://localhost:8080/api/approvals/${id}/approve`, {}).subscribe({
      next: () => {
        this.loadApprovals();
        this.refreshAllData(); // Refresh all data after approval
        this.successMessage = 'Appointment deletion approved successfully';
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (err) => {
        this.errorMessage = 'Failed to approve deletion';
        setTimeout(() => this.errorMessage = '', 3000);
      }
    });
  }

  deny(id: number) {
    this.http.post(`http://localhost:8080/api/approvals/${id}/deny`, {}).subscribe({
      next: () => {
        this.loadApprovals();
        this.successMessage = 'Appointment deletion denied successfully';
        setTimeout(() => this.errorMessage = '', 3000);
      },
      error: (err) => {
        this.errorMessage = 'Failed to deny deletion';
        setTimeout(() => this.errorMessage = '', 3000);
      }
    });
  }

  refreshAllData() {
    this.loadAppointments();
    this.loadDoctors();
    this.loadUserCounts();
  }

  getDoctorAvailabilityStatus(doctor: any): string {
    // Check multiple possible property names
    const availability = doctor.availability || doctor.availabilityStatus || doctor.status;
    console.log('Getting availability for doctor:', doctor.name, 'Value:', availability);
    
    if (availability === 'AVAILABLE') {
      return 'AVAILABLE';
    } else if (availability === 'NOT_AVAILABLE') {
      return 'NOT_AVAILABLE';
    } else {
      console.warn('Unknown availability status for doctor:', doctor.name, 'Value:', availability);
      return 'UNKNOWN';
    }
  }

  getDoctorAvailabilityBadgeClass(doctor: any): string {
    const status = this.getDoctorAvailabilityStatus(doctor);
    return status === 'AVAILABLE' ? 'bg-success' : 'bg-secondary';
  }

  complete(id: number | undefined) {
    if (id == null) { return; }
    this.appointmentService.updateStatus(id, 'COMPLETED').subscribe({
      next: () => {
        this.loadAppointments(); // Refresh appointments after status update
        this.successMessage = 'Appointment marked as completed successfully';
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (err) => {
        console.error('Error updating appointment status:', err);
        this.errorMessage = 'Failed to update appointment status';
        setTimeout(() => this.errorMessage = '', 3000);
      }
    });
  }

  cancel(id: number | undefined) {
    if (id == null) { return; }
    this.appointmentService.updateStatus(id, 'CANCELLED').subscribe({
      next: () => {
        this.loadAppointments(); // Refresh appointments after status update
        this.successMessage = 'Appointment marked as cancelled successfully';
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (err) => {
        console.error('Error updating appointment status:', err);
        this.errorMessage = 'Failed to update appointment status';
        setTimeout(() => this.errorMessage = '', 3000);
      }
    });
  }

  ngOnDestroy(): void {
    // Unsubscribe from the availability changes subscription
    if (this.availabilitySubscription) {
      this.availabilitySubscription.unsubscribe();
    }
  }
}


