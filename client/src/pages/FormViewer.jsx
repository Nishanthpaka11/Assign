import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams } from 'react-router-dom';
import { shouldShowQuestion } from '../utils/logicEngine';

const FormViewer = () => {
    const { formId } = useParams();
    const [form, setForm] = useState(null);
    const [answers, setAnswers] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        axios.get(`http://localhost:5000/forms/${formId}`)
            .then(res => setForm(res.data))
            .catch(err => setError('Failed to load form'));
    }, [formId]);

    const handleChange = (questionKey, value) => {
        setAnswers(prev => ({ ...prev, [questionKey]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // Basic Validation for Required Fields that are Visible
        for (const q of form.questions) {
            const isVisible = shouldShowQuestion(q.conditionalRules, answers);
            if (isVisible && q.required && !answers[q.questionKey]) {
                setError(`Field "${q.label}" is required.`);
                return;
            }
        }

        try {
            await axios.post(`http://localhost:5000/forms/${formId}/responses`, { answers });
            setSubmitted(true);
        } catch (err) {
            console.error(err);
            setError('Failed to submit form. Please try again.');
        }
    };

    if (error && !form) return <div className="p-8 text-red-600">{error}</div>;
    if (!form) return <div className="p-8">Loading form...</div>;
    if (submitted) return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="bg-white p-8 rounded shadow text-center">
                <h2 className="text-2xl font-bold text-green-600 mb-4">Thank You!</h2>
                <p>Your response has been recorded.</p>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-lg overflow-hidden">
                <div className="bg-blue-600 px-8 py-6">
                    <h1 className="text-3xl font-bold text-white">{form.title}</h1>
                    {form.description && <p className="text-blue-100 mt-2">{form.description}</p>}
                </div>

                <form onSubmit={handleSubmit} className="p-8 space-y-6">
                    {form.questions.map(q => {
                        const isVisible = shouldShowQuestion(q.conditionalRules, answers);
                        if (!isVisible) return null;

                        return (
                            <div key={q.questionKey} className="space-y-2">
                                <label className="block text-sm font-medium text-gray-700">
                                    {q.label} {q.required && <span className="text-red-500">*</span>}
                                </label>

                                {q.type === 'singleLineText' && (
                                    <input
                                        type="text"
                                        className="w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
                                        value={answers[q.questionKey] || ''}
                                        onChange={e => handleChange(q.questionKey, e.target.value)}
                                    />
                                )}

                                {q.type === 'multilineText' && (
                                    <textarea
                                        className="w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
                                        rows={4}
                                        value={answers[q.questionKey] || ''}
                                        onChange={e => handleChange(q.questionKey, e.target.value)}
                                    />
                                )}

                                {(q.type === 'singleSelect' || q.type === 'multipleSelect') && (
                                    <select
                                        className="w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
                                        value={answers[q.questionKey] || ''}
                                        multiple={q.type === 'multipleSelect'}
                                        onChange={e => {
                                            if (q.type === 'multipleSelect') {
                                                const options = Array.from(e.target.selectedOptions, option => option.value);
                                                handleChange(q.questionKey, options);
                                            } else {
                                                handleChange(q.questionKey, e.target.value);
                                            }
                                        }}
                                    >
                                        <option value="">Select an option</option>
                                        {q.options.map(opt => (
                                            <option key={opt} value={opt}>{opt}</option>
                                        ))}
                                    </select>
                                )}

                                {q.type === 'multipleAttachments' && (
                                    <div className="text-sm text-gray-500 border p-4 rounded bg-gray-50">
                                        File upload is not fully implemented in this demo (requires storage service).
                                        <br />
                                        Simulate by entering a URL:
                                        <input
                                            type="text"
                                            placeholder="https://example.com/file.pdf"
                                            className="mt-2 w-full border p-1"
                                            onChange={e => handleChange(q.questionKey, [{ url: e.target.value }])}
                                        />
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    {error && <div className="text-red-600 text-sm">{error}</div>}

                    <div className="pt-4">
                        <button
                            type="submit"
                            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        >
                            Submit Response
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default FormViewer;
