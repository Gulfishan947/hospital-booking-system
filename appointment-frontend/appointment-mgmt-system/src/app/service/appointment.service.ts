import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { Appointment } from '../model/Appointment.model';

@Injectable({
  providedIn: 'root'
})
export class AppointmentService {

  APIURL = "http://localhost:8080/api/appointments";
  DOCTOR_API = "http://localhost:8080/api/doctors";
  APPROVAL_API = "http://localhost:8080/api/approvals";

  constructor(private http: HttpClient) { }

  private availabilityChangedSubject = new Subject<void>();
  availabilityChanged$ = this.availabilityChangedSubject.asObservable();
  notifyAvailabilityChanged(): void {
    this.availabilityChangedSubject.next();
  }

  get(): Observable<any>{
    return this.http.get(this.APIURL);
  }

  getAppointmentsByStaffMember(staffMember: string): Observable<any> {
    return this.http.get(`${this.APIURL}/staff/${staffMember}`);
  }

  getAllAppointmentsForAdmin(): Observable<any> {
    return this.http.get(`${this.APIURL}/admin/all`);
  }

  getAppointmentsByDoctor(doctorName: string): Observable<any> {
    return this.http.get(`${this.APIURL}/doctor/${doctorName}`);
  }

  save(appointment: Appointment) : Observable<any> {
    return this.http.post(this.APIURL, appointment);
  }

  update(id : any,appointment: any) : Observable<any> {
    return this.http.put(`${this.APIURL}/${id}`, appointment);
  }

  delete(id: any) : Observable<any> {
    return this.http.post(`${this.APPROVAL_API}/delete`, { appointmentId: id })
  }

  updateStatus(id: any, status: 'SCHEDULED'|'COMPLETED'|'CANCELLED') : Observable<any> {
    return this.http.put(`${this.APIURL}/${id}/status`, { status });
  }

  getForDoctor(doctorName: string): Observable<any> {
    // temporary filter on client until backend adds query param; currently using new doctor endpoints
    return this.http.get(`${this.APIURL}`).pipe();
  }

  getAvailableDoctors(slotIso: string): Observable<any> {
    return this.http.get(`${this.DOCTOR_API}/available`, { params: { slot: slotIso } });
  }

  getDoctors(): Observable<any> {
    return this.http.get(`${this.DOCTOR_API}`);
  }

  getPendingApprovals(): Observable<any> {
    return this.http.get(`${this.APPROVAL_API}/pending`);
  }

  approveDeletion(id: number): Observable<any> {
    return this.http.post(`${this.APPROVAL_API}/${id}/approve`, {});
  }

  denyDeletion(id: number): Observable<any> {
    return this.http.post(`${this.APPROVAL_API}/${id}/deny`, {});
  }
}
