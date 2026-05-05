# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**MedayeSo** (branded "Medaeso") is a React Native microfinance/financial services mobile app. It manages customer savings plans, products, staff, and client onboarding with OTP/USSD verification. Targets Android and iOS.

- React Native 0.83.1, React 19.2.0, Node >= 20

## Commands

```bash
npm start           # Start Metro bundler (port 8081)
npm run android     # Build and run on Android emulator/device
npm run ios         # Build and run on iOS simulator (macOS only)
npm run lint        # ESLint (extends @react-native)
npm test            # Jest tests (react-native preset)

# Android production build
cd android && ./gradlew assembleRelease
```

## Architecture

### Entry Point & Provider Composition

`index.js` wraps the app in **6 nested Context providers** (order matters for dependency):

```
AuthApiDataProvider
  └── StaffApiDataProvider
        └── ProductApiDataProvider
              └── PackageApiDataProvider
                    └── InitiateApiDataProvider
                          └── ServiceApiDataProvider
                                └── App component
```

`App.js` is the Stack Navigator root. Auth state from `AuthApiDataProvider` drives conditional routing:
- `authLoading=true` → shows `AuthLoadingScreen` (checks Keychain for stored token)
- `isAuthenticated=true` → Dashboard is initial screen + all authenticated routes available
- `isAuthenticated=false` → Home (login/signup) is initial screen

### State Management

**No Redux.** All state lives in React Context API. Each context domain follows a two-file pattern:

| File | Role |
|------|------|
| `context/{domain}/{domain}_context_api.js` | Context object, Provider component, state + method definitions |
| `context/{domain}/{domain}.js` | Raw API call functions (axios) imported by the provider |

The 6 context domains and their responsibility:
- **auth** — authentication, JWT token, user info; stores in device Keychain via `react-native-keychain`
- **staff** — staff list with associated client data
- **product** — product catalog, categories, product transactions
- **package** — package configuration (auto-fetches on mount)
- **initiate** — customer pre-approval: OTP/USSD verification flow, user activation/deactivation
- **services** — savings/service plans and transaction history

### Navigation

Uses React Navigation Stack. All 16 screens are registered in `App.js`. The authenticated screens are conditionally shown based on `isAuthenticated`. Navigation libraries in use: `@react-navigation/stack`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`, `@react-navigation/drawer`.

### Key Files

| Path | Purpose |
|------|---------|
| `index.js` | App entry, provider nesting |
| `App.js` | Stack navigator + auth-gated routing |
| `constants/constant.js` | `URL` (production) and `URL_LOCAL` API base URLs |
| `utils/auth-storage.js` | Keychain helpers: `storeAuthData`, `getAuthData`, `removeAuthData` |
| `components/header.js` | Shared top navbar with logout and notifications |

### Pages (screens)

All screen components live in `pages/`. Key screens:
- `auth_check.js` — loading screen that checks Keychain on app start
- `home.js` — login/sign-up
- `dashboard.js` — main grid with 6 service cards + transaction history + add-client modal
- `saving_form.js` — create a savings/service plan
- `package_settings.js` — configure packages

### Styling

All styling uses `StyleSheet.create()` inline — no CSS-in-JS framework.

### Icons & UI

`lucide-react-native` is the primary icon library. Toast notifications via `react-native-toast-message`. Secure auth token storage via `react-native-keychain` (not AsyncStorage).
