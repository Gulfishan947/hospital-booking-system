package com.appointment.bookingsystem.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "delete_approvals")
public class DeleteApproval {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long appointmentId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ApprovalStatus status = ApprovalStatus.PENDING;

    @Transient
    private Appointment appointment;

    public DeleteApproval() {}
    public DeleteApproval(Long appointmentId) { this.appointmentId = appointmentId; }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getAppointmentId() { return appointmentId; }
    public void setAppointmentId(Long appointmentId) { this.appointmentId = appointmentId; }
    public ApprovalStatus getStatus() { return status; }
    public void setStatus(ApprovalStatus status) { this.status = status; }
    public Appointment getAppointment() { return appointment; }
    public void setAppointmentDetails(Appointment appointment) { this.appointment = appointment; }
}


