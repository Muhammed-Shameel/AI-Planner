const API = "http://127.0.0.1:8000/api";
let token = localStorage.getItem("token");

/* ============================================================
   PASSWORD REGEX
   Requires: 8+ chars, uppercase, lowercase, digit, special char
   ============================================================ */
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;

/* ============================================================
   TOAST
   ============================================================ */
function showToast(msg, isError = false) {
    let toast = document.getElementById("toast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "toast";
        document.body.appendChild(toast);
    }

    toast.innerText = msg;
    toast.style.background   = isError ? "#ef4444" : "#22c55e";
    toast.style.display      = "block";

    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
        toast.style.display = "none";
    }, 2800);
}

/* ============================================================
   API CORE
   ============================================================ */
async function api(url, method = "GET", body = null) {
    try {
        const res = await fetch(API + url, {
            method,
            headers: {
                "Content-Type": "application/json",
                ...(token && { Authorization: `Bearer ${token}` })
            },
            body: body ? JSON.stringify(body) : null
        });

        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.error || "Request failed");
        }

        return data;

    } catch (err) {
        showToast(err.message, true);
        throw err;
    }
}

/* ============================================================
   AUTH
   ============================================================ */
function requireAuth() {
    if (!token) {
        location.href = "home.html";
    }
}

async function register() {
    const name            = document.getElementById("reg_name")?.value.trim();
    const password        = document.getElementById("reg_pass")?.value.trim();
    const confirmPassword = document.getElementById("reg_confirm")?.value.trim();

    if (!name || !password || !confirmPassword) {
        showToast("Fill all fields", true);
        return;
    }

    if (name.length < 3) {
        showToast("Username must be at least 3 characters", true);
        return;
    }

    if (!passwordRegex.test(password)) {
        showToast("Password needs 8+ chars, upper, lower, number & symbol", true);
        return;
    }

    if (password !== confirmPassword) {
        showToast("Passwords do not match", true);
        return;
    }

    try {
        await api("/register", "POST", { name, password });
        showToast("Account created!");
        setTimeout(() => { location.href = "home.html"; }, 900);
    } catch {}
}

function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    input.type = input.type === "password" ? "text" : "password";
}

async function login() {
    const name     = document.getElementById("login_name")?.value.trim();
    const password = document.getElementById("login_password")?.value.trim();

    if (!name || !password) {
        showToast("Enter credentials", true);
        return;
    }

    try {
        const data = await api("/login", "POST", { name, password });
        token = data.access_token;
        localStorage.setItem("token", token);
        showToast("Welcome 🚀");
        setTimeout(() => { location.href = "dashboard.html"; }, 700);
    } catch {}
}

function logout() {
    localStorage.removeItem("token");
    token = null;
    location.href = "home.html";
}

function confirmLogout() {
    if (confirm("Are you sure you want to logout?")) {
        logout();
    }
}

/* ============================================================
   GLOBAL MENU HELPERS
   Used by both task cards and availability cards.

   toggleTaskMenu(id)  — called from task card HTML (uses ID-based menu)
   toggleMenu(btn)     — called from availability card HTML (uses sibling)
   ============================================================ */

/** Close all open menus except the one that should stay open. */
function closeAllMenus(exceptEl = null) {
    document.querySelectorAll(".task-menu").forEach(menu => {
        if (menu !== exceptEl) {
            menu.classList.add("hidden");
        }
    });
}

/** Used by TASK cards — finds menu by id="menu-{taskId}" */
function toggleTaskMenu(taskId) {
    const menu = document.getElementById("menu-" + taskId);
    if (!menu) return;

    const isHidden = menu.classList.contains("hidden");
    closeAllMenus();

    if (isHidden) {
        menu.classList.remove("hidden");
    }
}

/** Used by AVAILABILITY cards — finds the next sibling .task-menu */
function toggleMenu(btn) {
    const menu = btn.nextElementSibling;
    if (!menu) return;

    const isHidden = menu.classList.contains("hidden");
    closeAllMenus();

    if (isHidden) {
        menu.classList.remove("hidden");
    }
}

/** Click outside any menu wrapper → close all menus */
document.addEventListener("click", function (e) {
    if (!e.target.closest(".task-menu-wrapper")) {
        closeAllMenus();
    }
});

/* ============================================================
   CALENDAR PAGE
   ============================================================ */
