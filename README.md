# HomeSafe Checklist

**Domain:** Home Management  
**Department:** Computer Science (CS)  
**Mentor:** Dr. T. DEEPA  
**Target Platform:** Android  
**Framework:** React Native + Expo (Expo Router)  
**Language:** JavaScript & JSX  

## Overview

HomeSafe Checklist is a mobile application designed to help households manage home safety inspections, scheduled maintenance audits, hazard alerts, and compliance reports.

## Project Structure

```text
app/                # Expo Router entry points and tab navigation
src/
  components/       # Reusable UI components (AppButton, AppCard, AppHeader, etc.)
  screens/          # Screen implementations for Home, Audits, Alerts, Reports, Profile
  constants/        # Theme, colors, typography, and spacing tokens
  navigation/       # Navigation helpers
  database/         # Local storage / database layer (upcoming modules)
  services/         # Business logic and services
  hooks/            # Custom React hooks
  context/          # React context providers
  utils/            # Utility functions
  styles/           # Shared stylesheet helpers
assets/             # Static assets and screenshots
docs/               # Documentation
tests/              # Jest unit & component tests
```

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the Expo development server:
   ```bash
   npx expo start
   ```
3. Press `a` to open on Android emulator or scan the QR code with **Expo Go** on an Android device.

## Validation Commands

- Lint: `npm run lint`
- Tests: `npm test`
- Expo config check: `npx expo config --type public`

## Module 02: Authentication & Onboarding

- **Offline-First Local Auth:** Credentials are salted and hashed with SHA-256 (`expo-crypto`) and stored in `expo-secure-store`. Plain-text passwords are never stored.
- **Session Persistence:** Active sessions are restored automatically on app launch via `AuthContext` and `app/_layout.jsx`.
- **Household Setup:** Users configure their household name, optional address, type, and member count before accessing the main tabs.

## Module 14: Settings, Household Management & Data Control

- **Household Members:** Add, edit, and remove household members with roles and contact details in SQLite (`HouseholdMembers`).
- **Preferences:** Notification, reminder, and theme preferences persisted locally.
- **Backup & Restore:** Export household data and inspection history as JSON (excluding password hashes) and restore from validated backup files.

