# Airtable-Connected Dynamic Form Builder

A full-stack MERN application that allows users to create dynamic forms based on their Airtable bases, with conditional logic and real-time syncing.

## Features

- **Airtable OAuth**: Log in securely with your Airtable account.
- **Form Builder**: Create forms by selecting Bases, Tables, and Fields from your Airtable account.
- **Conditional Logic**: Show/hide questions based on previous answers (AND/OR logic).
- **Public Form Viewer**: Shareable links for users to fill out forms.
- **Dual Storage**: Responses are saved to both Airtable and MongoDB.
- **Webhooks**: Syncs data from Airtable to MongoDB when records are updated or deleted.

## Tech Stack

- **Frontend**: React (Vite), TailwindCSS, React Router, Axios
- **Backend**: Node.js, Express, MongoDB (Mongoose)
- **Authentication**: Airtable OAuth 2.0, JWT

## Setup Instructions

### Prerequisites
- Node.js installed
- MongoDB installed and running locally
- Airtable Account

### 1. Airtable Setup
1. Go to [Airtable Builder](https://airtable.com/create/oauth) and create an OAuth integration.
2. Set **Redirect URI** to: `http://localhost:5000/auth/airtable/callback`
3. Add the following scopes:
   - `data.records:read`
   - `data.records:write`
   - `schema.bases:read`
   - `webhook:manage`
   - `user.email:read`
4. Copy your **Client ID** and **Client Secret**.

### 2. Backend Setup
1. Navigate to `server/` directory.
2. Create a `.env` file based on the example below:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/airtable-form-builder
   JWT_SECRET=your_jwt_secret
   CLIENT_URL=http://localhost:5173
   AIRTABLE_CLIENT_ID=your_client_id
   AIRTABLE_CLIENT_SECRET=your_client_secret
   AIRTABLE_REDIRECT_URI=http://localhost:5000/auth/airtable/callback
   ```
3. Install dependencies: `npm install`
4. Start the server: `npm run dev` (or `node index.js`)

### 3. Frontend Setup
1. Navigate to `client/` directory.
2. Install dependencies: `npm install`
3. Start the dev server: `npm run dev`
4. Open `http://localhost:5173` in your browser.

## Usage Guide

1. **Login**: Click "Log in with Airtable" on the home page.
2. **Create Form**: Go to Dashboard -> "Create New Form".
3. **Select Data**: Choose a Base and Table.
4. **Add Fields**: Select fields you want in your form.
5. **Configure**: Rename labels, mark as required.
6. **Save**: Click "Save Form".
7. **Share**: Copy the "View" link from the Dashboard to share the form.
8. **View Responses**: Click "Responses" on the Dashboard to view submissions.

## Webhooks (Simulation)
To simulate a webhook event (since localhost webhooks require tunneling like ngrok):
Send a POST request to `http://localhost:5000/webhooks/airtable` with:
```json
{
  "recordId": "recXXXXXXXXXXXXXX",
  "type": "delete"
}
```
Or for updates:
```json
{
  "recordId": "recXXXXXXXXXXXXXX",
  "type": "update",
  "fields": {
    "Name": "Updated Name"
  }
}
```
