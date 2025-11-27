const mongoose = require('mongoose');

const conditionSchema = new mongoose.Schema({
    questionKey: { type: String, required: true },
    operator: { type: String, enum: ['equals', 'notEquals', 'contains'], required: true },
    value: { type: mongoose.Schema.Types.Mixed }
}, { _id: false });

const questionSchema = new mongoose.Schema({
    questionKey: { type: String, required: true },
    fieldId: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, required: true }, // shortText, longText, singleSelect, multiSelect, attachment
    required: { type: Boolean, default: false },
    options: [{ type: String }], // For select types
    conditionalRules: {
        logic: { type: String, enum: ['AND', 'OR'] },
        conditions: [conditionSchema]
    }
}, { _id: false });

const formSchema = new mongoose.Schema({
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    baseId: { type: String, required: true },
    tableId: { type: String, required: true },
    title: { type: String, default: 'Untitled Form' },
    description: { type: String },
    questions: [questionSchema],
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Form', formSchema);
