import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errorMessage, pictureUrl } from '../api/api.js';

const formatSalary = (value) =>
  new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-CA');
};

export default function EmployeeList() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [department, setDepartment] = useState('');
  const [position, setPosition] = useState('');
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const debounceRef = useRef(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/api/v1/emp/employees');
      setEmployees(response.data);
    } catch (err) {
      setError(errorMessage(err, 'Could not load employees.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const runSearch = useCallback(async (dept, pos) => {
    setSearching(true);
    setError('');
    try {
      const params = {};
      if (dept.trim()) params.department = dept.trim();
      if (pos.trim()) params.position = pos.trim();
      const response = await api.get('/api/v1/emp/employees/search', { params });
      setEmployees(response.data);
    } catch (err) {
      setError(errorMessage(err, 'Search failed.'));
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Debounced search: the list is only refreshed through the backend search API.
  useEffect(() => {
    if (!department.trim() && !position.trim()) return undefined;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => runSearch(department, position), 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [department, position, runSearch]);

  const clearSearch = () => {
    setDepartment('');
    setPosition('');
    loadAll();
  };

  const handleDelete = async (employee) => {
    const confirmed = window.confirm(`Delete ${employee.first_name} ${employee.last_name}? This cannot be undone.`);
    if (!confirmed) return;
    try {
      await api.delete(`/api/v1/emp/employees?eid=${employee._id}`);
      setNotice('Employee deleted.');
      setEmployees((current) => current.filter((item) => item._id !== employee._id));
    } catch (err) {
      setError(errorMessage(err, 'Could not delete the employee.'));
    }
  };

  const isSearching = department.trim() !== '' || position.trim() !== '';

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Employees</h1>
          <p className="muted">Only employees you created are shown here.</p>
        </div>
        <Link to="/employees/add" className="btn btn-primary">Add Employee</Link>
      </div>

      <div className="card search-card">
        <div className="search-row">
          <div>
            <label htmlFor="search-department">Department</label>
            <input id="search-department" type="text" placeholder="e.g. Engineering" value={department} onChange={(e) => setDepartment(e.target.value)} />
          </div>
          <div>
            <label htmlFor="search-position">Position</label>
            <input id="search-position" type="text" placeholder="e.g. Developer" value={position} onChange={(e) => setPosition(e.target.value)} />
          </div>
          <div className="search-actions">
            <button type="button" className="btn btn-secondary" onClick={clearSearch} disabled={!isSearching && employees.length === 0}>
              Clear search
            </button>
          </div>
        </div>
        {searching && <p className="muted">Searching…</p>}
        {isSearching && !searching && <p className="muted">Showing search results. <button type="button" className="link-button" onClick={clearSearch}>Show all employees</button></p>}
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}

      {loading ? (
        <p className="muted">Loading employees…</p>
      ) : employees.length === 0 ? (
        <div className="card empty-state">
          <p>No employees yet.</p>
          <p className="muted">{isSearching ? 'No employees match this search.' : 'Add your first employee to get started.'}</p>
          {!isSearching && <Link to="/employees/add" className="btn btn-primary">Add Employee</Link>}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Photo</th>
                <th>Name</th>
                <th>Position</th>
                <th>Department</th>
                <th>Salary</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((employee) => (
                <tr key={employee._id}>
                  <td>
                    {employee.profile_picture ? (
                      <img className="thumb" src={pictureUrl(employee.profile_picture)} alt={`${employee.first_name} ${employee.last_name}`} />
                    ) : (
                      <span className="thumb thumb-placeholder" aria-label="No photo">—</span>
                    )}
                  </td>
                  <td>{employee.first_name} {employee.last_name}</td>
                  <td>{employee.position}</td>
                  <td>{employee.department}</td>
                  <td>{formatSalary(employee.salary)}</td>
                  <td>{formatDate(employee.date_of_joining)}</td>
                  <td className="actions">
                    <button type="button" className="btn btn-small" onClick={() => navigate(`/employees/${employee._id}`)}>View</button>
                    <button type="button" className="btn btn-small" onClick={() => navigate(`/employees/${employee._id}/edit`)}>Update</button>
                    <button type="button" className="btn btn-small btn-danger" onClick={() => handleDelete(employee)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
