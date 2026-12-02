import os
from contextlib import contextmanager

import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

load_dotenv()

DB_CONFIG = {
    "dbname": os.getenv("DB_NAME", "employee_master_data"),
    "sslmode": os.getenv("DB_SSLMODE", "prefer"),
    "host": os.getenv("DB_HOST", "localhost"),
    "port": os.getenv("DB_PORT", "5432"),
    "user": os.getenv("DB_USER", "postgres"),
    "password": os.getenv("DB_PASSWORD", "12345"),
    "dbname": os.getenv("DB_NAME", "employee_master_data"),
}


def _connect():
    return psycopg2.connect(**DB_CONFIG, cursor_factory=RealDictCursor)


@contextmanager
def get_db():
    """Yields (cursor, connection); commits on success, rolls back on error."""
    connection = _connect()
    cursor = connection.cursor()
    try:
        yield cursor, connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        cursor.close()
        connection.close()


CREATE_TABLE_SQL = """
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
"""


def init_db():
    """Creates the employees table if it does not exist yet."""
    with get_db() as (cursor, _):
        cursor.execute(CREATE_TABLE_SQL)
