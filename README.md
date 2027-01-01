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

The chat is retrieval based: it returns relevant saved information instead of generating new wording with an AI model.

## Stripe test checkout

The package page can create a booking, apply the demo coupon `WELCOME10`, and open Stripe Checkout in test mode. Payments stay in INR. Test mode simulates payments and does not charge real money.

Stripe's new accounts in India are currently invite-only. If you have a Stripe account with test keys, set the secret key in the same PowerShell terminal where you start Django:

```powershell
$env:STRIPE_SECRET_KEY = "sk_test_your_secret_key"
$env:PYTHONPATH = "$PWD\backend"
py manage.py runserver
```

For a local learning run, the account page confirms a completed Checkout Session directly with Stripe. For a deployed app, also configure `STRIPE_WEBHOOK_SECRET` and a webhook endpoint ending in `/api/payments/stripe/webhook/`; subscribe to `checkout.session.completed` and `checkout.session.async_payment_succeeded`.

To try checkout, keep Django and Vite running, sign in at `/account`, open a package, calculate an estimate, and choose **Request this trip** followed by **Try Stripe test checkout**. Use Stripe's test card details from its documentation; test mode does not move real money.
