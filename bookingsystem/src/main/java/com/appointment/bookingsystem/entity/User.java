package com.appointment.bookingsystem.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Size(min = 3, max = 50)
    @Column(nullable = false, unique = true)
    private String username;

    @NotBlank
    @Size(min = 8)
    @Column(nullable = false)
    private String passwordHash;

    @NotBlank
    @Email
    @Column(nullable = false, unique = true)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserRole role;

    private Long linkedDoctorId;

    @NotBlank
    @Pattern(regexp = "^[6-9]\\d{9}$", message = "phone must start with 6/7/8/9 and be 10 digits")
    @Column(nullable = false)
    private String phone;

    @NotBlank
    @Column(nullable = false)
    private String secretQuestionAnswer;

    @NotBlank
    @Column(nullable = false)
    private String secretQuestion;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public UserRole getRole() { return role; }
    public void setRole(UserRole role) { this.role = role; }
    public Long getLinkedDoctorId() { return linkedDoctorId; }
    public void setLinkedDoctorId(Long linkedDoctorId) { this.linkedDoctorId = linkedDoctorId; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getSecretQuestionAnswer() { return secretQuestionAnswer; }
    public void setSecretQuestionAnswer(String secretQuestionAnswer) { this.secretQuestionAnswer = secretQuestionAnswer; }
    public String getSecretQuestion() { return secretQuestion; }
    public void setSecretQuestion(String secretQuestion) { this.secretQuestion = secretQuestion; }
}


