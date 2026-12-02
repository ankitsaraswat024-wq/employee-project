FIELDS = ("employee_id", "name", "email", "contact", "dob", "doj", "photo_url")


def create_employee(cursor, data):
    cursor.execute(
        """
        INSERT INTO employees (employee_id, name, email, contact, dob, doj, photo_url)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        RETURNING *
        """,
        tuple(data[f] for f in FIELDS),
    )
    return cursor.fetchone()


def get_employee(cursor, emp_id: int):
    cursor.execute("SELECT * FROM employees WHERE id = %s", (emp_id,))
    return cursor.fetchone()


def get_all_employees(cursor):
    cursor.execute("SELECT * FROM employees ORDER BY id DESC")
    return cursor.fetchall()


def update_employee(cursor, emp_id: int, data):
    cursor.execute(
        """
        UPDATE employees
        SET employee_id=%s, name=%s, email=%s, contact=%s, dob=%s, doj=%s, photo_url=%s
        WHERE id=%s
        RETURNING *
        """,
        tuple(data[f] for f in FIELDS) + (emp_id,),
    )
    return cursor.fetchone()


def delete_employee(cursor, emp_id: int):
    cursor.execute("DELETE FROM employees WHERE id = %s RETURNING *", (emp_id,))
    return cursor.fetchone()
