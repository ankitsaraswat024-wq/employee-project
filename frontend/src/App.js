import React, { useState, useEffect, useMemo } from "react";
import "./App.css";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TablePagination,
  TextField,
  IconButton,
  Button,
} from "@mui/material";
import { useReactTable, getCoreRowModel, flexRender, getSortedRowModel } from "@tanstack/react-table";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import { getEmployees, addEmployee, updateEmployee, deleteEmployee } from "./api";

function App() {
  const [formData, setFormData] = useState({
    employeeId: "",
    name: "",
    email: "",
    contact: "+91",
    dob: "",
    doj: "",
    photo: null,
  });

  const [errors, setErrors] = useState({});
  const [employees, setEmployees] = useState([]);
  const [preview, setPreview] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null); // database id of the row being edited
  const [searchTerm, setSearchTerm] = useState("");

  // Table pagination & sorting
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [sorting, setSorting] = useState([]);

  // Fetch employees
  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      setEmployees(await getEmployees());
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  const handleChange = (e) => {
    if (e.target.name === "photo") {
      const file = e.target.files[0];
      setFormData({ ...formData, photo: file });
      setPreview(file ? URL.createObjectURL(file) : null);
    } else if (e.target.name === "contact") {
      let value = e.target.value;
      if (!value.startsWith("+91")) value = "+91" + value.replace(/^\+?91?/, "");
      let digits = value.replace("+91", "").replace(/\D/g, "");
      if (digits.length > 10) digits = digits.slice(0, 10);
      value = "+91" + digits;
      setFormData({ ...formData, contact: value });
    } else {
      setFormData({ ...formData, [e.target.name]: e.target.value });
    }
  };

  // Validation
  const validateForm = () => {
    const newErrors = {};
    const nameRegex = /^[A-Za-z\s]+$/;
    const emailRegex = /^[^\s@]+@gmail\.com$/;
    const contactRegex = /^\+91[0-9]{10}$/;

    if (!nameRegex.test(formData.name)) newErrors.name = "Name should contain only alphabets and spaces.";
    if (!emailRegex.test(formData.email)) newErrors.email = "Enter a valid Gmail address.";
    if (!contactRegex.test(formData.contact)) newErrors.contact = "Contact must start with +91 and be followed by 10 digits.";
    if (!formData.dob) newErrors.dob = "Please select Date of Birth.";
    if (!formData.doj) newErrors.doj = "Please select Date of Joining.";

    if (formData.dob && formData.doj) {
      const dobDate = new Date(formData.dob);
      const dojDate = new Date(formData.doj);
      if (dobDate >= dojDate) {
        newErrors.dob = "DOB must be earlier than DOJ.";
      } else {
        const ageAtJoining =
          dojDate.getFullYear() - dobDate.getFullYear() -
          (dojDate.getMonth() < dobDate.getMonth() ||
          (dojDate.getMonth() === dobDate.getMonth() && dojDate.getDate() < dobDate.getDate())
            ? 1
            : 0);
        if (ageAtJoining < 18) newErrors.doj = "Employee must be at least 18 years old at joining.";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const data = new FormData();
    Object.keys(formData).forEach((key) => {
      if (formData[key]) data.append(key, formData[key]);
    });

    try {
      if (isEditing) await updateEmployee(editingId, data);
      else await addEmployee(data);
      alert(isEditing ? "Employee updated successfully!" : "Employee added successfully!");
      resetForm();
      fetchEmployees();
    } catch (error) {
      console.error("Error submitting form:", error);
      alert(error.message || "An error occurred!");
    }
  };

  const resetForm = () => {
    setFormData({
      employeeId: "",
      name: "",
      email: "",
      contact: "+91",
      dob: "",
      doj: "",
      photo: null,
    });
    setPreview(null);
    setIsEditing(false);
    setEditingId(null);
    setErrors({});
    const fileInput = document.querySelector('input[name="photo"]');
    if (fileInput) fileInput.value = "";
  };

  // Edit
  const handleEdit = (emp) => {
    setFormData({
      employeeId: emp.employee_id,
      name: emp.name,
      email: emp.email,
      contact: (emp.contact || "").startsWith("+91") ? emp.contact : "+91" + (emp.contact || ""),
      dob: emp.dob || "",
      doj: emp.doj || "",
      photo: null,
    });
    setPreview(emp.photo_url || null);
    setIsEditing(true);
    setEditingId(emp.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setErrors({});
  };

  // Delete
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this employee?")) return;
    try {
      await deleteEmployee(id);
      alert("Employee deleted successfully!");
      fetchEmployees();
    } catch (error) {
      console.error("Error deleting employee:", error);
      alert(error.message || "An error occurred!");
    }
  };

  // Filtered employees
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) =>
      `${emp.employee_id} ${emp.name} ${emp.email} ${emp.contact || ""}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    );
  }, [employees, searchTerm]);

  // Table columns
  const columns = useMemo(
    () => [
      { header: "Emp ID", accessorKey: "employee_id" },
      { header: "Name", accessorKey: "name" },
      { header: "Email", accessorKey: "email" },
      { header: "Contact", accessorKey: "contact" },
      { header: "DOB", accessorKey: "dob" },
      { header: "DOJ", accessorKey: "doj" },
      {
        header: "Photo",
        accessorKey: "photo_url",
        enableSorting: false,
        cell: (info) =>
          info.getValue() ? (
            <img src={info.getValue()} alt="emp" width="50" style={{ borderRadius: "6px" }} />
          ) : (
            "No Image"
          ),
      },
      {
        header: "Actions",
        id: "actions",
        enableSorting: false,
        cell: (info) => {
          const emp = info.row.original;
          return (
            <>
              <IconButton color="primary" onClick={() => handleEdit(emp)}>
                <EditIcon />
              </IconButton>
              <IconButton color="error" onClick={() => handleDelete(emp.id)}>
                <DeleteIcon />
              </IconButton>
            </>
          );
        },
      },
    ],
    []
  );

  const table = useReactTable({
    data: filteredEmployees,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="main-container">
      {/* Form + Preview */}
      <div className="top-section">
        <div className="left-panel">
          <h2>{isEditing ? "Edit Employee" : "Employee Master"}</h2>
          <form onSubmit={handleSubmit}>
            <label>Employee ID:</label>
            <input type="text" name="employeeId" value={formData.employeeId} onChange={handleChange} required readOnly={isEditing} />
            <label>Name:</label>
            <input type="text" name="name" value={formData.name} onChange={handleChange} />
            {errors.name && <span className="error">{errors.name}</span>}
            <label>Email:</label>
            <input type="email" name="email" value={formData.email} onChange={handleChange} />
            {errors.email && <span className="error">{errors.email}</span>}
            <label>Contact No:</label>
            <input type="tel" name="contact" value={formData.contact} onChange={handleChange} maxLength={13} />
            {errors.contact && <span className="error">{errors.contact}</span>}
            <label>Date of Birth:</label>
            <input type="date" name="dob" value={formData.dob} onChange={handleChange} />
            {errors.dob && <span className="error">{errors.dob}</span>}
            <label>Date of Joining:</label>
            <input type="date" name="doj" value={formData.doj} onChange={handleChange} />
            {errors.doj && <span className="error">{errors.doj}</span>}
            <label>Photo:</label>
            <input type="file" name="photo" accept="image/*" onChange={handleChange} />
            <button type="submit">{isEditing ? "Update" : "Submit"}</button>
            {isEditing && (
              <button type="button" onClick={resetForm} style={{ marginTop: "10px", backgroundColor: "#c5df05ff", color: "white" }}>
                Cancel
              </button>
            )}
          </form>
        </div>
        <div className="photo-preview">
          <h3>Photo Preview</h3>
          <div className="preview-box">{preview ? <img src={preview} alt="Preview" /> : <p>No photo selected</p>}</div>
        </div>
      </div>

      {/* Table Section */}
      <Paper style={{ padding: "20px", borderRadius: "12px", marginTop: "20px" }}>
        <h3>Employee List</h3>
        <TextField
          label="Search by ID, Name, Email or Contact"
          variant="outlined"
          size="small"
          fullWidth
          style={{ marginBottom: "10px" }}
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setPage(0);
          }}
        />
        <TableContainer>
          <Table>
            <TableHead>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableCell
                      key={header.id}
                      style={{ fontWeight: "bold", cursor: "pointer" }}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getIsSorted() === "asc" && <ArrowUpwardIcon fontSize="small" />}
                      {header.column.getIsSorted() === "desc" && <ArrowDownwardIcon fontSize="small" />}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableHead>
            <TableBody>
              {table
                .getRowModel()
                .rows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((row) => (
                  <TableRow key={row.id} hover>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={filteredEmployees.length}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      </Paper>
    </div>
  );
}

export default App;
