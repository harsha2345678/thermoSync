# ThermoSync — Smart Cold-Chain Intelligence & Reefer Fleet Aggregation Platform

## Project Introduction
ThermoSync is a responsive React frontend web application designed for refrigerated logistics, perishable cargo shippers, fleet operators, and platform administrators. It enables shippers to discover calibrated reefer trucks, book temperature-controlled corridors, and monitor simulated GPS and chamber thermal telemetry.

## Features
- **Public Landing Experience**: Cold-chain hero overview, live simulated corridor snapshot, platform capabilities, and dispatch workflow.
- **Role-Based Authentication Demo**: Shared Login and dynamic Sign Up flows for **Customer (Shipper)**, **Truck Owner (Fleet Operator)**, and **Platform Admin**, including 1-click demo login buttons.
- **Customer Portal**: Shipper KPI dashboard, reefer search & thermal band filtering, interactive booking modal, shipment history, and simulated live GPS + chamber temperature monitoring.
- **Truck Owner Portal**: Fleet KPI overview, Add/Edit reefer truck management, booking request approval/rejection workflow, and active delivery status updates.
- **Admin Control Tower**: Global telemetry map, reefer fleet compliance verification, user account status toggles, and thermal excursion alert resolution.

## Technology Stack
- **React 18** + **Vite**
- **JavaScript (ES2022+)**
- **Tailwind CSS**
- **React Router DOM v6**
- **Lucide React Icons**

## Folder Structure
```text
ThermoSync/
├── public/
│   └── favicon.svg
├── src/
│   ├── assets/
│   ├── components/
│   ├── data/
│   ├── hooks/
│   ├── layouts/
│   ├── pages/
│   │   ├── Home/
│   │   ├── Auth/
│   │   ├── Customer/
│   │   ├── TruckOwner/
│   │   └── Admin/
│   ├── routes/
│   ├── utils/
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
└── README.md
```

## Installation & Running Locally
1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Start the local development server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.
3. **Create a production build**:
   ```bash
   npm run build
   ```

## Demo Login Instructions
Navigate to `/login` and click any of the three 1-click role buttons:
- **Customer**: `customer@thermosync.demo`
- **Truck Owner**: `owner@thermosync.demo`
- **Admin**: `admin@thermosync.demo`

## Available Routes
- `/` — Public Landing Page
- `/login` & `/signup` — Authentication & Role Registration
- `/customer`, `/customer/find-trucks`, `/customer/tracking`, `/customer/bookings` — Customer Module
- `/owner`, `/owner/trucks`, `/owner/requests`, `/owner/deliveries` — Truck Owner Module
- `/admin`, `/admin/management`, `/admin/monitoring` — Admin Module

## Mock Data & Limitations
- All fleet records, bookings, GPS coordinates, and chamber temperatures are **simulated frontend mock data** persisted in browser `localStorage` (resettable anytime via the sidebar **Reset Demo Data** button).
- No live IoT hardware sensors, real GPS transponders, or backend authentication servers are connected in this frontend release.

## Future Backend Integration Requirements
- REST/GraphQL API with JWT/OAuth2 role-based access control.
- WebSocket / MQTT ingestion pipeline for real Thermo King & Carrier IoT telemetry streams.
- Mapbox GL / Google Maps SDK integration for live turn-by-turn routing.
