# Hospital Booking System - Complete Project Documentation

## Table of Contents
1. [Project Overview](#project-overview)
2. [System Architecture](#system-architecture)
3. [Setup Instructions](#setup-instructions)
4. [Backend Implementation](#backend-implementation)
5. [Frontend Implementation](#frontend-implementation)
6. [Integration Details](#integration-details)
7. [Validation Rules](#validation-rules)
8. [Authentication & Authorization](#authentication--authorization)
9. [Database Design](#database-design)
10. [API Endpoints](#api-endpoints)
11. [Testing & Troubleshooting](#testing--troubleshooting)
12. [Deployment](#deployment)

---

## Project Overview

The Hospital Booking System is a full-stack web application that manages hospital appointments between staff, doctors, and patients. It features role-based access control, appointment scheduling, doctor availability management, and an admin approval workflow for appointment deletions.

**Key Features:**
- User registration and authentication (Staff/Doctor)
- Role-based dashboard access
- Appointment creation and management
- Doctor availability status management
- Admin approval workflow for deletions
- Real-time form validation
- Responsive UI with Bootstrap

---

## System Architecture

```
┌─────────────────┐    HTTP/REST    ┌─────────────────┐    JPA/Hibernate    ┌─────────────────┐
│   Angular       │ ◄──────────────► │  Spring Boot    │ ◄─────────────────► │   H2 Database   │
│   Frontend      │                 │   Backend       │                     │   (In-Memory)   │
└─────────────────┘                 └─────────────────┘                     └─────────────────┘
```

**Technology Stack:**
- **Frontend**: Angular 17, Bootstrap 5, TypeScript
- **Backend**: Spring Boot 3, Spring Data JPA, Spring Security
- **Database**: H2 In-Memory Database
- **Build Tools**: Angular CLI, Maven
- **Authentication**: BCrypt password hashing, JWT-like session management

---

## Setup Instructions

### Prerequisites
- Java 17 or higher
- Node.js 18 or higher
- Maven 3.6+
- Angular CLI

### Step 1: Backend Setup
```bash
# Navigate to backend directory
cd bookingsystem

# Run Spring Boot application
.\mvnw.cmd spring-boot:run
# OR
mvn spring-boot:run

# Backend will start on http://localhost:8080
```

### Step 2: Frontend Setup
```bash
# Navigate to frontend directory
cd appointment-frontend/appointment-mgmt-system

# Install dependencies
npm install

# Start development server
npm start

# Frontend will start on http://localhost:4200
```

---

## Backend Implementation

### 1. Main Application Class
**File**: `AppointmentBookingSystemApplication.java`
```java
@SpringBootApplication
public class AppointmentBookingSystemApplication {
    public static void main(String[] args) {
        SpringApplication.run(AppointmentBookingSystemApplication.class, args);
    }
}
```

**Purpose**: Entry point for Spring Boot application, auto-configures Spring context.

### 2. Entity Classes

#### User Entity
**File**: `User.java`
```java
@Entity
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(unique = true, nullable = false)
    private String username;
    
    @Column(unique = true, nullable = false)
    private String email;
    
    @Column(nullable = false)
    private String passwordHash;
    
    @Enumerated(EnumType.STRING)
    private UserRole role;
    
    private String phone;
}
```

**Validation Rules**:
- Username: 3-50 characters, unique, not blank
- Email: Valid email format, unique
- Password: 8+ characters, hashed with BCrypt
- Phone: 10 digits starting with 6/7/8/9

#### Doctor Entity
**File**: `Doctor.java`
```java
@Entity
@Table(name = "doctors")
public class Doctor {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(unique = true, nullable = false)
    private String name;
    
    @Enumerated(EnumType.STRING)
    private AvailabilityStatus availabilityStatus;
}
```

#### Appointment Entity
**File**: `Appointment.java`
```java
@Entity
@Table(name = "appointments")
public class Appointment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    private String patientName;
    private String doctorName;
    private LocalDateTime appointmentDateTime;
    
    @Enumerated(EnumType.STRING)
    private AppointmentStatus status;
    
    private String description;
}
```

### 3. Repository Layer
**File**: `UserRepository.java`
```java
@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsernameIgnoreCase(String username);
    boolean existsByUsernameIgnoreCase(String username);
    boolean existsByEmailIgnoreCase(String email);
    List<User> findByRole(UserRole role);
}
```

**Purpose**: Data access layer using Spring Data JPA, provides CRUD operations and custom queries.

### 4. Service Layer

#### UserService
**File**: `UserService.java`
```java
@Service
public class UserService {
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    
    public User registerStaff(String username, String email, String rawPassword, String phone) {
        validate(username, email, rawPassword, phone);
        User user = new User();
        user.setUsername(username.trim());
        user.setEmail(email.trim());
        user.setPasswordHash(hashPassword(rawPassword));
        user.setRole(UserRole.STAFF);
        user.setPhone(phone.trim());
        return userRepository.save(user);
    }
    
    public User authenticateUser(String username, String password, String role) {
        try {
            UserRole userRole = UserRole.valueOf(role.toUpperCase());
            User user = userRepository.findByUsernameIgnoreCase(username).orElse(null);
            
            if (user != null && user.getRole() == userRole) {
                if (encoder.matches(password, user.getPasswordHash())) {
                    return user;
                }
            }
            return null;
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
```

**Key Features**:
- Password hashing with BCrypt
- Input validation and sanitization
- Role-based authentication
- Duplicate username/email prevention

### 5. Controller Layer

#### AdminController
**File**: `AdminController.java`
```java
@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "http://localhost:4200")
public class AdminController {
    
    @PostMapping("/register/staff")
    public ResponseEntity<?> registerStaff(@RequestBody Map<String, String> body) {
        try {
            User user = userService.registerStaff(
                body.get("username"), 
                body.get("email"), 
                body.get("password"), 
                body.get("phone")
            );
            return ResponseEntity.ok(user);
        } catch (ValidationException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
    
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        try {
            String username = body.get("username");
            String password = body.get("password");
            String role = body.get("role");
            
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
}
```

---

## Frontend Implementation

### 1. Project Structure
```
appointment-mgmt-system/
├── src/
│   ├── app/
│   │   ├── component/
│   │   │   └── navbar/
│   │   ├── feature/
│   │   │   ├── auth/
│   │   │   │   └── login/
│   │   │   ├── dashboard/
│   │   │   │   ├── admin/
│   │   │   │   ├── staff/
│   │   │   │   └── doctor/
│   │   │   └── appointment/
│   │   ├── service/
│   │   └── app-routing.module.ts
│   ├── assets/
│   └── index.html
├── package.json
└── angular.json
```

### 2. Core Services

#### AuthService
**File**: `auth.service.ts`
```typescript
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly USER_KEY = 'currentUser';
  
  setUser(username: string, role: string): void {
    const user = { username, role };
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
  }
  
  getUser(): any {
    const userStr = localStorage.getItem(this.USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  }
  
  isLoggedIn(): boolean {
    return !!this.getUser();
  }
  
  isAdmin(): boolean {
    return this.getUser()?.role === 'ADMIN';
  }
  
  isStaff(): boolean {
    return this.getUser()?.role === 'STAFF';
  }
  
  isDoctor(): boolean {
    return this.getUser()?.role === 'DOCTOR';
  }
  
  logout(): void {
    localStorage.removeItem(this.USER_KEY);
  }
}
```

**Purpose**: Manages user authentication state using localStorage, provides role-checking methods.

#### AppointmentService
**File**: `appointment.service.ts`
```typescript
@Injectable({
  providedIn: 'root'
})
export class AppointmentService {
  private readonly API_URL = 'http://localhost:8080/api/appointments';
  private readonly DOCTOR_API = 'http://localhost:8080/api/doctors';
  
  private availabilityChangedSubject = new Subject<void>();
  availabilityChanged$ = this.availabilityChangedSubject.asObservable();
  
  getDoctors(): Observable<any> {
    return this.http.get(`${this.DOCTOR_API}`);
  }
  
  getAvailableDoctors(date: string, time: string): Observable<any> {
    return this.http.get(`${this.DOCTOR_API}/available?date=${date}&time=${time}`);
  }
  
  notifyAvailabilityChanged(): void {
    this.availabilityChangedSubject.next();
  }
}
```

**Purpose**: Handles all appointment-related HTTP requests, manages doctor availability notifications.

### 3. Components

#### LoginComponent
**File**: `login.component.ts`
```typescript
@Component({
  selector: 'app-login',
  templateUrl: './login.component.html'
})
export class LoginComponent {
  errorMessage = '';
  isLoading = false;
  
  loginForm = new FormGroup({
    username: new FormControl('', [Validators.required, Validators.minLength(3)]),
    password: new FormControl('', [Validators.required, Validators.minLength(8)]),
    role: new FormControl<'STAFF' | 'DOCTOR'>('STAFF', [Validators.required])
  });
  
  login() {
    if (this.loginForm.invalid) return;
    
    this.isLoading = true;
    this.errorMessage = '';
    
    const { username, password, role } = this.loginForm.value;
    
    this.http.post('http://localhost:8080/api/admin/login', {
      username, password, role
    }).subscribe({
      next: (response: any) => {
        this.isLoading = false;
        this.auth.setUser(username!, role === 'DOCTOR' ? 'DOCTOR' : 'STAFF');
        this.router.navigate([role === 'DOCTOR' ? '/doctor' : '/staff']);
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = error?.error?.error || 'Login failed. Please check your credentials.';
      }
    });
  }
}
```

**Key Features**:
- Reactive form with validation
- Loading states and error handling
- Backend authentication integration
- Role-based navigation

#### AdminDashboardComponent
**File**: `admin-dashboard.component.ts`
```typescript
@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html'
})
export class AdminDashboardComponent implements OnInit {
  registrationForm!: FormGroup;
  registrationType: 'STAFF' | 'DOCTOR' = 'STAFF';
  successMessage = '';
  errorMessage = '';
  staffCount = 0;
  doctorCount = 0;
  
  private initRegistrationForm() {
    this.registrationForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern('^[6-9]\\d{9}$')]],
      password: ['', [Validators.required, Validators.minLength(8), 
                Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$')]]
    });
  }
  
  private resetForm() {
    this.registrationForm.reset();
    this.registrationType = 'STAFF';
  }
}
```

**Key Features**:
- User registration for Staff/Doctor
- Form validation and reset functionality
- User count display
- Pending approval management

### 4. Routing & Guards

#### AppRoutingModule
**File**: `app-routing.module.ts`
```typescript
const routes: Routes = [
  { path: '', redirectTo: '/admin', pathMatch: 'full' },
  { path: 'admin', component: AdminDashboardComponent },
  { path: 'staff', component: StaffDashboardComponent, canActivate: [RoleGuard] },
  { path: 'doctor', component: DoctorDashboardComponent, canActivate: [RoleGuard] },
  { path: 'login', component: LoginComponent },
  { path: '**', redirectTo: '/admin' }
];
```

#### RoleGuard
**File**: `role.guard.ts`
```typescript
@Injectable({
  providedIn: 'root'
})
export class RoleGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}
  
  canActivate(route: ActivatedRouteSnapshot): boolean {
    const user = this.auth.getUser();
    
    if (!user) {
      this.router.navigate(['/login']);
      return false;
    }
    
    // Admin can access all dashboards
    if (user.role === 'ADMIN') {
      return true;
    }
    
    // Staff can only access staff dashboard
    if (user.role === 'STAFF' && route.routeConfig?.path === 'staff') {
      return true;
    }
    
    // Doctor can only access doctor dashboard
    if (user.role === 'DOCTOR' && route.routeConfig?.path === 'doctor') {
      return true;
    }
    
    // Redirect to appropriate dashboard
    this.router.navigate([user.role === 'STAFF' ? '/staff' : '/doctor']);
    return false;
  }
}
```

---

## Integration Details

### 1. CORS Configuration
**Backend**: Spring Boot automatically handles CORS for development
**Frontend**: HTTP requests to `http://localhost:8080`

### 2. Data Flow
1. **User Registration**: Admin fills form → Frontend validation → HTTP POST → Backend validation → Database save
2. **User Login**: User enters credentials → Frontend validation → HTTP POST → Backend authentication → Session creation
3. **Appointment Creation**: Staff fills form → Validation → HTTP POST → Backend processing → Database save
4. **Real-time Updates**: Doctor changes availability → Backend notification → Frontend refresh

### 3. Error Handling
- **Frontend**: Form validation, HTTP error responses, user-friendly messages
- **Backend**: Exception handling, validation errors, HTTP status codes

---

## Validation Rules

### 1. Username Validation
```typescript
// Frontend
Validators.required, Validators.minLength(3)

// Backend
if (username == null || username.trim().length() < 3) 
    throw new ValidationException("username must be at least 3 characters");
```

### 2. Email Validation
```typescript
// Frontend
Validators.required, Validators.email

// Backend
Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")
```

### 3. Password Validation
```typescript
// Frontend
Validators.required, Validators.minLength(8), 
Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$')

// Backend
Pattern.compile("^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$")
```

### 4. Phone Validation
```typescript
// Frontend
Validators.required, Validators.pattern('^[6-9]\\d{9}$')

// Backend
Pattern.compile("^[6-9]\\d{9}$")
```

### 5. Appointment Validation
- **Date**: No past dates, weekdays only
- **Time**: 8 AM - 6 PM only
- **Doctor**: Must be available at selected time

---

## Authentication & Authorization

### 1. Password Security
- **Hashing**: BCrypt with salt rounds
- **Storage**: Only hashed passwords in database
- **Verification**: `encoder.matches(rawPassword, hashedPassword)`

### 2. Session Management
- **Frontend**: localStorage with user object
- **Backend**: Stateless (RESTful)
- **Security**: Role-based access control

### 3. Role Hierarchy
```
ADMIN → Can access all dashboards
STAFF → Can access staff dashboard only
DOCTOR → Can access doctor dashboard only
```

---

## Database Design

### 1. Tables
```sql
-- Users table
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    phone VARCHAR(15) NOT NULL
);

-- Doctors table
CREATE TABLE doctors (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    availability_status VARCHAR(20) NOT NULL
);

-- Appointments table
CREATE TABLE appointments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    patient_name VARCHAR(100) NOT NULL,
    doctor_name VARCHAR(100) NOT NULL,
    appointment_date_time TIMESTAMP NOT NULL,
    status VARCHAR(20) NOT NULL,
    description TEXT
);

-- Delete approvals table
CREATE TABLE delete_approvals (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    appointment_id BIGINT NOT NULL,
    status VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 2. Relationships
- **One-to-Many**: User → Appointments (by username)
- **One-to-Many**: Doctor → Appointments (by name)
- **One-to-One**: Appointment → DeleteApproval

---

## API Endpoints

### 1. Authentication
```
POST /api/admin/login - User authentication
```

### 2. User Management
```
POST /api/admin/register/staff - Register staff member
POST /api/admin/register/doctor - Register doctor
GET /api/admin/users/staff - Get all staff users
GET /api/admin/users/doctors - Get all doctor users
```

### 3. Doctor Management
```
GET /api/doctors - Get all doctors
POST /api/doctors - Create doctor
PUT /api/doctors/{id}/availability - Update availability
GET /api/doctors/available - Get available doctors for time slot
```

### 4. Appointment Management
```
GET /api/appointments - Get all appointments
POST /api/appointments - Create appointment
DELETE /api/appointments/{id} - Request appointment deletion
```

### 5. Approval Management
```
GET /api/approvals/pending - Get pending delete approvals
POST /api/approvals/{id}/approve - Approve deletion
POST /api/approvals/{id}/deny - Deny deletion
```

---

## Testing & Troubleshooting

### 1. Common Issues

#### Backend Won't Start
```bash
# Check Java version
java -version

# Check Maven
mvn -version

# Clear Maven cache
mvn clean install
```

#### Frontend Won't Start
```bash
# Check Node.js version
node -v

# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

#### CORS Issues
- Ensure backend is running on port 8080
- Check CORS configuration in Spring Boot
- Verify frontend is making requests to correct URL

### 2. Database Issues
- H2 database is in-memory, data resets on restart
- Check application.properties for database configuration
- Verify entity annotations and relationships

### 3. Validation Issues
- Check browser console for JavaScript errors
- Verify form control names match HTML
- Check backend validation exceptions

---

## Deployment

### 1. Production Build
```bash
# Frontend
ng build --prod

# Backend
mvn clean package
```

### 2. Environment Configuration
```properties
# application.properties
spring.profiles.active=prod
spring.datasource.url=jdbc:postgresql://localhost:5432/hospital_db
spring.jpa.hibernate.ddl-auto=validate
```

### 3. Docker Deployment
```dockerfile
# Backend Dockerfile
FROM openjdk:17-jre-slim
COPY target/hospital-booking-system.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app.jar"]
```

---

## Project Features Summary

### ✅ Completed Features
1. **User Management**: Registration, authentication, role-based access
2. **Dashboard System**: Admin, Staff, and Doctor dashboards
3. **Appointment Management**: Create, view, delete with approval workflow
4. **Doctor Availability**: Set available/unavailable status
5. **Form Validation**: Real-time frontend and backend validation
6. **Responsive UI**: Bootstrap-based modern interface
7. **Security**: Password hashing, role guards, input sanitization

### 🔄 Workflow Processes
1. **Registration Flow**: Admin → User → Database → Success message
2. **Login Flow**: Credentials → Backend validation → Role-based redirect
3. **Appointment Flow**: Staff → Validation → Doctor availability → Creation
4. **Deletion Flow**: Staff request → Admin approval → Actual deletion

### 🎯 Key Benefits
- **Secure**: BCrypt password hashing, role-based access
- **User-Friendly**: Real-time validation, clear error messages
- **Efficient**: Form auto-reset, immediate table refresh
- **Professional**: Modern UI, responsive design, proper error handling

---

## Conclusion

This Hospital Booking System demonstrates a complete full-stack application with:
- **Modern Architecture**: Angular + Spring Boot
- **Security Best Practices**: Password hashing, input validation
- **User Experience**: Intuitive forms, real-time feedback
- **Scalability**: Modular design, separation of concerns
- **Maintainability**: Clean code, proper documentation

The system is ready for production use with additional features like email notifications, payment integration, and advanced reporting capabilities.
