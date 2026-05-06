from app.db.queries import get_tasks, get_availability, insert_study_plan
from app.services.scheduler import generate_study_plan


def run_scheduler(user_id):
    print("🔄 Fetching data...")

    tasks = get_tasks(user_id)
    availability = get_availability(user_id)

    print(f"📊 Tasks fetched: {len(tasks)}")
    print(f"⏳ Availability slots: {len(availability)}")

    if not tasks:
        print("⚠️ No tasks to schedule.")
        return

    if not availability:
        print("⚠️ No availability found.")
        return

    print("🧠 Generating study plan...")

    plan = generate_study_plan(user_id, tasks, availability)

    print(f"✅ Plan generated with {len(plan)} entries")

    if not plan:
        print("⚠️ No plan could be created.")
        return

    print("💾 Saving to database...")
    insert_study_plan(plan)

    print("🎉 Study plan successfully created!")


if __name__ == "__main__":
    run_scheduler(1)