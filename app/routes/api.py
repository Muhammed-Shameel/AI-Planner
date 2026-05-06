from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from datetime import date, time
from app.db.queries import update_task, delete_task, update_task_status
import re
from fastapi import APIRouter, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt

from app.services.auth import (
    hash_password,
    verify_password,
    create_access_token,
    SECRET_KEY,
    ALGORITHM
)

from app.db.queries import (
    get_user_by_name,
    create_user_with_password,
    create_task_query,
    create_availability_query,
    get_tasks,
    get_availability,
    update_availability, 
    delete_availability,
    delete_study_plan,
    insert_study_plan,
    get_study_plan
)

from app.services.scheduler import generate_study_plan

router = APIRouter()

# 🔥 SIMPLE AUTH (NO OAUTH CONFUSION)
security = HTTPBearer()


# =======================
# 🔹 AUTH HELPER
# =======================

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")

        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")

        return user_id

    except:
        raise HTTPException(status_code=401, detail="Invalid token")


# =======================
# 🔹 MODELS
# =======================

class UserRegister(BaseModel):
    name: str
    password: str


class UserLogin(BaseModel):
    name: str
    password: str


class TaskCreate(BaseModel):
    title: str
    estimated_hr: float = Field(gt=0)
    priority: int = Field(ge=1, le=10)
    start_date: date
    deadline: date


class AvailabilityCreate(BaseModel):
    available_date: date
    start_time: time
    end_time: time


# =======================
# 🔹 ROUTES
# =======================

@router.get("/")
def home():
    return {"message": "API running"}


# 🔹 REGISTER
@router.post("/register")
def register(user: UserRegister):
    password_pattern = r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$"

    if not re.match(password_pattern, user.password):
        raise HTTPException(
            status_code=400,
            detail="Password must be 8+ chars with uppercase, lowercase, number and symbol"
        )

    existing_user = get_user_by_name(user.name)

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Username already exists"
        )

    hashed = hash_password(user.password)
    create_user_with_password(user.name, hashed)

    return {"message": "User registered"}

# 🔹 LOGIN
@router.post("/login")
def login(user: UserLogin):

    db_user = get_user_by_name(user.name)

    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")

    if not verify_password(user.password, db_user["Password_Hash"]):
        raise HTTPException(status_code=401, detail="Invalid password")

    token = create_access_token({"user_id": db_user["User_ID"]})

    return {"access_token": token}


# 🔹 CREATE TASK
@router.post("/tasks")
def create_task(
    task: TaskCreate,
    user_id: int = Depends(get_current_user)
):
    create_task_query(user_id, task)

    return {"message": "Task created", "task": task.dict()}

@router.put("/tasks/{task_id}")
def edit_task(task_id: int, task: TaskCreate, user_id: int = Depends(get_current_user)):
    update_task(task_id, user_id, task)
    return {"message": "Task updated"}

@router.delete("/tasks/{task_id}")
def remove_task(task_id: int, user_id: int = Depends(get_current_user)):
    delete_task(task_id, user_id)
    return {"message": "Task deleted"}

@router.patch("/tasks/{task_id}/status")
def change_status(task_id: int, status: str, user_id: int = Depends(get_current_user)):
    update_task_status(task_id, user_id, status)
    return {"message": "Status updated"}
# 🔹 ADD AVAILABILITY
@router.post("/availability")
def create_availability(
    availability: AvailabilityCreate,
    user_id: int = Depends(get_current_user)
):

    if availability.start_time >= availability.end_time:
        raise HTTPException(status_code=400, detail="Invalid time range")

    create_availability_query(user_id, availability)

    return {
        "message": "Availability created",
        "availability": availability.dict()
    }

@router.get("/availability")
def get_user_availability(user_id: int = Depends(get_current_user)):
    from app.db.queries import get_availability
    return get_availability(user_id)

@router.put("/availability/{avail_id}")
def edit_availability(
    avail_id: int,
    availability: AvailabilityCreate,
    user_id: int = Depends(get_current_user)
):
    if availability.start_time >= availability.end_time:
        raise HTTPException(status_code=400, detail="Invalid time range")

    update_availability(avail_id, user_id, availability)
    return {"message": "Availability updated"}


@router.delete("/availability/{avail_id}")
def remove_availability(
    avail_id: int,
    user_id: int = Depends(get_current_user)
):
    delete_availability(avail_id, user_id)
    return {"message": "Availability deleted"}

@router.post("/generate-plan")
def generate_plan(user_id: int = Depends(get_current_user)):
    try:
        tasks = get_tasks(user_id)
        availability = get_availability(user_id)

        print("TASKS:", tasks)
        print("AVAIL:", availability)

        if not tasks or not availability:
            return {"message": "No data found"}

        delete_study_plan(user_id)

        plan = generate_study_plan(user_id, tasks, availability)

        print("PLAN:", plan)

        if not plan:
            return {"message": "No plan generated"}

        insert_study_plan(plan)

        return {"message": "Plan generated", "entries": len(plan)}

    except Exception as e:
        print("🔥 ERROR:", str(e))   # VERY IMPORTANT
        return {"error": str(e)}
    
    
    
# 🔹 VIEW PLAN
@router.get("/study-plan")
def view_plan(user_id: int = Depends(get_current_user)):
    return get_study_plan(user_id)


# 🔹 GET TASKS
@router.get("/tasks")
def get_user_tasks(user_id: int = Depends(get_current_user)):
    return get_tasks(user_id)