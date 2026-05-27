package com.appointment.bookingsystem.controller;


import com.appointment.bookingsystem.entity.Appointment;
import com.appointment.bookingsystem.services.AppointmentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "http://localhost:4200")
@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    @Autowired
    private AppointmentService appointmentService;

    @GetMapping
    public ResponseEntity<List<Appointment>> getAllAppointments() {
        List<Appointment> appointments = appointmentService.getAllAppointments();
        return ResponseEntity.ok(appointments);
    }

    @GetMapping("/staff/{staffMember}")
    public ResponseEntity<List<Appointment>> getAppointmentsByStaffMember(@PathVariable("staffMember") String staffMember) {
        try {
            List<Appointment> appointments = appointmentService.getAppointmentsByStaffMember(staffMember);
            return ResponseEntity.ok(appointments);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(null);
        }
    }

    @GetMapping("/admin/all")
    public ResponseEntity<List<Appointment>> getAllAppointmentsForAdmin() {
        List<Appointment> appointments = appointmentService.getAllAppointmentsForAdmin();
        return ResponseEntity.ok(appointments);
    }

    @GetMapping("/doctor/{doctorName}")
    public ResponseEntity<List<Appointment>> getAppointmentsByDoctor(@PathVariable("doctorName") String doctorName) {
        try {
            List<Appointment> appointments = appointmentService.getAppointmentsByDoctor(doctorName);
            return ResponseEntity.ok(appointments);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(null);
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<Appointment> getAppointmentById(@PathVariable("id") Long id) {
        return appointmentService.getAppointmentById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Object> createAppointment( @RequestBody Appointment appointment) {
        try {
            Appointment created = appointmentService.createAppointment(appointment);
            return ResponseEntity.status(201).body(created);
        } catch (IllegalArgumentException e) {
        	System.out.println("Appointment Creation Failed! "+ e.getMessage());
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<Object> updateAppointment(@PathVariable("id") Long id,
                                                          @RequestBody Appointment appointmentDetails) {
        try {
            Appointment updated = appointmentService.updateAppointment(id, appointmentDetails);
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
        catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } 
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Object> deleteAppointment(@PathVariable("id") Long id,
                                                    @RequestParam(name = "approved", required = false, defaultValue = "false") boolean approved) {
        try {
            if (!approved) {
                return ResponseEntity.status(403).body("Admin approval required to delete appointment");
            }
            appointmentService.deleteAppointment(id);
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<Object> updateStatus(@PathVariable("id") Long id, @RequestBody Map<String, String> body) {
        try {
            String statusStr = body.get("status");
            var status = com.appointment.bookingsystem.entity.AppointmentStatus.valueOf(statusStr);
            return ResponseEntity.ok(appointmentService.updateAppointmentStatus(id, status));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    
}
