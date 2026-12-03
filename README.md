# Arunika

Arunika is a national healthcare platform for Bangladesh. The long-term goal is to bring hospitals, doctors, diagnostic centres, pharmacies, patient health records and maternal and child care together in one place. This repository holds the first working prototype. It covers the National Healthcare Network, a Mother & Baby module, a map of nearby care, and emergency help. Everything runs in the browser; there is no server, database or AI code yet.

## What the prototype does

A patient can browse a directory of hospitals, clinics and medical centres, and narrow it down by division, district, department, ownership or whether the place has an emergency unit. Each hospital page lists its facilities, the current status of every department and the doctors who practise there.

The doctor directory shows each specialist's BMDC registration number, qualifications, experience and every chamber they sit at, along with the fee and weekly schedule for that chamber. The diagnostic directory lists labs and imaging centres with the tests they offer, their published prices and how long reports usually take.

From a single local profile, a patient can book an appointment with any listed doctor at any of their chambers. Open time slots are calculated from the doctor's schedule for the next seven days, and the app stops the same slot from being booked twice. Bookings can be viewed and cancelled from the My Appointments page.

The availability page answers the question "where can I get this?" Pick a specialty to see which hospitals run that department and which doctors have the earliest free slot, or pick a test to see which centres perform it and at what price. The compare page puts up to three hospitals, doctors or diagnostic centres side by side.

The Mother & Baby module follows a pregnancy week by week. A mother enters the first day of her last period (or the due date from her doctor) and sees her current week, trimester and due date, and the eight antenatal checkups recommended by WHO, each marked done, due, missed or upcoming. She can log each checkup's blood pressure, weight and haemoglobin. Readings at or above 140/90, or haemoglobin below 11 g/dL, are flagged with a plain instruction to contact a doctor, and very high blood pressure links straight to the nearest hospital. These are fixed medical thresholds, not AI and not a diagnosis. When the baby is born, the pregnancy is closed and the baby is added, linked to the mother's record. Each child has the Bangladesh EPI vaccine schedule with due and overdue doses, and a growth chart that plots their weight against WHO reference lines. A bilingual danger-sign checklist for pregnancy and for newborns shows an urgent "go to hospital now" panel with emergency numbers as soon as any sign is ticked.

The Find Nearby page shows a map of Bangladesh with the area outside the country darkened and district and division borders drawn in. It can search around the user's own location, or around another place, for example a relative's home in another district, chosen by district, by address search or by tapping the map. The five closest places are pinned and numbered, and every place links to Google Maps for directions. Positions were looked up once from OpenStreetMap; places that could not be found by name are shown at their district centre and marked as approximate.

The Emergency page lists national helplines (999, 16263, 109, 333) as tap-to-call buttons and links to the nearest emergency hospital and the danger signs. The profile can hold blood group, allergies, conditions, medicines and an emergency contact, which make up a printable Health Card. The navigation and home page can be switched between English and Bangla.

Search filters are kept in the page URL, so a search such as `/doctors?district=Chattogram&specialty=nephrology` can be bookmarked or shared.

The directory mixes real and made-up data, and every item is labelled so the two are never confused. Real hospitals in all 64 districts and a set of real diagnostic centres are marked **Public listing**. Their names, addresses, phone numbers and websites come from public web sources, which are linked in `src/data/seed/publicDetails.ts` and `publicDiagnostics.ts`, but none of it has been confirmed by the facilities themselves. Every doctor is **Sample data**: names are invented, and BMDC numbers start with `S-` so they can never match a real registration. Prices are labelled **Published** when a real price list was found, **Estimated** when they are filler based on those real prices, and **Sample** when they belong to a fictional provider. The prototype is not for real medical use.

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

There is no server or database yet. The directory data is bundled with the app, and your profile, appointments and Mother & Baby records are saved in your browser's local storage, so they stay on your device. The map uses Esri's light-grey map tiles and OpenStreetMap's address search, both called directly from the browser.

Two one-off scripts in `scripts/` rebuild the map data: `npm run geocode` looks up coordinates for every facility, and `node scripts/prepare-boundaries.mjs` cleans the district and division boundary files in `public/geo/`.

## How the code is organised

The app is written in TypeScript with React and Vite. Everything lives under `src/`, and data always flows in one direction: a page calls a service, and the service calls a repository. Pages never read or write storage directly.

`src/domain/` holds the core data types and pure business rules, such as how a doctor's weekly schedule becomes bookable time slots. `src/domain/maternal/` holds the pregnancy dating, checkup schedule, blood-pressure rules, vaccine schedule, growth reference and danger signs, each with the medical source named at the top of the file. Nothing in this folder knows about React or storage, which keeps it easy to test and easy to move to a server later.

`src/data/seed/` contains the sample hospitals, doctors, specialties and diagnostic centres.

`src/services/` contains the application logic. `directoryService` handles search and filtering, `appointmentService` handles slots, booking and cancellation, and `availabilityService` answers the availability questions. The `repositories/` folder inside it defines, in `contracts.ts`, the interfaces every data source must follow, and `repositories/local/` holds today's implementations based on the sample data and local storage. `container.ts` is where repositories are connected to services.

`src/app/` sets up the routes and the shared state used across pages: reference data, the current patient profile and the compare selection. `src/components/` has small shared UI pieces, and `src/features/` has one folder per feature containing its pages. `src/lib/` has small helpers for formatting, dates, distances and searching. `src/i18n/` holds the English and Bangla text; the Bangla dictionary must have every key the English one has, or the build fails.

Styling is deliberately minimal for now. The visual design will come in a later phase.

## What comes next

When a backend is ready, the plan is to write new repository implementations that call the API, following the same interfaces in `contracts.ts`, and switch them in `container.ts`. The services, pages and tests should not need to change.

New modules from the roadmap, such as symptom-based doctor suggestions, the NID-verified digital health identity, e-prescriptions, the pharmacy network, blood donation can each be added the same way: new types in `domain/`, a contract and a service in `services/`, a folder in `features/`, and routes in `src/app/App.tsx`. The symptom-based suggestion in particular can reuse the existing doctor search by specialty, hospital and district, so it only needs to map a patient's symptoms to the right specialty.

The medical content (WHO checkup schedule, Bangladesh EPI vaccine schedule, WHO growth reference values, danger signs and their Bangla wording, helpline numbers) was written from published guidance and should be reviewed by a clinician before any real use.

## Data sources and credits

Hospital and diagnostic details come from public web pages linked in the seed files. Map positions come from OpenStreetMap via Nominatim. District and division boundaries come from geoBoundaries (CC0 and CC BY 3.0 IGO, Bangladesh Bureau of Statistics and OCHA ROAP). Map tiles are by Esri.

## Use of AI tools

The competition rules ask teams to list the AI tools they used. Most of the code and documentation in this repository was written with Claude Code (Anthropic's Claude), working from the team's instructions and reviewed by the team. Claude was also used to research public hospital contact details and published test prices on the web. The app itself contains no AI features yet.
