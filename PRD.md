# SupplyHub — B2B Procurement & Order Intelligence Platform

> A full-stack portfolio project · React 18 + Django 5 · 8–9 day build

---

## Elevator Pitch

**SupplyHub** is an internal B2B procurement platform for industrial supply companies. It lets **admins** manage inventory and pricing, **sales reps** process and track orders in real-time, and **customers** place orders and get AI-powered product recommendations — all through a role-gated dashboard with live updates, background task processing, and an LLM-powered assistant.

**Why this project?** It directly mirrors the digital transformation work you led at Tan Tedarik Kimyasal, but packages it as a polished, full-stack product with four advanced backend patterns that interviewers care about.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, React Router v6, Zustand (state), Tailwind CSS, Shadcn/UI |
| **Real-time** | Django Channels + WebSockets (via `channels_redis`) |
| **Backend** | Django 5, Django REST Framework (DRF), SimpleJWT |
| **Background Tasks** | Celery + Redis (broker) |
| **AI/LLM** | OpenAI API (GPT-4o-mini) — or mock fallback for demo |
| **Database** | PostgreSQL (or SQLite for quick local dev) |
| **Infra** | Docker Compose (Django + React + Redis + Postgres + Celery worker) |

---

## Core Features by Advanced Pattern

### 1. Role-Based Auth & Permissions (RBAC)

Three roles with distinct permissions and dashboard views:

| Role | Can Do | Dashboard View |
|---|---|---|
| **Admin** | Full CRUD on products, categories, users. View all orders. Manage pricing. View analytics. | Admin analytics panel + user/product management |
| **Sales Rep** | View assigned customers. Create/update orders. Update order status. | Order pipeline board (Kanban-style) |
| **Customer** | Browse catalog. Place orders. Track own orders. Chat with AI assistant. | Catalog + order history + AI chat |

**Implementation Details:**
- Custom Django `User` model with `role` field (enum: `admin`, `sales_rep`, `customer`)
- DRF permission classes: `IsAdmin`, `IsSalesRep`, `IsCustomer`, `IsAdminOrSalesRep`
- JWT auth with role embedded in token payload (access + refresh)
- React: `<ProtectedRoute>` wrapper that checks role, `useAuth()` hook
- Role-based sidebar navigation (different menu items per role)

### 2. Real-Time Updates (WebSockets)

**What updates in real-time:**
- **Order status changes** — When a sales rep moves an order from `pending` → `confirmed` → `shipped` → `delivered`, the customer sees it update live without refreshing
- **New order notifications** — Sales reps get a toast notification when a customer places a new order
- **Inventory alerts** — Admins see a live badge when stock drops below threshold

**Implementation Details:**
- Django Channels with `AsyncWebsocketConsumer`
- Channel groups: `orders_{user_id}`, `notifications_sales`, `alerts_admin`
- React: custom `useWebSocket(group)` hook that manages connection lifecycle
- Reconnection logic with exponential backoff
- Toast notification system on the frontend

### 3. Background Tasks (Celery)

| Task | Trigger | What It Does |
|---|---|---|
| `generate_invoice_pdf` | Order status → `confirmed` | Generates a PDF invoice using ReportLab, stores it, sends a notification |
| `send_order_email` | Order created / status changed | Sends email notification (console backend for local dev) |
| `check_low_stock` | Periodic (every 30 min via Celery Beat) | Scans inventory, pushes WebSocket alerts for low-stock items |
| `generate_daily_report` | Periodic (daily via Celery Beat) | Aggregates order stats into a DailyReport model for admin dashboard |

**Implementation Details:**
- Redis as Celery broker
- Celery Beat for periodic tasks
- Task status tracking via a `TaskLog` model (id, task_name, status, result, created_at)
- Admin dashboard shows recent task history with status badges
- React: polling or WebSocket push for task completion feedback

### 4. AI/LLM Integration

**Feature: AI Procurement Assistant (chat interface for Customers)**

A chat sidebar where customers can ask questions like:
- *"What cleaning chemicals do you recommend for food-grade facilities?"*
- *"What's the cheapest bulk option for sodium hydroxide?"*
- *"Reorder my last purchase"*

**How it works:**
- **RAG-lite approach**: Product catalog is serialized into a context string (name, description, price, category, stock status) and injected into the system prompt
- The LLM responds with product recommendations, linking to actual product IDs
- Chat history is stored per user in a `ChatMessage` model
- Frontend renders product cards inline within chat responses (parsed from structured LLM output)

**Fallback for demo (no API key):**
- A mock LLM service that returns pre-scripted responses based on keyword matching
- Toggle between real/mock via environment variable

