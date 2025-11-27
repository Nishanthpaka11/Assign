require('dotenv').config();
const mongoose = require('mongoose');

console.log('Testing MongoDB Connection...');
console.log('URI:', process.env.MONGODB_URI.replace(/:([^:@]+)@/, ':****@')); // Hide password in logs

mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
    .then(() => {
        console.log('SUCCESS: Connected to MongoDB!');
        process.exit(0);
    })
    .catch(err => {
        console.error('FAILURE: Could not connect.');
        console.error('Error Name:', err.name);
        console.error('Error Message:', err.message);
        if (err.message.includes('bad auth')) {
            console.log('HINT: Check your username and password.');
        } else if (err.message.includes('querySrv')) {
            console.log('HINT: DNS issue. Try using the standard connection string instead of SRV.');
        } else if (err.message.includes('ETIMEDOUT')) {
            console.log('HINT: Network timeout. Check IP Whitelist in Atlas (Network Access -> Add IP -> Allow Anywhere).');
        }
        process.exit(1);
    });
