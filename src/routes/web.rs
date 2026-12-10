use axum::body::Body;
use laravel::http::Response;
use laravel::http::middleware::PreventRequestForgery;
use laravel::prelude::*;
use std::path::{Component, Path, PathBuf};
use std::env;

use crate::http::handlers::spa;

fn safe_public_path(uri_path: &str) -> Option<PathBuf> {
    let trimmed = uri_path.trim_start_matches('/');
    if trimmed.is_empty() {
        return None;
    }
    let mut full = PathBuf::from("public");
    for comp in Path::new(trimmed).components() {
        match comp {
            Component::Normal(part) => full.push(part),
            _ => return None,
        }
    }
    if full.is_file() { Some(full) } else { None }
}

fn content_type_for(path: &Path) -> &'static str {
    match path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase()
        .as_str()
    {
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "ico" => "image/x-icon",
        "wav" => "audio/wav",
        "mp3" => "audio/mpeg",
        "js" => "application/javascript",
        "css" => "text/css",
        "json" | "webmanifest" => "application/json",
        "txt" => "text/plain; charset=utf-8",
        _ => "application/octet-stream",
    }
}

async fn proxy_storage(req: Request) -> Response {
    let path_and_query = req.uri().path_and_query().map(|pq| pq.as_str()).unwrap_or("/storage");

    if let Some(local_file) = safe_public_path(req.uri().path()) {
        if let Ok(bytes) = tokio::fs::read(&local_file).await {
            if let Ok(resp) = http::Response::builder()
                .status(StatusCode::OK)
                .header("content-type", content_type_for(&local_file))
                .body(Body::from(bytes))
            {
                return Response::from_http(resp);
            }
        }
    }

    let api_base = env::var("GO_API_URL").unwrap_or_else(|_| "http://localhost:8124".to_string());
    let target_url = format!("{}{}", api_base.trim_end_matches('/'), path_and_query);
    match reqwest::get(&target_url).await {
        Ok(upstream) => {
            let status = StatusCode::from_u16(upstream.status().as_u16()).unwrap_or(StatusCode::OK);
            let mut builder = http::Response::builder().status(status);
            if let Some(ct) = upstream.headers().get("content-type") {
                if let Ok(v) = http::HeaderValue::from_bytes(ct.as_bytes()) {
                    builder = builder.header("content-type", v);
                }
            }
            let bytes = upstream.bytes().await.unwrap_or_default();
            let http_resp = builder
                .body(Body::from(bytes))
                .unwrap_or_else(|_| http::Response::new(Body::empty()));
            Response::from_http(http_resp)
        }
        Err(_) => Response::new("File not found").with_status(StatusCode::NOT_FOUND),
    }
}

async fn web_entry(req: Request) -> Response {
    if let Some(local_file) = safe_public_path(req.uri().path()) {
        if let Ok(bytes) = tokio::fs::read(&local_file).await {
            if let Ok(resp) = http::Response::builder()
                .status(StatusCode::OK)
                .header("content-type", content_type_for(&local_file))
                .body(Body::from(bytes))
            {
                return Response::from_http(resp);
            }
        }
    }

    spa::index().await.into_response()
}

pub fn routes(route: &mut Router) {
    route.get("/storage/{*path}", proxy_storage);
    route.get("/", spa::index);
    route.get("/{*path}", web_entry);

    route.fallback(web_entry).without_middleware::<PreventRequestForgery>();
}
