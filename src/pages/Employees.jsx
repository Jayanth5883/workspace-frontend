import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import api from '../api/client';
import { getAccessToken } from '../api/authToken';

const emptyForm = {
  name: '',
  email: '',
  department: '',
  salary: '',
};

function Employees() {
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Fetch all employees
  const fetchEmployees = async () => {
    try {
      const response = await api.get('/api/employees');
      setEmployees(response.data.employees || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load employees'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  // Listen for real-time employee changes
  useEffect(() => {
    const token = getAccessToken();

    if (!token) return;

    const socket = io(
      import.meta.env.VITE_SOCKET_URL || '/',
      {
        auth: { token },
      }
    );

    socket.on('employee:created', (employee) => {
      setEmployees((current) =>
        current.some((item) => item.id === employee.id)
          ? current
          : [...current, employee]
      );
    });

    socket.on('employee:updated', (employee) => {
      setEmployees((current) =>
        current.map((item) =>
          item.id === employee.id ? employee : item
        )
      );
    });

    socket.on('employee:deleted', (id) => {
      setEmployees((current) =>
        current.filter((item) => item.id !== id)
      );
    });

    return () => socket.disconnect();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Create or update employee
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setMessage('');
    setSaving(true);

    try {
      const payload = {
        ...form,
        salary: Number(form.salary),
      };

      const response = editingId
        ? await api.patch(
          `/api/employees/${editingId}`,
          payload
        )
        : await api.post('/api/employees', payload);

      const employee = response.data.employee;

      setEmployees((current) => {
        const exists = current.some(
          (item) => item.id === employee.id
        );

        return exists
          ? current.map((item) =>
            item.id === employee.id ? employee : item
          )
          : [...current, employee];
      });

      setMessage(response.data.message);
      setForm(emptyForm);
      setEditingId(null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Operation failed'
      );
    } finally {
      setSaving(false);
    }
  };

  // Fetch individual employee before editing
  const handleEdit = async (employee) => {
    setError('');
    setMessage('');

    try {
      const response = await api.get(
        `/api/employees/${employee.id}`
      );

      const selectedEmployee = response.data.employee;

      setEditingId(selectedEmployee.id);

      setForm({
        name: selectedEmployee.name,
        email: selectedEmployee.email,
        department: selectedEmployee.department,
        salary: String(selectedEmployee.salary),
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to fetch employee details'
      );
    }
  };

  // Delete employee
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this employee?')) return;

    setError('');
    setMessage('');

    try {
      const response = await api.delete(
        `/api/employees/${id}`
      );

      setEmployees((current) =>
        current.filter((employee) => employee.id !== id)
      );

      setMessage(response.data.message);

      if (editingId === id) {
        setEditingId(null);
        setForm(emptyForm);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to delete employee'
      );
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
    setMessage('');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Employee Management</h1>
          <p className="page-subtitle">
            Manage employee records with live real-time updates across connected sessions.
          </p>
        </div>

        <div className="toolbar-group">
          <span className="badge badge-success">
            <span className="status-dot status-dot-online" />
            Live Sync Active
          </span>
          <Link to="/dashboard" className="btn btn-secondary">
            Back to Dashboard
          </Link>
        </div>
      </div>

      {message && (
        <div className="success-message" role="status">{message}</div>
      )}

      {error && (
        <div className="error-message" role="alert">{error}</div>
      )}

      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-header">
          <h2 className="card-title">
            {editingId ? 'Update Employee' : 'Add Employee'}
          </h2>
          {editingId && (
            <span className="badge badge-primary mono">
              Editing ID: {editingId}
            </span>
          )}
        </div>

        <form className="card-body" onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label" htmlFor="emp-name">Name</label>
              <input
                id="emp-name"
                className="input"
                name="name"
                placeholder="Employee name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="emp-email">Email</label>
              <input
                id="emp-email"
                className="input"
                name="email"
                type="email"
                placeholder="Employee email"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="emp-dept">Department</label>
              <input
                id="emp-dept"
                className="input"
                name="department"
                placeholder="Department"
                value={form.department}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="emp-salary">Salary</label>
              <input
                id="emp-salary"
                className="input"
                name="salary"
                type="number"
                min="0"
                step="0.01"
                placeholder="Salary"
                value={form.salary}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Employee'
                  : 'Add Employee'}
            </button>

            {editingId && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={cancelEdit}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Employee List</h2>
          <span className="badge badge-neutral">
            {employees.length} {employees.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {loading ? (
          <div className="card-body">
            <div className="loading-inline">
              <span className="spinner" aria-hidden="true" />
              <span>Loading employees...</span>
            </div>
          </div>
        ) : employees.length === 0 ? (
          <div className="empty-state">
            <h3>No employees found</h3>
            <p>Add your first employee using the form above.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Salary</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {employees.map((employee) => (
                  <tr key={employee.id}>
                    <td className="mono">{employee.id}</td>
                    <td style={{ fontWeight: 500 }}>{employee.name}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {employee.email}
                    </td>
                    <td>
                      <span className="badge badge-neutral">
                        {employee.department}
                      </span>
                    </td>
                    <td className="mono">{employee.salary}</td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleEdit(employee)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(employee.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Employees;
