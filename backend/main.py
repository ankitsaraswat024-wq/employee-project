import uuid
from contextlib import asynccontextmanager
from datetime import date, datetime
from pathlib import Path
from typing import Optional
import os

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from psycopg2.errors import UniqueViolation

from crud import create_employee, delete_employee, get_all_employees, get_employee, update_employee
from database import get_db, init_db
from schemas import EmployeeListResponse, EmployeeResponse


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()  # create the employees table on first start
    yield


app = FastAPI(title="Employee Management API", lifespan=lifespan)

app.add_middleware(
 origins = ["http://localhost:3000", "http://127.0.0.1:3000"]
if os.getenv("FRONTEND_URL"):
    origins.append(os.getenv("FRONTEND_URL").rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Photos are stored next to this file, so it works no matter where uvicorn is started from
UPLOAD_DIR = Path(__file__).resolve().parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

ALLOWED_EXT = {"png", "jpg", "jpeg", "gif", "webp"}


def get_db_session():
    with get_db() as db:
        yield db


def parse_date(value: str, field: str) -> Optional[date]:
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail=f"{field} must be in YYYY-MM-DD format")


async def save_photo(photo: Optional[UploadFile], request: Request) -> Optional[str]:
    if photo is None or not photo.filename:
        return None
    ext = photo.filename.rsplit(".", 1)[-1].lower() if "." in photo.filename else ""
    if ext not in ALLOWED_EXT:
        raise HTTPException(status_code=400, detail="Photo must be an image (png, jpg, jpeg, gif, webp)")
    filename = f"{uuid.uuid4()}.{ext}"
    (UPLOAD_DIR / filename).write_bytes(await photo.read())
    return f"{str(request.base_url).rstrip('/')}/uploads/{filename}"


def unique_error(e: UniqueViolation) -> HTTPException:
    msg = str(e)
    if "email" in msg:
        return HTTPException(status_code=400, detail="Email already exists!")
    if "employee_id" in msg:
        return HTTPException(status_code=400, detail="Employee ID already exists!")
    return HTTPException(status_code=400, detail="Duplicate value")


@app.get("/")
def root():
    return {"message": "Employee Management API is running. Open /docs for the API docs."}


@app.post("/employees/", response_model=EmployeeResponse)
async def create_employee_api(
    request: Request,
    employeeId: str = Form(...),
    name: str = Form(...),
    email: str = Form(...),
    contact: str = Form(""),
    dob: str = Form(""),
    doj: str = Form(""),
    photo: Optional[UploadFile] = File(None),
    db=Depends(get_db_session),
):
    cursor, connection = db
    data = {
        "employee_id": employeeId.strip(),
        "name": name.strip(),
        "email": email.strip(),
        "contact": contact,
        "dob": parse_date(dob, "dob"),
        "doj": parse_date(doj, "doj"),
        "photo_url": await save_photo(photo, request),
    }
    try:
        return create_employee(cursor, data)
    except UniqueViolation as e:
        connection.rollback()
        raise unique_error(e)


@app.get("/employees/", response_model=EmployeeListResponse)
def read_employees(db=Depends(get_db_session)):
    return {"employees": get_all_employees(db[0])}


@app.get("/employees/{emp_id}", response_model=EmployeeResponse)
def read_employee(emp_id: int, db=Depends(get_db_session)):
    employee = get_employee(db[0], emp_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@app.put("/employees/{emp_id}", response_model=EmployeeResponse)
async def update_employee_api(
    emp_id: int,
    request: Request,
    employeeId: str = Form(...),
    name: str = Form(...),
    email: str = Form(...),
    contact: str = Form(""),
    dob: str = Form(""),
    doj: str = Form(""),
    photo: Optional[UploadFile] = File(None),
    db=Depends(get_db_session),
):
    cursor, connection = db
    existing = get_employee(cursor, emp_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Employee not found")

    new_photo = await save_photo(photo, request)
    data = {
        "employee_id": employeeId.strip(),
        "name": name.strip(),
        "email": email.strip(),
        "contact": contact,
        "dob": parse_date(dob, "dob"),
        "doj": parse_date(doj, "doj"),
        # keep the old photo when no new one is uploaded
        "photo_url": new_photo or existing["photo_url"],
    }
    try:
        return update_employee(cursor, emp_id, data)
    except UniqueViolation as e:
        connection.rollback()
        raise unique_error(e)


@app.delete("/employees/{emp_id}", response_model=EmployeeResponse)
def delete_employee_api(emp_id: int, db=Depends(get_db_session)):
    deleted = delete_employee(db[0], emp_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Employee not found")
    return deleted
