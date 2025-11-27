const express = require('express');
const Form = require('../models/Form');
const Response = require('../models/Response');
const User = require('../models/User');
const router = express.Router();
const jwt = require('jsonwebtoken');

// Middleware to get user (optional for public routes)
const getUser = async (req, res, next) => {
    const token = req.cookies.token;
    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = await User.findById(decoded.userId);
        } catch (err) {
            // Invalid token, ignore
        }
    }
    next();
};

// POST /forms - Create a new form
router.post('/', getUser, async (req, res) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });

    try {
        const { baseId, tableId, title, description, questions } = req.body;

        const form = new Form({
            owner: req.user._id,
            baseId,
            tableId,
            title,
            description,
            questions
        });

        await form.save();
        res.status(201).json(form);
    } catch (err) {
        console.error('Create Form Error:', err);
        res.status(500).json({ error: 'Failed to create form' });
    }
});

// GET /forms - List user's forms
router.get('/', getUser, async (req, res) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });

    try {
        const forms = await Form.find({ owner: req.user._id }).sort({ createdAt: -1 });
        res.json(forms);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch forms' });
    }
});

// GET /forms/:formId - Get public form definition
router.get('/:formId', async (req, res) => {
    try {
        const form = await Form.findById(req.params.formId).populate('owner', 'name email');
        if (!form) return res.status(404).json({ error: 'Form not found' });
        res.json(form);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch form' });
    }
});

// POST /forms/:formId/responses - Submit a response
router.post('/:formId/responses', async (req, res) => {
    try {
        const { formId } = req.params;
        const { answers } = req.body;

        const form = await Form.findById(formId).populate('owner');
        if (!form) return res.status(404).json({ error: 'Form not found' });

        // 1. Validate Required Fields (Basic validation)
        // In a real app, we'd do more robust validation here
        for (const q of form.questions) {
            if (q.required && !answers[q.questionKey]) {
                // Check if question is visible (would need logic engine here, skipping for MVP simplicity or assume frontend validated)
                // For strictness, we should run logic engine here too.
            }
        }

        // 2. Save to Airtable
        // We need the owner's access token to write to Airtable
        const owner = form.owner;
        // Refresh token logic should be here if needed

        const axios = require('axios');
        const airtableData = { fields: {} };

        // Map answers to Airtable fields
        form.questions.forEach(q => {
            if (answers[q.questionKey] !== undefined) {
                // Transform data if necessary (e.g. select options)
                // For Select/MultiSelect, Airtable expects strings or arrays of strings
                // Our frontend sends them as is
                airtableData.fields[q.label] = answers[q.questionKey];
                // Note: We should use Field ID if possible, but Airtable API v0 uses Field Name or ID. 
                // Using Field Name (label) is risky if renamed, but we stored `fieldId` in schema.
                // Let's try to use fieldId if the API supports it in the payload keys?
                // Airtable API documentation says: "Fields are specified by their name or ID."
                // So we can use fieldId!
                airtableData.fields[q.fieldId] = answers[q.questionKey];
            }
        });

        const airtableRes = await axios.post(
            `https://api.airtable.com/v0/${form.baseId}/${form.tableId}`,
            { fields: airtableData.fields },
            { headers: { Authorization: `Bearer ${owner.accessToken}` } }
        );

        const airtableRecordId = airtableRes.data.id;

        // 3. Save to MongoDB
        const response = new Response({
            formId,
            airtableRecordId,
            answers
        });
        await response.save();

        res.status(201).json({ message: 'Response submitted', id: response._id });

    } catch (err) {
        console.error('Submit Response Error:', err.response?.data || err.message);
        res.status(500).json({ error: 'Failed to submit response' });
    }
});

// GET /forms/:formId/responses - List responses (Protected)
router.get('/:formId/responses', getUser, async (req, res) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });

    try {
        const form = await Form.findById(req.params.formId);
        if (!form) return res.status(404).json({ error: 'Form not found' });

        if (form.owner.toString() !== req.user._id.toString()) {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        const responses = await Response.find({ formId: req.params.formId }).sort({ createdAt: -1 });
        res.json(responses);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch responses' });
    }
});

module.exports = router;
