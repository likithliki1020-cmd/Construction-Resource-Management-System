<<<<<<< HEAD
# ConStruck — Construction Material Inventory & Supplier Management System

A full-stack, real-time construction material management platform built with Next.js 15, Convex, and TypeScript. Manages inventory, purchase orders, supplier relationships, invoices, and project tracking across four role-based user types.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15, TypeScript, Tailwind CSS, shadcn/ui |
| Backend | Convex (real-time database + serverless functions) |
| Authentication | @convex-dev/auth (Password provider) |
| File Uploads | UploadThing |
| Package Manager | Bun |
| Icons | Lucide React |
| Notifications | Sonner (toasts) |

---

## Prerequisites

- [Bun](https://bun.sh) v1.0+
- [Node.js](https://nodejs.org) v18+
- A [Convex](https://convex.dev) account
- A [UploadThing](https://uploadthing.com) account (optional, for file uploads)

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/your-username/construck.git
cd construck
```

### 2. Install dependencies

```bash
bun install
```

### 3. Set up Convex

```bash
# Login to Convex
bunx convex login

# Link to your project
bunx convex dev --configure
```

### 4. Set up Auth keys

```bash
bunx auth secret
```

This will automatically set `JWT_PRIVATE_KEY`, `JWKS`, and `SITE_URL` in your Convex dashboard.

### 5. Configure environment variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud
NEXT_PUBLIC_APP_URL=http://localhost:3000
CONVEX_DEPLOYMENT=dev:your-deployment
NEXT_PUBLIC_CONVEX_SITE_URL=https://your-deployment.convex.site
AUTH_SECRET=your_auth_secret_here
```

> Get your Convex URL from [dashboard.convex.dev](https://dashboard.convex.dev) → Settings → URL & Deploy Key

### 6. Install shadcn/ui components

```bash
bunx shadcn@latest init
bunx shadcn@latest add button input label select dialog alert-dialog table badge tabs tooltip dropdown-menu separator textarea sonner
```

### 7. Start development servers

Open two terminals:

```bash
# Terminal 1 — Convex backend (keep running always)
bunx convex dev

# Terminal 2 — Next.js frontend
bun dev
```

Visit [http://localhost:3000](http://localhost:3000)

---

## Creating the First Admin Account

The sign-up page only allows `engineer`, `project_manager`, and `supplier` roles for security. To create the first Admin, follow these steps:

### Step 1 — Sign up normally

Go to [http://localhost:3000/sign-up](http://localhost:3000/sign-up) and create an account with any role (e.g., Site Engineer).

### Step 2 — Open the Convex dashboard

Go to [dashboard.convex.dev](https://dashboard.convex.dev) and open your project.

### Step 3 — Find your user in the Data tab

1. Click **Data** in the left sidebar
2. Click the **users** table
3. Find your account by email

![Convex Data Tab](https://i.imgur.com/placeholder.png)

### Step 4 — Edit the role field

1. Click on your user document to open it
2. Find the `role` field — it will say `"engineer"` or whichever role you picked
3. Click the field to edit it
4. Change the value to `"admin"`
5. Press **Enter** or click **Save**

```json
{
  "_id": "your-user-id",
  "email": "you@example.com",
  "name": "Your Name",
  "role": "admin",        ← change this
  "isActive": true
}
```

### Step 5 — Refresh the app

Go back to [http://localhost:3000](http://localhost:3000) and refresh the page. You will now land on `/admin/users` with full Admin access.

### Creating additional Admins

Once you are logged in as Admin, you can promote other users directly from the app:

1. Go to `/admin/users`
2. Click **Add user**
3. Fill in their details and select **Admin** as the role
4. They sign up with that same email — their role carries over automatically

---

## First-Time System Setup (as Admin)

After getting Admin access, complete the initial setup:

### 1. Add material categories
Go to `/admin/settings` → **Add category**:
- Cement (unit: bags)
- Steel (unit: kg)
- Bricks (unit: pcs)
- Electrical (unit: pcs)

### 2. Create team users
Go to `/admin/users` → **Add user**:
- Project Manager (name, email, role: Project Manager)
- Site Engineer (name, email, role: Site Engineer)

> Note: Users must sign up at `/sign-up` with the same email to activate their account and set a password.

### 3. Approve suppliers
When a Supplier signs up and completes their profile at `/suppliers/setup`, go to `/suppliers` → click **Approve** to verify them.

---

## User Roles & Access

| Role | Default Landing Page | Key Permissions |
|---|---|---|
| **Admin** | `/admin/users` | Full system access, user management, invoice approval, supplier verification |
| **Project Manager** | `/projects` | Create projects, phases, purchase orders, monitor site |
| **Site Engineer** | `/inventory` | Add materials, issue/receive stock, manage transactions, update phase status |
| **Supplier** | `/orders` | View assigned orders, update delivery status, submit invoices |

---

---

## Core Features

### Inventory Management
- Add and track construction materials with SKU, category, unit pricing
- Real-time stock level monitoring with Normal / Low / Critical thresholds
- Auto-generate alerts when stock drops below minimum level
- Export inventory data to CSV

### Purchase Orders
- Project Managers create orders selecting project, supplier, and line items
- Auto-calculated order totals from material unit prices
- Suppliers accept/reject and update delivery status in real-time
- Role-scoped visibility — suppliers only see orders assigned to them

### Supplier Management
- Suppliers self-register and complete business profiles at `/suppliers/setup`
- Admin verification workflow — Pending → Verified / Rejected
- Supplier directory with category filtering for Project Managers

### Invoice & Payment Tracking
- Suppliers submit invoices against delivered orders
- Amount auto-calculated from order total with configurable GST %
- Admin approves invoices and marks as paid
- Payment status: Submitted → Approved → Paid / Overdue

### Project Management
- Create projects with budget, location, timeline, and assigned PM
- Phase tracking: Pending → Active → Completed (updatable by Engineer, PM, Admin)
- Material transaction history per project
- Real-time order tracking linked to each project

### Reports
- **Inventory** — material usage trends, issued vs received (Daily/Weekly/Monthly)
- **Procurement** — order volumes and status breakdown
- **Financial** — total invoiced, paid, pending, overdue (Admin only)
- Export any report to CSV

### Real-time Alerts
- Low stock and critical stock warnings auto-generated on material issue
- Order status change notifications
- Unread badge count in sidebar navigation
- Mark individual or all alerts as read/resolved

---

---

## Available Scripts

```bash
# Development
bun dev                     # Start Next.js dev server
bunx convex dev             # Start Convex backend watcher

# Build
bun run build               # Production build
bun run start               # Start production server

# Convex
bunx convex deploy          # Deploy to production
bunx convex dashboard       # Open Convex dashboard
bunx auth secret            # Regenerate auth keys
```

---

## Environment Variables Reference

| Variable | Description | Required |
|---|---|---|
| `NEXT_PUBLIC_CONVEX_URL` | Your Convex deployment URL | ✅ |
| `NEXT_PUBLIC_CONVEX_SITE_URL` | Your Convex site URL (for auth HTTP routes) | ✅ |
| `NEXT_PUBLIC_APP_URL` | Your app URL (localhost in dev) | ✅ |
| `CONVEX_DEPLOYMENT` | Convex deployment identifier | ✅ |
| `AUTH_SECRET` | Secret for signing auth tokens | ✅ |

Convex dashboard environment variables (set automatically via `bunx auth secret`):

| Variable | Description |
|---|---|
| `JWT_PRIVATE_KEY` | RSA private key for JWT signing |
| `JWKS` | JSON Web Key Set for JWT verification |
| `SITE_URL` | Your app's public URL |
| `CONVEX_SITE_URL` | Auto-set by Convex — do not override |

---

## Troubleshooting

| Issue | Fix |
|---|---|
| `_generated/` folder missing | Run `bunx convex dev` — generates on first run |
| `Cannot find module convex/_generated/api` | `Ctrl+Shift+P` → TypeScript: Restart TS Server |
| Auth `JWT_PRIVATE_KEY` missing | Run `bunx auth secret` |
| Sign-in requires two attempts | Fixed in latest code — uses `useConvexAuth` + `useEffect` for redirect |
| Supplier sees no orders | Complete supplier profile at `/suppliers/setup` first |
| No materials in order dropdown | Add materials at `/inventory` — categories alone are not enough |
| Schema validation failed | Clear old documents from Convex dashboard → Data tab |
| `Unauthorized` on project update | Engineers can only update phase status, not project status |
| `CONVEX_SITE_URL` cannot be overridden | Remove it from `.env.local` — it is auto-set by Convex |
| Peer dependency conflict on install | Use `bun install --legacy-peer-deps` |

---

## License

MIT — built for educational and commercial use.

---

Built with ❤️ using [Next.js](https://nextjs.org), [Convex](https://convex.dev), and [shadcn/ui](https://ui.shadcn.com)
=======
# Construction-Resource-Management-System
>>>>>>> 88a3e18e2c619f1b79f716ce1fe613fa7c754b90
