# Allo Inventory Reservation System

Allo Inventory Reservation System is a production-ready, full-stack ecommerce inventory reservation system designed to prevent overselling of hot items (like new phone releases or console drops) under peak concurrent traffic. Built using Next.js 15, TypeScript, Tailwind CSS, Prisma ORM, and Neon PostgreSQL.

---

## ⚡ Core Business Problem & Rules

When a shopper initiates checkout for an item:
1. **Temporary Hold**: Stock is temporarily held (`PENDING` reservation).
2. **Expiry**: Holds automatically expire after **10 minutes**.
3. **Completion (Confirm)**: If payment succeeds, stock is permanently decremented (`CONFIRMED` reservation, decrementing `totalUnits` and `reservedUnits`).
4. **Cancellation/Release**: If payment fails or the shopper cancels, the reservation is released (`RELEASED` reservation) and stock is immediately made available back to the open market.
5. **No Overselling**: The reservation endpoint is concurrency-safe. If two shoppers try to reserve the last available unit simultaneously, exactly one succeeds and the other fails immediately with a `409 Conflict`.

---

## 🛠️ Architecture & Concurrency Strategy

### 1. Concurrency Safety with PostgreSQL Row Locks
To prevent race conditions, the system executes reservation logic inside a database transaction.
* When a request is received, Prisma executes an `UPDATE` on the matching `Inventory` row to increment `reservedUnits`.
* Under PostgreSQL, executing an `UPDATE` inside an active transaction obtains an **exclusive write-lock** (`RowExclusiveLock`) on that specific row. Any concurrent transaction attempting to access or modify that same inventory row is blocked, waiting for the first transaction to complete.
* Once the lock is secured, the system reads the updated row state. If `reservedUnits > totalUnits`, it throws an `INSUFFICIENT_STOCK` error which triggers a transaction rollback, reverting the increment and releasing the lock.
* If stock is sufficient, it creates a `Reservation` row and commits the transaction, ensuring exact serial execution.

### 2. Lazy Expiry Cleanup
Instead of running a heavy background polling worker every second (which strains database connections and CPU), this system employs a **lazy cleanup approach**:
* Before any new reservation is processed, the system searches the database for expired `PENDING` reservations (where `expiresAt <= NOW()`).
* It releases their stock in inventory (decrements `reservedUnits`) and marks the reservations as `RELEASED`.
* This cleanup runs inside the transactional context, ensuring the shopper always sees and allocates the most accurate, cleaned stock counts.
* An optional cron API endpoint is provided at `/api/reservations/cron` which can be triggered via automated platforms (e.g. Vercel Crons or GitHub Actions) for periodic cleanup when the store has idle traffic.

---

## 📂 Project Structure

```
├── app/
│   ├── layout.tsx         # Root layout with Toast Provider and Geist typography
│   ├── page.tsx           # Interactive Catalog Dashboard (Client Component)
│   ├── reservation/
│   │   └── [id]/
│   │       └── page.tsx   # Reservation details & real-time MM:SS countdown timer
│   └── api/
│       ├── products/      # Catalog API (returns stock details & triggers lazy cleanup)
│       ├── warehouses/    # Warehouse meta lookup API
│       └── reservations/
│           ├── route.ts   # Concurrency-safe reservation creation
│           ├── cron/      # Global database cleanup utility route
│           └── [id]/
│               ├── route.ts # Fetch single reservation state
│               ├── confirm/ # Complete purchase (permanently decrements stock)
│               └── release/ # Cancel purchase (releases stock)
├── components/
│   ├── ui/                # Custom premium UI elements (Card, Button, Badge)
│   └── ProductImage.tsx   # Tech-gradient fallback icons to prevent broken paths
├── lib/
│   ├── prisma.ts          # Reusable Prisma client singleton
│   ├── schemas.ts         # Zod schemas for payload and parameter verification
│   └── db-cleanup.ts      # Core expired reservation restoration utility
├── prisma/
│   ├── schema.prisma      # Prisma schema (PostgreSQL)
│   └── seed.ts            # Seed script (5 products, 3 warehouses, realistic inventory)
└── scratch/
    └── test-concurrency.ts # Local test script to simulate peak simultaneous checkouts
```

