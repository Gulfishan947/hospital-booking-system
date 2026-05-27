package com.appointment.bookingsystem.repository;

import com.appointment.bookingsystem.entity.Doctor;
import com.appointment.bookingsystem.entity.AvailabilityStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.List;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {
    Optional<Doctor> findByName(String name);
    List<Doctor> findByAvailability(AvailabilityStatus status);
}


