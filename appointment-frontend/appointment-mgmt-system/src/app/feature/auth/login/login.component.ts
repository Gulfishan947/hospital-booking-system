import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from 'src/app/service/auth.service';

interface Credentials {
  username: string;
  password: string;
  accessCode?: string;
}

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  errorMessage = '';
  isLoading = false;

  // Hardcoded credentials for first-time login
  hardcodedCredentials: Credentials[] = [
    { username: 'admin', password: 'Admin@123', accessCode: 'ADMIN123' },
    { username: 'staff', password: 'Staff@123' },
    { username: 'doctor', password: 'Doctor@123' }
  ];
  
  // Password visibility toggle
  showPassword = false;

  // Forgot password properties
  showForgotPassword = false;
  forgotPasswordStep = 1;
  forgotPasswordError = '';
  showNewPassword = false;
  showConfirmNewPassword = false;
  showSecretAnswer = false;
  
  forgotPasswordData = {
    username: '',
    role: 'STAFF' as 'STAFF' | 'DOCTOR',
    secretAnswer: '',
    newPassword: '',
    confirmNewPassword: ''
  };

  constructor(private router: Router, private auth: AuthService, private http: HttpClient) {}

  loginForm!: FormGroup;

  ngOnInit(): void {
    this.loginForm = new FormGroup({
      username: new FormControl('', [Validators.required, Validators.minLength(3)]),
      password: new FormControl('', [Validators.required, Validators.minLength(8)]),
      role: new FormControl<'ADMIN' | 'STAFF' | 'DOCTOR'>('STAFF', [Validators.required]),
      accessCode: new FormControl('', [])
    });
  }

  onRoleChange() {
    const role = this.loginForm.get('role')?.value;
    if (role) {
      // Clear previous values
      this.loginForm.patchValue({
        username: '',
        password: '',
        accessCode: ''
      });
      
      // Add/remove access code validation based on role
      if (role === 'ADMIN') {
        this.loginForm.get('accessCode')?.setValidators([Validators.required]);
      } else {
        this.loginForm.get('accessCode')?.clearValidators();
      }
      this.loginForm.get('accessCode')?.updateValueAndValidity();
    }
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  login() {
    if (this.loginForm.invalid) return;

    this.isLoading = true;
    this.errorMessage = '';

    const username = (this.loginForm.value.username || '').toString().trim();
    const password = (this.loginForm.value.password || '').toString();
    const role = (this.loginForm.value.role || 'STAFF') as 'ADMIN' | 'STAFF' | 'DOCTOR';
    const accessCode = (this.loginForm.value.accessCode || '').toString();

    // For demo purposes, allow hardcoded credentials
    const credentials = this.hardcodedCredentials.find(c => c.username === username && c.password === password);
    
    // Validate admin access code if admin role
    if (role === 'ADMIN') {
      if (accessCode !== credentials?.accessCode) {
        this.isLoading = false;
        this.errorMessage = 'Invalid admin access code';
        return;
      }
    }
    
    if (username === credentials?.username && password === credentials?.password) {
      this.isLoading = false;
      this.auth.setUser(username, role);

      // Navigate to appropriate dashboard
      switch (role) {
        case 'ADMIN':
          this.router.navigate(['/admin']);
          break;
        case 'STAFF':
          this.router.navigate(['/staff']);
          break;
        case 'DOCTOR':
          this.router.navigate(['/doctor']);
          break;
      }
      return;
    }

    // If not hardcoded, try backend authentication
    this.http.post('http://localhost:8080/api/admin/login', {
      username,
      password,
      role,
      accessCode: role === 'ADMIN' ? accessCode : undefined
    }).subscribe({
      next: (response: any) => {
        this.isLoading = false;
        this.auth.setUser(username, role);

        // Navigate to appropriate dashboard
        switch (role) {
          case 'ADMIN':
            this.router.navigate(['/admin']);
            break;
          case 'STAFF':
            this.router.navigate(['/staff']);
            break;
          case 'DOCTOR':
            this.router.navigate(['/doctor']);
            break;
        }
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = error?.error?.error || 'Login failed. Please check your credentials.';
      }
    });
  }

  // Forgot Password Methods
  closeForgotPassword() {
    this.showForgotPassword = false;
    this.forgotPasswordStep = 1;
    this.forgotPasswordError = '';
    this.showSecretAnswer = false;
    this.showNewPassword = false;
    this.showConfirmNewPassword = false;
    this.forgotPasswordData = {
      username: '',
      role: 'STAFF',
      secretAnswer: '',
      newPassword: '',
      confirmNewPassword: ''
    };
  }

  nextForgotPasswordStep() {
    if (this.forgotPasswordStep === 1) {
      if (!this.forgotPasswordData.username || !this.forgotPasswordData.role) {
        this.forgotPasswordError = 'Please enter username and role';
        return;
      }
      this.http.post('http://localhost:8080/api/admin/forgot-password/check-user', {
        username: this.forgotPasswordData.username,
        role: this.forgotPasswordData.role
      }).subscribe({
        next: () => {
          this.forgotPasswordStep++;
          this.forgotPasswordError = '';
        },
        error: (error) => {
          this.forgotPasswordError = error?.error?.error || 'Invalid username or role';
        }
      });
      return;
    }
    this.forgotPasswordStep++;
    this.forgotPasswordError = '';
  }

  previousForgotPasswordStep() {
    this.forgotPasswordStep--;
    this.forgotPasswordError = '';
  }

  toggleNewPasswordVisibility() {
    this.showNewPassword = !this.showNewPassword;
  }

  toggleConfirmNewPasswordVisibility() {
    this.showConfirmNewPassword = !this.showConfirmNewPassword;
  }

  toggleSecretAnswerVisibility() {
    this.showSecretAnswer = !this.showSecretAnswer;
  }

  verifySecretAnswer() {
    if (!this.forgotPasswordData.secretAnswer) {
      this.forgotPasswordError = 'Please enter your secret answer';
      return;
    }

    this.http.post('http://localhost:8080/api/admin/forgot-password/verify', {
      username: this.forgotPasswordData.username,
      role: this.forgotPasswordData.role,
      secretAnswer: this.forgotPasswordData.secretAnswer
    }).subscribe({
      next: (response: any) => {
        this.forgotPasswordError = '';
        this.nextForgotPasswordStep();
      },
      error: (error) => {
        this.forgotPasswordError = error?.error?.error || 'Invalid secret answer. Please try again.';
      }
    });
  }

  resetPassword() {
    if (!this.forgotPasswordData.newPassword || !this.forgotPasswordData.confirmNewPassword) {
      this.forgotPasswordError = 'Please enter both new password and confirmation';
      return;
    }

    if (this.forgotPasswordData.newPassword !== this.forgotPasswordData.confirmNewPassword) {
      this.forgotPasswordError = 'Passwords do not match';
      return;
    }

    this.http.post('http://localhost:8080/api/admin/forgot-password/reset', {
      username: this.forgotPasswordData.username,
      role: this.forgotPasswordData.role,
      newPassword: this.forgotPasswordData.newPassword
    }).subscribe({
      next: (response: any) => {
        alert('Password reset successfully! You can now login with your new password.');
        this.closeForgotPassword();
      },
      error: (error) => {
        this.forgotPasswordError = error?.error?.error || 'Failed to reset password. Please try again.';
      }
    });
  }
}


