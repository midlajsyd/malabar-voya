import React, { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import "./packageBadges.css";

function isMatch(item, query) {
  var text = [item.title, item.route, item.duration, item.price, ...(item.features || [])].join(" ");
  return text.toLowerCase().includes(query.trim().toLowerCase());
}

export default function PackageCards({ query, category, minPrice, maxPrice, duration, departureHub, visaStatus }) {
  var [packages, setPackages] = useState([]);
  var [loading, setLoading] = useState(true);
  var [errorMsg, setErrorMsg] = useState("");
  var [retryCount, setRetryCount] = useState(0);

  useEffect(function () {
    var cancelled = false;
    var hasMin = minPrice !== "" && minPrice != null;
    var hasMax = maxPrice !== "" && maxPrice != null;

    if (hasMin && hasMax && Number(minPrice) > Number(maxPrice)) {
      setLoading(false);
      setErrorMsg("Minimum price can't be higher than maximum price.");
      return function () { cancelled = true; };
    }

    var timer = window.setTimeout(function () {
      var params = new URLSearchParams();
      if (query && query.trim()) params.set("search", query.trim());
      if (category && category !== "all") params.set("scope", category);
      if (hasMin && Number(minPrice) >= 0) params.set("min_price", String(Math.floor(Number(minPrice))));
      if (hasMax && Number(maxPrice) >= 0) params.set("max_price", String(Math.floor(Number(maxPrice))));
      if (duration === "short") params.set("max_days", "4");
      if (duration === "week") { params.set("min_days", "5"); params.set("max_days", "7"); }
      if (duration === "long") params.set("min_days", "8");
      if (departureHub && departureHub !== "all") params.set("departure_hub", departureHub);
      if (visaStatus && visaStatus !== "all") params.set("visa_status", visaStatus);

      setLoading(true);
      setErrorMsg("");
      apiFetch("/api/packages/?" + params.toString())
        .then(function (response) {
          return response.json().catch(function () { return null; }).then(function (data) {
            if (!response.ok) {
              throw new Error((data && (data.error || data.detail)) || "Could not load packages (" + response.status + ").");
            }
            return data;
          });
        })
        .then(function (data) {
          if (!cancelled) setPackages(Array.isArray(data && data.results) ? data.results : []);
        })
        .catch(function (err) {
          if (!cancelled) setErrorMsg((err && err.message) || "Could not load trips. Please try again.");
        })
        .finally(function () {
          if (!cancelled) setLoading(false);
        });
    }, 250);

    return function () {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, category, minPrice, maxPrice, duration, departureHub, visaStatus, retryCount]);

  if (loading) return <p className="col-12" role="status">Finding trips for you…</p>;
  if (errorMsg) {
    return (
      <div className="col-12" role="alert">
        <p className="mb-2">{errorMsg}</p>
        <button type="button" className="btn btn-sm btn-outline-success rounded-pill px-3" onClick={function () { setRetryCount(function (c) { return c + 1; }); }}>Retry</button>
      </div>
    );
  }
  if (!packages.length) return <p className="col-12" role="status">No matching trips. Try clearing or loosening your filters.</p>;

  return packages.map(function (item) {
    var features = (item.features || []).map(function (feature, index) {
      return <li key={index}><i className="bi bi-check-circle-fill"></i> {feature}</li>;
    });
    return (
      <div className="col" key={item.link} hidden={!isMatch(item, query)}>
        <a href={item.link} className="package-card p-0">
          <div className="package-media">
            <img loading="lazy" src={item.image} alt={item.alt} />
            <span className="package-duration">{item.duration}</span>
          </div>
          <div className="package-body">
            <h5>{item.title}</h5>
            <div className="package-badges">
              <span className="package-badge package-badge-visa">{item.visa_label}</span>
              {item.malayalam_guide_available && <span className="package-badge">Malayalam-speaking guide</span>}
              {item.kerala_food_available && <span className="package-badge">Kerala food available</span>}
            </div>
            <p className="package-route">{item.route}</p>
            <ul className="package-features">{features}</ul>
            <div className="package-footer">
              <div className="package-price">
                <span>Starting from</span>
                <strong>{item.price.replace("/ person", "")}<small>/ person</small></strong>
              </div>
              <span className="btn btn-sm btn-outline-success rounded-pill px-3 btn-select">Select</span>
            </div>
          </div>
        </a>
      </div>
    );
  });
}
