import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, ArrowRight, Save } from 'lucide-react';

const FormBuilder = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [bases, setBases] = useState([]);
    const [tables, setTables] = useState([]);
    const [fields, setFields] = useState([]);

    const [selectedBase, setSelectedBase] = useState('');
    const [selectedTable, setSelectedTable] = useState('');
    const [formTitle, setFormTitle] = useState('Untitled Form');
    const [selectedFields, setSelectedFields] = useState([]);

    // Fetch Bases on mount
    useEffect(() => {
        axios.get('http://localhost:5000/airtable/bases')
            .then(res => setBases(res.data))
            .catch(err => {
                console.error(err);
                alert(`Failed to load bases: ${err.response?.data?.error || err.message}`);
            });
    }, []);

    // Fetch Tables when Base selected
    useEffect(() => {
        if (selectedBase) {
            axios.get(`http://localhost:5000/airtable/bases/${selectedBase}/tables`)
                .then(res => setTables(res.data))
                .catch(err => {
                    console.error(err);
                    alert(`Failed to load tables: ${err.response?.data?.error || err.message}`);
                });
        }
    }, [selectedBase]);

    // Fetch Fields when Table selected
    useEffect(() => {
        if (selectedBase && selectedTable) {
            // We can find the table in the `tables` state which already has fields
            const table = tables.find(t => t.id === selectedTable);
            if (table) {
                const supportedTypes = ['singleLineText', 'multilineText', 'singleSelect', 'multipleSelect', 'multipleAttachments'];
                setFields(table.fields.filter(f => supportedTypes.includes(f.type)));
            }
        }
    }, [selectedBase, selectedTable, tables]);

    const handleAddField = (field) => {
        if (selectedFields.find(f => f.fieldId === field.id)) return;

        setSelectedFields([...selectedFields, {
            questionKey: `q_${Date.now()}`, // Simple unique key
            fieldId: field.id,
            label: field.name,
            type: field.type,
            required: false,
            options: field.options?.choices?.map(c => c.name) || [],
            conditionalRules: { logic: 'AND', conditions: [] }
        }]);
    };

    const updateField = (index, updates) => {
        const newFields = [...selectedFields];
        newFields[index] = { ...newFields[index], ...updates };
        setSelectedFields(newFields);
    };

    const removeField = (index) => {
        const newFields = [...selectedFields];
        newFields.splice(index, 1);
        setSelectedFields(newFields);
    };

    const handleSave = async () => {
        try {
            const payload = {
                baseId: selectedBase,
                tableId: selectedTable,
                title: formTitle,
                questions: selectedFields
            };
            await axios.post('http://localhost:5000/forms', payload);
            navigate('/dashboard');
        } catch (err) {
            console.error('Failed to save form', err);
            alert('Failed to save form');
        }
    };


    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            {/* Header */}
            <header className="bg-white border-b border-gray-200 px-8 py-4 flex justify-between items-center sticky top-0 z-10">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/dashboard')} className="text-gray-500 hover:text-gray-800">
                        &larr; Exit
                    </button>
                    <h1 className="text-xl font-bold text-gray-900">Form Builder</h1>
                </div>
                <div className="flex items-center gap-2">
                    {[1, 2, 3].map(i => (
                        <div key={i} className={`flex items-center ${i < 3 ? 'after:content-[""] after:h-px after:w-8 after:bg-gray-300 after:mx-2' : ''}`}>
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${step === i ? 'bg-blue-600 text-white' : step > i ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-600'}`}>
                                {step > i ? '✓' : i}
                            </div>
                        </div>
                    ))}
                </div>
            </header>

            <div className="flex-1 max-w-5xl mx-auto w-full p-8">
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden min-h-[600px] flex flex-col">

                    {/* Step 1: Data Source */}
                    {step === 1 && (
                        <div className="p-8 max-w-2xl mx-auto w-full flex-1 flex flex-col justify-center">
                            <div className="text-center mb-8">
                                <h2 className="text-2xl font-bold text-gray-900">Connect to Airtable</h2>
                                <p className="text-gray-500 mt-2">Select the Base and Table where you want to save responses.</p>
                            </div>

                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Select Base</label>
                                    <select
                                        className="w-full border-gray-300 rounded-lg shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border"
                                        value={selectedBase}
                                        onChange={e => setSelectedBase(e.target.value)}
                                    >
                                        <option value="">Choose a Base...</option>
                                        {bases.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                                    </select>
                                </div>

                                {selectedBase && (
                                    <div className="animate-fade-in">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Select Table</label>
                                        <select
                                            className="w-full border-gray-300 rounded-lg shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border"
                                            value={selectedTable}
                                            onChange={e => setSelectedTable(e.target.value)}
                                        >
                                            <option value="">Choose a Table...</option>
                                            {tables.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                        </select>
                                    </div>
                                )}

                                <div className="pt-4 flex justify-end">
                                    <button
                                        disabled={!selectedBase || !selectedTable}
                                        onClick={() => setStep(2)}
                                        className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-all shadow-sm font-medium"
                                    >
                                        Continue <ArrowRight size={18} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 2: Select Fields */}
                    {step === 2 && (
                        <div className="flex flex-1 h-full">
                            {/* Sidebar: Available Fields */}
                            <div className="w-1/3 border-r border-gray-200 bg-gray-50 p-6 overflow-y-auto">
                                <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                    <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">Source</span>
                                    Available Fields
                                </h3>
                                <div className="space-y-3">
                                    {fields.map(f => (
                                        <div key={f.id} className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm hover:border-blue-300 transition-colors flex justify-between items-center group">
                                            <div>
                                                <div className="font-medium text-gray-800">{f.name}</div>
                                                <div className="text-xs text-gray-500 uppercase tracking-wider">{f.type}</div>
                                            </div>
                                            <button
                                                onClick={() => handleAddField(f)}
                                                disabled={selectedFields.find(sf => sf.fieldId === f.id)}
                                                className="text-blue-600 hover:bg-blue-50 p-1.5 rounded-full transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                                            >
                                                <Plus size={18} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Main: Selected Fields */}
                            <div className="flex-1 p-8 flex flex-col">
                                <div className="flex justify-between items-center mb-6">
                                    <h3 className="font-bold text-xl text-gray-900">Form Preview</h3>
                                    <span className="text-sm text-gray-500">{selectedFields.length} fields added</span>
                                </div>

                                <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                                    {selectedFields.length === 0 ? (
                                        <div className="h-full flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl">
                                            <p>Select fields from the left to add them to your form.</p>
                                        </div>
                                    ) : (
                                        selectedFields.map((f, idx) => (
                                            <div key={f.questionKey} className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow group relative">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700">{f.label}</label>
                                                        <div className="mt-1 h-8 bg-gray-50 border border-gray-200 rounded w-full"></div>
                                                    </div>
                                                    <button onClick={() => removeField(idx)} className="text-gray-400 hover:text-red-500 p-1">
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>

                                <div className="pt-6 border-t border-gray-100 flex justify-between mt-4">
                                    <button onClick={() => setStep(1)} className="text-gray-600 hover:text-gray-900 font-medium px-4">Back</button>
                                    <button
                                        disabled={selectedFields.length === 0}
                                        onClick={() => setStep(3)}
                                        className="bg-blue-600 text-white px-8 py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2 shadow-sm font-medium"
                                    >
                                        Next Step <ArrowRight size={18} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 3: Configure */}
                    {step === 3 && (
                        <div className="p-8 max-w-3xl mx-auto w-full flex flex-col h-full">
                            <h2 className="text-2xl font-bold text-gray-900 mb-6">Finalize Configuration</h2>

                            <div className="mb-8">
                                <label className="block text-sm font-medium text-gray-700 mb-2">Form Title</label>
                                <input
                                    type="text"
                                    className="w-full border-gray-300 rounded-lg shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border text-lg"
                                    value={formTitle}
                                    onChange={e => setFormTitle(e.target.value)}
                                    placeholder="e.g., Customer Feedback Survey"
                                />
                            </div>

                            <div className="flex-1 overflow-y-auto space-y-6 pr-2 mb-6">
                                <h3 className="font-medium text-gray-900 border-b pb-2">Field Settings</h3>
                                {selectedFields.map((field, idx) => (
                                    <div key={field.questionKey} className="bg-gray-50 p-5 rounded-lg border border-gray-200">
                                        <div className="flex justify-between items-center mb-4">
                                            <h4 className="font-semibold text-gray-800">{field.label}</h4>
                                            <span className="text-xs bg-white border border-gray-200 px-2 py-1 rounded text-gray-500">{field.type}</span>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-500 mb-1 uppercase tracking-wide">Display Label</label>
                                                <input
                                                    type="text"
                                                    className="w-full border-gray-300 rounded shadow-sm focus:border-blue-500 focus:ring-blue-500 p-2 text-sm border"
                                                    value={field.label}
                                                    onChange={e => updateField(idx, { label: e.target.value })}
                                                />
                                            </div>
                                            <div className="flex items-end pb-2">
                                                <label className="flex items-center gap-3 cursor-pointer select-none">
                                                    <div className="relative">
                                                        <input
                                                            type="checkbox"
                                                            className="sr-only peer"
                                                            checked={field.required}
                                                            onChange={e => updateField(idx, { required: e.target.checked })}
                                                        />
                                                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                                                    </div>
                                                    <span className="text-sm font-medium text-gray-700">Required Field</span>
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="pt-6 border-t border-gray-100 flex justify-between">
                                <button onClick={() => setStep(2)} className="text-gray-600 hover:text-gray-900 font-medium px-4">Back</button>
                                <button
                                    onClick={handleSave}
                                    className="bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 flex items-center gap-2 shadow-lg shadow-green-200 font-bold transition-transform active:scale-95"
                                >
                                    <Save size={18} /> Publish Form
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default FormBuilder;
