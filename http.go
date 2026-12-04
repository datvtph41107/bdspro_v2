package main

import (
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
)

func readAuthJSON(w http.ResponseWriter, r *http.Request, dst any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, 16*1024)
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	// Decode into the existing pointer held by the interface; JSON null
	// clears the interface instead of silently leaving a zero-value request.
	if err := decoder.Decode(&dst); err != nil || dst == nil {
		writeStatus(w, http.StatusBadRequest, "invalid_request")
		return false
	}
	if err := decoder.Decode(new(any)); !errors.Is(err, io.EOF) {
		writeStatus(w, http.StatusBadRequest, "invalid_request")
		return false
	}
	return true
}

func authJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(value); err != nil {
		log.Printf("write JSON response failed request_id=%s", w.Header().Get("X-Request-ID"))
	}
}

func writeStatus(w http.ResponseWriter, code int, status string) {
	authJSON(w, code, struct {
		Status string `json:"status"`
	}{Status: status})
}

type requestError struct {
	status int
	code   string
}

func (e requestError) Error() string { return e.code }

func requestProblem(status int, code string) error {
	return requestError{status: status, code: code}
}

// Only explicit domain errors are exposed. Unexpected database errors are
// logged by operation and never reported as an unrelated resource failure.
func writeRequestError(w http.ResponseWriter, operation string, err error) {
	var problem requestError
	if errors.As(err, &problem) {
		writeStatus(w, problem.status, problem.code)
		return
	}
	authFailure(w, operation, err)
}
