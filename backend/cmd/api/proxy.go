package main

import (
	"net/http"
	"net/http/httputil"
	"net/url"
	"os"
	"path/filepath"
	"strings"
)

func newLegacyProxy(baseURL string) http.Handler {
	target, err := url.Parse(baseURL)
	if err != nil || target.Scheme == "" || target.Host == "" {
		panic("LEGACY_API_URL must be an absolute URL")
	}
	proxy := httputil.NewSingleHostReverseProxy(target)
	director := proxy.Director
	proxy.Director = func(request *http.Request) {
		director(request)
		request.Host = target.Host
	}
	return proxy
}

func storageOrLegacy(legacy http.Handler) http.Handler {
	files := http.StripPrefix("/storage/", http.FileServer(http.Dir("storage")))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		path := filepath.Clean(filepath.FromSlash(strings.TrimPrefix(r.URL.Path, "/storage/")))
		if !filepath.IsAbs(path) && path != ".." && !strings.HasPrefix(path, ".."+string(filepath.Separator)) && path != "." {
			if info, err := os.Stat(filepath.Join("storage", path)); err == nil && !info.IsDir() {
				files.ServeHTTP(w, r)
				return
			}
		}
		legacy.ServeHTTP(w, r)
	})
}

func catalogOrLegacy(store *catalogStore, legacy http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		path := r.URL.Path
		if len(path) >= len("/api/") && path[:len("/api/")] == "/api/" {
			path = path[len("/api"):]
		}
		parts := splitPath(path)
		if len(parts) >= 4 && parts[0] == "organizers" && parts[2] == "services" {
			store.ServeHTTP(w, r)
			return
		}
		legacy.ServeHTTP(w, r)
	})
}

func splitPath(path string) []string {
	parts := make([]string, 0, 5)
	for _, part := range strings.Split(strings.Trim(path, "/"), "/") {
		if part != "" {
			parts = append(parts, part)
		}
	}
	return parts
}
