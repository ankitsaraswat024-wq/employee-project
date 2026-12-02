from datetime import date
from typing import List, Optional

from pydantic import BaseModel, EmailStr


class EmployeeBase(BaseModel):
    employee_id: str
    name: str
    email: EmailStr
    contact: Optional[str] = None
    dob: Optional[date] = None
    doj: Optional[date] = None
    photo_url: Optional[str] = None


class EmployeeResponse(EmployeeBase):
    id: int


class EmployeeListResponse(BaseModel):
    employees: List[EmployeeResponse]