---

## ⚙️ Setup & Installation

### Prerequisites
* Node.js v18.x or v20.x+
* A PostgreSQL database (e.g., [Neon PostgreSQL](https://neon.tech/))

### 1. Clone & Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the root directory (based on `.env.example`):
```env
DATABASE_URL="postgresql://[user]:[password]@[neon-host]/[dbname]?sslmode=require"
```

### 3. Run Database Migrations
Generate Prisma client and run schema migrations against your PostgreSQL instance:
```bash
npx prisma migrate dev --name init
```

### 4. Seed the Database
Seed the database with 5 products (iPhone, MacBook, AirPods, PlayStation, Samsung TV) and 3 warehouses with realistic inventory mappings:
```bash
npm run seed
```
*(Or manually run: `npx prisma db seed`)*

### 5. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application dashboard.

---

## 🧪 Concurrency Test Verification

You can run the concurrency verification script to prove the lock safety of the transactions.
The test resets an inventory item to exactly **3 units** available, then launches **3 concurrent checkouts (2 units each) in parallel at the exact same millisecond**.

Run the test with:
```bash
npx tsx scratch/test-concurrency.ts
```

### Expected Output:
```text
=== START CONCURRENCY VERIFICATION TEST ===
Resetting inventory to: Total Units = 3, Reserved Units = 0...
Initial Available Units: 3

Firing 3 concurrent checkout reservations (2 units each) simultaneously...
[User 1] Initiating reservation request for 2 units...
[User 2] Initiating reservation request for 2 units...
[User 3] Initiating reservation request for 2 units...
[User 2] SUCCESS: Reserved 2 units! Reservation ID: ...
[User 1] FAILED: INSUFFICIENT_STOCK
[User 3] FAILED: INSUFFICIENT_STOCK

=== RESULTS SUMMARY ===
Successful Reservations: 1
Failed Reservations: 2
Final Database State: Total Units = 3, Reserved = 2
Final Available Units: 1

✓ CONCURRENCY TEST PASSED SUCCESSFULLY!
```

---

## 🚀 Vercel & Neon Production Deployment

### 1. Initialize Git Repository
```bash
git init
git add .
git commit -m "Initial commit: Allo Inventory Reservation System"
```

### 2. Neon Database Connection
1. Log in to [Neon Console](https://console.neon.tech).
2. Create a new project named `allo-inventory`.
3. Copy the **Connection String** from the dashboard.

### 3. Deploy to Vercel
1. Install Vercel CLI (if not already installed) or sign in at [vercel.com](https://vercel.com).
2. Link project and configure production environment variables:
   ```bash
   vercel login
   vercel link
   ```
3. Set the environment variable in Vercel:
   ```bash
   vercel env add DATABASE_URL
   # Paste your Neon connection string when prompted
   ```
4. Run production deployment:
   ```bash
   vercel --prod
   ```

---

## ⚖️ Tradeoffs & Future Enhancements

### Tradeoffs
1. **Lock Contention**: Acquiring an exclusive write-lock (`FOR UPDATE`) on the inventory row prevents other checkout requests for that product-warehouse combination until the transaction commits. For highly popular items, this limits throughput to sequential transaction performance.
2. **Database Connection Limits**: Interactive transactions hold connection pools open longer. Under massive scale, this can exhaust connection slots, making connection poolers like Neon's PgBouncer essential.

### Future Improvements
1. **Redis / KeyDB Cache Layer**: Implement a distributed lock or atomicity decrement in Redis (using Lua scripting) to filter out requests *before* hitting the PostgreSQL transaction, scaling the system to handle millions of requests per second.
2. **Outbox Pattern**: Broadcast reservation events via message queues (e.g. RabbitMQ, SQS) to decouple invoice generation and shipping ticket processing from the synchronous web response thread.
3. **Vercel Cron Integration**: Configure Vercel Cron jobs (`vercel.json`) to call `/api/reservations/cron` every minute to guarantee cleanup of abandoned checkouts even during low-traffic periods.
