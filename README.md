# Medora

A Lajjertek hospital management portfolio project for Ghana.

The reception dashboard covers patient registration, appointment booking and a daily clinical schedule.

Use fictional data only. Do not commit real patient details, medical records or credentials.

![Medora schedule](docs/schedule-1360.jpg)

[Mobile layout](docs/schedule-375.jpg)

## Local setup

Use Node.js 24. Run these commands in the repository root.

```sh
npm ci
npm run build
npm test
npm start
```

Open http://127.0.0.1:3400. In Patients, register a fictional name and choose Book visit. Select a clinician and half-hour slot. The schedule lets reception check patients in, complete visits or cancel bookings. Appointment times use Ghana time (GMT).

React and Express use local SQLite storage in medora.sqlite. Tests use an isolated in-memory database. This demo has no authentication or clinical data safeguards. Keep it local and use synthetic data exclusively.

Select a clinician card to filter the schedule. The booking grid disables slots already taken by either the patient or clinician. Times reflect the simulated clinic day.
