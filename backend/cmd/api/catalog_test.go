package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"
)

func TestCatalogPersistsCRUD(t *testing.T) {
	storePath := filepath.Join(t.TempDir(), "catalog.json")
	store := newCatalogStore(storePath)
	base := "/api/organizers/42/services/studio-music"

	created := request(t, store, http.MethodPost, base, `{"name":"Studio session","unit":"hour","price":250000,"available":true,"metadata":{"room":"A"}}`)
	if created.Code != http.StatusCreated {
		t.Fatalf("create status = %d, want %d; body: %s", created.Code, http.StatusCreated, created.Body)
	}
	var createdResponse struct {
		Data service `json:"data"`
	}
	if err := json.Unmarshal(created.Body.Bytes(), &createdResponse); err != nil {
		t.Fatal(err)
	}
	if createdResponse.Data.ID != 1 || createdResponse.Data.OrganizerID != 42 || createdResponse.Data.Name != "Studio session" {
		t.Fatalf("unexpected created service: %+v", createdResponse.Data)
	}

	reloaded := newCatalogStore(storePath)
	listed := request(t, reloaded, http.MethodGet, base, "")
	if listed.Code != http.StatusOK {
		t.Fatalf("list status = %d, want %d", listed.Code, http.StatusOK)
	}
	var listResponse struct {
		Data []service `json:"data"`
	}
	if err := json.Unmarshal(listed.Body.Bytes(), &listResponse); err != nil {
		t.Fatal(err)
	}
	if len(listResponse.Data) != 1 || listResponse.Data[0].Metadata["room"] != "A" {
		t.Fatalf("unexpected persisted catalog: %+v", listResponse.Data)
	}

	updated := request(t, reloaded, http.MethodPost, base+"/1", `{"name":"Studio session 2","unit":"day","price":400000,"available":false}`)
	if updated.Code != http.StatusOK {
		t.Fatalf("update status = %d, want %d; body: %s", updated.Code, http.StatusOK, updated.Body)
	}
	deleted := request(t, reloaded, http.MethodDelete, base+"/1", "")
	if deleted.Code != http.StatusNoContent {
		t.Fatalf("delete status = %d, want %d", deleted.Code, http.StatusNoContent)
	}
	if got := request(t, reloaded, http.MethodGet, base, "").Body.String(); got != "{\"data\":[]}\n" {
		t.Fatalf("catalog after delete = %s", got)
	}
}

func TestUnmigratedRoutesForwardToLegacyAPI(t *testing.T) {
	legacy := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/api/auth/login" || r.Method != http.MethodPost {
			t.Errorf("upstream request = %s %s, want POST /api/auth/login", r.Method, r.URL.Path)
		}
		w.Header().Set("Set-Cookie", "session=test; Path=/; HttpOnly")
		writeJSON(w, http.StatusUnauthorized, map[string]string{"message": "Invalid credentials"})
	}))
	defer legacy.Close()

	response := request(t, newLegacyProxy(legacy.URL), http.MethodPost, "/api/auth/login", `{"email":"person@example.test","password":"secret"}`)
	if response.Code != http.StatusUnauthorized {
		t.Fatalf("forwarded status = %d, want %d", response.Code, http.StatusUnauthorized)
	}
	if response.Header().Get("Set-Cookie") == "" {
		t.Fatal("upstream session cookie was not forwarded")
	}
}

func TestCatalogRejectsInvalidCategoryAndPayload(t *testing.T) {
	store := newCatalogStore(filepath.Join(t.TempDir(), "catalog.json"))
	badCategory := request(t, store, http.MethodGet, "/organizers/42/services/unknown", "")
	if badCategory.Code != http.StatusNotFound {
		t.Fatalf("invalid category status = %d, want %d", badCategory.Code, http.StatusNotFound)
	}
	defaultedUnit := request(t, store, http.MethodPost, "/organizers/42/services/studio-music", `{"name":"Service without unit"}`)
	if defaultedUnit.Code != http.StatusCreated {
		t.Fatalf("missing unit status = %d, want %d; body: %s", defaultedUnit.Code, http.StatusCreated, defaultedUnit.Body)
	}
	var response struct {
		Data service `json:"data"`
	}
	if err := json.Unmarshal(defaultedUnit.Body.Bytes(), &response); err != nil {
		t.Fatal(err)
	}
	if response.Data.Unit != "paket" {
		t.Fatalf("default unit = %q, want %q", response.Data.Unit, "paket")
	}

	for category := range categories {
		created := request(t, store, http.MethodPost, "/organizers/77/services/"+category, `{"name":"Category item"}`)
		if created.Code != http.StatusCreated {
			t.Fatalf("create for %s status = %d, want %d; body: %s", category, created.Code, http.StatusCreated, created.Body)
		}
	}
}

func request(t *testing.T, handler http.Handler, method, path, body string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(method, path, bytes.NewBufferString(body))
	if body != "" {
		req.Header.Set("Content-Type", "application/json")
	}
	response := httptest.NewRecorder()
	handler.ServeHTTP(response, req)
	return response
}
