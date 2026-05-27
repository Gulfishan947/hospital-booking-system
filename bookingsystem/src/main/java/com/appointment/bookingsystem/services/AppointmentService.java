package com.appointment.bookingsystem.services;

import com.appointment.bookingsystem.entity.Appointment;
import com.appointment.bookingsystem.entity.AppointmentStatus;
import com.appointment.bookingsystem.entity.AvailabilityStatus;
import com.appointment.bookingsystem.repository.AppointmentRepository;
import com.appointment.bookingsystem.repository.DoctorRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class AppointmentService {

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    public List<Appointment> getAllAppointments() {
        return appointmentRepository.findAllByOrderByAppointmentDateTimeAsc();
    }

    public List<Appointment> getAppointmentsByStaffMember(String staffMember) {
        if (staffMember == null || staffMember.trim().isEmpty()) {
            throw new IllegalArgumentException("Staff member name cannot be empty");
        }
        return appointmentRepository.findByStaffMemberOrderByAppointmentDateTimeAsc(staffMember);
    }

    public List<Appointment> getAllAppointmentsForAdmin() {
        return appointmentRepository.findAllByOrderByStaffMemberAscAppointmentDateTimeAsc();
    }

    public List<Appointment> getAppointmentsByDoctor1(String doctorName) {
        if (doctorName == null || doctorName.trim().isEmpty()) {
            throw new IllegalArgumentException("Doctor name cannot be empty");
        }
        return appointmentRepository.findByDoctorNameOrderByAppointmentDateTimeAsc(doctorName);
    }

    public Optional<Appointment> getAppointmentById(Long id) {
        return appointmentRepository.findById(id);
    }

    @Transactional
    public Appointment createAppointment(Appointment appointment) {
        validateAppointment(appointment);

        // Check doctor availability if doctor entity exists
        doctorRepository.findByName(appointment.getDoctorName())
                .ifPresent(doc -> {
                    if (doc.getAvailability() == AvailabilityStatus.NOT_AVAILABLE) {
                        throw new IllegalArgumentException("Doctor is not available at the moment");
                    }
                });

        // Enhanced duplicate checking with better error messages
        if (!isTimeSlotAvailable(appointment.getDoctorName(), appointment.getAppointmentDateTime())) {
            // Get existing appointment details for better error message
            List<Appointment> existingAppointments = appointmentRepository.findByDoctorNameOrderByAppointmentDateTimeAsc(
                appointment.getDoctorName()
            );
            
            // Find the closest conflicting appointment
            Appointment closestConflict = existingAppointments.stream()
                .filter(app -> app.getStatus() != AppointmentStatus.CANCELLED && app.getStatus() != AppointmentStatus.COMPLETED)
                .min((a, b) -> {
                    long diffA = Math.abs(a.getAppointmentDateTime().until(appointment.getAppointmentDateTime(), java.time.temporal.ChronoUnit.MINUTES));
                    long diffB = Math.abs(b.getAppointmentDateTime().until(appointment.getAppointmentDateTime(), java.time.temporal.ChronoUnit.MINUTES));
                    return Long.compare(diffA, diffB);
                })
                .orElse(null);
            
            if (closestConflict != null) {
                long minutesDiff = Math.abs(closestConflict.getAppointmentDateTime().until(appointment.getAppointmentDateTime(), java.time.temporal.ChronoUnit.MINUTES));
                throw new IllegalArgumentException(
                    String.format("Time slot is not available for doctor %s. " +
                                "There must be at least 30 minutes between appointments. " +
                                "The closest existing appointment is at %s (only %d minutes difference). " +
                                "Please choose a different time.", 
                                appointment.getDoctorName(),
                                closestConflict.getAppointmentDateTime().format(java.time.format.DateTimeFormatter.ofPattern("MMM dd, yyyy 'at' hh:mm a")),
                                minutesDiff)
                );
            } else {
                throw new IllegalArgumentException(
                    String.format("Time slot is not available for doctor %s at %s. " +
                                "There must be at least 30 minutes between appointments.", 
                                appointment.getDoctorName(),
                                appointment.getAppointmentDateTime().format(java.time.format.DateTimeFormatter.ofPattern("MMM dd, yyyy 'at' hh:mm a")))
                );
            }
        }

        // Additional check for patient having multiple appointments at the same time
        if (hasPatientTimeConflict(appointment.getPatientName(), appointment.getAppointmentDateTime())) {
            throw new IllegalArgumentException(
                String.format("Patient %s already has an appointment at %s. " +
                            "Please choose a different time.", 
                            appointment.getPatientName(),
                            appointment.getAppointmentDateTime().format(java.time.format.DateTimeFormatter.ofPattern("MMM dd, yyyy 'at' hh:mm a")))
            );
        }

        if (appointment.getStatus() == null) {
            appointment.setStatus(AppointmentStatus.SCHEDULED);
        }

        try {
            return appointmentRepository.save(appointment);
        } catch (org.springframework.dao.DataIntegrityViolationException e) {
            // Handle unique constraint violations
            if (e.getMessage().contains("uk_doctor_datetime")) {
                throw new IllegalArgumentException("This time slot was just booked by another staff member. Please refresh and try again.");
            }
            throw e;
        }
    }

    @Transactional
    public Appointment updateAppointment(Long id, Appointment appointmentDetails) {
        if (id == null) {
            throw new IllegalArgumentException("Appointment ID cannot be null");
        }

        if (appointmentDetails == null) {
            throw new IllegalArgumentException("Appointment details cannot be null");
        }

        Optional<Appointment> existingAppointmentOptional = appointmentRepository.findById(id);

        if (!existingAppointmentOptional.isPresent()) {
            throw new RuntimeException("Appointment not found with id: " + id);
        }

        Appointment existingAppointment = existingAppointmentOptional.get();

        validateAppointment(appointmentDetails);

        boolean doctorChanged = !existingAppointment.getDoctorName().equals(appointmentDetails.getDoctorName());
        boolean timeChanged = !existingAppointment.getAppointmentDateTime().equals(appointmentDetails.getAppointmentDateTime());

        if (doctorChanged || timeChanged) {
            // Use the enhanced conflict checking method
            if (!isTimeSlotAvailableForUpdate(appointmentDetails.getDoctorName(), appointmentDetails.getAppointmentDateTime(), id)) {
                // Find the closest conflicting appointment for better error message
                List<Appointment> existingAppointments = appointmentRepository.findByDoctorNameOrderByAppointmentDateTimeAsc(
                    appointmentDetails.getDoctorName()
                );
                
                Appointment closestConflict = existingAppointments.stream()
                    .filter(app -> app.getStatus() != AppointmentStatus.CANCELLED && app.getStatus() != AppointmentStatus.COMPLETED)
                    .filter(app -> !app.getId().equals(id)) // Exclude the appointment being updated
                    .min((a, b) -> {
                        long diffA = Math.abs(a.getAppointmentDateTime().until(appointmentDetails.getAppointmentDateTime(), java.time.temporal.ChronoUnit.MINUTES));
                        long diffB = Math.abs(b.getAppointmentDateTime().until(appointmentDetails.getAppointmentDateTime(), java.time.temporal.ChronoUnit.MINUTES));
                        return Long.compare(diffA, diffB);
                    })
                    .orElse(null);
                
                if (closestConflict != null) {
                    long minutesDiff = Math.abs(closestConflict.getAppointmentDateTime().until(appointmentDetails.getAppointmentDateTime(), java.time.temporal.ChronoUnit.MINUTES));
                    throw new IllegalArgumentException(
                        String.format("Time slot is not available for doctor %s. " +
                                    "There must be at least 30 minutes between appointments. " +
                                    "The closest existing appointment is at %s (only %d minutes difference). " +
                                    "Please choose a different time.", 
                                    appointmentDetails.getDoctorName(),
                                    closestConflict.getAppointmentDateTime().format(java.time.format.DateTimeFormatter.ofPattern("MMM dd, yyyy 'at' hh:mm a")),
                                    minutesDiff)
                    );
                } else {
                    throw new IllegalArgumentException(
                        String.format("Time slot is not available for doctor %s at %s. " +
                                    "There must be at least 30 minutes between appointments.", 
                                    appointmentDetails.getDoctorName(),
                                    appointmentDetails.getAppointmentDateTime().format(java.time.format.DateTimeFormatter.ofPattern("MMM dd, yyyy 'at' hh:mm a")))
                    );
                }
            }
        }

        // Check for patient time conflicts if time changed
        if (timeChanged && hasPatientTimeConflict(appointmentDetails.getPatientName(), appointmentDetails.getAppointmentDateTime())) {
            throw new IllegalArgumentException(
                "Patient " + appointmentDetails.getPatientName() + " already has an appointment at " +
                appointmentDetails.getAppointmentDateTime().format(java.time.format.DateTimeFormatter.ofPattern("MMM dd, yyyy 'at' hh:mm a")) +
                ". Please choose a different time."
            );
        }

        existingAppointment.setPatientName(appointmentDetails.getPatientName());
        existingAppointment.setDoctorName(appointmentDetails.getDoctorName());
        existingAppointment.setAppointmentDateTime(appointmentDetails.getAppointmentDateTime());
        existingAppointment.setDescription(appointmentDetails.getDescription());

        if (appointmentDetails.getStatus() != null) {
            existingAppointment.setStatus(appointmentDetails.getStatus());
        }

        try {
            return appointmentRepository.save(existingAppointment);
        } catch (org.springframework.dao.DataIntegrityViolationException e) {
            // Handle unique constraint violations
            if (e.getMessage().contains("uk_doctor_datetime")) {
                throw new IllegalArgumentException("This time slot was just booked by another staff member. Please refresh and try again.");
            }
            throw e;
        }
    }

    public void deleteAppointment(Long id) {
        if (!appointmentRepository.existsById(id)) {
            throw new RuntimeException("Appointment not found with id: " + id);
        }
        appointmentRepository.deleteById(id);
    }

    public List<Appointment> searchByPatientName(String patientName) {
        if (patientName == null || patientName.trim().isEmpty()) {
            throw new IllegalArgumentException("Patient name cannot be empty");
        }
        return appointmentRepository.findByPatientNameContainingIgnoreCaseOrderByAppointmentDateTimeAsc(patientName);
    }

    public List<Appointment> searchByDoctorName(String doctorName) {
        if (doctorName == null || doctorName.trim().isEmpty()) {
            throw new IllegalArgumentException("Doctor name cannot be empty");
        }
        return appointmentRepository.findByDoctorNameContainingIgnoreCaseOrderByAppointmentDateTimeAsc(doctorName);
    }

    public List<Appointment> getAppointmentsByStatus(AppointmentStatus status) {
        return appointmentRepository.findByStatus(status);
    }

    public List<Appointment> getUpcomingAppointments() {
        return appointmentRepository.findByAppointmentDateTimeAfter(LocalDateTime.now());
    }

    public List<Appointment> getAppointmentsByDateRange(LocalDateTime startDate, LocalDateTime endDate) {
        if (startDate.isAfter(endDate)) {
            throw new IllegalArgumentException("Start date cannot be after end date");
        }
        return appointmentRepository.findAppointmentsByDateRange(startDate, endDate);
    }

    public List<Appointment> getTodayAppointmentsByDoctor(String doctorName) {
        if (doctorName == null || doctorName.trim().isEmpty()) {
            throw new IllegalArgumentException("Doctor name cannot be empty");
        }
        LocalDate today = LocalDate.now();
        LocalDateTime startOfDay = today.atStartOfDay();
        LocalDateTime endOfDay = today.atTime(23, 59, 59);
        return appointmentRepository.findAppointmentsByDateRange(startOfDay, endOfDay).stream()
                .filter(app -> app.getDoctorName().equals(doctorName))
                .collect(Collectors.toList());
    }

    public Appointment updateAppointmentStatus(Long id, AppointmentStatus status) {
        return appointmentRepository.findById(id)
                .map(appointment -> {
                    appointment.setStatus(status);
                    return appointmentRepository.save(appointment);
                }).orElseThrow(() -> new RuntimeException("Appointment not found with id: " + id));
    }

    public List<Appointment> getAppointmentsForDoctor(String doctorName) {
        return appointmentRepository.findByDoctorNameOrderByAppointmentDateTimeAsc(doctorName);
    }

    public long getAppointmentCountByStatus(AppointmentStatus status) {
        return appointmentRepository.countByStatus(status);
    }

    public boolean isTimeSlotAvailable(String doctorName, LocalDateTime appointmentDateTime) {
        // Check if there are any appointments within 30 minutes before or after the requested time
        LocalDateTime startBuffer = appointmentDateTime.minusMinutes(30);
        LocalDateTime endBuffer = appointmentDateTime.plusMinutes(30);
        
        // Find appointments for the same doctor within the buffer time
        List<Appointment> conflictingAppointments = appointmentRepository.findByDoctorNameOrderByAppointmentDateTimeAsc(doctorName);
        
        return conflictingAppointments.stream()
            .filter(app -> app.getStatus() != AppointmentStatus.CANCELLED && app.getStatus() != AppointmentStatus.COMPLETED)
            .noneMatch(app -> {
                LocalDateTime appTime = app.getAppointmentDateTime();
                // Check if the appointment time falls within the buffer period
                return (appTime.isAfter(startBuffer) || appTime.isEqual(startBuffer)) && 
                       (appTime.isBefore(endBuffer) || appTime.isEqual(endBuffer));
            });
    }

    public boolean hasPatientTimeConflict(String patientName, LocalDateTime appointmentDateTime) {
        // Check if patient has any appointment within 1 hour of the requested time
        LocalDateTime startTime = appointmentDateTime.minusHours(1);
        LocalDateTime endTime = appointmentDateTime.plusHours(1);
        
        List<Appointment> patientAppointments = appointmentRepository.findByPatientNameOrderByAppointmentDateTimeDesc(patientName);
        
        return patientAppointments.stream()
            .filter(app -> app.getStatus() != AppointmentStatus.CANCELLED && app.getStatus() != AppointmentStatus.COMPLETED)
            .anyMatch(app -> {
                LocalDateTime appTime = app.getAppointmentDateTime();
                return appTime.isAfter(startTime) && appTime.isBefore(endTime);
            });
    }

    public boolean isTimeSlotAvailableForUpdate(String doctorName, LocalDateTime appointmentDateTime, Long excludeAppointmentId) {
        // Check if there are any appointments within 30 minutes before or after the requested time
        LocalDateTime startBuffer = appointmentDateTime.minusMinutes(30);
        LocalDateTime endBuffer = appointmentDateTime.plusMinutes(30);
        
        // Find appointments for the same doctor within the buffer time
        List<Appointment> conflictingAppointments = appointmentRepository.findByDoctorNameAndAppointmentDateTime(doctorName, appointmentDateTime);
        
        return conflictingAppointments.stream()
            .filter(app -> app.getStatus() != AppointmentStatus.CANCELLED && app.getStatus() != AppointmentStatus.COMPLETED)
            .noneMatch(app -> {
                // Exclude the appointment being updated
                if (app.getId().equals(excludeAppointmentId)) {
                    return false;
                }
                
                LocalDateTime appTime = app.getAppointmentDateTime();
                // Check if the appointment time falls within the buffer period
                return (appTime.isAfter(startBuffer) || appTime.isEqual(startBuffer)) && 
                       (appTime.isBefore(endBuffer) || appTime.isEqual(endBuffer));
            });
    }

    public List<Appointment> getAppointmentsByPatient(String patientName) {
        return appointmentRepository.findByPatientNameOrderByAppointmentDateTimeDesc(patientName);
    }

    public List<Appointment> getAppointmentsByDoctor(String doctorName) {
        return appointmentRepository.findByDoctorNameOrderByAppointmentDateTimeAsc(doctorName);
    }

    public Appointment cancelAppointment(Long id) {
        return updateAppointmentStatus(id, AppointmentStatus.CANCELLED);
    }

    public Appointment completeAppointment(Long id) {
        return updateAppointmentStatus(id, AppointmentStatus.COMPLETED);
    }

    public Appointment rescheduleAppointment(Long id, LocalDateTime newDateTime) {
        return appointmentRepository.findById(id)
                .map(appointment -> {
                    if (!isTimeSlotAvailable(appointment.getDoctorName(), newDateTime)) {
                        throw new IllegalArgumentException("New time slot is not available");
                    }
                    appointment.setAppointmentDateTime(newDateTime);
                    appointment.setStatus(AppointmentStatus.SCHEDULED);
                    return appointmentRepository.save(appointment);
                })
                .orElseThrow(() -> new RuntimeException("Appointment not found with id: " + id));
    }

    private void validateAppointment(Appointment appointment) {
        if (appointment.getPatientName() == null || appointment.getPatientName().trim().isEmpty()) {
            throw new IllegalArgumentException("Patient name is required");
        }

        if (appointment.getDoctorName() == null || appointment.getDoctorName().trim().isEmpty()) {
            throw new IllegalArgumentException("Doctor name is required");
        }

        if (appointment.getStaffMember() == null || appointment.getStaffMember().trim().isEmpty()) {
            throw new IllegalArgumentException("Staff member is required");
        }

        if (appointment.getAppointmentDateTime() == null) {
            throw new IllegalArgumentException("Appointment date and time is required");
        }

        if (appointment.getAppointmentDateTime().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Appointment cannot be scheduled in the past");
        }

        int hour = appointment.getAppointmentDateTime().getHour();
        if (hour < 8 || hour >= 18) {
            throw new IllegalArgumentException("Appointments can only be scheduled between 8 AM and 6 PM");
        }

        int dayOfWeek = appointment.getAppointmentDateTime().getDayOfWeek().getValue();
        if (dayOfWeek > 5) {
            throw new IllegalArgumentException("Appointments can only be scheduled on weekdays");
        }
    }
}
