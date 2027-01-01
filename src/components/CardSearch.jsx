import React from "react";
import "./cards.css";

// Search box. category കൊടുത്താൽ മാത്രം dropdown കാണിക്കും
export default function CardSearch({ label, placeholder, query, setQuery, category, setCategory, minPrice, setMinPrice, maxPrice, setMaxPrice, duration, setDuration, departureHub, setDepartureHub, visaStatus, setVisaStatus, found }) {
  function clear() {
    setQuery("");
    if (setCategory) setCategory("all");
    if (setMinPrice) setMinPrice("");
    if (setMaxPrice) setMaxPrice("");
    if (setDuration) setDuration("all");
    if (setDepartureHub) setDepartureHub("all");
    if (setVisaStatus) setVisaStatus("all");
  }

  return (
    <div className="travel-card-search">
      <div className="travel-search-form" role="search">
        <div className="travel-search-field">
          <label htmlFor="card-search">{label}</label>
          <input id="card-search" type="search" placeholder={placeholder} autoComplete="off"
            value={query} onChange={function (e) { setQuery(e.target.value); }} />
        </div>
        {setCategory && (
          <div className="travel-search-field">
            <label htmlFor="card-category">Category</label>
            <select id="card-category" value={category} onChange={function (e) { setCategory(e.target.value); }}>
              <option value="all">All categories</option>
              <option value="kerala">Kerala · State</option>
              <option value="india">India · National</option>
              <option value="world">International</option>
            </select>
          </div>
        )}
        {setMinPrice && (
          <div className="travel-search-field">
            <label htmlFor="card-min-price">Minimum price (₹)</label>
            <input id="card-min-price" type="number" min="0" step="500" value={minPrice} onChange={function (e) { setMinPrice(e.target.value); }} placeholder="Any" />
          </div>
        )}
        {setMaxPrice && (
          <div className="travel-search-field">
            <label htmlFor="card-max-price">Maximum price (₹)</label>
            <input id="card-max-price" type="number" min="0" step="500" value={maxPrice} onChange={function (e) { setMaxPrice(e.target.value); }} placeholder="Any" />
          </div>
        )}
        {setDuration && (
          <div className="travel-search-field">
            <label htmlFor="card-duration">Trip length</label>
            <select id="card-duration" value={duration} onChange={function (e) { setDuration(e.target.value); }}>
              <option value="all">Any length</option>
              <option value="short">Up to 4 days</option>
              <option value="week">5–7 days</option>
              <option value="long">8+ days</option>
            </select>
          </div>
        )}
        {setDepartureHub && (
          <div className="travel-search-field">
            <label htmlFor="card-departure-hub">Departure from Kerala</label>
            <select id="card-departure-hub" value={departureHub} onChange={function (e) { setDepartureHub(e.target.value); }}>
              <option value="all">Any hub</option>
              <option value="COK">Kochi (COK)</option>
              <option value="CCJ">Kozhikode (CCJ)</option>
              <option value="CNN">Kannur (CNN)</option>
              <option value="TRV">Thiruvananthapuram (TRV)</option>
            </select>
          </div>
        )}
        {setVisaStatus && (
          <div className="travel-search-field">
            <label htmlFor="card-visa-status">Visa status</label>
            <select id="card-visa-status" value={visaStatus} onChange={function (e) { setVisaStatus(e.target.value); }}>
              <option value="all">Any status</option>
              <option value="not_required">Not Required</option>
              <option value="visa_free">Visa-Free</option>
              <option value="e_visa">E-Visa</option>
              <option value="visa_assisted">Visa Assisted</option>
            </select>
          </div>
        )}
        <button type="button" className="travel-search-reset" onClick={clear}>Clear</button>
      </div>
      {found === 0 && <p className="travel-card-search-empty" role="status">No matching results. Try another name or category.</p>}
    </div>
  );
}
