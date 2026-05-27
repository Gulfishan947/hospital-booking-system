import { Component, Input } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Appointment } from 'src/app/model/Appointment.model';
import { AppointmentService } from 'src/app/service/appointment.service';
import { AuthService } from 'src/app/service/auth.service';

@Component({
  selector: 'app-appointment',
  templateUrl: './appointment.component.html',
  styleUrls: ['./appointment.component.css']
})
export class AppointmentComponent {

  @Input() readonly: boolean = false;
  availableDoctors: Array<{id:number,name:string,availability:string,isAvailableForSlot:boolean}> = [];
  previouslySelectedDoctor: string = '';
  doctorUnavailableWarning: string = '';

  appointmentForm = new FormGroup({
    id: new FormControl(0),
    patientName: new FormControl("", [Validators.required]),
    doctorName: new FormControl("", [Validators.required]),
    appointmentDate: new FormControl("", [Validators.required]),
    appointmentTime: new FormControl("", [Validators.required]),
    description: new FormControl("", [Validators.required]),
    status: new FormControl("", [Validators.required]),
    staffMember: new FormControl("", [Validators.required])
  })
  
  error = '';

  // Sorting state
  sortKey: 'id' | 'patientName' = 'id';
  sortDirection: 'asc' | 'desc' = 'asc';

  constructor(public appointmentService: AppointmentService,
    private router:Router,
    public authService: AuthService
  ) { }

  appointments: Appointment[] = [];
  displayedAppointments: Appointment[] = [];

  ngOnInit() {
    // Set the staff member based on logged-in user
    const currentUser = this.authService.getUser();
    if (currentUser && currentUser.role === 'STAFF') {
      this.appointmentForm.patchValue({
        staffMember: currentUser.username,
        status: 'SCHEDULED' // Staff can only create scheduled appointments
      });
    } else if (currentUser && currentUser.role === 'ADMIN') {
      this.appointmentForm.patchValue({
        staffMember: currentUser.username,
        status: 'SCHEDULED' // Default status for admin, but they can change it
      });
    }

    this.getAppointments();
    // On load, prefill dropdown with all AVAILABLE doctors
    this.appointmentService.getDoctors().subscribe({
      next: (docs) => {
        this.availableDoctors = (docs || []).filter((d: any) => {
          const isAvailable = (d.availability || '').toUpperCase() === 'AVAILABLE';
          return isAvailable;
        });
      },
      error: (err) => console.error('Error loading doctors:', err)
    });
    this.appointmentService.availabilityChanged$.subscribe(() => {
      // If date/time is selected, refresh available doctors for the selected slot
      const iso = this.combineDateTimeToIso();
      if (iso) {
        this.appointmentService.getAvailableDoctors(iso).subscribe(docs => this.availableDoctors = docs || []);
      } else {
        // refresh default AVAILABLE list
        this.appointmentService.getDoctors().subscribe(docs => {
          this.availableDoctors = (docs || []).filter((d: any) => (d.availability || '').toUpperCase() === 'AVAILABLE');
        });
      }
    })
  }

  isInserted: boolean = true;

  revert() {
    this.isInserted = !this.isInserted;
    const currentUser = this.authService.getUser();
    const defaultStatus = currentUser?.role === 'STAFF' ? 'SCHEDULED' : 'SCHEDULED';
    
    this.appointmentForm.patchValue({
      id: 0,
      patientName: "",
      doctorName: "",
      appointmentDate: "",
      appointmentTime: "",
      description: "",
      status: defaultStatus,
    });
  }

  update() {
    let sampleAppointment: any = this.appointmentForm.value;

    const iso = this.combineDateTimeToIso();
    const appointmentData = {
      ...sampleAppointment, appointmentDateTime: iso
    };

    // Show loading state
    const updateButton = document.querySelector('button[type="button"]') as HTMLButtonElement;
    if (updateButton) {
      updateButton.disabled = true;
      updateButton.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Updating...';
    }

    this.appointmentService.update(appointmentData.id, appointmentData).subscribe({
      next: (data) => {
        alert("Appointment Updated successfully");
        this.getAppointments();
      },
      error: (error) => {
        console.error("Error updating appointment:", error);
        let errorMessage = "Failed to update appointment";
        
        // Handle specific error cases
        if (error?.error?.message) {
          errorMessage = error.error.message;
        } else if (error?.message) {
          errorMessage = error.message;
        }
        
        // Handle duplicate appointment errors
        if (errorMessage.includes("already booked") || errorMessage.includes("Time slot")) {
          errorMessage = "⚠️ " + errorMessage + "\n\nThis slot may have been booked by another staff member. Please refresh and try a different time.";
        }
        
        // Handle patient conflict errors
        if (errorMessage.includes("already has an appointment")) {
          errorMessage = "⚠️ " + errorMessage + "\n\nPlease choose a different time for this patient.";
        }
        
        alert(errorMessage);
        
        // Refresh available doctors to get latest availability
        this.onDateOrTimeChange();
      },
      complete: () => { 
        console.log("data updates successfully"); 
        this.getAppointments();
        
        // Reset button state
        if (updateButton) {
          updateButton.disabled = false;
          updateButton.innerHTML = 'Update Appointment';
        }
      }
    })
  }

