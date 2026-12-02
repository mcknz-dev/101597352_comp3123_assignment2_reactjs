const fs = require('fs');
const { validationResult } = require('express-validator');

const validate = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        // Do not leave an uploaded picture behind when validation fails.
        if (req.file) {
            fs.unlink(req.file.path, () => {});
        }
        return res.status(400).json({
            message: 'Validation failed',
            errors: errors.array().map((error) => ({
                field: error.path,
                message: error.msg
            }))
        });
    }

    next();
};

module.exports = validate;
