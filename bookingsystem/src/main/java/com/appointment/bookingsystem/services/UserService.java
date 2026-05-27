package com.appointment.bookingsystem.services;

import com.appointment.bookingsystem.entity.User;
import com.appointment.bookingsystem.entity.UserRole;
import com.appointment.bookingsystem.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import jakarta.validation.ValidationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import java.util.List;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private String hashPassword(String rawPassword) { return encoder.encode(rawPassword); }

    public User registerStaff(String username, String email, String rawPassword, String phone, String secretQuestion, String secretQuestionAnswer) {
        validate(username, email, rawPassword, phone);
        User user = new User();
        user.setUsername(username.trim());
        user.setEmail(email.trim());
        user.setPasswordHash(hashPassword(rawPassword));
        user.setRole(UserRole.STAFF);
        user.setPhone(phone.trim());
        user.setSecretQuestion(secretQuestion);
        user.setSecretQuestionAnswer(hashPassword(secretQuestionAnswer)); // Encrypt the secret answer
        return userRepository.save(user);
    }

    public User registerDoctorUser(String username, String email, String rawPassword, String phone, String secretQuestion, String secretQuestionAnswer) {
        validate(username, email, rawPassword, phone);
        User user = new User();
        user.setUsername(username.trim());
        user.setEmail(email.trim());
        user.setPasswordHash(hashPassword(rawPassword));
        user.setRole(UserRole.DOCTOR);
        user.setPhone(phone.trim());
        user.setSecretQuestion(secretQuestion);
        user.setSecretQuestionAnswer(hashPassword(secretQuestionAnswer)); // Encrypt the secret answer
        return userRepository.save(user);
    }

    private void validate(String username, String email, String rawPassword, String phone) {
        if (username == null || username.trim().length() < 3) throw new ValidationException("username must be at least 3 characters");
        if (email == null || !java.util.regex.Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$").matcher(email).matches()) throw new ValidationException("invalid email");
        if (rawPassword == null || !java.util.regex.Pattern.compile("^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$").matcher(rawPassword).matches()) throw new ValidationException("password must be at least 8 chars and include upper, lower, number, special");
        if (phone == null || !java.util.regex.Pattern.compile("^[6-9]\\d{9}$").matcher(phone).matches()) throw new ValidationException("invalid phone: must start with 6/7/8/9 and be 10 digits");
        if (userRepository.existsByUsernameIgnoreCase(username)) throw new ValidationException("username already exists");
        if (userRepository.existsByEmailIgnoreCase(email)) throw new ValidationException("email already exists");
    }

    public List<User> getAllStaffUsers() {
        return userRepository.findByRole(UserRole.STAFF);
    }

    public List<User> getAllDoctorUsers() {
        return userRepository.findByRole(UserRole.DOCTOR);
    }

    public User authenticateUser(String username, String password, String role) {
        try {
            UserRole userRole = UserRole.valueOf(role.toUpperCase());
            User user = userRepository.findByUsername(username).orElse(null);
            
            if (user != null && user.getRole() == userRole) {
                // Verify password
                if (encoder.matches(password, user.getPasswordHash())) {
                    return user;
                }
            }
            return null;
        } catch (IllegalArgumentException e) {
            return null; // Invalid role
        }
    }

    public boolean verifySecretAnswer(String username, String role, String secretAnswer) {
        try {
            UserRole userRole = UserRole.valueOf(role.toUpperCase());
            User user = userRepository.findByUsername(username).orElse(null);
            
            if (user != null && user.getRole() == userRole) {
                // Verify secret answer
                return encoder.matches(secretAnswer, user.getSecretQuestionAnswer());
            }
            return false;
        } catch (IllegalArgumentException e) {
            return false; // Invalid role
        }
    }

    public boolean resetPassword(String username, String role, String newPassword) {
        try {
            UserRole userRole = UserRole.valueOf(role.toUpperCase());
            User user = userRepository.findByUsername(username).orElse(null);
            
            if (user != null && user.getRole() == userRole) {
                // Validate new password
                if (newPassword == null || !java.util.regex.Pattern.compile("^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$").matcher(newPassword).matches()) {
                    throw new ValidationException("password must be at least 8 chars and include upper, lower, number, special");
                }
                
                // Update password
                user.setPasswordHash(hashPassword(newPassword));
                userRepository.save(user);
                return true;
            }
            return false;
        } catch (IllegalArgumentException e) {
            return false; // Invalid role
        }
    }

    public boolean userExistsWithRole(String username, String role) {
        try {
            UserRole userRole = UserRole.valueOf(role.toUpperCase());
            User user = userRepository.findByUsername(username).orElse(null);
            return user != null && user.getRole() == userRole;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    public UserRepository getUserRepository() { return userRepository; }
}