**Feature: Smart Search (for all roles)**
- Natural language search bar: *"show me all orders above $500 from last month"*
- LLM translates to Django ORM filters, returns structured results
- Scoped by role (customers only see their own data)

---

## Data Models

```
User
├── id, email, password, first_name, last_name
├── role: enum(admin, sales_rep, customer)
├── assigned_sales_rep: FK(User, null)  # for customers
└── created_at, updated_at

Category
├── id, name, slug, description
└── created_at

Product
├── id, name, slug, sku
├── category: FK(Category)
├── description, unit, price_per_unit
├── stock_quantity, low_stock_threshold
├── is_active: bool
└── created_at, updated_at

Order
├── id, order_number (auto-generated)
├── customer: FK(User)
├── sales_rep: FK(User, null)
├── status: enum(pending, confirmed, processing, shipped, delivered, cancelled)
├── total_amount, notes
├── invoice_pdf: FileField(null)
└── created_at, updated_at

OrderItem
├── id, order: FK(Order)
├── product: FK(Product)
├── quantity, unit_price, line_total
└── created_at

ChatMessage
├── id, user: FK(User)
├── role: enum(user, assistant)
├── content: TextField
└── created_at

TaskLog
├── id, task_id, task_name
├── status: enum(pending, running, success, failure)
├── result: JSONField(null)
└── created_at, completed_at

DailyReport
├── id, date (unique)
├── total_orders, total_revenue
├── new_customers, top_products: JSONField
└── created_at
```

---

## API Endpoints

### Auth
```
POST   /api/auth/register/          # Customer self-registration
POST   /api/auth/login/              # Returns JWT access + refresh
POST   /api/auth/refresh/            # Refresh token
GET    /api/auth/me/                 # Current user profile + role
```

### Products (Admin: full CRUD, Others: read-only)
```
GET    /api/products/                # List (filterable by category, search, price range)
GET    /api/products/{slug}/         # Detail
POST   /api/products/                # Create [Admin]
PUT    /api/products/{id}/           # Update [Admin]
DELETE /api/products/{id}/           # Soft delete [Admin]
GET    /api/categories/              # List categories
```

### Orders
```
GET    /api/orders/                  # List (scoped by role)
POST   /api/orders/                  # Create [Customer]
GET    /api/orders/{id}/             # Detail (scoped)
PATCH  /api/orders/{id}/status/      # Update status [Sales Rep, Admin]
GET    /api/orders/{id}/invoice/     # Download invoice PDF
```

### AI
```
POST   /api/ai/chat/                # Send message, get AI response [Customer]
GET    /api/ai/chat/history/         # Chat history [Customer]
POST   /api/ai/search/              # NL search across data [All, scoped]
```

### Admin
```
GET    /api/admin/dashboard/         # Aggregated stats
GET    /api/admin/tasks/             # Recent Celery task logs
GET    /api/admin/users/             # User management
```

### WebSocket
```
ws://localhost:8000/ws/orders/{user_id}/       # Order updates
ws://localhost:8000/ws/notifications/           # Role-based notifications
```

---

## Frontend Pages & Components

### Shared
- `LoginPage` — email + password, JWT storage
- `RegisterPage` — customer self-registration
- `Sidebar` — role-aware navigation
- `TopBar` — search bar + notification bell (live count) + user dropdown
- `NotificationToast` — real-time toast system
- `ProtectedRoute` — role guard wrapper

### Customer Views
- **CatalogPage** — product grid with filters (category, price, search), add-to-cart
- **CartDrawer** — slide-out cart, quantity adjust, place order
- **OrderHistoryPage** — table of past orders with status badges (live-updating)
- **OrderDetailPage** — line items, status timeline, invoice download
- **AIChatSidebar** — floating chat widget, message bubbles, inline product cards

### Sales Rep Views
- **OrderPipelinePage** — Kanban board (columns: pending → confirmed → processing → shipped → delivered)
  - Drag-and-drop to change status (triggers WebSocket + Celery tasks)
- **CustomerListPage** — assigned customers, quick order creation
- **OrderDetailPage** — edit notes, update status, view invoice

### Admin Views
- **DashboardPage** — revenue chart (recharts), order volume, top products, low stock alerts
- **ProductManagementPage** — CRUD table with inline edit, image upload
- **UserManagementPage** — list users, assign roles, assign sales reps to customers
- **TaskLogPage** — recent Celery tasks with status, retry button

---

## Day-by-Day Build Plan (8–9 Days)

