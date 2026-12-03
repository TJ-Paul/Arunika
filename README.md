# Arunika — Phase A prototype

National Healthcare Network: find, compare and book healthcare across Bangladesh.
Runs fully on your machine — no server or database yet. **All data is fictional sample data.**

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (scheduling + booking rules)
npm run build      # type-check + production build
```

## Phase A features

| Feature | Where |
| --- | --- |
| Verified Hospital Directory | `/hospitals` — filter by division, district, department, type, ownership, emergency |
| Specialist Doctor Directory | `/doctors` — BMDC no., degrees, experience, chambers, fees, weekly schedule |
| Diagnostic Centre Directory | `/diagnostics` — tests, published prices, report time |
| Unified Appointment System | `/book/:doctorId`, `/appointments` — one profile, any doctor/chamber; double-booking prevented |
| Service Availability | `/availability` — department status, doctors' next free slot, which labs do a test |
| Service Comparison | `/compare` — up to 3 hospitals / doctors / labs side by side |

Filters live in the URL, so any search (e.g. `/doctors?district=Chattogram&specialty=nephrology`) can be bookmarked or shared.

## Architecture

```
src/
  domain/          Pure types + business rules (no React, no storage). e.g. slot generation
  data/seed/       Sample hospitals, doctors, diagnostic centres
  services/
    repositories/
      contracts.ts       Interfaces for every data source  ← the swap point
      local/             Today's implementations (seed data + localStorage)
    directoryService     Search/filter logic
    appointmentService   Slots, booking, cancel
    availabilityService  "Where can I get X?" queries
    container.ts         Wires repositories → services (composition root)
  app/             App shell, routes, global contexts (lookups, profile, compare)
  components/      Shared UI building blocks (intentionally plain)
  features/        One folder per feature: pages only, they call `services`
  lib/             Small helpers (formatting, search, ids)
```

Data flows one way: **page → service → repository**. Pages never touch storage directly.

### Moving to a real backend later

1. Write `services/repositories/http/*` implementing the interfaces in `contracts.ts`.
2. Switch them in `services/container.ts`.

Services, pages and tests stay unchanged. Filtering in `directoryService` maps directly to API query params when it moves server-side.

### Adding a future module (e.g. symptom → doctor suggestion, Health ID, Pharmacy)

- New types in `domain/`, a contract in `repositories/contracts.ts`, a service, a `features/<module>/` folder, and routes in `app/App.tsx`.
- The symptom-based suggestion can reuse `directoryService.searchDoctors({ specialtyId, district, hospitalId })` and `availabilityService.bySpecialty` — it only needs to map symptoms → specialty.
- `ProfileContext` is the single place to replace the local profile with NID-verified identity (Phase B).
