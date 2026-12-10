package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"
)

var categories = map[string]bool{"studio-music": true, "sigapro-eo": true, "sigamerch": true, "sigma-bwx": true, "area-tiga": true}

type service struct {
	ID              uint64         `json:"id"`
	OrganizerID     int64          `json:"organizer_id"`
	ServiceCategory string         `json:"service_category"`
	Name            string         `json:"name"`
	Category        *string        `json:"category"`
	Description     *string        `json:"description"`
	Price           float64        `json:"price"`
	Unit            string         `json:"unit"`
	Available       bool           `json:"available"`
	Details         *string        `json:"details"`
	ImageURL        *string        `json:"image_url"`
	Metadata        map[string]any `json:"metadata"`
}

type catalogStore struct {
	mu     sync.Mutex
	path   string
	items  []service
	nextID uint64
}

func newCatalogStore(path string) *catalogStore {
	s := &catalogStore{path: path, nextID: 1}
	data, err := os.ReadFile(path)
	if err == nil && json.Unmarshal(data, &s.items) == nil {
		for _, item := range s.items {
			if item.ID >= s.nextID {
				s.nextID = item.ID + 1
			}
		}
	}
	return s
}

func (s *catalogStore) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	parts := strings.Split(strings.Trim(r.URL.Path, "/"), "/")
	if len(parts) >= 5 && parts[0] == "api" {
		parts = parts[1:]
	}
	if len(parts) < 4 || parts[0] != "organizers" || parts[2] != "services" {
		http.NotFound(w, r)
		return
	}
	organizerID, err := strconv.ParseInt(parts[1], 10, 64)
	if err != nil || organizerID < 1 || !categories[parts[3]] {
		http.NotFound(w, r)
		return
	}
	var itemID uint64
	if len(parts) > 4 {
		itemID, err = strconv.ParseUint(parts[4], 10, 64)
		if err != nil || len(parts) != 5 {
			http.NotFound(w, r)
			return
		}
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if r.Method == http.MethodGet && itemID == 0 {
		result := make([]service, 0)
		for _, item := range s.items {
			if item.OrganizerID == organizerID && item.ServiceCategory == parts[3] {
				result = append(result, item)
			}
		}
		writeJSON(w, http.StatusOK, map[string]any{"data": result})
		return
	}
	if r.Method == http.MethodPost && itemID == 0 {
		var item service
		if err := decodeBody(r, &item); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"message": "Could not read service payload: " + err.Error()})
			return
		}
		if strings.TrimSpace(item.Name) == "" {
			writeJSON(w, http.StatusBadRequest, map[string]string{"message": "Service name is required"})
			return
		}
		if strings.TrimSpace(item.Unit) == "" {
			writeJSON(w, http.StatusBadRequest, map[string]string{"message": "Service unit is required"})
			return
		}
		item.ID, item.OrganizerID, item.ServiceCategory = s.nextID, organizerID, parts[3]
		s.nextID++
		if item.Metadata == nil {
			item.Metadata = map[string]any{}
		}
		s.items = append(s.items, item)
		if err := s.persist(); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"message": "Could not save catalog"})
			return
		}
		writeJSON(w, http.StatusCreated, map[string]any{"data": item})
		return
	}
	for index, item := range s.items {
		if item.ID != itemID || item.OrganizerID != organizerID || item.ServiceCategory != parts[3] {
			continue
		}
		if r.Method == http.MethodDelete {
			s.items = append(s.items[:index], s.items[index+1:]...)
			if err := s.persist(); err != nil {
				writeJSON(w, 500, map[string]string{"message": "Could not save catalog"})
				return
			}
			w.WriteHeader(http.StatusNoContent)
			return
		}
		if r.Method == http.MethodPost || r.Method == http.MethodPut || r.Method == http.MethodPatch {
			var updated service
			if err := decodeBody(r, &updated); err != nil {
				writeJSON(w, http.StatusBadRequest, map[string]string{"message": "Could not read service payload: " + err.Error()})
				return
			}
			if strings.TrimSpace(updated.Name) == "" {
				writeJSON(w, http.StatusBadRequest, map[string]string{"message": "Service name is required"})
				return
			}
			if strings.TrimSpace(updated.Unit) == "" {
				writeJSON(w, http.StatusBadRequest, map[string]string{"message": "Service unit is required"})
				return
			}
			updated.ID, updated.OrganizerID, updated.ServiceCategory = item.ID, organizerID, parts[3]
			if updated.ImageURL == nil {
				updated.ImageURL = item.ImageURL
			}
			if updated.Metadata == nil {
				updated.Metadata = map[string]any{}
			}
			s.items[index] = updated
			if err := s.persist(); err != nil {
				writeJSON(w, 500, map[string]string{"message": "Could not save catalog"})
				return
			}
			writeJSON(w, 200, map[string]any{"data": updated})
			return
		}
		writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"message": "Method not allowed"})
		return
	}
	writeJSON(w, http.StatusNotFound, map[string]string{"message": "Service not found"})
}

