from datetime import datetime, timedelta


# 🔹 Remaining days
def calculate_remaining_days(deadline, start_date):
    today = datetime.now().date()

    if isinstance(start_date, datetime):
        start_date = start_date.date()
    if isinstance(deadline, datetime):
        deadline = deadline.date()

    effective_start = max(today, start_date)
    return (deadline - effective_start).days


# 🔹 Urgency
def calculate_urgency(remaining_days):
    if remaining_days <= 0:
        return float('inf')
    return 1 / remaining_days


# 🔹 Effort (quick win factor)
def calculate_effort(estimated_hr):
    if estimated_hr <= 0:
        return 0
    return 1 / estimated_hr


# 🔹 Score
def calculate_score(task):
    remaining_days = calculate_remaining_days(task["DeadLine"], task["start_date"])
    urgency = calculate_urgency(remaining_days)
    effort = calculate_effort(float(task["Estimated_Hr"]))

    priority_weight = 5
    urgency_weight = 3
    effort_weight = 2

    score = (
        task["Priority"] * priority_weight +
        urgency * urgency_weight +
        effort * effort_weight
    )

    return score


# 🔹 Sort tasks
def sort_tasks(tasks):
    return sorted(tasks, key=lambda t: calculate_score(t), reverse=True)


# 🔹 Combine date + time
def combine_datetime(date_val, time_val):
    if isinstance(date_val, datetime):
        date_val = date_val.date()
    if isinstance(time_val, datetime):
        time_val = time_val.time()

    return datetime.combine(date_val, time_val)

# 🔹 Main scheduler
def generate_study_plan(user_id, tasks, availability):
    plan = []

    tasks = sort_tasks(tasks)

    for slot in availability:
        slot_date = slot["Available_Date"]

        slot_start = combine_datetime(slot_date, slot["Start_Time"])
        slot_end = combine_datetime(slot_date, slot["End_Time"])

        available_time = (slot_end - slot_start).total_seconds() / 3600

        i = 0
        while i < len(tasks) and available_time > 0:
            task = tasks[i]

            task_start = task["start_date"]
            task["Estimated_Hr"] = float(task["Estimated_Hr"])
            max_session = 2
            required_time = min(task["Estimated_Hr"], max_session)

            # ✅ FIXED CONDITION
            if slot_date < task_start:
                i += 1
                continue

            if required_time <= available_time:
                end_time = slot_start + timedelta(hours=required_time)

                plan.append({
                    "User_ID": user_id,
                    "Task_ID": task["Task_ID"],
                    "Plan_Date": slot_date,
                    "Start_Time": slot_start.time(),
                    "End_Time": end_time.time()
                })
                
                break_time = timedelta(minutes=15)
                slot_start = end_time + break_time
                available_time -= required_time
                tasks.pop(i)

            else:
                end_time = slot_start + timedelta(hours=available_time)

                plan.append({
                    "User_ID": user_id,
                    "Task_ID": task["Task_ID"],
                    "Plan_Date": slot_date,
                    "Start_Time": slot_start.time(),
                    "End_Time": end_time.time()
                })

                task["Estimated_Hr"] -= available_time
                available_time = 0

            if i < len(tasks) and task in tasks:
                i += 1

    return plan