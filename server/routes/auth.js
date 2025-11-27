const express = require('express');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const router = express.Router();
const crypto = require('crypto');

// Generate a random state for security
const generateState = () => {
    return crypto.randomBytes(16).toString('hex');
};

// Generate PKCE Verifier and Challenge
const generateCodeVerifier = () => {
    return crypto.randomBytes(32).toString('base64url');
};

const generateCodeChallenge = (verifier) => {
    return crypto.createHash('sha256').update(verifier).digest('base64url');
};

// GET /auth/airtable - Redirect to Airtable OAuth
router.get('/airtable', (req, res) => {
    const state = generateState();
    const codeVerifier = generateCodeVerifier();
    const codeChallenge = generateCodeChallenge(codeVerifier);

    // Store state and verifier in cookie
    res.cookie('oauth_state', state, { httpOnly: true, maxAge: 300000 }); // 5 mins
    res.cookie('code_verifier', codeVerifier, { httpOnly: true, maxAge: 300000 }); // 5 mins

    const params = new URLSearchParams({
        client_id: process.env.AIRTABLE_CLIENT_ID,
        redirect_uri: process.env.AIRTABLE_REDIRECT_URI,
        response_type: 'code',
        scope: 'data.records:read data.records:write schema.bases:read webhook:manage user.email:read',
        state: state,
        code_challenge: codeChallenge,
        code_challenge_method: 'S256'
    });

    const authUrl = `https://airtable.com/oauth2/v1/authorize?${params.toString()}`;
    console.log('Redirecting to Airtable Auth:', authUrl);
    res.redirect(authUrl);
});

// In-memory store for used codes (simple deduplication)
const usedCodes = new Set();

// GET /auth/airtable/callback - Handle callback
router.get('/airtable/callback', async (req, res) => {
    const { code, state, error } = req.query;
    const storedState = req.cookies.oauth_state;
    const codeVerifier = req.cookies.code_verifier;

    console.log('--- OAuth Callback Debug ---');
    console.log('Code:', code ? 'Received' : 'Missing');

    if (usedCodes.has(code)) {
        console.log('Code already used, redirecting to dashboard...');
        return res.redirect(`${process.env.CLIENT_URL}/dashboard`);
    }

    if (code) {
        usedCodes.add(code);
        // Clean up old codes periodically (optional, but good for memory)
        setTimeout(() => usedCodes.delete(code), 60000); // Keep for 1 min
    }

    console.log('State (Query):', state);
    console.log('State (Cookie):', storedState);
    console.log('Verifier (Cookie):', codeVerifier ? 'Present' : 'Missing');
    console.log('Error (Query):', error);

    if (error) {
        console.error('OAuth Callback Error:', error);
        return res.status(400).json({ error: 'OAuth error', details: error });
    }

    if (!state || state !== storedState) {
        console.error('State mismatch. Query:', state, 'Cookie:', storedState);
        // return res.status(400).json({ error: 'Invalid state' });
    }

    try {
        // 1. Exchange code for tokens
        const tokenParams = new URLSearchParams({
            grant_type: 'authorization_code',
            redirect_uri: process.env.AIRTABLE_REDIRECT_URI,
            code: code,
            code_verifier: codeVerifier
        });

        const encodedCredentials = Buffer.from(`${process.env.AIRTABLE_CLIENT_ID}:${process.env.AIRTABLE_CLIENT_SECRET}`).toString('base64');

        console.log('Exchanging code for token (Basic Auth)...');
        const tokenResponse = await axios.post('https://airtable.com/oauth2/v1/token', tokenParams, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Authorization': `Basic ${encodedCredentials}`
            }
        });
        console.log('Token exchange successful.');

        const { access_token, refresh_token, expires_in } = tokenResponse.data;

        // 2. Get User Info
        console.log('Fetching user info...');
        const userResponse = await axios.get('https://api.airtable.com/v0/meta/whoami', {
            headers: { Authorization: `Bearer ${access_token}` }
        });
        console.log('User info fetched:', userResponse.data.id);

        const { id: airtableUserId, email } = userResponse.data;

        // 3. Find or Create User
        let user = await User.findOne({ airtableUserId });
        if (!user) {
            user = new User({
                airtableUserId,
                email,
                accessToken: access_token,
                refreshToken: refresh_token,
                tokenExpiresAt: new Date(Date.now() + expires_in * 1000)
            });
        } else {
            user.accessToken = access_token;
            user.refreshToken = refresh_token;
            user.tokenExpiresAt = new Date(Date.now() + expires_in * 1000);
            user.loginTimestamp = Date.now();
        }
        await user.save();

        // 4. Create Session JWT
        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

        // 5. Set Cookie and Redirect to Client
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        });

        res.redirect(`${process.env.CLIENT_URL}/dashboard`);

    } catch (err) {
        console.error('OAuth Error Details:', err.response?.data || err.message);
        console.error('Full Error:', err);
        res.status(500).json({ error: 'Authentication failed', details: err.response?.data || err.message });
    }
});

// GET /auth/me - Get current user
router.get('/me', async (req, res) => {
    try {
        const token = req.cookies.token;
        if (!token) return res.status(401).json({ error: 'Not authenticated' });

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId).select('-accessToken -refreshToken');

        if (!user) return res.status(404).json({ error: 'User not found' });

        res.json(user);
    } catch (err) {
        res.status(401).json({ error: 'Invalid token' });
    }
});

// POST /auth/logout
router.post('/logout', (req, res) => {
    res.clearCookie('token');
    res.json({ message: 'Logged out' });
});

module.exports = router;
