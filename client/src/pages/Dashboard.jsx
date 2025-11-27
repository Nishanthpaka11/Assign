import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const Dashboard = () => {
    const [user, setUser] = useState(null);
    const [forms, setForms] = useState([]);

    useEffect(() => {
        // Fetch user info
        axios.get('http://localhost:5000/auth/me')
            .then(res => setUser(res.data))
            .catch(() => window.location.href = '/login');

        // Fetch forms
        axios.get('http://localhost:5000/forms')
            .then(res => setForms(res.data))
            .catch(err => console.error('Failed to fetch forms', err));
    }, []);

    if (!user) return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-500">
            <div className="animate-pulse">Loading dashboard...</div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Navbar */}
            <nav className="bg-white shadow-sm border-b border-gray-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center">
                            <h1 className="text-xl font-bold text-blue-600 flex items-center gap-2">
                                <span className="text-2xl">⚡</span> Airtable Forms
                            </h1>
                        </div>
                        <div className="flex items-center gap-4">
                            <span className="text-sm text-gray-600 hidden sm:block">Signed in as <strong>{user.email}</strong></span>
                            <button
                                onClick={() => {
                                    document.cookie = 'token=; Max-Age=0; path=/;';
                                    window.location.href = '/login';
                                }}
                                className="text-sm text-gray-500 hover:text-gray-800"
                            >
                                Sign out
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">Your Forms</h2>
                        <p className="text-gray-500 mt-1">Manage and track your Airtable-connected forms.</p>
                    </div>
                    <Link
                        to="/forms/new"
                        className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                    >
                        + Create New Form
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {forms.length === 0 ? (
                        <div className="col-span-full text-center py-16 bg-white rounded-xl shadow-sm border border-dashed border-gray-300">
                            <div className="mx-auto h-12 w-12 text-gray-400 mb-4">
                                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                            </div>
                            <h3 className="mt-2 text-sm font-medium text-gray-900">No forms yet</h3>
                            <p className="mt-1 text-sm text-gray-500">Get started by creating your first dynamic form.</p>
                            <div className="mt-6">
                                <Link to="/forms/new" className="text-blue-600 hover:text-blue-500 font-medium">
                                    Create a form &rarr;
                                </Link>
                            </div>
                        </div>
                    ) : (
                        forms.map(form => (
                            <div key={form._id} className="group bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col">
                                <div className="p-6 flex-1">
                                    <div className="flex items-start justify-between">
                                        <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                                            {form.title}
                                        </h3>
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                            Active
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-500 mt-2">
                                        Created {new Date(form.createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                                <div className="bg-gray-50 px-6 py-4 border-t border-gray-100 flex justify-between items-center">
                                    <Link to={`/form/${form._id}`} className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors">
                                        View Form
                                    </Link>
                                    <Link to={`/forms/${form._id}/responses`} className="text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors">
                                        View Responses &rarr;
                                    </Link>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </main>
        </div>
    );
};

export default Dashboard;
