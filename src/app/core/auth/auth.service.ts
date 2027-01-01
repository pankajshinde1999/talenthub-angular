import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import { environment } from '@env/environment';
import { ApiSuccess, MessageResponse } from '@core/models/api-response.model';
import {
  AuthResponse,
  AuthUser,
  ChangePasswordRequest,
  LoginRequest,
  RegisterCandidateRequest,
  RegisterRecruiterRequest,
  RegisterResponse,
  ResetPasswordRequest,
} from './auth.models';

/** HTTP calls only — session state lives in AuthStore. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/auth`;

  login(body: LoginRequest) {
    return this.http
      .post<ApiSuccess<AuthResponse>>(`${this.url}/login`, body, { withCredentials: true })
      .pipe(map((r) => r.data));
  }
  refresh() {
    return this.http
      .post<ApiSuccess<AuthResponse>>(`${this.url}/refresh`, {}, { withCredentials: true })
      .pipe(map((r) => r.data));
  }
  logout() {
    return this.http.post<void>(`${this.url}/logout`, {}, { withCredentials: true });
  }
  me() {
    return this.http.get<ApiSuccess<AuthUser>>(`${this.url}/me`).pipe(map((r) => r.data));
  }

  registerCandidate(body: RegisterCandidateRequest) {
    return this.http
      .post<ApiSuccess<RegisterResponse>>(`${this.url}/register/candidate`, body)
      .pipe(map((r) => r.data));
  }
  registerRecruiter(body: RegisterRecruiterRequest) {
    return this.http
      .post<ApiSuccess<RegisterResponse>>(`${this.url}/register/recruiter`, body)
      .pipe(map((r) => r.data));
  }

  verifyEmail(token: string) {
    return this.http
      .post<ApiSuccess<{ emailVerified: boolean }>>(`${this.url}/verify-email`, { token })
      .pipe(map((r) => r.data));
  }
  resendVerification(email: string) {
    return this.http
      .post<ApiSuccess<MessageResponse>>(`${this.url}/resend-verification`, { email })
      .pipe(map((r) => r.data));
  }
  forgotPassword(email: string) {
    return this.http
      .post<ApiSuccess<MessageResponse>>(`${this.url}/forgot-password`, { email })
      .pipe(map((r) => r.data));
  }
  resetPassword(body: ResetPasswordRequest) {
    return this.http
      .post<ApiSuccess<MessageResponse>>(`${this.url}/reset-password`, body)
      .pipe(map((r) => r.data));
  }
  changePassword(body: ChangePasswordRequest) {
    return this.http
      .post<ApiSuccess<MessageResponse>>(`${this.url}/change-password`, body)
      .pipe(map((r) => r.data));
  }
}
