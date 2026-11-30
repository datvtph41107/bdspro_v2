package main

import (
	"encoding/json"
	"errors"
	"net/http"
	"net/mail"
	"strings"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

type loginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type registerRequest struct {
	DisplayName string `json:"displayName"`
	Email       string `json:"email"`
	Password    string `json:"password"`
}

type userResponse struct {
	ID          int64  `json:"id,string"`
	DisplayName string `json:"displayName"`
	Email       string `json:"email"`
}

func loginHandler(q *db.Queries) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req loginRequest

		r.Body = http.MaxBytesReader(w, r.Body, 16*1024)

		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, "invalid request", http.StatusBadRequest)
			return
		}

		req.Email = normalizeEmail(req.Email)

		if req.Email == "" || req.Password == "" {
			http.Error(w, "missing required fields", http.StatusBadRequest)
			return
		}

		user, err := q.GetUserByEmail(r.Context(), req.Email)
		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				http.Error(w, "invalid credentials", http.StatusUnauthorized)
				return
			}

			http.Error(w, "internal server error", http.StatusInternalServerError)
			return
		}

		if !verifyPassword(req.Password, user.Password) {
			http.Error(w, "invalid credentials", http.StatusUnauthorized)
			return
		}

		if !user.EmailVerifiedAt.Valid {
			http.Error(w, "email not verified", http.StatusForbidden)
			return
		}

		w.Header().Set("Content-Type", "application/json")

		json.NewEncoder(w).Encode(userResponse{
			ID:          user.ID,
			DisplayName: user.DisplayName,
			Email:       user.Email,
		})
	}
}

func registerHandler(queries *db.Queries) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req registerRequest

		r.Body = http.MaxBytesReader(w, r.Body, 16*1024)

		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, "invalid request", http.StatusBadRequest)
			return
		}

		req.DisplayName = strings.TrimSpace(req.DisplayName)
		req.Email = normalizeEmail(req.Email)

		if req.DisplayName == "" || req.Email == "" || req.Password == "" {
			http.Error(w, "missing required fields", http.StatusBadRequest)
			return
		}

		address, err := mail.ParseAddress(req.Email)
		if err != nil || address.Address != req.Email {
			http.Error(w, "invalid email", http.StatusBadRequest)
			return
		}

		password, err := hashPassword(req.Password)
		if err != nil {
			http.Error(w, "internal server error", http.StatusInternalServerError)
			return
		}

		user, err := queries.CreateUser(r.Context(), db.CreateUserParams{
			DisplayName: req.DisplayName,
			Email:       req.Email,
			Password:    password,
		})
		if err != nil {
			var pgErr *pgconn.PgError
			if errors.As(err, &pgErr) &&
				pgErr.Code == "23505" &&
				pgErr.ConstraintName == "users_email_key" {
				http.Error(w, "email already exists", http.StatusConflict)
				return
			}

			http.Error(w, "internal server error", http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusCreated)

		json.NewEncoder(w).Encode(userResponse{
			ID:          user.ID,
			DisplayName: user.DisplayName,
			Email:       user.Email,
		})
	}
}

func normalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}
