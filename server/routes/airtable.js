const express = require('express');
const axios = require('axios');
const User = require('../models/User');
const router = express.Router();

// Middleware to get access token
const getAirtableClient = async (req, res, next) => {
    try {
        const jwt = require('jsonwebtoken');
        const token = req.cookies.token;
        if (!token) return res.status(401).json({ error: 'Not authenticated' });

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId);

        if (!user) return res.status(404).json({ error: 'User not found' });

        // Check if token needs refresh (buffer of 5 minutes)
        if (new Date() > new Date(user.tokenExpiresAt.getTime() - 5 * 60000)) {
            console.log('Access token expired or expiring soon. Refreshing...');

            try {
                const encodedCredentials = Buffer.from(`${process.env.AIRTABLE_CLIENT_ID}:${process.env.AIRTABLE_CLIENT_SECRET}`).toString('base64');
                const tokenParams = new URLSearchParams({
                    grant_type: 'refresh_token',
                    refresh_token: user.refreshToken
                });

                const response = await axios.post('https://airtable.com/oauth2/v1/token', tokenParams, {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                        'Authorization': `Basic ${encodedCredentials}`
                    }
                });

                const { access_token, refresh_token, expires_in } = response.data;

                // Update user with new tokens
                user.accessToken = access_token;
                user.refreshToken = refresh_token; // Refresh token might rotate
                user.tokenExpiresAt = new Date(Date.now() + expires_in * 1000);
                await user.save();

                console.log('Token refreshed successfully.');
            } catch (refreshErr) {
                console.error('Failed to refresh token:', refreshErr.response?.data || refreshErr.message);
                return res.status(401).json({ error: 'Session expired. Please login again.' });
            }
        }

        req.airtableAccessToken = user.accessToken;
        next();
    } catch (err) {
        console.error('Auth Middleware Error:', err);
        res.status(401).json({ error: 'Authentication failed' });
    }
};

router.use(getAirtableClient);

// GET /airtable/bases
router.get('/bases', async (req, res) => {
    try {
        const response = await axios.get('https://api.airtable.com/v0/meta/bases', {
            headers: { Authorization: `Bearer ${req.airtableAccessToken}` }
        });
        res.json(response.data.bases);
    } catch (err) {
        console.error('Airtable API Error:', err.response?.data || err.message);
        res.status(500).json({ error: 'Failed to fetch bases' });
    }
});

// GET /airtable/bases/:baseId/tables
router.get('/bases/:baseId/tables', async (req, res) => {
    try {
        const { baseId } = req.params;
        const response = await axios.get(`https://api.airtable.com/v0/meta/bases/${baseId}/tables`, {
            headers: { Authorization: `Bearer ${req.airtableAccessToken}` }
        });
        res.json(response.data.tables);
    } catch (err) {
        console.error('Airtable API Error:', err.response?.data || err.message);
        res.status(500).json({ error: 'Failed to fetch tables' });
    }
});

module.exports = router;
