package com.appointment.bookingsystem.services;

import com.appointment.bookingsystem.entity.*;
import com.appointment.bookingsystem.repository.AppointmentRepository;
import com.appointment.bookingsystem.repository.DeleteApprovalRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ApprovalService {

    @Autowired
    private DeleteApprovalRepository deleteApprovalRepository;
    @Autowired
    private AppointmentRepository appointmentRepository;

    public DeleteApproval requestDeletion(Long appointmentId) {
        DeleteApproval approval = deleteApprovalRepository.findByAppointmentId(appointmentId)
                .orElse(new DeleteApproval(appointmentId));
        approval.setStatus(ApprovalStatus.PENDING);
        return deleteApprovalRepository.save(approval);
    }

    public List<DeleteApproval> listPending() {
        List<DeleteApproval> approvals = deleteApprovalRepository.findByStatus(ApprovalStatus.PENDING);
        // Load appointment details for each approval
        for (DeleteApproval approval : approvals) {
            appointmentRepository.findById(approval.getAppointmentId()).ifPresent(appointment -> {
                // Create a simple DTO with appointment details
                approval.setAppointmentDetails(appointment);
            });
        }
        return approvals;
    }

    @Transactional
    public void approve(Long approvalId) {
        DeleteApproval approval = deleteApprovalRepository.findById(approvalId)
                .orElseThrow(() -> new RuntimeException("Approval request not found"));
        approval.setStatus(ApprovalStatus.APPROVED);
        deleteApprovalRepository.save(approval);
        appointmentRepository.deleteById(approval.getAppointmentId());
    }

    public void deny(Long approvalId) {
        DeleteApproval approval = deleteApprovalRepository.findById(approvalId)
                .orElseThrow(() -> new RuntimeException("Approval request not found"));
        approval.setStatus(ApprovalStatus.DENIED);
        deleteApprovalRepository.save(approval);
    }
}


