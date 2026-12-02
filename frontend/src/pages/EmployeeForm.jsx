import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage, pictureUrl } from '../api/api.js';

const emptyForm = {
  first_name: '',
  last_name: '',
  email: '',
  position: '',
  salary: '',
  date_of_joining: '',
  department: ''
};

const MAX_SIZE = 2 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function EmployeeForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [existingPicture, setExistingPicture] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingEmployee, setLoadingEmployee] = useState(isEdit);

  useEffect(() => {
    if (!isEdit) return;
    let cancelled = false;
    api.get(`/api/v1/emp/employees/${id}`)
      .then((response) => {
        if (cancelled) return;
        const data = response.data;
        setForm({
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          email: data.email || '',
          position: data.position || '',
          salary: data.salary != null ? String(data.salary) : '',
          date_of_joining: data.date_of_joining ? data.date_of_joining.slice(0, 10) : '',
          department: data.department || ''
        });
        setExistingPicture(data.profile_picture || '');
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err, 'Could not load this employee.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingEmployee(false);
      });
    return () => { cancelled = true; };
  }, [id, isEdit]);

  useEffect(() => {
    if (!file) return undefined;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const setField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleFileChange = (event) => {
    const selected = event.target.files && event.target.files[0];
    if (!selected) {
      setFile(null);
      return;
    }
    if (!ALLOWED_TYPES.includes(selected.type)) {
      setError('Only JPEG, PNG or WebP images are allowed.');
      event.target.value = '';
      return;
    }
    if (selected.size > MAX_SIZE) {
      setError('Profile picture must be 2 MB or smaller.');
      event.target.value = '';
      return;
    }
    setError('');
    setFile(selected);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.first_name.trim() || !form.last_name.trim() || !form.email.trim() || !form.position.trim() || !form.department.trim()) {
      setError('All fields are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (Number(form.salary) < 0 || Number.isNaN(Number(form.salary)) || form.salary === '') {
      setError('Salary must be zero or greater.');
      return;
    }
    if (!form.date_of_joining) {
      setError('Date of joining is required.');
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => formData.append(key, value));
      if (file) formData.append('profile_picture', file);
      let saved;
      if (isEdit) {
        saved = await api.put(`/api/v1/emp/employees/${id}`, formData);
      } else {
        saved = await api.post('/api/v1/emp/employees', formData);
      }
      navigate(`/employees/${saved.data._id}`, { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'Could not save the employee.'));
    } finally {
      setLoading(false);
    }
  };

  if (loadingEmployee) {
    return <p className="muted">Loading employee…</p>;
  }

  return (
    <div className="card form-card">
      <h1>{isEdit ? 'Update Employee' : 'Add Employee'}</h1>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <form onSubmit={handleSubmit}>
        <label htmlFor="first_name">First name</label>
        <input id="first_name" type="text" value={form.first_name} onChange={setField('first_name')} required />
        <label htmlFor="last_name">Last name</label>
        <input id="last_name" type="text" value={form.last_name} onChange={setField('last_name')} required />
        <label htmlFor="email">Email</label>
        <input id="email" type="email" value={form.email} onChange={setField('email')} required />
        <label htmlFor="position">Position</label>
        <input id="position" type="text" value={form.position} onChange={setField('position')} required />
        <label htmlFor="department">Department</label>
        <input id="department" type="text" value={form.department} onChange={setField('department')} required />
        <label htmlFor="salary">Salary</label>
        <input id="salary" type="number" min="0" step="0.01" value={form.salary} onChange={setField('salary')} required />
        <label htmlFor="date_of_joining">Date of joining</label>
        <input id="date_of_joining" type="date" value={form.date_of_joining} onChange={setField('date_of_joining')} required />
        <label htmlFor="profile_picture">Profile picture (JPEG, PNG or WebP, max 2 MB)</label>
        <input id="profile_picture" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} />
        {(preview || existingPicture) && (
          <div className="preview">
            <p className="muted">{preview ? 'Preview:' : 'Current picture:'}</p>
            <img className="preview-img" src={preview || pictureUrl(existingPicture)} alt="Profile preview" />
          </div>
        )}
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving…' : isEdit ? 'Update Employee' : 'Add Employee'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/employees')}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
