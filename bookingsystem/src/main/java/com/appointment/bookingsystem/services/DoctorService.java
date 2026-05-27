package com.appointment.bookingsystem.services;

import com.appointment.bookingsystem.entity.AvailabilityStatus;
import com.appointment.bookingsystem.entity.Doctor;
import com.appointment.bookingsystem.repository.DoctorRepository;
import com.appointment.bookingsystem.repository.AppointmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class DoctorService {

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private AppointmentRepository appointmentRepository;

    public Doctor createDoctor(String name) {
        Doctor doctor = new Doctor(name);
        return doctorRepository.save(doctor);
    }

    public List<Doctor> getAll() {
        return doctorRepository.findAll();
    }

    public Doctor updateAvailability(Long id, AvailabilityStatus status) {
        return doctorRepository.findById(id)
                .map(doc -> {
                    doc.setAvailability(status);
                    return doctorRepository.save(doc);
                }).orElseThrow(() -> new RuntimeException("Doctor not found with id: " + id));
    }

    public Doctor getByName(String name) {
        return doctorRepository.findByName(name).orElseThrow(() -> new RuntimeException("Doctor not found"));
    }

    public List<Doctor> getAvailableDoctorsForSlot(java.time.LocalDateTime slot) {
        // Available flag must be AVAILABLE and no appointment exists at that slot
        List<Doctor> available = doctorRepository.findByAvailability(AvailabilityStatus.AVAILABLE);
        return available.stream()
                .filter(doc -> !appointmentRepository.existsByDoctorNameAndAppointmentDateTime(doc.getName(), slot))
                .toList();
    }
}