  updateToPatchInformation(user: any) {
    this.appointmentForm.patchValue({
      id: user.id,
      patientName: user.patientName,
      doctorName: user.doctorName,
      appointmentDate: (user.appointmentDateTime || '').toString().split('T')[0] || "",
      appointmentTime: ((user.appointmentDateTime || '').toString().split('T')[1] || '').slice(0,5) || "",
      description: user.description,
      status: user.status
    });
    this.isInserted = !this.isInserted;
  }

  private combineDateTimeToIso(): string | null {
    const date = (this.appointmentForm.value.appointmentDate || '').toString();
    const time = (this.appointmentForm.value.appointmentTime || '').toString();
    if (!date || !time) return null;
    return `${date}T${time}:00`;
  }

  onDateOrTimeChange() {
    // Clear any existing doctor unavailable warning when date/time changes
    this.doctorUnavailableWarning = '';
    
    const date = (this.appointmentForm.value.appointmentDate || '').toString();
    const time = (this.appointmentForm.value.appointmentTime || '').toString();

    if (date) {
      const selectedDate = new Date(date);
      const now = new Date();
      const selectedOnlyDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const nowOnlyDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      if (nowOnlyDate > selectedOnlyDate){
        alert("Appointments cannot be scheduled in the past");
        this.appointmentForm.patchValue({ appointmentDate: "" });
        return;
      }

      const day = selectedDate.getDay();
      if (day === 0 || day === 6) {
        alert("Appointments can only be scheduled on weekdays (Mon-Fri)");
        this.appointmentForm.patchValue({ appointmentDate: "" });
        return;
      }
    }

    if (time) {
      const [hourStr] = time.split(":");
      const hour = parseInt(hourStr, 10);
      if (Number.isFinite(hour) && (hour < 8 || hour >= 18)) {
        alert("Appointments can only be scheduled between 8 AM and 6 PM");
        this.appointmentForm.patchValue({ appointmentTime: "" });
        return;
      }
    }

    // Load available doctors only when both date and time are chosen; else show default AVAILABLE list
    const iso = this.combineDateTimeToIso();
    if (iso) {
      // Store the currently selected doctor before updating the list
      const currentSelectedDoctor = this.appointmentForm.get('doctorName')?.value;
      
      this.appointmentService.getAvailableDoctors(iso).subscribe(docs => {
        const newAvailableDoctors = docs || [];
        
        // Get all doctors to show in dropdown
        this.appointmentService.getDoctors().subscribe(allDocs => {
          const allDoctors = allDocs || [];
          
          // Mark doctors as available/unavailable based on the time slot
          this.availableDoctors = allDoctors.map((doctor: any) => {
            const isAvailable = newAvailableDoctors.some((availableDoc: any) => availableDoc.name === doctor.name);
            return {
              ...doctor,
              isAvailableForSlot: isAvailable
            };
          });
          
          // Check if previously selected doctor is no longer available but keep them in dropdown
          if (currentSelectedDoctor && !newAvailableDoctors.find((d: any) => d.name === currentSelectedDoctor)) {
            // Don't clear the doctor selection, just show warning
            this.showDoctorUnavailableWarning(currentSelectedDoctor);
          }
          
          // Check for conflicts after loading doctors
          this.checkForConflicts();
        });
      });
    } else {
      this.appointmentService.getDoctors().subscribe(docs => {
        this.availableDoctors = (docs || []).map((d: any) => ({
          ...d,
          isAvailableForSlot: (d.availability || '').toUpperCase() === 'AVAILABLE'
        }));
      });
    }
  }

  private checkForConflicts() {
    const warning = this.getConflictWarning();
    if (warning) {
      console.warn('Conflict detected:', warning);
    }
  }

  private showDoctorUnavailableWarning(doctorName: string) {
    this.doctorUnavailableWarning = `⚠️ Warning: Doctor ${doctorName} is not available for this time slot.`;
    
    // Clear the warning after 5 seconds
    setTimeout(() => {
      this.doctorUnavailableWarning = '';
    }, 5000);
  }

  onDoctorChange() {
    // Clear the doctor unavailable warning when a new doctor is selected
    this.doctorUnavailableWarning = '';
  }