func decodeBody(r *http.Request, target any) error {
	if strings.HasPrefix(r.Header.Get("Content-Type"), "multipart/form-data") {
		if err := r.ParseMultipartForm(6 << 20); err != nil {
			return err
		}
		values := r.MultipartForm.Value
		var item service
		item.Name = first(values["name"])
		item.Unit = first(values["unit"])
		item.Category = optional(first(values["category"]))
		item.Description = optional(first(values["description"]))
		item.Details = optional(first(values["details"]))
		item.Price, _ = strconv.ParseFloat(first(values["price"]), 64)
		item.Available = first(values["available"]) == "1" || first(values["available"]) == "true"
		item.Metadata = make(map[string]any)
		for key, entries := range values {
			if strings.HasPrefix(key, "metadata[") && strings.HasSuffix(key, "]") && len(entries) > 0 {
				item.Metadata[strings.TrimSuffix(strings.TrimPrefix(key, "metadata["), "]")] = entries[0]
			}
		}
		if file, header, err := r.FormFile("image"); err == nil {
			defer file.Close()
			if header.Size > 5<<20 {
				return errors.New("image exceeds 5 MB")
			}
			ext := strings.ToLower(filepath.Ext(filepath.Base(header.Filename)))
			if ext != ".png" && ext != ".jpg" && ext != ".jpeg" && ext != ".webp" && ext != ".gif" {
				return errors.New("unsupported image type")
			}
			name := fmt.Sprintf("service_%d%s", time.Now().UnixNano(), ext)
			directory := filepath.Join("storage", "organizer-services")
			if err := os.MkdirAll(directory, 0755); err != nil {
				return err
			}
			out, err := os.Create(filepath.Join(directory, name))
			if err != nil {
				return err
			}
			_, copyErr := io.Copy(out, io.LimitReader(file, 5<<20+1))
			closeErr := out.Close()
			if copyErr != nil {
				return copyErr
			}
			if closeErr != nil {
				return closeErr
			}
			item.ImageURL = optional("/storage/organizer-services/" + name)
		}
		encoded, err := json.Marshal(item)
		if err != nil {
			return err
		}
		return json.Unmarshal(encoded, target)
	}
	decoder := json.NewDecoder(io.LimitReader(r.Body, 1<<20))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(target); err != nil {
		return err
	}
	var extra any
	if err := decoder.Decode(&extra); !errors.Is(err, io.EOF) {
		return errors.New("request must contain one JSON value")
	}
	return nil
}

func first(values []string) string {
	if len(values) == 0 {
		return ""
	}
	return values[0]
}
func optional(value string) *string {
	if value == "" {
		return nil
	}
	return &value
}

func (s *catalogStore) persist() error {
	if err := os.MkdirAll(filepath.Dir(s.path), 0755); err != nil {
		return err
	}
	data, err := json.MarshalIndent(s.items, "", "  ")
	if err != nil {
		return err
	}
	tmp := s.path + ".tmp"
	if err := os.WriteFile(tmp, data, 0600); err != nil {
		return err
	}
	return os.Rename(tmp, s.path)
}
