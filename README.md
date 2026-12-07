# Vistula Task Manager Extended

- **Student ID:** 73484
- **Live application:** https://vistula-team-project-73484.github.io/vistula-task-manager-extended/
- **Statistics page:** https://vistula-team-project-73484.github.io/vistula-task-manager-extended/statistics.html
- **info.json:** https://vistula-team-project-73484.github.io/vistula-task-manager-extended/info.json

## Course
Team Project – IT, Advanced Assignment – Task Manager & Team Collaboration

## Database structure
SQL is in `database.sql`.

| Table | Column | Type | Notes |
|---|---|---|---|
| categories | id | BIGINT | Primary key, generated |
| categories | name | TEXT | Required |
| tasks | id | BIGINT | Primary key, generated |
| tasks | title | TEXT | Required |
| tasks | description | TEXT | Optional |
| tasks | completed | BOOLEAN | Default false |
| tasks | category_id | BIGINT | Foreign key -> categories.id |

## Relationship
One-to-many: one category can contain many tasks, and each task belongs to one category through `tasks.category_id -> categories.id` (`ON DELETE SET NULL`).

## Example REST requests
Base: `https://wawtqzvsdpmxtjzcjijt.supabase.co/rest/v1` (headers `apikey` and `Authorization: Bearer sb_publishable_as9L5X0CYSf2kq349AvRNg_Yf53j4DM`)

| Method | Endpoint |
|---|---|
| GET | `/categories?select=*` |
| POST | `/categories` body `{"name":"University"}` |
| GET | `/tasks?select=*,categories(name)` |
| GET | `/tasks?category_id=eq.1` |
| GET | `/tasks?completed=eq.false` |
| PATCH | `/tasks?id=eq.1` body `{"category_id":2}` |

## Pull Requests
- Statistics page in this repo (partner): PASTE_PR_LINK
- Equivalent statistics page in partner's repo (me): PASTE_PR_LINK