async function loadCalendarPage() {
    requireAuth();

    try {
        const tasks        = await api("/tasks");
        const availability = await api("/availability");
        const plans        = await api("/study-plan");

        const events = [];

        tasks.forEach(task => {
            if (task.DeadLine) {
                events.push({
                    title:    "📌 " + task.Title,
                    start:    task.DeadLine,
                    color:    "#ef4444",
                    extendedProps: {
                        type:     "Deadline",
                        task:     task.Title,
                        priority: task.Priority,
                        hours:    task.Estimated_Hr
                    }
                });
            }
        });

        availability.forEach(slot => {
            events.push({
                title: "🕒 Available",
                start: slot.Available_Date + "T" + slot.Start_Time,
                end:   slot.Available_Date + "T" + slot.End_Time,
                color: "#06b6d4",
                extendedProps: {
                    type:     "Availability",
                    duration: `${slot.Start_Time} → ${slot.End_Time}`
                }
            });
        });

        plans.forEach(plan => {
            events.push({
                title: "📚 " + (plan.Task_Title || "Study Session"),
                start: plan.Plan_Date + "T" + plan.Start_Time,
                end:   plan.Plan_Date + "T" + plan.End_Time,
                color: "#7c3aed",
                extendedProps: {
                    type:     "Study Plan",
                    task:     plan.Task_Title || "Study Session",
                    duration: `${plan.Start_Time} → ${plan.End_Time}`
                }
            });
        });

        const calendarEl = document.getElementById("calendar");

        const calendar = new FullCalendar.Calendar(calendarEl, {
            initialView:    "dayGridMonth",
            height:         "auto",
            contentHeight:  "auto",
            dayMaxEventRows: 3,
            aspectRatio:    1.85,
            fixedWeekCount: false,
            expandRows:     true,

            headerToolbar: {
                left:   "prev,next today",
                center: "title",
                right:  "dayGridMonth,timeGridWeek,timeGridDay"
            },

            buttonText: {
                today: "Today",
                month: "Month",
                week:  "Week",
                day:   "Day"
            },

            events: events,

            eventClick: function(info) {
                const modal = document.getElementById("eventModal");
                if (!modal) return;

                document.getElementById("eventTitle").innerText =
                    info.event.title || "Untitled Event";

                document.getElementById("eventDate").innerText =
                    info.event.start ? info.event.start.toLocaleString() : "No date";

                const p = info.event.extendedProps;
                document.getElementById("eventDetails").innerHTML = `
                    <p><strong>Type:</strong>     ${p.type     || "N/A"}</p>
                    <p><strong>Task:</strong>     ${p.task     || info.event.title || "N/A"}</p>
                    <p><strong>Priority:</strong> ${p.priority || "N/A"}</p>
                    <p><strong>Duration:</strong> ${p.duration || "N/A"}</p>
                    <p><strong>Hours:</strong>    ${p.hours    || "N/A"}</p>
                `;

                modal.classList.remove("hidden");
            }
        });

        calendar.render();

    } catch (err) {
        console.error(err);
    }
}

function closeEventModal() {
    const modal = document.getElementById("eventModal");
    if (modal) modal.classList.add("hidden");
}

/* ============================================================
   TASKS
   ============================================================ */
async function createTask() {
    requireAuth();

    const body = {
        title:        document.getElementById("title")?.value,
        estimated_hr: parseFloat(document.getElementById("hours")?.value),
        priority:     parseInt(document.getElementById("priority")?.value),
        start_date:   document.getElementById("start")?.value,
        deadline:     document.getElementById("deadline")?.value
    };

    if (!body.title || !body.estimated_hr || !body.priority) {
        showToast("Fill all task fields", true);
        return;
    }

    try {
        await api("/tasks", "POST", body);
        showToast("Task added!");
        loadTasks();
    } catch {}
}

async function deleteTask(taskId) {
    try {
        await api(`/tasks/${taskId}`, "DELETE");
        showToast("Task deleted");
        loadTasks();
    } catch {}
}

async function markComplete(taskId) {
    try {
        await api(`/tasks/${taskId}/status?status=Completed`, "PATCH");
        showToast("Task completed ✓");
        loadTasks();
    } catch {}
}

function openEditModal(id, title, hours, priority, start, deadline) {
    const modal = document.getElementById("editModal");
    if (!modal) return;

    document.getElementById("editTaskId").value   = id;
    document.getElementById("editTitle").value    = title;
    document.getElementById("editHours").value    = hours;
    document.getElementById("editPriority").value = priority;
    document.getElementById("editStart").value    = start    ? start.toString().split("T")[0]    : "";
    document.getElementById("editDeadline").value = deadline ? deadline.toString().split("T")[0] : "";

    modal.classList.remove("hidden");
}

