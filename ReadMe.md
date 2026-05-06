# ⚡ Planner AI

A full-stack intelligent study planner with task management, availability tracking, automated schedule generation, and analytics. Built with a vanilla JS frontend and a FastAPI backend.

---

## 📸 Overview

Planner AI helps students and self-learners organise their workload by:

- Creating and prioritising tasks with deadlines
- Logging available study time slots
- Auto-generating AI study schedules based on availability and task priority
- Visualising all data on an interactive calendar and analytics dashboard

---

## 🗂 Project Structure

```
planner-ai/
├── frontend/
│   ├── home.html          # Login / Register page
│   ├── dashboard.html     # Main dashboard (KPIs, quick actions, task ranking, deadlines)
│   ├── tasks.html         # Task creation and management
│   ├── availability.html  # Availability slot management
│   ├── plan.html          # AI-generated study plan view
│   ├── calendar.html      # FullCalendar view (tasks, availability, study sessions)
│   ├── analytics.html     # Charts and completion statistics
│   ├── app.js             # All frontend logic and API calls
│   ├── style.css          # Global dark theme stylesheet
│   └── dashboard-fix.css  # Dashboard-specific layout overrides
│
└── app/
    └── db
        └── connection.py
        └── queires.py
    └── models
    └── routes
        └── api.py
    └── serives
        └── auth.py
        └── scheduler.py
    └── main.py
                # FastAPI application 
```

---

## 🚀 Features

### Authentication
- Username and password registration with validation (8+ chars, uppercase, lowercase, number, symbol)
- JWT-based login with token stored in `localStorage`
- Protected routes — unauthenticated users are redirected to the login page

### Dashboard
- **KPI strip** — Total tasks, completed, pending, overdue, available slots, planned sessions
- **Quick actions** — navigate to key pages or trigger plan generation in one click
- **Task ranking** — top tasks sorted by priority score with progress bars
- **Deadline calendar** — inline Flatpickr calendar with highlighted deadline dates and click-to-view popup

### Task Management
- Create tasks with title, estimated hours, priority (1–10), start date, and deadline
- Edit and delete tasks via a 3-dot context menu
- Mark tasks complete
- Sort by priority or deadline
- Search/filter tasks by name
- Visual badges: High / Medium / Low priority, overdue highlighting

### Availability
- Add one or more time slots per date
- Edit and delete existing slots
- Stats: total slots, today's slots, upcoming slots

### Study Plan Generation
- One-click `/generate-plan` API call
- Displays AI-scheduled sessions as cards with subject, date, and time range
- Filter sessions by subject

### Calendar
- FullCalendar integration with month / week / day views
- Three event types: 📌 Deadlines (red), 🕒 Availability (cyan), 📚 Study sessions (purple)
- Click any event for a detail modal

### Analytics
- Completion rate KPI
- Doughnut chart — task priority distribution
- Bar chart — task status breakdown
- Line chart — planned study hours over time
- Upcoming deadlines list

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Calendar | [FullCalendar 6](https://fullcalendar.io/) |
| Date picker | [Flatpickr](https://flatpickr.js.org/) |
| Charts | [Chart.js](https://www.chartjs.org/) |
| Backend | [FastAPI](https://fastapi.tiangolo.com/) (Python) |
| Auth | JWT Bearer tokens |
| Fonts | Inter, Orbitron (Google Fonts) |

---

## ⚙️ Getting Started

### Prerequisites

- Python 3.9+
- Node.js (optional, for any build tooling)
- A modern browser (Chrome, Firefox, Edge)

### 1. Clone the repository

```bash
git clone https://github.com/Muhammed-Shameel/planner-ai.git
cd planner-ai
```

### 2. Start the backend

```bash
cd backend
pip install fastapi uvicorn python-jose passlib
uvicorn main:app --reload
```

The API will be available at `http://127.0.0.1:8000`.

### 3. Open the frontend

No build step required. Open `frontend/home.html` directly in your browser, or serve it with any static file server:

```bash
cd frontend
npx serve .
# or
python -m http.server 5500
```

Then visit `http://localhost:5500/home.html`.

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/register` | Create a new account |
| `POST` | `/api/login` | Log in and receive JWT |
| `GET` | `/api/tasks` | List all tasks |
| `POST` | `/api/tasks` | Create a task |
| `PUT` | `/api/tasks/:id` | Update a task |
| `DELETE` | `/api/tasks/:id` | Delete a task |
| `PATCH` | `/api/tasks/:id/status` | Update task status |
| `GET` | `/api/availability` | List availability slots |
| `POST` | `/api/availability` | Add a slot |
| `PUT` | `/api/availability/:id` | Edit a slot |
| `DELETE` | `/api/availability/:id` | Delete a slot |
| `GET` | `/api/study-plan` | Get generated study plan |
| `POST` | `/api/generate-plan` | Generate a new study plan |

All protected endpoints require an `Authorization: Bearer <token>` header.

---

## 🎨 Design System

The app uses a consistent dark theme defined via CSS custom properties in `style.css`:

| Variable | Value | Usage |
|---|---|---|
| `--bg` | `#071126` | Page background |
| `--card` | `#111c34` | Card backgrounds |
| `--primary` | `#7c3aed` | Purple — primary actions |
| `--cyan` | `#06b6d4` | Cyan — availability / highlights |
| `--danger` | `#ef4444` | Red — deadlines / overdue |
| `--success` | `#22c55e` | Green — completed tasks |
| `--warning` | `#f59e0b` | Amber — pending / medium priority |

---

## 📊 Planned Improvements

- [ ] ML-based priority scoring using task history and completion patterns
- [ ] Actual hours tracking (log time spent vs estimated)
- [ ] Deadline risk classifier (flag tasks likely to be missed)
- [ ] Push / email notifications for upcoming deadlines
- [ ] Multi-user analytics aggregation
- [ ] Dark / light theme toggle
- [ ] PWA support for offline access

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a pull request

---

## 📄 License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.