  insert() {
    console.log(this.appointmentForm.value);
    const iso = this.combineDateTimeToIso();
    if (!iso) {
      alert("Please select both date and time for the appointment");
      return;
    }

    // Check for conflicts before submitting
    if (this.hasConflict()) {
      return;
    }

    let appointment: any = this.appointmentForm.value;

    const appointmentData = {
      ...appointment, 
      appointmentDateTime: iso,
      staffMember: this.authService.getUser()?.role === 'ADMIN' ? 
        (this.authService.getUser()?.username || 'Admin') : 
        (this.authService.getUser()?.username || 'Unknown')
    };
    delete appointmentData.id;
    
    // Show loading state
    const submitButton = document.querySelector('button[type="submit"]') as HTMLButtonElement;
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Creating...';
    }

    this.appointmentService.save(appointmentData).subscribe({
      next: () => {
        alert("Appointment created successfully");
        this.getAppointments(); // Refresh the table immediately
        // Reset the form
        this.appointmentForm.patchValue({
          id: 0,
          patientName: "",
          doctorName: "",
          appointmentDate: "",
          appointmentTime: "",
          description: "",
          status: this.authService.getUser()?.role === 'STAFF' ? 'SCHEDULED' : 'SCHEDULED',
          staffMember: this.authService.getUser()?.username || 'Unknown'
        });
      },
      error: (err) => {
        console.error("Error creating appointment:", err);
        let errorMessage = "Failed to create appointment";
        
        // Handle specific error cases
        if (err?.error?.message) {
          errorMessage = err.error.message;
        } else if (err?.message) {
          errorMessage = err.message;
        }
        
        // Handle duplicate appointment errors
        if (errorMessage.includes("already booked") || errorMessage.includes("Time slot")) {
          errorMessage = "⚠️ " + errorMessage + "\n\nThis slot may have been booked by another staff member. Please refresh and try a different time.";
        }
        
        // Handle patient conflict errors
        if (errorMessage.includes("already has an appointment")) {
          errorMessage = "⚠️ " + errorMessage + "\n\nPlease choose a different time for this patient.";
        }
        
        alert(errorMessage);
        
        // Refresh available doctors to get latest availability
        this.onDateOrTimeChange();
      },
      complete: () => { 
        console.log("data created successfully");
        // Reset button state
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.innerHTML = 'Create Appointment';
        }
      }
    })
  }

  private hasConflict(): boolean {
    // Only check for conflicts when creating new appointments, not when updating
    if (!this.isInserted) return false;
    
    const iso = this.combineDateTimeToIso();
    if (!iso) return false;

    const selectedDoctor = this.appointmentForm.get('doctorName')?.value;
    const selectedPatient = this.appointmentForm.get('patientName')?.value;
    
    if (!selectedDoctor || !selectedPatient) return false;

    // Check if selected doctor is available for this time slot
    const selectedDoctorData = this.availableDoctors.find(d => d.name === selectedDoctor);
    if (selectedDoctorData && !selectedDoctorData.isAvailableForSlot) {
      return true;
    }

    // Check for doctor time conflicts with 30-minute buffer
    const doctorConflict = this.appointments.find(app => 
      app.doctorName === selectedDoctor && 
      app.status !== 'CANCELLED' && 
      app.status !== 'COMPLETED' &&
      this.isWithinBufferTime(iso, app.appointmentDateTime)
    );

    if (doctorConflict) {
      return true;
    }

    // Check for patient time conflicts with 30-minute buffer
    const patientConflict = this.appointments.find(app => 
      app.patientName === selectedPatient && 
      app.status !== 'CANCELLED' && 
      app.status !== 'COMPLETED' &&
      this.isWithinBufferTime(iso, app.appointmentDateTime)
    );

    return !!patientConflict;
  }

  private isWithinBufferTime(newTime: string, existingTime: string): boolean {
    const newDateTime = new Date(newTime);
    const existingDateTime = new Date(existingTime);
    
    // Calculate difference in minutes
    const diffMinutes = Math.abs(newDateTime.getTime() - existingDateTime.getTime()) / (1000 * 60);
    
    // Return true if appointments are within 30 minutes of each other
    return diffMinutes < 30;
  }

  getConflictWarning(): string | null {
    // Only show conflict warnings when creating new appointments, not when updating
    if (!this.isInserted) return null;
    
    const iso = this.combineDateTimeToIso();
    if (!iso) return null;

    const selectedDoctor = this.appointmentForm.get('doctorName')?.value;
    const selectedPatient = this.appointmentForm.get('patientName')?.value;
    
    if (!selectedDoctor || !selectedPatient) return null;

    // Check if selected doctor is available for this time slot
    const selectedDoctorData = this.availableDoctors.find(d => d.name === selectedDoctor);
    if (selectedDoctorData && !selectedDoctorData.isAvailableForSlot) {
      return `Warning: Conflicting Appointment`;
    }

    // Check for doctor time conflicts with 30-minute buffer
    const doctorConflict = this.appointments.find(app => 
      app.doctorName === selectedDoctor && 
      app.status !== 'CANCELLED' && 
      app.status !== 'COMPLETED' &&
      this.isWithinBufferTime(iso, app.appointmentDateTime)
    );

    if (doctorConflict) {
      return `Warning: Conflicting Appointment`;
    }

    // Check for patient time conflicts with 30-minute buffer
    const patientConflict = this.appointments.find(app => 
      app.patientName === selectedPatient && 
      app.status !== 'CANCELLED' && 
      app.status !== 'COMPLETED' &&
      this.isWithinBufferTime(iso, app.appointmentDateTime)
    );

    if (patientConflict) {
      return `Warning: Conflicting Appointment`;
    }

    return null;
  }

  private getTimeDifference(newTime: string, existingTime: string): number {
    const newDateTime = new Date(newTime);
    const existingDateTime = new Date(existingTime);
    return Math.abs(newDateTime.getTime() - existingDateTime.getTime()) / (1000 * 60);
  }

  private formatDateTime(dateTimeString: string): string {
    const date = new Date(dateTimeString);
    return date.toLocaleString();
  }

  delete(id: number | undefined) {
    if (id == null) { return; }
    
    let temp = confirm("Are you sure you want to delete this appointment? It will be sent for admin approval.");
    if (!temp) {
      return;
    }
    
    this.appointmentService.delete(id).subscribe({
      next: (data: any) => {
        alert("Delete request sent for admin approval. The appointment will be removed once approved.");
        this.getAppointments(); // Refresh to show current state
      },
      error: (error: any) => {
        console.error("Error requesting deletion:", error);
        alert("Failed to send delete request. Please try again.");
      }
    })
  }

  applySort() {
    const key = this.sortKey;
    const dir = this.sortDirection === 'asc' ? 1 : -1;
    const sorted = [...this.appointments].sort((a: any, b: any) => {
      let av = a[key];
      let bv = b[key];
      if (key === 'patientName') {
        av = (av || '').toString().toLowerCase();
        bv = (bv || '').toString().toLowerCase();
        if (av < bv) return -1 * dir;
        if (av > bv) return 1 * dir;
        return (a.id - b.id) * dir;
      }
      // id numeric
      return ((a.id || 0) - (b.id || 0)) * dir;
    });
    this.displayedAppointments = sorted;
  }

  private getAppointments() {
    const currentUser = this.authService.getUser();
    
    if (currentUser?.role === 'STAFF') {
      // Staff members only see their own appointments
      this.appointmentService.getAppointmentsByStaffMember(currentUser.username).subscribe({
        next: (data: any) => { this.appointments = data; this.applySort(); },
        error: (error) => console.log(error),
        complete: () => console.log("Staff appointments retrieved successfully")
      });
    } else if (currentUser?.role === 'ADMIN') {
      // Admin sees all appointments from all staff
      this.appointmentService.getAllAppointmentsForAdmin().subscribe({
        next: (data: any) => { this.appointments = data; this.applySort(); },
        error: (error) => console.log(error),
        complete: () => console.log("All appointments retrieved successfully for admin")
      });
    } else if (currentUser?.role === 'DOCTOR') {
      // Doctors only see their own appointments
      this.appointmentService.getAppointmentsByDoctor(currentUser.username).subscribe({
        next: (data: any) => { this.appointments = data; this.applySort(); },
        error: (error) => console.log(error),
        complete: () => console.log("Doctor appointments retrieved successfully")
      });
    } else {
      // Default fallback
      this.appointmentService.get().subscribe({
        next: (data: any) => { this.appointments = data; this.applySort(); },
        error: (error) => console.log(error),
        complete: () => console.log("Data retrieved successfully")
      });
    }
  }

  refreshData() {
    console.log("Refreshing appointment data...");
    // Clear any existing warnings
    this.doctorUnavailableWarning = '';
    this.getAppointments();
    this.onDateOrTimeChange(); // This will also refresh doctor availability
  }

  complete(id: number | undefined) {
    if (id == null) { return; }
    this.appointmentService.updateStatus(id, 'COMPLETED').subscribe({
      next: () => this.getAppointments()
    });
  }

  cancel(id: number | undefined) {
    if (id == null) { return; }
    this.appointmentService.updateStatus(id, 'CANCELLED').subscribe({
      next: () => this.getAppointments()
    });
  }
}
