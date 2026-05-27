package com.appointment.bookingsystem.controller;

import com.appointment.bookingsystem.entity.AvailabilityStatus;
import com.appointment.bookingsystem.entity.Doctor;
import com.appointment.bookingsystem.entity.Appointment;
import com.appointment.bookingsystem.services.AppointmentService;
import com.appointment.bookingsystem.services.DoctorService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.time.LocalDateTime;

@CrossOrigin(origins = "http://localhost:4200")
@RestController
@RequestMapping("/api/doctors")
public class DoctorController {

    @Autowired
    private DoctorService doctorService;

    @Autowired
    private AppointmentService appointmentService;

    @GetMapping
    public ResponseEntity<List<Doctor>> getAll() {
        return ResponseEntity.ok(doctorService.getAll());
    }

    @PostMapping
    public ResponseEntity<Doctor> create(@RequestBody Map<String, String> body) {
        String name = body.get("name");
        return ResponseEntity.status(201).body(doctorService.createDoctor(name));
    }

    @PutMapping("/{id}/availability")
    public ResponseEntity<Doctor> updateAvailability(@PathVariable("id") Long id, @RequestBody Map<String, String> body) {
        AvailabilityStatus status = AvailabilityStatus.valueOf(body.get("status"));
        return ResponseEntity.ok(doctorService.updateAvailability(id, status));
    }

    @GetMapping("/{id}/appointments")
    public ResponseEntity<List<Appointment>> getDoctorAppointments(@PathVariable("id") Long id) {
        Doctor doc = doctorService.getAll().stream().filter(d -> d.getId().equals(id)).findFirst()
                .orElseThrow(() -> new RuntimeException("Doctor not found"));
        return ResponseEntity.ok(appointmentService.getAppointmentsForDoctor(doc.getName()));
    }

    @GetMapping("/available")
    public ResponseEntity<List<Doctor>> getAvailableForSlot(@RequestParam("slot") String slot) {
        LocalDateTime dateTime = LocalDateTime.parse(slot);
        return ResponseEntity.ok(doctorService.getAvailableDoctorsForSlot(dateTime));
    }
}