### Day 1: Project Scaffolding + Auth
**Backend:**
- Django project setup with custom User model
- DRF + SimpleJWT configuration
- Auth endpoints (register, login, refresh, me)
- Permission classes (IsAdmin, IsSalesRep, IsCustomer)
- Seed script: create 1 admin, 2 sales reps, 3 customers

**Frontend:**
- React + Vite + Tailwind + Shadcn/UI setup
- Auth context/store (Zustand), JWT interceptor (Axios)
- Login page, Register page
- ProtectedRoute with role checking
- Basic app shell (sidebar placeholder + topbar)

**Deliverable:** Users can register, log in, and see a role-appropriate empty dashboard.

---

### Day 2: Data Models + Product Catalog
**Backend:**
- Category, Product models + migrations
- Product CRUD endpoints with admin-only write permissions
- Filtering: category, price range, search (icontains)
- Pagination (DRF PageNumberPagination)
- Seed script: 5 categories, 30 products (realistic chemical supply data)

**Frontend:**
- CatalogPage with product grid cards
- Filter sidebar (category checkboxes, price slider, search)
- Product detail modal or page
- Admin: ProductManagementPage (table + create/edit form)

**Deliverable:** Customers browse a filterable catalog. Admins manage products.

---

### Day 3: Order System
**Backend:**
- Order, OrderItem models + migrations
- Order creation endpoint (validates stock, calculates totals)
- Order list (scoped by role), detail, status update endpoints
- Auto-generate order numbers (e.g., `ORD-20260324-001`)

**Frontend:**
- CartDrawer component (Zustand cart store)
- Add-to-cart from catalog, quantity management
- Place order flow
- OrderHistoryPage (customer) — status badge table
- OrderDetailPage — line items + status timeline

**Deliverable:** Full order lifecycle works. Customers order, see history.

---

### Day 4: Sales Rep Pipeline + Admin Dashboard
**Frontend (heavy day):**
- **OrderPipelinePage** — Kanban board using `@dnd-kit/sortable`
  - Columns per status, drag to update
  - API call on drop
- **CustomerListPage** — table of assigned customers
- **Admin DashboardPage** — stats cards + recharts line/bar charts
  - Total revenue, order count, new customers (from API aggregation)
- **UserManagementPage** — user table, role dropdown, sales rep assignment

**Backend:**
- Dashboard aggregation endpoint (`/api/admin/dashboard/`)
- User management endpoints (list, update role, assign rep)

**Deliverable:** Sales reps have a working Kanban. Admins see analytics.

---

### Day 5: WebSockets (Real-Time)
**Backend:**
- Install `channels` + `channels_redis`
- ASGI configuration (`asgi.py`)
- `OrderConsumer` — joins user-specific group, broadcasts status changes
- `NotificationConsumer` — role-based notification groups
- Signal: on Order save → broadcast to relevant groups

**Frontend:**
- `useWebSocket` custom hook (connect, reconnect, message handler)
- Wire into OrderHistory: live status badge updates
- Wire into Kanban: new orders appear automatically
- NotificationToast system — bell icon with unread count
- Admin: live low-stock alert badge

**Deliverable:** Change order status → customer sees it update live. New orders trigger toasts.

---

### Day 6: Celery Background Tasks
**Backend:**
- Celery + Redis configuration
- `generate_invoice_pdf` task (ReportLab — simple but professional PDF)
- `send_order_email` task (Django console email backend)
- `check_low_stock` periodic task (Celery Beat, every 30 min)
- `generate_daily_report` periodic task
- `TaskLog` model + admin endpoint
- Wire: order confirmed → triggers invoice + email tasks

**Frontend:**
- Invoice download button on OrderDetailPage
- Admin TaskLogPage — table with status, timestamps
- Low-stock alerts appear via WebSocket (from Celery task)

**Deliverable:** Confirming an order auto-generates an invoice PDF. Periodic tasks run.

---

### Day 7: AI/LLM Integration
**Backend:**
- `ChatMessage` model
- AI chat endpoint: receives message, builds context (product catalog + chat history), calls OpenAI
- System prompt engineering: role is "procurement assistant for an industrial chemical supplier"
- Structured output: LLM returns JSON with `message` + optional `product_ids[]`
- Mock LLM service (keyword → canned response) for demo without API key
- NL search endpoint: LLM parses query → Django ORM filter → results

**Frontend:**
- AIChatSidebar — floating button → expanding chat panel
- Message bubbles (user/assistant), typing indicator
- Inline product recommendation cards (clickable → catalog)
- Smart search bar in TopBar — NL query → results dropdown

**Deliverable:** Customers chat with AI, get product recommendations. NL search works.

---

