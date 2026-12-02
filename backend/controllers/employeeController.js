const fs = require('fs');
const path = require('path');
const Employee = require('../models/Employee');

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const picturePath = (req) => (req.file ? `/uploads/${req.file.filename}` : undefined);

const removePictureFile = (storedPath) => {
    if (!storedPath || !storedPath.startsWith('/uploads/')) return;
    const filePath = path.join(__dirname, '..', storedPath);
    fs.unlink(filePath, () => {});
};

const getEmployees = async (req, res) => {
    try {
        const employees = await Employee.find({ user: req.user.id });
        return res.status(200).json(employees);
    } catch (error) {
        return res.status(500).json({ message: 'Server error' });
    }
};

const searchEmployees = async (req, res) => {
    try {
        const { department, position } = req.query;
        const query = { user: req.user.id };
        if (department) {
            query.department = new RegExp(escapeRegExp(String(department)), 'i');
        }
        if (position) {
            query.position = new RegExp(escapeRegExp(String(position)), 'i');
        }
        const employees = await Employee.find(query);
        return res.status(200).json(employees);
    } catch (error) {
        return res.status(500).json({ message: 'Server error' });
    }
};

const createEmployee = async (req, res) => {
    try {
        const {
            first_name,
            last_name,
            email,
            position,
            salary,
            date_of_joining,
            department
        } = req.body;

        const employee = await Employee.create({
            first_name,
            last_name,
            email,
            position,
            salary,
            date_of_joining,
            department,
            profile_picture: picturePath(req) || '',
            user: req.user.id
        });

        return res.status(201).json(employee);
    } catch (error) {
        if (req.file) removePictureFile(picturePath(req));
        if (error.name === 'ValidationError' || error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid employee data' });
        }
        return res.status(500).json({ message: 'Server error' });
    }
};

const getEmployeeById = async (req, res) => {
    try {
        const employee = await Employee.findOne({
            _id: req.params.eid,
            user: req.user.id
        });

        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        return res.status(200).json(employee);
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid employee ID' });
        }
        return res.status(500).json({ message: 'Server error' });
    }
};

const updateEmployee = async (req, res) => {
    try {
        const allowedFields = [
            'first_name',
            'last_name',
            'email',
            'position',
            'salary',
            'date_of_joining',
            'department'
        ];

        const updates = {};
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        const existing = await Employee.findOne({ _id: req.params.eid, user: req.user.id });
        if (!existing) {
            if (req.file) removePictureFile(picturePath(req));
            return res.status(404).json({ message: 'Employee not found' });
        }

        if (req.file) {
            removePictureFile(existing.profile_picture);
            updates.profile_picture = picturePath(req);
        }

        const employee = await Employee.findOneAndUpdate(
            { _id: req.params.eid, user: req.user.id },
            updates,
            { new: true, runValidators: true }
        );

        return res.status(200).json(employee);
    } catch (error) {
        if (req.file) removePictureFile(picturePath(req));
        if (error.name === 'ValidationError' || error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid employee data' });
        }
        return res.status(500).json({ message: 'Server error' });
    }
};

const deleteEmployee = async (req, res) => {
    try {
        const { eid } = req.query;

        if (!eid) {
            return res.status(400).json({ message: 'Employee ID (eid) is required' });
        }

        const employee = await Employee.findOneAndDelete({
            _id: eid,
            user: req.user.id
        });

        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        removePictureFile(employee.profile_picture);
        return res.status(204).send();
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid employee ID' });
        }
        return res.status(500).json({ message: 'Server error' });
    }
};

module.exports = {
    getEmployees,
    searchEmployees,
    createEmployee,
    getEmployeeById,
    updateEmployee,
    deleteEmployee
};
