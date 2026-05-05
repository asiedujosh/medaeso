# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# First-time setup (install deps, generate key, migrate, build assets)
composer run setup

# Start full dev environment (Laravel server + queue + pail logs + Vite)
composer run dev

# Run all tests
composer run test
# or
php artisan test

# Run a single test
php artisan test --filter=ExampleTest

# Code formatting (Laravel Pint)
./vendor/bin/pint

# Database migrations
php artisan migrate
php artisan migrate:fresh --seed

# Create storage symlink (required for product image serving)
php artisan storage:link
```

## Environment Variables

Copy `.env.example` to `.env` and add these beyond the defaults:

```
HUBTEL_API_KEY=
HUBTEL_API_ID=
HUBTEL_POS_SALES_ID=
HUBTEL_CALLBACK_URL=
```

`config/services.php` maps these under the `hubtel` key. `HUBTEL_API_ID` maps to `services.hubtel.secret` (used as the Basic Auth username) and `HUBTEL_API_KEY` maps to `services.hubtel.key` (password).

## Architecture Overview

This is a **Laravel 12 REST API** for a Ghanaian fintech savings/installment platform. It integrates with **Hubtel** for Mobile Money (MoMo) direct-debit pre-approvals (Ghana MTN and Vodafone/Telecel).

### Core Domain

**Two financial flows run in parallel:**

1. **Savings Plans** — clients contribute scheduled amounts toward an investment goal
   - `InitiateClientModel` → `PlanModel` → `PlanTransactionsModel`

2. **Product Installment Plans** — clients pay for products on a schedule via MoMo
   - `InitiateClientModel` → `ProductTransactionModel` → `ProductTransactionDetailsModel`

Both flows share the same MoMo pre-approval infrastructure (Hubtel).

### Entity Relationships

```
User (staff/merchant)
  └── has many InitiateClientModel (the end-customers)
        ├── has many PlanModel (savings plans)
        │     └── has many PlanTransactionsModel (deduction records)
        └── has many ProductTransactionModel (product installment plans)
              └── has many ProductTransactionDetailsModel (deduction records)

ProductModel (catalog) → referenced by ProductTransactionModel
PackageModel            → standalone subscription packages
CategoryModel           → product categories
RoleModel               → user role definitions
```

### Hubtel Pre-Approval Flow

All MoMo deductions require a one-time pre-approval per customer phone number:

1. **Initiate** (`POST /initiate`) — calls Hubtel API, stores record with `status=pending_otp` or `pending_ussd`
2. **Verify OTP** (`POST /verify`) — submits OTP to Hubtel, sets `status=active`
3. **Callback** (`POST /callbacks/hubtel/preapproval`) — Hubtel posts approval result; `HubtelCallbackController` updates status to `approved` or `failed`

Phone numbers are normalized to `233XXXXXXXXX` format before any Hubtel API call. The `formatted_number` column stores this; `phone_number` stores the original.

### Test/Simulation Endpoints

Several endpoints bypass real Hubtel calls for local development:
- `POST /test-initiate-otp` and `POST /test-initiate-ussd` — simulate initiation and auto-trigger local callback
- `POST /test-verify` — simulates OTP verification
- `fakeChargePlan()` / `fakeChargeProduct()` — create `pending` transactions without calling Hubtel

`PlanController::manualTriggerDeductions()` (`POST /plans/trigger-deductions`) simulates the scheduled deduction job that would normally run via a cron.

### Authentication

Laravel Sanctum is used for token auth. Currently **only `POST /logout` is behind `auth:sanctum`** — all other routes are public. The `User` model uses `user_name` and `phone_number` instead of `email`.

### File Storage

Product images are stored via Laravel's `public` disk under `storage/app/public/products/`. Run `php artisan storage:link` to expose them at `public/storage/`.

### Key Quirks

- `POST /products/{id}` is used for updates (not `PUT`/`PATCH`) to support multipart form data with image uploads.
- `PlanModel` appends `total_paid` and `balance_remaining` computed attributes via Eloquent accessors.
- The `delete_deactivated_user` guard logic is commented out — deletion is currently unrestricted.
- `calculateSinglePeriodStats` is duplicated in both `PlanController` and `ProductController`.
