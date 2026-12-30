# Malabar Voyages React + Django

## Free local setup

From the project folder in PowerShell:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
py manage.py migrate --run-syncdb
py manage.py runserver
```

Keep that terminal open. In a second PowerShell window, start the React website:

```powershell
npm install
npm run dev
```

Django runs at `http://127.0.0.1:8000`; Vite prints the website address.

## Free API features

- `GET /api/health/` checks the backend.
- `POST /api/bookings/` stores booking enquiries in a local SQLite database.
- `POST /api/chat/` searches the built-in package and FAQ knowledge and returns the matching information. It needs no paid AI service or API key.

The chat is retrieval based: it returns relevant saved information instead of generating new wording with an AI model. The React booking form and chatbot interface still need to be connected to the API.
