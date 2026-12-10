use axum::body::{Body, to_bytes};
use laravel::http::Response;
use laravel::prelude::*;

use std::env;

async fn proxy_to_docker(req: Request) -> Response {
    let http_req = req.into_http();
    let (parts, body) = http_req.into_parts();

    let path_and_query = parts.uri.path_and_query().map(|pq| pq.as_str()).unwrap_or("/api");

    let api_base = env::var("GO_API_URL").unwrap_or_else(|_| "http://localhost:8124".to_string());
    let target_url = format!("{}{}", api_base.trim_end_matches('/'), path_and_query);

    let body_bytes = match to_bytes(body, 50 * 1024 * 1024).await {
        Ok(b) => b,
        Err(_) => {
            return Response::new("Failed to read request body").with_status(StatusCode::BAD_REQUEST);
        }
    };

    let client = reqwest::Client::new();
    let method = reqwest::Method::from_bytes(parts.method.as_str().as_bytes()).unwrap_or(reqwest::Method::GET);

    let mut proxy_req = client.request(method, &target_url);

    for (name, value) in &parts.headers {
        let key = name.as_str();
        if key.eq_ignore_ascii_case("host") || key.eq_ignore_ascii_case("content-length") {
            continue;
        }
        if let Ok(v) = reqwest::header::HeaderValue::from_bytes(value.as_bytes()) {
            proxy_req = proxy_req.header(key, v);
        }
    }

    proxy_req = proxy_req.body(body_bytes);

    match proxy_req.send().await {
        Ok(upstream) => {
            let status = StatusCode::from_u16(upstream.status().as_u16()).unwrap_or(StatusCode::OK);
            let mut builder = http::Response::builder().status(status);

            for (name, value) in upstream.headers() {
                let key = name.as_str();
                if key.eq_ignore_ascii_case("transfer-encoding") || key.eq_ignore_ascii_case("content-length") {
                    continue;
                }
                if let Ok(v) = http::HeaderValue::from_bytes(value.as_bytes()) {
                    builder = builder.header(key, v);
                }
            }

            let resp_bytes = upstream.bytes().await.unwrap_or_default();
            let http_resp = builder
                .body(Body::from(resp_bytes))
                .unwrap_or_else(|_| http::Response::new(Body::empty()));

            Response::from_http(http_resp)
        }
        Err(err) => Response::new(format!("Go API error: {}", err)).with_status(StatusCode::BAD_GATEWAY),
    }
}

pub fn routes(route: &mut Router) {
    route.get("/{*path}", proxy_to_docker);
    route.post("/{*path}", proxy_to_docker);
    route.put("/{*path}", proxy_to_docker);
    route.patch("/{*path}", proxy_to_docker);
    route.delete("/{*path}", proxy_to_docker);
    route.options("/{*path}", proxy_to_docker);

    route.fallback(proxy_to_docker);
}
