import React, { useEffect, useLayoutEffect, useState } from "react";
import { destinations, packages } from "../data/travelData";
import "./travelDetail.css";

function SiteNav() {
  return (
    <header className="detail-nav">
      <a className="detail-brand" href="/">Malabar<span>Voyages</span></a>
      <nav aria-label="Main navigation">
        <a href="/">Home</a><a href="/about">About</a>
        <a href="/destination">Destinations</a><a href="/packages">Packages</a>
        <a href="/gellary">Gallery</a><a href="/contact">Contact</a>
      </nav>
    </header>
  );
}

function DetailFooter() {
  return <footer className="detail-footer">
    <span>Malabar Voyages</span>
    <a href="/contact">Ask us about your trip</a>
  </footer>;
}

function DetailScrollAnimation() {
  useLayoutEffect(() => {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const section = document.querySelector(".detail-content");
    if (!gsap || !ScrollTrigger || !section || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const context = gsap.context(() => {
      gsap.fromTo(section.querySelectorAll(".detail-eyebrow, h2, .detail-summary, .detail-highlights article"), {
        autoAlpha: 0,
        y: 46,
      }, {
        autoAlpha: 1,
        y: 0,
        stagger: 0.09,
        ease: "none",
        scrollTrigger: { trigger: section, start: "top 90%", end: "top 50%", scrub: 1 },
      });
    }, section);
    return () => context.revert();
  }, []);
  return null;
}

export function DestinationDetail({ slug }) {
  const place = destinations[slug];
  if (!place) return <><SiteNav/><main className="detail-empty"><h1>Place not found</h1><a href="/destination">See destinations</a></main></>;
  const matchedPackage = place.packageSlug && packages[place.packageSlug];
  const localIdea = place.idea || `Start early for ${place.highlights[0].toLowerCase()}, then leave time to enjoy the local food and scenery.`;
  return <>
    <DetailScrollAnimation/>
    <SiteNav/>
    <main className="travel-detail">
      <section className="detail-hero">
        <img src={"/media/" + encodeURIComponent(place.image).replaceAll("%2F", "/")} alt={place.name}/>
        <div className="detail-hero-shade"/>
        <div className="detail-hero-copy">
          <p>{place.region} · MALABAR VOYAGES</p>
          <h1>{place.name}</h1>
          <div>{place.summary}</div>
          <a className="detail-button" href={matchedPackage ? "/package/" + place.packageSlug : "/contact"}>
            {matchedPackage ? "See a matching package" : "Plan a trip here"}
          </a>
        </div>
      </section>
      <section className="detail-content">
        <p className="detail-eyebrow">A LITTLE MORE TO EXPLORE</p>
        <h2>Discover {place.name}</h2>
        <p className="detail-summary">{place.summary} We can help you plan a trip that fits your time and interests.</p>
        <aside className="destination-idea"><span className="detail-eyebrow">A LOCAL-STYLE IDEA</span><p>{localIdea}</p></aside>
        <div className="detail-highlights">
          {place.highlights.map((highlight) => <article key={highlight}>
            <span aria-hidden="true">✦</span><h3>{highlight}</h3>
            <p>Ask our team to include this in your travel plan.</p>
          </article>)}
        </div>
        <div className="detail-actions">
          <a className="detail-button" href={matchedPackage ? "/package/" + place.packageSlug : "/contact"}>Plan this trip</a>
          <a className="detail-text-link" href="/destination">Browse other destinations →</a>
        </div>
      </section>
    </main>
    <DetailFooter/>
  </>;
}

export function PackageDetail({ slug }) {
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(""); const [retryCount, setRetryCount] = useState(0);
  const [guests, setGuests] = useState(1);
  const [departureHub, setDepartureHub] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState("");
  const [travelDate, setTravelDate] = useState("");
  const [booking, setBooking] = useState(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [wishlistMessage, setWishlistMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError(""); apiFetch(`/api/packages/${encodeURIComponent(slug)}/`)
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.detail || data?.error || (response.status === 404 ? `Package "${slug}" was not found (404).` : `API error (${response.status}): Could not load this package.`));
        return data;
      })
      .then((data) => { if (!cancelled) setTrip(data); })
      .catch((err) => { if (!cancelled) { const msg = err?.message || ""; const isNetwork = err?.name === "TypeError" || /failed to fetch|networkerror|load failed|cors/i.test(msg); setError(isNetwork ? `Network, CORS, or server cold-start error: ${msg || "Unable to reach the API."} Please retry in a moment.` : (msg || "Could not load this package.")); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [slug, retryCount]);

  useEffect(() => {
    if (trip?.departure_hubs?.length && !departureHub) setDepartureHub(trip.departure_hubs[0]);
  }, [trip, departureHub]);

  useEffect(() => {
    if (!trip) return;
    const access = sessionStorage.getItem("malabar_access_token");
    if (!access) return;
    let cancelled = false;
    apiFetch("/api/wishlist/", { headers: { Authorization: `Bearer ${access}` } })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!cancelled && data) setIsSaved(data.results.some((item) => item.slug === trip.slug));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [trip]);

  async function toggleWishlist() {
    const access = sessionStorage.getItem("malabar_access_token");
    if (!access) {
      setWishlistMessage("Sign in to save this package.");
      return;
    }
    setSaving(true);
    setWishlistMessage("");
    try {
      const response = isSaved
        ? await apiFetch(`/api/wishlist/${encodeURIComponent(trip.slug)}/`, { method: "DELETE", headers: { Authorization: `Bearer ${access}` } })
        : await apiFetch("/api/wishlist/", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${access}` }, body: JSON.stringify({ package_slug: trip.slug }) });
      const data = response.status === 204 ? {} : await response.json();
      if (!response.ok) throw new Error(data.detail || data.error || "Could not update your saved packages.");
      setIsSaved(!isSaved);
    } catch (requestError) {
      setWishlistMessage(requestError.message || "Could not update your saved packages.");
    } finally {
      setSaving(false);
    }
  }

  async function calculateQuote(event) {
    event.preventDefault();
    setQuoteLoading(true);
    setQuoteError("");
    setQuote(null);
    try {
      const response = await apiFetch("/api/pricing/quote/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ package_slug: trip.slug, guests: Number(guests), departure_hub: departureHub, coupon_code: couponCode }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not calculate this quote.");
      setQuote(data);
    } catch (requestError) {
      setQuoteError(requestError.message || "Could not calculate this quote.");
    } finally {
      setQuoteLoading(false);
    }
  }

  async function requestBooking() {
    const access = sessionStorage.getItem("malabar_access_token");
    if (!access) {
      setBookingError("Sign in to request this trip.");
      return;
    }
    setBookingLoading(true);
    setBookingError("");
    try {
      const response = await apiFetch("/api/bookings/create/", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${access}` },
        body: JSON.stringify({ package_slug: trip.slug, guests: Number(guests), departure_hub: departureHub, travel_date: travelDate || null, coupon_code: couponCode }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || data.error || "Could not save this booking request.");
      setBooking(data);
    } catch (requestError) {
      setBookingError(requestError.message || "Could not save this booking request.");
    } finally {
      setBookingLoading(false);
    }
  }

  async function payWithStripe() {
    const access = sessionStorage.getItem("malabar_access_token");
    if (!access || !booking) return;
    setPaymentBusy(true);
    setBookingError("");
    try {
      const orderResponse = await apiFetch(`/api/bookings/${booking.id}/stripe-checkout/`, {
        method: "POST", headers: { Authorization: `Bearer ${access}` },
      });
      const order = await orderResponse.json();
      if (!orderResponse.ok) throw new Error(order.detail || order.error || "Could not open Stripe test checkout.");
      if (!order.checkout_url) throw new Error("Stripe did not return a checkout link.");
      window.location.assign(order.checkout_url);
    } catch (paymentError) {
      setBookingError(paymentError.message || "Could not start checkout.");
      setPaymentBusy(false);
    }
  }

  if (loading) return <><SiteNav/><main className="detail-empty"><h1>Loading package…</h1></main></>;
  if (error || !trip) return <><SiteNav/><main className="detail-empty"><h1>Could not load this package</h1><p role="alert">{error || "Package details were not returned by the API."}</p><button className="detail-button" type="button" onClick={() => setRetryCount((count) => count + 1)}>Retry</button><a href="/packages">See packages</a></main></>;
  return <>
    <DetailScrollAnimation/>
    <SiteNav/>
    <main className="travel-detail package-detail">
      <section className="detail-hero">
        <img src={trip.image} alt={trip.alt || trip.title}/>
        <div className="detail-hero-shade"/>
        <div className="detail-hero-copy">
          <p>{trip.duration} · MALABAR VOYAGES</p>
          <h1>{trip.title}</h1>
          <div>{trip.route}</div>
          <a className="detail-button" href={"/login?package=" + encodeURIComponent(trip.title)}>Choose this package</a>
        </div>
      </section>
      <section className="detail-content">
        <p className="detail-eyebrow">YOUR TRIP AT A GLANCE</p>
        <h2>{trip.duration}</h2>
        <p className="detail-summary">{trip.route}. Starting from {trip.price} per person.</p>
        <div className="detail-highlights">
          <article><span aria-hidden="true">✓</span><h3>{trip.visa_label}</h3><p>Visa information supplied for this package.</p></article>
          <article><span aria-hidden="true">✈</span><h3>Departure hubs</h3><p>{(trip.departure_hubs || []).join(" · ") || "Ask us about your departure hub."}</p></article>
          {trip.malayalam_guide_available && <article><span aria-hidden="true">✓</span><h3>Malayalam-speaking guide</h3><p>Available for this package.</p></article>}
          {trip.kerala_food_available && <article><span aria-hidden="true">✓</span><h3>Kerala food available</h3><p>Available for this package.</p></article>}
        </div>
        <h2 className="detail-list-heading">Day-by-day itinerary</h2>
        <div className="detail-itinerary">
          {(trip.itinerary || []).map((item) => <details key={item.day}>
            <summary>{item.day}</summary>
            <p>{item.description}</p>
          </details>)}
        </div>
        <div className="detail-inclusions-grid">
          <section><h2>Included</h2><ul>{(trip.inclusions || []).map((item) => <li key={item}>{item}</li>)}</ul></section>
          <section><h2>Not included</h2><ul>{(trip.exclusions || []).map((item) => <li key={item}>{item}</li>)}</ul></section>
        </div>
        <div className="detail-wishlist-row">
          <button type="button" onClick={toggleWishlist} disabled={saving}>{saving ? "Saving…" : isSaved ? "♥ Saved to wishlist" : "♡ Save to wishlist"}</button>
          {wishlistMessage && <p role="status">{wishlistMessage} {wishlistMessage.startsWith("Sign in") && <a href="/account">Go to account</a>}</p>}
        </div>
        <section className="detail-quote-panel">
          <h2>Estimate your trip</h2>
          <p>Choose your group size and Kerala departure hub. Django calculates the INR total.</p>
          <form className="detail-quote-form" onSubmit={calculateQuote}>
            <label>Travellers
              <input type="number" min="1" max="30" value={guests} onChange={(event) => setGuests(event.target.value)} required />
            </label>
            <label>Departure hub
              <select value={departureHub} onChange={(event) => setDepartureHub(event.target.value)} required>
                {(trip.departure_hubs || []).map((hub) => <option key={hub} value={hub}>{hub}</option>)}
              </select>
            </label>
            <label>Preferred travel date (optional)
              <input type="date" value={travelDate} onChange={(event) => setTravelDate(event.target.value)} />
            </label>
            <label>Coupon code (optional)
              <input type="text" value={couponCode} onChange={(event) => setCouponCode(event.target.value.toUpperCase())} placeholder="Try WELCOME10" />
            </label>
            <button className="detail-button" type="submit" disabled={quoteLoading || !departureHub}>{quoteLoading ? "Calculating…" : "Get estimate"}</button>
          </form>
          {quote && <p className="detail-quote-result" role="status">{quote.discount_inr ? `Coupon ${quote.coupon_code} saved ₹${quote.discount_inr.toLocaleString("en-IN")}. ` : ""}Estimated total: ₹{quote.total_inr.toLocaleString("en-IN")} for {quote.guests} {quote.guests === 1 ? "traveller" : "travellers"}.</p>}
          {quoteError && <p className="detail-quote-error" role="alert">{quoteError}</p>}
          {quote && !booking && <button className="detail-request-booking" type="button" onClick={requestBooking} disabled={bookingLoading}>{bookingLoading ? "Saving request…" : "Request this trip"}</button>}
          {booking && <div><p className="detail-quote-result" role="status">Booking request #{booking.id} saved. Status: {booking.status}.</p>{booking.status !== "paid" && <button className="detail-request-booking" type="button" onClick={payWithStripe} disabled={paymentBusy}>{paymentBusy ? "Opening checkout…" : `Try Stripe test checkout · ₹${booking.total_inr.toLocaleString("en-IN")}`}</button>}</div>}
          {bookingError && <p className="detail-quote-error" role="alert">{bookingError} {bookingError.startsWith("Sign in") && <a href="/account">Go to account</a>}</p>}
        </section>
        <div className="detail-highlights">
          {trip.features.map((highlight) => <article key={highlight}>
            <span aria-hidden="true">✓</span><h3>{highlight}</h3>
            <p>Included in this travel package.</p>
          </article>)}
        </div>
        <div className="detail-booking-row">
          <div><small>Starting from</small><strong>{trip.price} <small>/ person</small></strong></div>
          <a className="detail-button" href={"/login?package=" + encodeURIComponent(trip.title)}>Continue to booking</a>
        </div>
        <a className="detail-text-link" href="/packages">← Back to all packages</a>
      </section>
    </main>
    <DetailFooter/>
  </>;
}
import { apiFetch } from "../lib/api";
