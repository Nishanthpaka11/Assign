const mongoose = require('mongoose');

const responseSchema = new mongoose.Schema({
    formId: { type: mongoose.Schema.Types.ObjectId, ref: 'Form', required: true },
    airtableRecordId: { type: String },
    answers: { type: mongoose.Schema.Types.Mixed }, // Flexible structure for answers
    deletedInAirtable: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Response', responseSchema);
