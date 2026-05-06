from app.db.connection import get_connection


# =======================
# 🔹 CREATE USER (AUTH)
# =======================
def create_user_with_password(name, password_hash):
    conn = get_connection()
    try:
        cursor = conn.cursor()

        cursor.execute("""
            INSERT INTO users (User_Name, Password_Hash)
            VALUES (?, ?)
        """, name, password_hash)

        conn.commit()
    finally:
        conn.close()


# =======================
# 🔹 GET USER
# =======================
def get_user_by_name(name):
    conn = get_connection()
    try:
        cursor = conn.cursor()

        cursor.execute("""
            SELECT * FROM users WHERE User_Name = ?
        """, name)

        row = cursor.fetchone()

        if not row:
            return None

        columns = [col[0] for col in cursor.description]
        return dict(zip(columns, row))

    finally:
        conn.close()


# =======================
# 🔹 CREATE TASK
# =======================
def create_task_query(user_id, task):
    conn = get_connection()
    try:
        cursor = conn.cursor()

        cursor.execute("""
            INSERT INTO tasks 
            (User_ID, Title, Estimated_Hr, Priority, start_date, DeadLine, Status)
            VALUES (?, ?, ?, ?, ?, ?, 'Pending')
        """,
        user_id,
        task.title,
        task.estimated_hr,
        task.priority,
        task.start_date,
        task.deadline
        )

        conn.commit()
    finally:
        conn.close()


# =======================
# 🔹 CREATE AVAILABILITY
# =======================
def create_availability_query(user_id, availability):
    conn = get_connection()
    try:
        cursor = conn.cursor()

        cursor.execute("""
            INSERT INTO availability 
            (User_ID, Available_Date, Start_Time, End_Time)
            VALUES (?, ?, ?, ?)
        """,
        user_id,
        availability.available_date,
        availability.start_time,
        availability.end_time
        )

        conn.commit()
    finally:
        conn.close()


# =======================
# 🔹 GET TASKS
# =======================
def get_tasks(user_id):
    conn = get_connection()
    try:
        cursor = conn.cursor()

        cursor.execute("""
            SELECT * FROM tasks WHERE User_ID = ?
        """, user_id)

        columns = [col[0] for col in cursor.description]
        return [dict(zip(columns, row)) for row in cursor.fetchall()]

    finally:
        conn.close()
        
# =======================
# 🔹 UPDATE TASK
# =======================
def update_task(task_id, user_id, task):
    conn = get_connection()
    try:
        cursor = conn.cursor()

        cursor.execute("""
            UPDATE tasks
            SET Title = ?,
                Estimated_Hr = ?,
                Priority = ?,
                Start_Date = ?,
                DeadLine = ?
            WHERE Task_ID = ? AND User_ID = ?
        """,
        task.title,
        task.estimated_hr,
        task.priority,
        task.start_date,
        task.deadline,
        task_id,
        user_id
        )

        conn.commit()

    finally:
        conn.close()
        
# =======================
# 🔹 DELETE TASK
# =======================
def delete_task(task_id, user_id):
    conn = get_connection()
    try:
        cursor = conn.cursor()

        cursor.execute("""
            DELETE FROM tasks
            WHERE Task_ID = ? AND User_ID = ?
        """, task_id, user_id)

        conn.commit()
    finally:
        conn.close()
        
# =======================
# 🔹 MARK COMPLETED TASK    
# =======================
def update_task_status(task_id, user_id, status):
    conn = get_connection()
    try:
        cursor = conn.cursor()

        cursor.execute("""
            UPDATE tasks
            SET Status = ?
            WHERE Task_ID = ? AND User_ID = ?
        """, status, task_id, user_id)

        conn.commit()
    finally:
        conn.close()

# =======================
# 🔹 GET AVAILABILITY
# =======================
def get_availability(user_id):
    conn = get_connection()
    try:
        cursor = conn.cursor()

        cursor.execute("""
            SELECT * FROM availability WHERE User_ID = ?
        """, user_id)

        columns = [col[0] for col in cursor.description]
        return [dict(zip(columns, row)) for row in cursor.fetchall()]

    finally:
        conn.close()


# =======================
# 🔹 DELETE OLD PLAN
# =======================
def delete_study_plan(user_id):
    conn = get_connection()
    try:
        cursor = conn.cursor()

        cursor.execute("""
            DELETE FROM study_plan WHERE User_ID = ?
        """, user_id)

        conn.commit()
    finally:
        conn.close()

# =======================
# 🔹 UPDATE AVAILABILITY
# =======================
def update_availability(avail_id, user_id, availability):
    conn = get_connection()
    try:
        cursor = conn.cursor()

        cursor.execute("""
            UPDATE availability
            SET Available_Date = ?,
                Start_Time = ?,
                End_Time = ?
            WHERE Availability_ID = ? AND User_ID = ?
        """,
        availability.available_date,
        availability.start_time,
        availability.end_time,
        avail_id,
        user_id
        )

        conn.commit()
    finally:
        conn.close()


# =======================
# 🔹 DELETE AVAILABILITY
# =======================
def delete_availability(avail_id, user_id):
    conn = get_connection()
    try:
        cursor = conn.cursor()

        cursor.execute("""
            DELETE FROM availability
            WHERE Availability_ID = ? AND User_ID = ?
        """, avail_id, user_id)

        conn.commit()
    finally:
        conn.close()

# =======================
# 🔹 INSERT STUDY PLAN
# =======================
def insert_study_plan(plan):
    conn = get_connection()
    try:
        cursor = conn.cursor()

        for entry in plan:
            cursor.execute("""
                INSERT INTO study_plan 
                (User_ID, Task_ID, Plan_Date, Start_Time, End_Time)
                VALUES (?, ?, ?, ?, ?)
            """,
            entry["User_ID"],
            entry["Task_ID"],
            entry["Plan_Date"],
            entry["Start_Time"],
            entry["End_Time"]
            )

        conn.commit()
    finally:
        conn.close()


# =======================
# 🔹 GET STUDY PLAN
# =======================
def get_study_plan(user_id):
    conn = get_connection()
    try:
        cursor = conn.cursor()

        cursor.execute("""
            SELECT 
                sp.User_ID,
                sp.Task_ID,
                t.Title,
                sp.Plan_Date,
                sp.Start_Time,
                sp.End_Time
            FROM study_plan sp
            JOIN tasks t
                ON sp.Task_ID = t.Task_ID
            WHERE sp.User_ID = ?
            ORDER BY sp.Plan_Date, sp.Start_Time
        """, user_id)

        columns = [col[0] for col in cursor.description]
        return [dict(zip(columns, row)) for row in cursor.fetchall()]

    finally:
        conn.close()