package main

import (
	"context"
	"io/fs"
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
	if err != nil || version <= 0 {
		t.Fatalf("expected positive schema version, got %d, error=%v", version, err)
	}
	// Current consolidated migration sequence starts at 1 and is contiguous.
	// The embedded files, not a retired schema floor, own the contract.
	entries, err := fs.ReadDir(schemaFiles, "db/migrations")
	if err != nil || int64(len(entries)) != 2*version {
		t.Fatalf("expected paired contiguous migrations for version %d", version)
	}
}
