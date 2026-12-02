package main

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestCaptureMatchedRouteAcrossRequestCopies(t *testing.T) {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /workspaces/{id}", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	})
	var route string
	r := httptest.NewRequest(http.MethodGet, "/workspaces/123", nil)
	r = r.WithContext(context.WithValue(r.Context(), matchedRouteKey{}, &route))
	w := httptest.NewRecorder()
	withMailLocale(captureMatchedRoute(mux)).ServeHTTP(w, r)
	if w.Code != http.StatusOK || route != "GET /workspaces/{id}" {
		t.Fatalf("status=%d route=%q", w.Code, route)
	}
}

func TestExpectedSchemaVersion(t *testing.T) {
	version, err := expectedSchemaVersion()
	if err != nil || version < 32 {
		t.Fatalf("expected at least schema 32, got %d, error=%v", version, err)
	}
}
