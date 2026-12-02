# Employee Management Project

```
EmployeeProject/
├── backend/          FastAPI + PostgreSQL API  (runs on http://localhost:8000)
│   ├── main.py       API routes
│   ├── crud.py       SQL queries
│   ├── database.py   DB connection + auto table creation
│   ├── schemas.py    Pydantic models
│   ├── schema.sql    Table definition (optional, created automatically)
│   ├── requirements.txt
│   ├── .env          DB settings (edit your password here)
│   └── uploads/      Employee photos
└── frontend/         React app  (runs on http://localhost:3000)
    ├── package.json
    ├── public/
    └── src/          App.js, api.js, ...
```

## Requirements
- Python 3.10+
- Node.js 18+ (with npm)
- PostgreSQL 13+

## 1. Create the database (once)
Open **pgAdmin** or **SQL Shell (psql)** and run:
```sql
CREATE DATABASE employee_master_data;
```
If your postgres password is not `12345`, change `DB_PASSWORD` in `backend/.env`.
The `employees` table is created automatically when the backend starts.

## 2. Run the backend (terminal 1)
Windows:
```bat
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```
macOS / Linux:
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```
Check it: http://localhost:8000/docs

## 3. Run the frontend (terminal 2)
```bash
cd frontend
npm install
npm start
```
The app opens at http://localhost:3000. Keep both terminals running.

## Troubleshooting
- **`password authentication failed`** – fix `DB_PASSWORD` in `backend/.env`.
- **`database "employee_master_data" does not exist`** – do step 1.
- **PowerShell blocks `activate`** – run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.
- **Port 8000 busy** – `uvicorn main:app --reload --port 8001`, then create `frontend/.env` with `REACT_APP_API_URL=http://localhost:8001` and restart `npm start`.
- **Existing table from an older version** – it keeps working; to get the new unique Employee ID rule, run `DROP TABLE employees;` and restart the backend (this deletes existing rows).
