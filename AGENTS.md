# Laravel for Rust Application

This is a full-stack Laravel for Rust application with an Inertia + React + TypeScript + Tailwind frontend.

## Project Layout

- `src/app.rs` — Rust application configuration, routing, middleware, and database registration.
- `src/routes/` — Rust host page routes and `/api` gateway routes.
- `src/http/handlers/` — Rust host request handlers.
- `src/http/middleware/` — Rust middleware, including Inertia integration.
- `src/models/` and `database/` — Rust models, migrations, schema, and seeders.
- `backend/` — Go API module, migrated endpoints, and legacy API proxy.
- `frontend/src/` — React + TypeScript application, routes, components, and utilities.
- `frontend/data/` — Frontend static datasets.
- `resources/js/` — Inertia/Vite bridge into the React application.
- `resources/css/` and `resources/views/` — Host CSS and HTML shell.
- `tests/` — Rust feature and direct component tests.
## Commands

- Run tests: `cargo test` (filter by name, e.g. `cargo test posts`)
- Run app commands: `laravel <command>` (e.g. `laravel route:list`, `laravel list`, `laravel migrate`), or `cargo run -- <command>` if the `laravel` CLI is not installed
- Lint Rust: `cargo clippy --all-targets`
- Format Rust: `cargo fmt`
- Typecheck frontend: `npm run types:check`
- Lint/format frontend: `npm run check` / `npm run check:fix`
- Build frontend assets: `npm run build` (or `npm run build:ssr` for SSR)

## Conventions

- Check the installed framework docs first. Never guess Laravel for Rust APIs from Laravel PHP or other Rust frameworksâ€”use the `writing-laravel-rust-apps` skill to locate and read the exact Markdown docs for the installed `laravel-rust` version.
- Check sibling files before adding new code and match the application's existing patterns. Be disciplined about creating new foldersâ€”organize cleanly by domain, keep a model's factory and policy in the same file as the model, and group small sets of events or listeners together rather than splitting every type into its own file.
- Keep handlers lean and resource-oriented, using standard CRUD actions (`index`, `show`, `create`, `store`, `edit`, `update`, `destroy`). When an operation doesn't fit those verbs, create a focused sub-resource handler module rather than adding custom verb functions to an existing resource.
- Write expressive, direct, idiomatic Rust. Favor clear domain names, short cohesive functions, and shallow structure over layers of indirection (no speculative repositories or abstract wrappers). Use comments sparinglyâ€”only for a non-obvious *why*, never to narrate what the code does.
- Keep tests straightforward and focused on app behavior. Write HTTP feature tests (`app.get`, `app.post`, etc.) with subsystem fakes (`queue::fake`, `mail::fake`, etc.), and test jobs, listeners, and scheduled logic directly in their own test files. Verify changes with real tests rather than throwaway scripts, and do not test framework behavior itself.

## Skills

Load the relevant skill under `.agents/skills/` when working on these areas:

- `writing-laravel-rust-apps` â€” Locating version-matched framework docs, application structure, resource handlers, action functions, and Rust style.
- `database-and-models` â€” Models, typed queries, relationships, forward-only migrations, schema builder, and factories.
- `validation-and-input` â€” Typed request bodies (`Valid<T>`), query structs (`Query<T>`), authorization hooks, and custom rules.
- `auth-and-authorization` â€” Session/request authentication, auth pages, `#[policy]` structs, and permission checks.
- `queues-and-workflows` â€” Queued jobs, durable workflows, events, listeners, and scheduled tasks.
- `testing-laravel-rust-apps` â€” Writing feature tests, database/factory/seeder setup, faking subsystems, and testing jobs and scheduled code directly.
- `inertia-frontend` â€” Building Inertia v3 + React + TypeScript pages, forms, shared props, and Vite Plus assets.
