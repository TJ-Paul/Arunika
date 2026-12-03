# Arunika

Arunika is a national healthcare platform for Bangladesh. The long-term goal is to bring hospitals, doctors, diagnostic centres, pharmacies, patient health records and maternal and child care together in one place. This repository holds the first working prototype, which covers **Phase A: the National Healthcare Network**.

## What the prototype does

A patient can browse a directory of hospitals, clinics and medical centres, and narrow it down by division, district, department, ownership or whether the place has an emergency unit. Each hospital page lists its facilities, the current status of every department and the doctors who practise there.

The doctor directory shows each specialist's BMDC registration number, qualifications, experience and every chamber they sit at, along with the fee and weekly schedule for that chamber. The diagnostic directory lists labs and imaging centres with the tests they offer, their published prices and how long reports usually take.

From a single local profile, a patient can book an appointment with any listed doctor at any of their chambers. Open time slots are calculated from the doctor's schedule for the next seven days, and the app stops the same slot from being booked twice. Bookings can be viewed and cancelled from the My Appointments page.

The availability page answers the question "where can I get this?" Pick a specialty to see which hospitals run that department and which doctors have the earliest free slot, or pick a test to see which centres perform it and at what price. The compare page puts up to three hospitals, doctors or diagnostic centres side by side.

Search filters are kept in the page URL, so a search such as `/doctors?district=Chattogram&specialty=nephrology` can be bookmarked or shared.

All hospitals, doctors, centres and prices in this repository are **fictional sample data**. The prototype is not for real medical use.

## Running it

You need Node.js installed. From the project folder, install the dependencies once:

```bash
npm install
```

Then start the app and open http://localhost:5173 in your browser:

```bash
npm run dev
```

To run the unit tests:

```bash
npm test
```

To type-check and make a production build:

```bash
npm run build
```

There is no server or database yet. The directory data is bundled with the app, and your profile and appointments are saved in your browser's local storage, so they stay on your device.

## How the code is organised

The app is written in TypeScript with React and Vite. Everything lives under `src/`, and data always flows in one direction: a page calls a service, and the service calls a repository. Pages never read or write storage directly.

`src/domain/` holds the core data types and pure business rules, such as how a doctor's weekly schedule becomes bookable time slots. Nothing in this folder knows about React or storage, which keeps it easy to test and easy to move to a server later.

`src/data/seed/` contains the sample hospitals, doctors, specialties and diagnostic centres.

`src/services/` contains the application logic. `directoryService` handles search and filtering, `appointmentService` handles slots, booking and cancellation, and `availabilityService` answers the availability questions. The `repositories/` folder inside it defines, in `contracts.ts`, the interfaces every data source must follow, and `repositories/local/` holds today's implementations based on the sample data and local storage. `container.ts` is where repositories are connected to services.

`src/app/` sets up the routes and the shared state used across pages: reference data, the current patient profile and the compare selection. `src/components/` has small shared UI pieces, and `src/features/` has one folder per feature containing its pages. `src/lib/` has small helpers for formatting and searching.

Styling is deliberately minimal for now. The visual design will come in a later phase.

## What comes next

When a backend is ready, the plan is to write new repository implementations that call the API, following the same interfaces in `contracts.ts`, and switch them in `container.ts`. The services, pages and tests should not need to change.

New modules from the roadmap, such as symptom-based doctor suggestions, the NID-verified digital health identity, e-prescriptions, the pharmacy network, blood donation and maternal and child care, can each be added the same way: new types in `domain/`, a contract and a service in `services/`, a folder in `features/`, and routes in `src/app/App.tsx`. The symptom-based suggestion in particular can reuse the existing doctor search by specialty, hospital and district, so it only needs to map a patient's symptoms to the right specialty.
