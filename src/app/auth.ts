
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../environments/environment';
export interface LoginResponse {
  message: string;
  token: string;
  userId: number;
  fullName: string;
  email: string;
  role: string;
}

export interface RegisterResponse {
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/Auth`;

  isLoggedIn = signal(!!localStorage.getItem('token'));

  role = signal<string | null>(localStorage.getItem('role'));

  fullName = signal<string | null>(
    localStorage.getItem('fullName')
  );

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(
      `${this.apiUrl}/login`,
      { email, password }
    ).pipe(
      tap(response => {
        localStorage.setItem('token', response.token);
        localStorage.setItem('role', response.role);
        localStorage.setItem('fullName', response.fullName);

        this.isLoggedIn.set(true);
        this.role.set(response.role);
        this.fullName.set(response.fullName);
      })
    );
  }

  register(
    fullName: string,
    email: string,
    password: string
  ): Observable<string> {
    return this.http.post(
      `${this.apiUrl}/register`,
      {
        fullName,
        email,
        password
      },
      { responseType: 'text' }
    );
  }

    forgotPassword(email: string): Observable<string> {
    return this.http.post(
      `${this.apiUrl}/forgot-password`,
      { email },
      { responseType: 'text' }
    );
  }

  resetPassword(
    token: string,
    newPassword: string,
    confirmPassword: string
  ): Observable<string> {
    return this.http.post(
      `${this.apiUrl}/reset-password`,
      {
        token,
        newPassword,
        confirmPassword
      },
      { responseType: 'text' }
    );
  }

  isAdmin(): boolean {
    return this.role() === 'Admin';
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('fullName');

    this.isLoggedIn.set(false);
    this.role.set(null);
    this.fullName.set(null);
  }
}
