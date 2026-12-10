package main

import (
	"log"
	"net/http"
	"os"
	"strings"
	"time"
)

func main() {
	addr := env("API_ADDR", ":8124")
	legacy := newLegacyProxy(env("LEGACY_API_URL", "http://localhost:8123"))
	store := newCatalogStore(env("CATALOG_FILE", "storage/catalog.json"))
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "service": "sigaproduction-api"})
	})
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "service": "sigaproduction-api"})
	})
	mux.Handle("/storage/", storageOrLegacy(legacy))
	organizerAPI := catalogOrLegacy(store, legacy)
	mux.Handle("/api/organizers/", organizerAPI)
	mux.Handle("/organizers/", organizerAPI)
	mux.Handle("/", legacy)

	server := &http.Server{Addr: addr, Handler: cors(mux), ReadHeaderTimeout: 5 * time.Second}
	log.Printf("Sigaproduction Go API listening on %s", addr)
	log.Fatal(server.ListenAndServe())
}

func env(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}
