import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage, pictureUrl } from '../api/api.js';

export default function EmployeeDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/api/v1/emp/employees/${id}`)
      .then((response) => setEmployee(response.data))
      .catch((err) => setError(errorMessage(err, 'Could not load this employee.')))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDelete = async () => {
    if (!employee) return;
    const confirmed = window.confirm(`Delete ${employee.first_name} ${employee.last_name}? This cannot be undone.`);
    if (!confirmed) return;
    try {
      await api.delete(`/api/v1/emp/employees?eid=${employee._id}`);
      navigate('/employees', { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'Could not delete the employee.'));
    }
  };

  if (loading) return <p className="muted">Loading employee…</p>;
  if (error) {
    return (
      <div className="card">
        <div className="alert alert-error" role="alert">{error}</div>
        <Link to="/employees" className="btn btn-secondary">Back to Employees</Link>
      </div>
    );
  }
  if (!employee) return null;

  const salary = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(Number(employee.salary) || 0);
  const joined = employee.date_of_joining ? new Date(employee.date_of_joining).toLocaleDateString('en-CA') : '—';

  return (
    <div className="card details-card">
      <div className="details-head">
        {employee.profile_picture ? (
          <img className="details-photo" src={pictureUrl(employee.profile_picture)} alt={`${employee.first_name} ${employee.last_name}`} />
        ) : (
          <span className="details-photo details-photo-placeholder" aria-label="No photo">No photo</span>
        )}
        <div>
          <h1>{employee.first_name} {employee.last_name}</h1>
          <p className="muted">{employee.position} — {employee.department}</p>
        </div>
      </div>
      <dl className="details-list">
        <div><dt>Email</dt><dd>{employee.email}</dd></div>
        <div><dt>Position</dt><dd>{employee.position}</dd></div>
        <div><dt>Department</dt><dd>{employee.department}</dd></div>
        <div><dt>Salary</dt><dd>{salary}</dd></div>
        <div><dt>Date of joining</dt><dd>{joined}</dd></div>
      </dl>
      <div className="form-actions">
        <Link to={`/employees/${employee._id}/edit`} className="btn btn-primary">Update</Link>
        <button type="button" className="btn btn-danger" onClick={handleDelete}>Delete</button>
        <Link to="/employees" className="btn btn-secondary">Back to Employees</Link>
      </div>
    </div>
  );
}
