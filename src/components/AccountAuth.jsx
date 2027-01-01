import React, { useEffect, useState } from "react";
import "./accountAuth.css";

const ACCESS_KEY = "malabar_access_token";
const REFRESH_KEY = "malabar_refresh_token";

async function readJson(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const firstError = Object.values(data).flat?.()[0];
    const error = new Error(data.detail || data.error || firstError || "Something went wrong.");
    error.status = response.status;
    throw error;
  }
  return data;
}

async function loadUser(accessToken) {
  const response = await apiFetch("/api/auth/me/", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return readJson(response);
}

async function refreshAccessToken() {
  const refresh = sessionStorage.getItem(REFRESH_KEY);
  if (!refresh) throw new Error("Your session has expired. Please sign in again.");
  const response = await apiFetch("/api/auth/token/refresh/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  });
  const data = await readJson(response);
  sessionStorage.setItem(ACCESS_KEY, data.access);
  if (data.refresh) sessionStorage.setItem(REFRESH_KEY, data.refresh);
  return data.access;
}

export default function AccountAuth() {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState(null);
  const [savedPackages, setSavedPackages] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      const access = sessionStorage.getItem(ACCESS_KEY);
      if (!access) { setBusy(false); return; }
      try {
        let currentUser;
        try {
          currentUser = await loadUser(access);
        } catch (error) {
          if (error.status !== 401) throw error;
          currentUser = await loadUser(await refreshAccessToken());
        }
        if (!cancelled) setUser(currentUser);
      } catch {
        sessionStorage.removeItem(ACCESS_KEY);
        sessionStorage.removeItem(REFRESH_KEY);
      } finally {
        if (!cancelled) setBusy(false);
      }
    }
    restoreSession();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!user) { setSavedPackages([]); return; }
    const access = sessionStorage.getItem(ACCESS_KEY);
    let cancelled = false;
    apiFetch("/api/wishlist/", { headers: { Authorization: `Bearer ${access}` } })
      .then((response) => readJson(response))
      .then((data) => { if (!cancelled) setSavedPackages(data.results || []); })
      .catch(() => { if (!cancelled) setSavedPackages([]); });
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    if (!user) { setBookings([]); return; }
    const access = sessionStorage.getItem(ACCESS_KEY);
    let cancelled = false;
    apiFetch("/api/bookings/mine/", { headers: { Authorization: `Bearer ${access}` } })
      .then((response) => readJson(response))
      .then((data) => { if (!cancelled) setBookings(data.results || []); })
      .catch(() => { if (!cancelled) setBookings([]); });
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("stripe_session_id");
    if (!sessionId) {
      if (params.has("stripe_cancelled")) {
        setMessage("Stripe test checkout was cancelled. No payment was made.");
        window.history.replaceState({}, "", window.location.pathname);
      }
      return;
    }
    let cancelled = false;
    async function confirmStripePayment() {
      const access = sessionStorage.getItem(ACCESS_KEY);
      try {
        const result = await readJson(await apiFetch(`/api/payments/stripe/confirm/?session_id=${encodeURIComponent(sessionId)}`, {
          headers: { Authorization: `Bearer ${access}` },
        }));
        if (!cancelled) {
          setMessage(result.status === "paid" ? "Stripe test payment succeeded. Your booking is marked paid." : "Payment status checked.");
          const bookingData = await readJson(await apiFetch("/api/bookings/mine/", { headers: { Authorization: `Bearer ${access}` } }));
          setBookings(bookingData.results || []);
        }
      } catch (error) {
        if (!cancelled) {
          setIsError(true);
          setMessage(error.message || "Could not confirm the Stripe test payment.");
        }
      } finally {
        if (!cancelled) window.history.replaceState({}, "", window.location.pathname);
      }
    }
    confirmStripePayment();
    return () => { cancelled = true; };
  }, [user]);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setIsError(false);
    try {
      if (mode === "register") {
        await readJson(await apiFetch("/api/auth/register/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        }));
      }
      const tokens = await readJson(await apiFetch("/api/auth/token/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      }));
      sessionStorage.setItem(ACCESS_KEY, tokens.access);
      sessionStorage.setItem(REFRESH_KEY, tokens.refresh);
      setUser(await loadUser(tokens.access));
      setPassword("");
    } catch (error) {
      setIsError(true);
      setMessage(error.message || "Could not sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function signOut() {
    sessionStorage.removeItem(ACCESS_KEY);
    sessionStorage.removeItem(REFRESH_KEY);
    setUser(null);
    setSavedPackages([]);
    setBookings([]);
    setMode("login");
    setMessage("You are signed out.");
    setIsError(false);
  }

  return (
    <main className="mv-auth-page">
      <a className="mv-auth-brand" href="/">Malabar<span>Voyages</span></a>
      {busy ? <section className="mv-auth-card"><p role="status">Loading your account…</p></section> : user ? (
        <section className="mv-auth-card">
          <span className="mv-auth-eyebrow">MY ACCOUNT</span>
          <h1>Welcome, {user.name || user.email}</h1>
          <p className="mv-auth-muted">Signed in as {user.email}</p>
          <div className="mv-auth-actions"><a className="mv-auth-primary" href="/packages">Browse packages</a><button className="mv-auth-secondary" type="button" onClick={signOut}>Sign out</button></div>
          <h2 className="mv-auth-saved-title">Saved packages</h2>
          {savedPackages.length ? <div className="mv-auth-saved-list">{savedPackages.map((item) => <a className="mv-auth-saved-item" href={item.link} key={item.slug}><strong>{item.title}</strong><span>{item.duration} · {item.price} / person</span></a>)}</div> : <p className="mv-auth-muted">No saved packages yet. Open a package and choose “Save to wishlist”.</p>}
          <h2 className="mv-auth-saved-title">My booking requests</h2>
          {bookings.length ? <div className="mv-auth-saved-list">{bookings.map((booking) => <article className="mv-auth-booking-item" key={booking.id}><strong>{booking.package_title}</strong><span>{booking.guests} traveller{booking.guests === 1 ? "" : "s"} · {booking.departure_hub}{booking.travel_date ? ` · ${booking.travel_date}` : ""}</span><span>₹{booking.total_inr.toLocaleString("en-IN")} · Status: {booking.status}</span></article>)}</div> : <p className="mv-auth-muted">No booking requests yet. Open a package, get an estimate, and request the trip.</p>}
          {message && <p className="mv-auth-message" role="status">{message}</p>}
        </section>
      ) : (
        <section className="mv-auth-card">
          <span className="mv-auth-eyebrow">TRAVEL WITH US</span>
          <h1>{mode === "login" ? "Sign in to your account" : "Create your account"}</h1>
          <p className="mv-auth-muted">Save your trip details and continue planning with Malabar Voyages.</p>
          <div className="mv-auth-tabs" role="tablist" aria-label="Account access">
            <button type="button" className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setMessage(""); }}>Sign in</button>
            <button type="button" className={mode === "register" ? "active" : ""} onClick={() => { setMode("register"); setMessage(""); }}>Create account</button>
          </div>
          <form className="mv-auth-form" onSubmit={submit}>
            {mode === "register" && <label>Full name<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required /></label>}
            <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <label>Password<input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} minLength="8" required /></label>
            <button className="mv-auth-primary" type="submit">{mode === "login" ? "Sign in" : "Create account"}</button>
          </form>
          {message && <p className={isError ? "mv-auth-message error" : "mv-auth-message"} role={isError ? "alert" : "status"}>{message}</p>}
        </section>
      )}
      <a className="mv-auth-back" href="/">← Back to Malabar Voyages</a>
    </main>
  );
}
import { apiFetch } from "../lib/api";