### Day 8: Polish, Docker, README
**Backend:**
- Final error handling pass (proper DRF exception handler)
- CORS configuration
- Docker Compose: `docker-compose.yml` with services:
  - `backend` (Django + Channels via Daphne)
  - `frontend` (React via Vite dev server or Nginx)
  - `redis`
  - `postgres`
  - `celery_worker`
  - `celery_beat`
- Environment variables: `.env.example` with all configs

**Frontend:**
- Loading states, empty states, error boundaries
- Responsive design pass (mobile sidebar collapse)
- Animation polish (page transitions, skeleton loaders)
- Toast/notification polish

**Documentation:**
- `README.md` — project overview, architecture diagram, setup guide
- Screenshots/GIF demos for each role
- API documentation (auto-generated or manual)

**Deliverable:** One `docker compose up` runs everything. README is interview-ready.

---

### Day 9 (Buffer): Testing + Edge Cases
- Write key unit tests (DRF: auth, permissions, order creation)
- Write 2-3 frontend integration tests (React Testing Library)
- Test WebSocket reconnection
- Test Celery task failure/retry
- Final walkthrough: login as each role, full flow
- Record a 2-min demo video (optional but powerful for applications)

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────┐
│                     FRONTEND                         │
│            React 18 + Tailwind + Zustand             │
│                                                      │
│  ┌──────────┐  ┌──────────┐  ┌───────────────────┐  │
│  │ Customer  │  │ Sales Rep│  │      Admin        │  │
│  │ Catalog   │  │ Kanban   │  │   Dashboard       │  │
│  │ AI Chat   │  │ Pipeline │  │   Management      │  │
│  └────┬─────┘  └────┬─────┘  └───────┬───────────┘  │
│       │              │                │               │
│       └──────────────┼────────────────┘               │
│                      │                                │
│              ┌───────┴────────┐                       │
│              │  Axios + JWT   │  useWebSocket hook    │
│              │  HTTP Client   │  (reconnect logic)    │
│              └───────┬────────┘                       │
└──────────────────────┼────────────────────────────────┘
                       │
          HTTP (REST)  │  WS (WebSocket)
                       │
┌──────────────────────┼────────────────────────────────┐
│                  BACKEND                               │
│                                                        │
│  ┌─────────────────┐    ┌──────────────────────────┐  │
│  │   Django REST    │    │   Django Channels        │  │
│  │   Framework      │    │   (ASGI + WebSocket)     │  │
│  │                  │    │                          │  │
│  │  Auth / CRUD /   │    │  OrderConsumer           │  │
│  │  Permissions     │    │  NotificationConsumer    │  │
│  └────────┬─────────┘    └────────────┬─────────────┘  │
│           │                           │                │
│  ┌────────┴───────────────────────────┴─────────────┐  │
│  │                 Django ORM                        │  │
│  └────────┬──────────────────────────────────────────┘  │
│           │                                            │
│  ┌────────┴─────────┐  ┌───────────┐  ┌────────────┐  │
│  │   PostgreSQL      │  │   Redis   │  │  OpenAI    │  │
│  │   (Data Store)    │  │  (Broker  │  │  API       │  │
│  │                   │  │  + Cache) │  │  (LLM)     │  │
│  └───────────────────┘  └─────┬─────┘  └────────────┘  │
│                               │                        │
│                    ┌──────────┴──────────┐              │
│                    │  Celery Worker      │              │
│                    │  + Celery Beat      │              │
│                    │                     │              │
│                    │  • Invoice PDF gen  │              │
│                    │  • Email dispatch   │              │
│                    │  • Low stock check  │              │
│                    │  • Daily reports    │              │
│                    └─────────────────────┘              │
└────────────────────────────────────────────────────────┘
```

---

## Interview Talking Points

When presenting this project, anchor every feature to a real problem:

1. **"Why this project?"** → *"My family runs an industrial chemical supply company. I led their digital ops and saw firsthand how order tracking, inventory alerts, and customer communication were all manual. SupplyHub is the system I wish we had."*

2. **RBAC** → *"In B2B, a customer shouldn't see other customers' orders, and a sales rep shouldn't modify product pricing. I implemented granular role-based permissions at both the API and UI layer."*

3. **WebSockets** → *"In supply chain, order status visibility is critical. I used Django Channels so customers see status changes the moment a sales rep updates them — no polling, no refresh."*

4. **Celery** → *"Invoice generation and inventory monitoring shouldn't block the request cycle. I offloaded these to Celery workers — invoices generate async on order confirmation, and a periodic task scans for low stock every 30 minutes."*

5. **AI Integration** → *"Customers in industrial supply often don't know exact product names. The AI assistant understands queries like 'I need something for degreasing aluminum' and recommends from our actual catalog using RAG."*

---

## Key Implementation Tips

### JWT + Role Pattern
```python
# serializers.py — embed role in token
class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['role'] = user.role
        return token
