package main

import (
	"context"
	"net/http"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

func newRouter(auth *authService, ready http.HandlerFunc) http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /health", healthHandler)
	mux.HandleFunc("GET /ready", ready)

	mux.HandleFunc("POST /api/v1/auth/register", auth.register)
	mux.HandleFunc("POST /api/v1/auth/login", auth.login)

	mux.HandleFunc("POST /api/v1/auth/mfa/complete", auth.completeMFALogin)
	mux.HandleFunc("POST /api/v1/auth/register/verify", auth.verifyRegistration)
	mux.HandleFunc("POST /api/v1/auth/register/verify/link", auth.verifyRegistrationLink)
	mux.HandleFunc("POST /api/v1/auth/register/status", auth.registrationStatus)
	mux.HandleFunc("POST /api/v1/auth/register/resend", auth.resendRegistration)
	mux.HandleFunc("POST /api/v1/auth/password/forgot", auth.forgotPasswordLink)
	mux.HandleFunc("POST /api/v1/auth/password/reset", auth.resetPassword)
	mux.HandleFunc("POST /api/v1/auth/logout", auth.logout)
	mux.HandleFunc("GET /api/v1/me", auth.me)
	mux.HandleFunc("POST /api/v1/auth/reauth", auth.reauthenticate)
	mux.HandleFunc("POST /api/v1/me/email/change/reauth", auth.requestEmailChangeReauth)
	mux.HandleFunc("POST /api/v1/me/password/change", auth.changePassword)
	mux.HandleFunc("POST /api/v1/me/email/change/request", auth.requestEmailChange)
	mux.HandleFunc("POST /api/v1/me/email/change/verify", auth.verifyEmailChange)
	mux.HandleFunc("GET /api/v1/me/sign-in-methods", auth.signInMethods)
	mux.HandleFunc("GET /api/v1/me/mfa", auth.mfaStatus)
	if auth.mfaEnrollmentEnabled {
		mux.HandleFunc("POST /api/v1/me/mfa/enroll/start", auth.startTOTPEnrollment)
		mux.HandleFunc("POST /api/v1/me/mfa/enroll/confirm", auth.confirmTOTPEnrollment)
		mux.HandleFunc("POST /api/v1/me/mfa/enroll/cancel", auth.cancelTOTPEnrollment)
	}
	// Existing active credentials must remain manageable even when new
	// enrollment is paused. Handler still requires fresh password and factor.
	mux.HandleFunc("POST /api/v1/me/mfa/recovery/regenerate", auth.regenerateRecoveryCodes)
	mux.HandleFunc("POST /api/v1/me/mfa/disable", auth.disableTOTP)
	mux.HandleFunc("POST /api/v1/me/sign-in-methods/google/unlink", auth.unlinkGoogle)
	mux.HandleFunc("GET /api/v1/auth/session", auth.sessionStatus)
	mux.HandleFunc("GET /api/v1/auth/browser-sessions", auth.browserSessions)
	mux.HandleFunc("POST /api/v1/auth/session/activity", auth.sessionActivity)
	mux.HandleFunc("GET /api/v1/me/sessions", auth.listSessions)
	mux.HandleFunc("DELETE /api/v1/me/sessions/{id}", auth.revokeSession)
	mux.HandleFunc("POST /api/v1/me/sessions/revoke-others", auth.revokeOthers)
	mux.HandleFunc("POST /api/v1/me/sessions/revoke-all", auth.revokeAll)
	mux.HandleFunc("GET /api/v1/me/profile", auth.getProfile)
	mux.HandleFunc("GET /api/v1/profiles/{username}", auth.publicProfile)
	mux.HandleFunc("GET /api/v1/me/notification-preferences", auth.notificationPreferences)
	mux.HandleFunc("PUT /api/v1/me/notification-preferences", auth.updateNotificationPreference)
	mux.HandleFunc("PUT /api/v1/me/profile", auth.saveProfile)
	mux.HandleFunc("POST /api/v1/auth/password/forgot/link", auth.forgotPasswordLink)
	mux.HandleFunc("POST /api/v1/auth/password/reset/link/validate", auth.validatePasswordResetLink)
	mux.HandleFunc("POST /api/v1/auth/google/start", auth.googleStart)
	mux.HandleFunc("POST /api/v1/auth/google/complete", auth.googleComplete)

	mux.HandleFunc("GET /api/v1/me/workspaces", auth.listWorkspaces)
	mux.HandleFunc("POST /api/v1/me/workspaces", auth.createWorkspace)
	mux.HandleFunc("GET /api/v1/me/workspaces/{id}", auth.getWorkspace)
	mux.HandleFunc("POST /api/v1/me/workspaces/{id}/access", auth.enterWorkspace)
	mux.HandleFunc("POST /api/v1/me/workspaces/{id}", auth.changeWorkspace)
	mux.HandleFunc("POST /api/v1/me/workspace-invitations/{id}", auth.respondWorkspaceInvitation)
	mux.HandleFunc("POST /api/v1/me/delete", auth.deleteAccount)
	mux.HandleFunc("GET /api/v1/me/security-history", auth.securityHistory)
	mux.HandleFunc("POST /api/v1/me/data/export", auth.exportAccountData)

	return withMailLocale(auth.sessionTransport(captureMatchedRoute(mux)))
}

func healthHandler(w http.ResponseWriter, r *http.Request) {
	writeStatus(w, http.StatusOK, "ok")
}

func readyHandler(
	pool *pgxpool.Pool,
	timeout time.Duration,
) http.HandlerFunc {
	expected, schemaErr := expectedSchemaVersion()
	return func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(
			r.Context(),
			timeout,
		)
		defer cancel()

		if schemaErr != nil || verifySchema(ctx, pool, expected) != nil {
			writeStatus(
				w,
				http.StatusServiceUnavailable,
				"not ready",
			)
			return
		}

		writeStatus(w, http.StatusOK, "ready")
	}
}