function closeEditModal() {
    const modal = document.getElementById("editModal");
    if (modal) modal.classList.add("hidden");
}

async function saveTaskEdit() {
    const taskId = document.getElementById("editTaskId").value;

    const body = {
        title:        document.getElementById("editTitle").value,
        estimated_hr: parseFloat(document.getElementById("editHours").value),
        priority:     parseInt(document.getElementById("editPriority").value),
        start_date:   document.getElementById("editStart").value,
        deadline:     document.getElementById("editDeadline").value
    };

    if (!body.start_date || !body.deadline) {
        showToast("Please select both dates", true);
        return;
    }

    try {
        await api(`/tasks/${taskId}`, "PUT", body);
        showToast("Task updated!");
        closeEditModal();
        loadTasks();
    } catch (err) {
        console.error(err);
        showToast("Update failed", true);
    }
}

async function loadTasks() {
    requireAuth();

    const box = document.getElementById("taskList");
    if (!box) return;

    try {
        const tasks = await api("/tasks");
        box.innerHTML = "";

        if (!tasks.length) {
            box.innerHTML = `<p class="muted-text" style="padding:20px 0">No tasks yet — add one!</p>`;
            updateTaskCounts(0, 0, 0);
            return;
        }

        const today     = new Date().toISOString().split("T")[0];
        const sortValue = document.getElementById("sortTasks")?.value;

        if (sortValue === "priority") {
            tasks.sort((a, b) => b.Priority - a.Priority);
        } else if (sortValue === "deadline") {
            tasks.sort((a, b) => new Date(a.DeadLine) - new Date(b.DeadLine));
        }

        const pending   = tasks.filter(t => t.Status !== "Completed").length;
        const completed = tasks.filter(t => t.Status === "Completed").length;
        const overdue   = tasks.filter(t => t.Status !== "Completed" && t.DeadLine < today).length;

        updateTaskCounts(pending, completed, overdue);

        tasks.forEach(t => {
            const isOverdue = t.Status !== "Completed" && t.DeadLine && t.DeadLine.split("T")[0] < today;

            let priorityLabel = "Low";
            let priorityClass = "low-priority";

            if (t.Priority >= 8)      { priorityLabel = "High";   priorityClass = "high-priority"; }
            else if (t.Priority >= 5) { priorityLabel = "Medium"; priorityClass = "medium-priority"; }

            const deadlineStr = t.DeadLine
                ? new Date(t.DeadLine).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
                : "No deadline";

            box.innerHTML += `
            <div class="task-card
                ${t.Status === "Completed" ? "task-done"    : ""}
                ${isOverdue               ? " task-overdue" : ""}"
                data-title="${escapeAttr(t.Title)}">

                <div class="task-header">
                    <h3>${escapeHtml(t.Title)}</h3>
                    <span class="priority-badge ${priorityClass}">${priorityLabel}</span>
                </div>

                <div class="task-info-grid">
                    <div class="task-pill">
                        <span class="task-icon">⏱</span>
                        <strong>${t.Estimated_Hr}h estimated</strong>
                    </div>
                    <div class="task-pill">
                        <span class="task-icon">📅</span>
                        <strong>${deadlineStr}</strong>
                    </div>
                    <div class="task-pill">
                        <span class="task-icon">🎯</span>
                        <strong>Priority ${t.Priority}/10</strong>
                    </div>
                </div>

                <!-- 3-dot menu -->
                <div class="task-menu-wrapper">
                    <button class="menu-btn" onclick="toggleTaskMenu(${t.Task_ID})" title="Options">⋮</button>

                    <div id="menu-${t.Task_ID}" class="task-menu hidden">
                        <button onclick="openEditModal(
                            ${t.Task_ID},
                            '${escapeAttr(t.Title)}',
                            ${t.Estimated_Hr},
                            ${t.Priority},
                            '${t.Start_Date || ""}',
                            '${t.DeadLine   || ""}'
                        )">✏️ Edit</button>

                        <button onclick="markComplete(${t.Task_ID})">✓ Complete</button>

                        <button onclick="deleteTask(${t.Task_ID})"
                            style="color:#ef4444">🗑 Delete</button>
                    </div>
                </div>
            </div>
            `;
        });

    } catch (err) {
        console.error(err);
    }
}