```

### WebSocket Consumer Pattern
```python
# consumers.py
class OrderConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.user_id = self.scope['url_route']['kwargs']['user_id']
        self.group_name = f'orders_{self.user_id}'
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

    async def order_update(self, event):
        await self.send(text_data=json.dumps(event['data']))
```

### Celery Task Pattern
```python
# tasks.py
@shared_task(bind=True, max_retries=3)
def generate_invoice_pdf(self, order_id):
    try:
        order = Order.objects.select_related('customer').prefetch_related('items__product').get(id=order_id)
        # ReportLab PDF generation logic
        TaskLog.objects.create(task_id=self.request.id, task_name='generate_invoice_pdf', status='success')
    except Exception as exc:
        TaskLog.objects.create(task_id=self.request.id, task_name='generate_invoice_pdf', status='failure')
        raise self.retry(exc=exc, countdown=60)
```

### AI Chat Pattern
```python
# ai/services.py
def get_ai_response(user, message):
    products = Product.objects.filter(is_active=True).values('id', 'name', 'description', 'price_per_unit', 'category__name')
    catalog_context = json.dumps(list(products))

    history = ChatMessage.objects.filter(user=user).order_by('-created_at')[:10]

    messages = [
        {"role": "system", "content": f"You are a procurement assistant for an industrial chemical supplier. Available products:\n{catalog_context}\n\nWhen recommending products, include their IDs in a JSON array under 'recommended_product_ids'."},
        *[{"role": m.role, "content": m.content} for m in reversed(history)],
        {"role": "user", "content": message}
    ]
    # Call OpenAI API...
```

---

## Docker Compose Structure

```yaml
# docker-compose.yml
services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_DB: supplyhub
      POSTGRES_USER: supplyhub
      POSTGRES_PASSWORD: supplyhub
    ports: ["5432:5432"]

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]

  backend:
    build: ./backend
    command: daphne -b 0.0.0.0 -p 8000 supplyhub.asgi:application
    volumes: ["./backend:/app"]
    ports: ["8000:8000"]
    depends_on: [postgres, redis]
    env_file: .env

  celery_worker:
    build: ./backend
    command: celery -A supplyhub worker -l info
    volumes: ["./backend:/app"]
    depends_on: [backend, redis]
    env_file: .env

  celery_beat:
    build: ./backend
    command: celery -A supplyhub beat -l info
    volumes: ["./backend:/app"]
    depends_on: [backend, redis]
    env_file: .env

  frontend:
    build: ./frontend
    ports: ["5173:5173"]
    volumes: ["./frontend:/app", "/app/node_modules"]
    depends_on: [backend]
```

---

## File Structure

```
supplyhub/
├── docker-compose.yml
├── .env.example
├── README.md
│
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── manage.py
│   ├── supplyhub/
│   │   ├── settings.py
│   │   ├── urls.py
│   │   ├── asgi.py
│   │   └── celery.py
│   ├── accounts/          # Custom User, auth views, permissions
│   ├── products/          # Category, Product CRUD
│   ├── orders/            # Order, OrderItem, status management
│   ├── realtime/          # Django Channels consumers, routing
│   ├── tasks/             # Celery tasks, TaskLog model
│   ├── ai/                # Chat service, NL search, mock service
│   └── seed/              # Management command for demo data
│
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── api/           # Axios instance, interceptors
│   │   ├── store/         # Zustand stores (auth, cart, notifications)
│   │   ├── hooks/         # useAuth, useWebSocket, useCart
│   │   ├── components/    # Shared UI (Sidebar, TopBar, Toast, etc.)
│   │   ├── pages/
│   │   │   ├── auth/      # Login, Register
│   │   │   ├── customer/  # Catalog, OrderHistory, OrderDetail
│   │   │   ├── sales/     # Pipeline, CustomerList
│   │   │   └── admin/     # Dashboard, Products, Users, TaskLog
│   │   └── lib/           # Utils, constants, role config
│   └── public/
```

---

## Stretch Goals (if you finish early)

- **Export orders to CSV/Excel** (admin feature)
- **Product image upload** (Django + S3-compatible local storage)
- **Email verification** on registration
- **Audit log** — track who changed what, when
- **Dark mode** toggle
- **i18n** (EN/TR) — you already know this pattern from your portfolio site