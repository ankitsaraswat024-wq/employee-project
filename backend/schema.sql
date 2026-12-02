-- Optional: the backend creates this table automatically on startup.
-- Run manually with:  psql -U postgres -d employee_master_data -f schema.sql
CREATE TABLE IF NOT EXISTS employees (
    id          SERIAL PRIMARY KEY,
    employee_id VARCHAR(50)  NOT NULL UNIQUE,
    name        VARCHAR(100) NOT NULL,
    email       VARCHAR(100) NOT NULL UNIQUE,
    contact     VARCHAR(20),
    dob         DATE,
    doj         DATE,
    photo_url   VARCHAR(255)
);
