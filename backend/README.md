# Maplewood Library — Django REST Backend

A Django REST Framework + PostgreSQL backend for the library management system.
The React frontend in the parent directory talks to these endpoints.

## Stack

- Python 3.11+
- Django 5.x
- Django REST Framework
- PostgreSQL 14+
- django-cors-headers (so the React app at `http://localhost:5173` / `:8080` can call the API)

## Project layout

```
backend/
├── manage.py
├── requirements.txt
├── .env.example
├── library_project/        # Django project (settings, urls, wsgi)
│   ├── __init__.py
│   ├── settings.py
│   ├── urls.py
│   └── wsgi.py
└── library/                # Django app: models, serializers, views, urls
    ├── __init__.py
    ├── apps.py
    ├── models.py
    ├── serializers.py
    ├── views.py
    ├── urls.py
    └── admin.py
```

## Quick start

### 1. PostgreSQL

Either install Postgres locally or run it in Docker:

```bash
docker run --name library-pg \
  -e POSTGRES_USER=library \
  -e POSTGRES_PASSWORD=library \
  -e POSTGRES_DB=library \
  -p 5432:5432 -d postgres:16
```

### 2. Python environment

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Environment variables

```bash
cp .env.example .env
# Edit .env if your Postgres credentials differ.
```

`.env` keys:

| Key             | Purpose                                  | Default                                         |
| --------------- | ---------------------------------------- | ----------------------------------------------- |
| `SECRET_KEY`    | Django secret key                        | `dev-insecure-change-me`                        |
| `DEBUG`         | Debug mode (`True`/`False`)              | `True`                                          |
| `DATABASE_URL`  | Postgres URL                             | `postgres://library:library@localhost:5432/library` |
| `CORS_ORIGINS`  | Comma-separated allowed frontend origins | `http://localhost:5173,http://localhost:8080`   |

### 4. Migrate and run

```bash
python manage.py migrate
python manage.py createsuperuser   # optional, for /admin
python manage.py runserver 0.0.0.0:8000
```

The API is now at `http://localhost:8000/api/`.

## API endpoints

All endpoints return JSON. Routes are mounted under `/api/`.

### Books

| Method | Path                  | Description           |
| ------ | --------------------- | --------------------- |
| GET    | `/api/books/`         | List books            |
| POST   | `/api/books/`         | Create book           |
| GET    | `/api/books/{id}/`    | Retrieve book         |
| PATCH  | `/api/books/{id}/`    | Update book           |
| DELETE | `/api/books/{id}/`    | Delete book           |

Book payload:

```json
{
  "title": "Pachinko",
  "author": "Min Jin Lee",
  "isbn": "9781455563937",
  "copies_total": 2
}
```

`copies_available` is managed by the server.

### Members

| Method | Path                            | Description                            |
| ------ | ------------------------------- | -------------------------------------- |
| GET    | `/api/members/`                 | List members                           |
| POST   | `/api/members/`                 | Create member                          |
| GET    | `/api/members/{id}/`            | Retrieve member                        |
| PATCH  | `/api/members/{id}/`            | Update member                          |
| DELETE | `/api/members/{id}/`            | Delete member                          |
| GET    | `/api/members/{id}/loans/`      | Active loans for this member           |

Member payload:

```json
{ "name": "Ada Lovelace", "email": "ada@example.com", "phone": "555-0101" }
```

### Loans

| Method | Path                          | Description                              |
| ------ | ----------------------------- | ---------------------------------------- |
| GET    | `/api/loans/`                 | List all loans (filter `?active=true`)   |
| POST   | `/api/loans/borrow/`          | Record a borrowing                       |
| POST   | `/api/loans/{id}/return/`     | Mark a loan returned                     |

Borrow payload:

```json
{ "book": "<book-uuid>", "member": "<member-uuid>" }
```

The server atomically decrements `copies_available` and rejects the request
with HTTP 400 if no copies are available.

## Database schema

Three tables: `library_book`, `library_member`, `library_loan`. UUID primary
keys; loans reference books and members via FK with `ON DELETE PROTECT` so
you cannot delete a book or member with outstanding loans.

See `library/models.py` for the canonical definition. Run `python manage.py
sqlmigrate library 0001` to print the exact `CREATE TABLE` SQL.

## Wiring the React frontend

The React app currently uses a localStorage demo layer (`src/lib/library-store.ts`).
To point it at this backend:

1. Set `VITE_API_URL=http://localhost:8000/api` in the frontend `.env`.
2. Replace the body of each method in `src/lib/library-store.ts` with `fetch`
   calls to the endpoints above. The function signatures already match.

## Tests

```bash
python manage.py test
```
