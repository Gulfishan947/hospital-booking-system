package com.appointment.bookingsystem.controller;

import com.appointment.bookingsystem.entity.User;
import com.appointment.bookingsystem.services.DoctorService;
import com.appointment.bookingsystem.services.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "http://localhost:4200")
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired
    private UserService userService;

    @Autowired
    private DoctorService doctorService;

    @PostMapping("/register/staff")
    public ResponseEntity<User> registerStaff(@RequestBody Map<String, String> body) {
        User created = userService.registerStaff(
            body.get("username"),
            body.get("email"),
            body.get("password"),
            body.get("phone"),
            body.get("secretQuestion"),
            body.get("secretQuestionAnswer")
        );
        return ResponseEntity.status(201).body(created);
    }

    @PostMapping("/register/doctor")
    public ResponseEntity<User> registerDoctor(@RequestBody Map<String, String> body) {
        User created = userService.registerDoctorUser(
            body.get("username"),
            body.get("email"),
            body.get("password"),
            body.get("phone"),
            body.get("secretQuestion"),
            body.get("secretQuestionAnswer")
        );
        return ResponseEntity.status(201).body(created);
    }

    @GetMapping("/users/staff")
    public ResponseEntity<List<User>> getAllStaff() {
        List<User> staffUsers = userService.getAllStaffUsers();
        return ResponseEntity.ok(staffUsers);
    }

    @GetMapping("/users/doctors")
    public ResponseEntity<List<User>> getAllDoctors() {
        List<User> doctorUsers = userService.getAllDoctorUsers();
        return ResponseEntity.ok(doctorUsers);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        try {
            String username = body.get("username");
            String password = body.get("password");
            String role = body.get("role");
            
            if (username == null || password == null || role == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Username, password and role are required"));
            }
            
            User user = userService.authenticateUser(username, password, role);
            if (user != null) {
                return ResponseEntity.ok(Map.of(
                    "message", "Login successful",
                    "username", user.getUsername(),
                    "role", user.getRole().toString()
                ));
            } else {
                return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
            }
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Login failed: " + e.getMessage()));
        }
    }

    @PostMapping("/forgot-password/check-user")
    public ResponseEntity<?> checkForgotPasswordUser(@RequestBody Map<String, String> body) {
        try {
            String username = body.get("username");
            String role = body.get("role");

            if (username == null || role == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Username and role are required"));
            }

            com.appointment.bookingsystem.entity.UserRole userRole = com.appointment.bookingsystem.entity.UserRole.valueOf(role.toUpperCase());
            var userOpt = userService.getUserRepository().findByUsername(username);
            boolean ok = userOpt.isPresent() && userOpt.get().getRole() == userRole;
            if (ok) {
                return ResponseEntity.ok(Map.of("valid", true));
            }
            return ResponseEntity.status(404).body(Map.of("error", "Invalid username or role"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Validation failed: " + e.getMessage()));
        }
    }

    @PostMapping("/forgot-password/verify")
    public ResponseEntity<?> verifySecretAnswer(@RequestBody Map<String, String> body) {
        try {
            String username = body.get("username");
            String role = body.get("role");
            String secretAnswer = body.get("secretAnswer");
            
            if (username == null || role == null || secretAnswer == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Username, role and secret answer are required"));
            }
            
            boolean isValid = userService.verifySecretAnswer(username, role, secretAnswer);
            if (isValid) {
                return ResponseEntity.ok(Map.of("message", "Secret answer verified successfully"));
            } else {
                return ResponseEntity.status(401).body(Map.of("error", "Invalid secret answer"));
            }
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Verification failed: " + e.getMessage()));
        }
    }

    @PostMapping("/forgot-password/reset")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> body) {
        try {
            String username = body.get("username");
            String role = body.get("role");
            String newPassword = body.get("newPassword");
            
            if (username == null || role == null || newPassword == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Username, role and new password are required"));
            }
            
            boolean success = userService.resetPassword(username, role, newPassword);
            if (success) {
                return ResponseEntity.ok(Map.of("message", "Password reset successfully"));
            } else {
                return ResponseEntity.status(400).body(Map.of("error", "Failed to reset password"));
            }
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Password reset failed: " + e.getMessage()));
        }
    }
}


