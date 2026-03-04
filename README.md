# README.md

## Refund Eligibility Calculation System

A full-stack system for calculating citizens’ eligibility for a monetary
 refund based on monthly incomes, annual refund requests, and a monthly
budget constraint. The project includes a **Citizen Portal** and a **Clerk Portal**.

## Tech Stack

* **Database:** SQL Server (tables, constraints, indexes, function, stored procedures)
* **Backend:** ASP.NET Core Web API + EF Core
* **Frontend:** React + Vite

---

## Core Business Rules

1. **One request per tax year:** A citizen can submit **only one** refund
 request per tax year.
2. **Minimum income records:** At least **6 monthly income records** must
 exist for the requested tax year.
3. **Progressive refund calculation (by brackets):**

   * Avg ≤ 5,000 → 15%
   * 5,000–8,000 → 10% (on the part above 5,000)
   * 8,000–9,000 → 5% (on the part above 8,000)
   * Avg > 9,000 → no refund
4. **Monthly budget:** Approval is allowed only if sufficient budget is
available for the current month.
5. **Concurrency safety:** Approval flow is handled atomically in the
 database (transaction + locks) to prevent double budget allocation.

---

## Database Setup (SQL Server)

### Run scripts in order

In SSMS, run the scripts in `sql/` in this exact order:

1. `00_create_db.sql` – creates `RefundSystemDb`
2. `01_schema.sql` – tables + constraints + TVP type
3. `02_indexes.sql` – unique indexes (including **one request per tax year**)
4. `03_functions.sql` – refund calculation function
5. `04_procedures.sql` – stored procedures
6. `05_seed.sql` *(optional)* – sample data
7. `99_checks.sql` *(optional)* – sanity checks

### What’s enforced in DB

* Unique citizen by `NationalId`
* Unique monthly income per `(CitizenId, TaxYear, TaxMonth)`
* **Unique refund request per `(CitizenId, TaxYear)`**
* Valid ranges via CHECK constraints (tax year, month, non-negative amounts)

---

## Backend Setup (ASP.NET Core)

### Configure connection string

Update `appsettings.json`:

```json
{
  "ConnectionStrings": {
    "RefundDb": "Server=YOUR_SERVER;Database=RefundSystemDb;Trusted_Connection=True;TrustServerCertificate=True"
  }
}
```

### Run backend

```bash
dotnet restore
dotnet run
```

Swagger:

* `https://localhost:<PORT>/swagger`

---

## Frontend Setup (React + Vite)

```bash
npm install
npm run dev
```

Frontend usually runs on:

* `http://localhost:5173`

The Vite dev server proxies `/api` to the backend (see `vite.config.js`).

---

## Main Features

### Citizen Portal

* Lookup citizen by National ID
* View latest request + full request history
* Submit a new request (tax year)
* **New feature:** for an existing citizen, submit a request for a new tax
 year **with monthly incomes** (collapsible form)

### Clerk Portal

* View all pending requests
* Open request details (citizen info + incomes + request history)
* Calculate eligibility preview (avg income + calculated amount + budget snapshot)
* Approve or reject a request (approval updates budget atomically)

---

## Stored Procedures & Function (DB Business Logic)

* `dbo.fn_CalcRefundAmount(@AvgIncome)`  
  Progressive refund calculation based on the defined income brackets.  
  If the average monthly income is above 9,000 NIS, no refund is granted.
* `dbo.sp_Refund_CalcPreview(@RequestId)`
  Validates rules (pending, 6 months minimum, no approved duplicate), calculates and stores `CalculatedAmount`, returns budget snapshot.

* `dbo.sp_Refund_Decide(@RequestId, @Decision, @ApproveAmount)`
  Approve/Reject decision. Approval uses a transaction + locks to atomically update monthly budget and request status.

* `dbo.sp_Refund_CreateRequest(@NationalId, @TaxYear)`
  Creates a pending request for an existing citizen (enforces one request per year).

* `dbo.sp_Refund_RegisterCitizenAndSubmit(@NationalId, @FullName, @TaxYear, @Incomes TVP)`
  Registers citizen if missing (or updates name), inserts monthly incomes,
   and creates a pending request in a single atomic transaction.

---

## API Endpoints

### Citizen

* `GET /api/citizen/{nationalId}`
* `POST /api/citizen/requests`
* `POST /api/citizen/register-and-submit`

### Clerk

* `GET /api/clerk/requests/pending`
* `GET /api/clerk/requests/{requestId}`
* `POST /api/clerk/requests/{requestId}/calc-preview`
* `POST /api/clerk/requests/{requestId}/decide`

---

## Notes / Assumptions

* Time fields are stored using UTC (`SYSUTCDATETIME()`).
* Monthly budget is managed in the DB table `MonthlyBudget` (sample row can
 be inserted via `05_seed.sql`).
* Database is the final authority for business rules and concurrency
 safety; API performs input validation and returns user-friendly responses.

---

## Git

Repository:

* <https://github.com/shulamitTenenhoiz/RefundSystem>
