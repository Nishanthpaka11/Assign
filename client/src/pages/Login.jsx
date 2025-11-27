import React from 'react';

const Login = () => {
    const handleLogin = () => {
        window.location.href = 'http://localhost:5000/auth/airtable';
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100">
            <div className="bg-white p-8 rounded-lg shadow-md w-96 text-center">
                <h1 className="text-2xl font-bold mb-6 text-gray-800">Airtable Form Builder</h1>
                <p className="mb-6 text-gray-600">Connect your Airtable account to start building dynamic forms.</p>
                <button
                    onClick={handleLogin}
                    className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 transition duration-200 flex items-center justify-center gap-2"
                >
                    <span>Log in with Airtable</span>
                </button>
            </div>
        </div>
    );
};

export default Login;
