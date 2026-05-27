package com.appointment.bookingsystem.repository;

import com.appointment.bookingsystem.entity.DeleteApproval;
import com.appointment.bookingsystem.entity.ApprovalStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DeleteApprovalRepository extends JpaRepository<DeleteApproval, Long> {
    List<DeleteApproval> findByStatus(ApprovalStatus status);
    Optional<DeleteApproval> findByAppointmentId(Long appointmentId);
}