function updateTaskCounts(pending, completed, overdue) {
    const p = document.getElementById("pendingCount");
    const c = document.getElementById("completedCount");
    const o = document.getElementById("overdueCount");
    if (p) p.innerText = pending;
    if (c) c.innerText = completed;
    if (o) o.innerText = overdue;
}

function filterTasks() {
    const search = document.getElementById("searchTask").value.toLowerCase();
    document.querySelectorAll(".task-card").forEach(card => {
        const title = card.dataset.title.toLowerCase();
        card.style.display = title.includes(search) ? "" : "none";
    });
}

/* tiny XSS helpers */
function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function escapeAttr(str) {
    return String(str).replace(/'/g, "\\'");
}

/* ============================================================
   AVAILABILITY
   ============================================================ */
let editingAvailabilityId = null;

function formatTime(time) {
    return new Date(`2000-01-01T${time}`).toLocaleTimeString([], {
        hour:   "2-digit",
        minute: "2-digit"
    });
}

async function loadAvailability() {
    requireAuth();

    const box = document.getElementById("availabilityList");
    if (!box) return;

    try {
        const data  = await api("/availability");
        const today = new Date().toISOString().split("T")[0];

        const filteredData = data.filter(a => a.Available_Date >= today);

        box.innerHTML = "";

        const totalEl    = document.getElementById("totalSlots");
        const todayEl    = document.getElementById("todaySlots");
        const upcomingEl = document.getElementById("upcomingSlots");

        if (totalEl)    totalEl.innerText    = filteredData.length;
        if (todayEl)    todayEl.innerText    = filteredData.filter(a => a.Available_Date === today).length;
        if (upcomingEl) upcomingEl.innerText = filteredData.filter(a => a.Available_Date > today).length;

        if (!filteredData.length) {
            box.innerHTML = `<p class="muted-text" style="padding:16px 0">No upcoming availability slots.</p>`;
            return;
        }

        filteredData.forEach(a => {
            const dateLabel = new Date(a.Available_Date).toLocaleDateString("en-GB", {
                weekday: "short",
                day:     "numeric",
                month:   "short",
                year:    "numeric"
            });

            box.innerHTML += `
            <div class="availability-card">

                <!-- 3-dot menu -->
                <div class="task-menu-wrapper">
                    <button class="menu-btn" onclick="toggleMenu(this)" title="Options">⋮</button>

                    <div class="task-menu hidden">
                        <button onclick="openEditAvailability(
                            ${a.Availability_ID},
                            '${a.Available_Date}',
                            '${a.Start_Time}',
                            '${a.End_Time}'
                        )">✏️ Edit</button>

                        <button onclick="deleteAvailability(${a.Availability_ID})"
                            style="color:#ef4444">🗑 Delete</button>
                    </div>
                </div>

                <div class="availability-left">
                    <p class="availability-label">Available on</p>
                    <h3 class="availability-date">${dateLabel}</h3>
                </div>

                <div class="availability-time-row">
                    <span class="time-block">${formatTime(a.Start_Time)}</span>
                    <span class="time-separator">→</span>
                    <span class="time-block">${formatTime(a.End_Time)}</span>
                </div>
            </div>
            `;
        });

    } catch (err) {
        console.error(err);
    }
}

function addTimeSlot() {
    const container = document.getElementById("timeSlotsContainer");
    if (!container) return;

    const slot = document.createElement("div");
    slot.className = "time-slot-row";
    slot.innerHTML = `
        <div class="time-input-group">
            <label>Start Time</label>
            <input type="time" class="start_time">
        </div>
        <div class="time-input-group">
            <label>End Time</label>
            <input type="time" class="end_time">
        </div>
        <button type="button" class="remove-slot-btn" onclick="removeSlot(this)">✕</button>
    `;
    container.appendChild(slot);
}

function removeSlot(btn) {
    btn.parentElement.remove();
}

function openEditAvailability(id, date, start, end) {
    editingAvailabilityId = id;

    const formTitle = document.getElementById("availabilityFormTitle");
    if (formTitle) formTitle.innerText = "Edit Availability";

    document.getElementById("avail_date").value             = date;
    document.querySelector(".start_time").value             = start.slice(0, 5);
    document.querySelector(".end_time").value               = end.slice(0, 5);

    window.scrollTo({ top: 0, behavior: "smooth" });
}

async function saveAvailability() {
    requireAuth();

    const date = document.getElementById("avail_date").value;
    if (!date) { showToast("Select a date", true); return; }

    try {
        if (editingAvailabilityId) {
            /* EDIT MODE */
            const start = document.querySelector(".start_time").value;
            const end   = document.querySelector(".end_time").value;

            await api(`/availability/${editingAvailabilityId}`, "PUT", {
                available_date: date,
                start_time: start,
                end_time:   end
            });

            showToast("Availability updated!");

            editingAvailabilityId = null;
            const ft = document.getElementById("availabilityFormTitle");
            if (ft) ft.innerText = "Add Availability";

            clearAvailabilityForm();
            loadAvailability();
            return;
        }

        /* CREATE MODE — save all rows */
        const rows = document.querySelectorAll(".time-slot-row");
        let savedCount = 0;

        for (const row of rows) {
            const start = row.querySelector(".start_time")?.value;
            const end   = row.querySelector(".end_time")?.value;
            if (!start || !end) continue;

            await api("/availability", "POST", {
                available_date: date,
                start_time: start,
                end_time:   end
            });

            savedCount++;
        }

        if (!savedCount) { showToast("Add at least 1 valid slot", true); return; }

        showToast(`${savedCount} slot(s) saved!`);
        clearAvailabilityForm();
        loadAvailability();

    } catch (err) {
        console.error(err);
    }
}

function clearAvailabilityForm() {
    const dateEl = document.getElementById("avail_date");
    if (dateEl) dateEl.value = "";
    document.querySelectorAll(".start_time, .end_time").forEach(i => i.value = "");
}

async function deleteAvailability(id) {
    try {
        await api(`/availability/${id}`, "DELETE");
        showToast("Availability deleted!");
        loadAvailability();
    } catch (err) {
        console.error(err);
    }
}

/* ============================================================
   STUDY PLAN
   ============================================================ */
async function generatePlan() {
    requireAuth();

    try {
        const data = await api("/generate-plan", "POST");
        showToast(`Plan generated (${data.entries || 0} sessions)`);
        if (typeof loadStudyPlan === "function") loadStudyPlan();
    } catch (err) {
        console.error(err);
    }
}

async function loadStudyPlan() {
    requireAuth();

    const box    = document.getElementById("studyPlanContainer");
    const filter = document.getElementById("studyFilter");
    if (!box) return;

    try {
        const plans = await api("/study-plan");

        /* populate subject filter */
        const subjects = new Set();
        plans.forEach(plan => {
            subjects.add(plan.Task_Title || plan.task_title || plan.Title || "Study Session");
        });

        if (filter) {
            filter.innerHTML = `<option value="all">All Subjects</option>`;
            subjects.forEach(s => {
                filter.innerHTML += `<option value="${escapeAttr(s)}">${escapeHtml(s)}</option>`;
            });

            filter.onchange = () => {
                renderPlans(
                    filter.value === "all"
                        ? plans
                        : plans.filter(p => (p.Task_Title || p.task_title || p.Title || "Study Session") === filter.value)
                );
            };
        }

        renderPlans(plans);

        function renderPlans(data) {
            box.innerHTML = "";

            if (!data.length) {
                box.innerHTML = `
                    <div class="empty-plan">
                        <div class="empty-icon">📚</div>
                        <h2>No Study Plans Yet</h2>
                        <p>Click "Generate Plan" to create your AI schedule.</p>
                    </div>
                `;
                return;
            }

            data.forEach(plan => {
                const title = plan.Task_Title || plan.task_title || plan.Title || "Study Session";
                const date  = plan.Plan_Date  || plan.plan_date  || plan.Available_Date || new Date().toISOString().split("T")[0];
                const start = (plan.Start_Time || plan.start_time || "00:00").toString().slice(0, 5);
                const end   = (plan.End_Time   || plan.end_time   || "00:00").toString().slice(0, 5);
                const hours = plan.Estimated_Hours || plan.estimated_hours || plan.Estimated_Hr || 1;

                const dateLabel = new Date(date).toLocaleDateString("en-GB", {
                    weekday: "short", day: "numeric", month: "short"
                });

                box.innerHTML += `
                <div class="study-card" data-subject="${escapeAttr(title)}">
                    <div class="study-top">
                        <span class="study-badge">AI PLAN</span>
                    </div>
                    <h3>${escapeHtml(title)}</h3>
                    <div class="study-date">📅 ${dateLabel}</div>
                    <div class="study-time">
                        ${start}
                        <span style="color:var(--muted)">→</span>
                        ${end}
                    </div>
                    <div class="study-footer">
                        <span>⏱ ${hours} hr</span>
                    </div>
                </div>
                `;
            });
        }

    } catch (err) {
        console.error(err);
    }
}

/* ============================================================
   DASHBOARD
   ============================================================ */
async function loadDashboard() {
    requireAuth();

    try {
        const [tasks, availability, plan] = await Promise.all([
            api("/tasks"),
            api("/availability"),
            api("/study-plan")
        ]);

        animateValue("totalTasks",   tasks.length);
        animateValue("totalAvail",   availability.length);
        animateValue("totalPlanned", plan.length);

        loadTaskPriorityBoard(tasks);
        loadDeadlineCalendar(tasks);

    } catch (err) {
        console.error(err);
    }
}

/* ============================================================
   TASK PRIORITY BOARD
   ============================================================ */
function loadTaskPriorityBoard(tasks) {
    const board = document.getElementById("taskPriorityBoard");
    if (!board) return;

    board.innerHTML = "";

    if (!tasks.length) {
        board.innerHTML = `<p class="muted-text">No tasks added yet</p>`;
        return;
    }

    const sorted = [...tasks].sort((a, b) => b.Priority - a.Priority).slice(0, 8);

    sorted.forEach(task => {
        const width = Math.min(task.Estimated_Hr * 35, 100);
        board.innerHTML += `
        <div class="task-rank-card">
            <div class="task-rank-header">
                <span>${escapeHtml(task.Title)}</span>
                <span>P${task.Priority}</span>
            </div>
            <div class="task-progress-bar">
                <div class="task-progress-fill" style="width:${width}%"></div>
            </div>
            <small style="color:var(--muted);font-size:12px">${task.Estimated_Hr} hrs estimated</small>
        </div>
        `;
    });
}

/* ============================================================
   DEADLINE CALENDAR
   ============================================================ */
function loadDeadlineCalendar(tasks) {
    const el = document.getElementById("deadlineCalendar");
    if (!el || typeof flatpickr === "undefined") return;

    const tasksWithDeadline = tasks.filter(t => t.DeadLine);

    flatpickr("#deadlineCalendar", {
        inline:     true,
        dateFormat: "Y-m-d",

        onDayCreate(dObj, dStr, fp, dayElem) {
            const date = dayElem.dateObj.toISOString().split("T")[0];

            const hits = tasksWithDeadline.filter(task =>
                task.DeadLine.split("T")[0] === date
            );

            if (hits.length) {
                dayElem.classList.add("deadline-day");

                dayElem.addEventListener("click", () => {
                    const popup = document.getElementById("deadlinePopup");
                    if (!popup) return;

                    document.getElementById("popupTaskTitle").innerText =
                        hits.map(t => t.Title).join(", ");

                    document.getElementById("popupTaskDate").innerText =
                        "Deadline: " + date;

                    document.getElementById("popupTaskPriority").innerText =
                        "Highest Priority: " + Math.max(...hits.map(t => t.Priority));

                    popup.classList.remove("hidden");
                });
            }
        }
    });
}

function closeDeadlinePopup() {
    const popup = document.getElementById("deadlinePopup");
    if (popup) popup.classList.add("hidden");
}

/* ============================================================
   NUMBER ANIMATION
   ============================================================ */
function animateValue(id, end) {
    const el = document.getElementById(id);
    if (!el) return;

    let start = 0;
    const increment = Math.max(1, Math.ceil(end / 25));

    const timer = setInterval(() => {
        start += increment;
        if (start >= end) {
            el.innerText = end;
            clearInterval(timer);
        } else {
            el.innerText = start;
        }
    }, 35);
}

/* ============================================================
   ANALYTICS
   ============================================================ */

/* Global Chart.js dark defaults — set once when the file loads */
if (typeof Chart !== "undefined") {
    Chart.defaults.color           = "#94a3b8";
    Chart.defaults.borderColor     = "rgba(255,255,255,0.08)";
    Chart.defaults.backgroundColor = [
        "rgba(124,58,237,.75)",
        "rgba(6,182,212,.75)",
        "rgba(239,68,68,.75)",
        "rgba(34,197,94,.75)",
        "rgba(245,158,11,.75)",
        "rgba(99,102,241,.75)"
    ];
}

async function loadAnalytics() {
    requireAuth();

    try {
        const [tasks, studyPlan] = await Promise.all([
            api("/tasks"),
            api("/study-plan")
        ]);

        /* KPIs */
        const totalTasks    = tasks.length;
        const completedTasks= tasks.filter(t => t.Status === "Completed").length;
        const completionRate= totalTasks ? ((completedTasks / totalTasks) * 100).toFixed(1) : 0;

        const setKPI = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
        setKPI("totalTasksKPI",    totalTasks);
        setKPI("completedTasksKPI",completedTasks);
        setKPI("completionRateKPI",completionRate + "%");

        const chartDefaults = {
            plugins: {
                legend: { labels: { color: "#94a3b8", font: { family: "Inter" } } }
            },
            scales: {
                x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,.06)" } },
                y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,.06)" } }
            }
        };

        /* Priority doughnut */
        const priorityCount = {};
        tasks.forEach(t => {
            const label = "P" + t.Priority;
            priorityCount[label] = (priorityCount[label] || 0) + 1;
        });

        const priorityCanvas = document.getElementById("priorityChart");
        if (priorityCanvas) {
            new Chart(priorityCanvas, {
                type: "doughnut",
                data: {
                    labels: Object.keys(priorityCount),
                    datasets: [{
                        data: Object.values(priorityCount),
                        borderWidth: 0,
                        hoverOffset: 6
                    }]
                },
                options: {
                    plugins: {
                        legend: { labels: { color: "#94a3b8" } }
                    }
                }
            });
        }

        /* Status bar chart */
        const statusCount = {};
        tasks.forEach(t => {
            statusCount[t.Status] = (statusCount[t.Status] || 0) + 1;
        });

        const statusCanvas = document.getElementById("statusChart");
        if (statusCanvas) {
            new Chart(statusCanvas, {
                type: "bar",
                data: {
                    labels: Object.keys(statusCount),
                    datasets: [{
                        label: "Tasks",
                        data:  Object.values(statusCount),
                        backgroundColor: [
                            "rgba(124,58,237,.7)",
                            "rgba(34,197,94,.7)",
                            "rgba(239,68,68,.7)"
                        ],
                        borderRadius: 8,
                        borderWidth:  0
                    }]
                },
                options: chartDefaults
            });
        }

        /* Study hours line chart */
        const hoursByDate = {};
        studyPlan.forEach(item => {
            const date  = item.Plan_Date;
            const start = new Date(`2000-01-01T${item.Start_Time}`);
            const end   = new Date(`2000-01-01T${item.End_Time}`);
            hoursByDate[date] = (hoursByDate[date] || 0) + (end - start) / 3_600_000;
        });

        const hoursCanvas = document.getElementById("hoursChart");
        if (hoursCanvas) {
            new Chart(hoursCanvas, {
                type: "line",
                data: {
                    labels: Object.keys(hoursByDate),
                    datasets: [{
                        label:           "Study Hours",
                        data:            Object.values(hoursByDate),
                        tension:         0.35,
                        fill:            true,
                        backgroundColor: "rgba(124,58,237,.18)",
                        borderColor:     "#7c3aed",
                        pointBackgroundColor: "#06b6d4",
                        pointRadius:     4
                    }]
                },
                options: chartDefaults
            });
        }

        /* Upcoming deadlines list */
        const deadlineBox = document.getElementById("deadlineList");
        if (deadlineBox) {
            const today   = new Date().toISOString().split("T")[0];
            const pending = [...tasks]
                .filter(t => t.Status !== "Completed" && t.DeadLine >= today)
                .sort((a, b) => new Date(a.DeadLine) - new Date(b.DeadLine))
                .slice(0, 6);

            deadlineBox.innerHTML = "";

            if (!pending.length) {
                deadlineBox.innerHTML = `<p class="muted-text">No upcoming deadlines 🎉</p>`;
            } else {
                pending.forEach(task => {
                    const dl = new Date(task.DeadLine).toLocaleDateString("en-GB", {
                        day: "numeric", month: "short", year: "numeric"
                    });
                    deadlineBox.innerHTML += `
                    <div class="task-rank-card">
                        <div class="task-rank-header">
                            <span>${escapeHtml(task.Title)}</span>
                            <span>${dl}</span>
                        </div>
                    </div>
                    `;
                });
            }
        }

    } catch (err) {
        console.error(err);
    }
}