import React, { useState } from "react";

const CATEGORIES = [
  { value: "all", label: "All" },
  { value: "kerala", label: "Kerala" },
  { value: "india", label: "India" },
  { value: "world", label: "International" },
];

export default function CardSearch({
  label = "Find a travel package",
  placeholder = "Search Kerala, Bali, Maldives...",
  query = "",
  setQuery,
  category = "all",
  setCategory,
  minPrice = "",
  setMinPrice,
  maxPrice = "",
  setMaxPrice,
  duration = "all",
  setDuration,
  departureHub = "all",
  setDepartureHub,
  visaStatus = "all",
  setVisaStatus,
}) {
  const hasAdvanced = Boolean(
    setMinPrice || setMaxPrice || setDuration || setDepartureHub || setVisaStatus
  );
  const [open, setOpen] = useState(false);

  const activeAdvancedCount = [
    minPrice ? 1 : 0,
    maxPrice ? 1 : 0,
    duration && duration !== "all" ? 1 : 0,
    departureHub && departureHub !== "all" ? 1 : 0,
    visaStatus && visaStatus !== "all" ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  const hasAnyFilter =
    Boolean(query && query.trim()) ||
    (category && category !== "all") ||
    activeAdvancedCount > 0;

  const clearAll = () => {
    if (setQuery) setQuery("");
    if (setCategory) setCategory("all");
    if (setMinPrice) setMinPrice("");
    if (setMaxPrice) setMaxPrice("");
    if (setDuration) setDuration("all");
    if (setDepartureHub) setDepartureHub("all");
    if (setVisaStatus) setVisaStatus("all");
  };

  return (
    <div className="mv-filter-bar" role="search" aria-label={label}>
      <style>{`
        .mv-filter-bar{background:#fff;border:1px solid #e5dfd2;border-radius:18px;padding:14px;box-shadow:0 8px 24px rgba(7,59,18,.06);margin-bottom:12px}
        .mv-filter-top{display:flex;gap:8px;align-items:center}
        .mv-search-wrap{flex:1;position:relative;min-width:0}
        .mv-search-input{width:100%;border:1px solid #d5ccb7;background:#fdf8f0;color:#18321b;border-radius:999px;padding:10px 14px;font-size:14px;outline:none;transition:border-color .18s,box-shadow .18s}
        .mv-search-input:focus{border-color:#0b5313;box-shadow:0 0 0 3px rgba(11,83,19,.12)}
        .mv-filter-toggle{display:inline-flex;align-items:center;gap:6px;border:1px solid #c9dcc9;background:#edf3e9;color:#073b12;border-radius:999px;padding:10px 14px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;flex-shrink:0}
        .mv-filter-toggle[aria-expanded="true"],.mv-filter-toggle:hover{background:#0b5313;color:#fff;border-color:#0b5313}
        .mv-filter-badge{background:#d4a24c;color:#1f1606;border-radius:999px;padding:1px 7px;font-size:11px;font-weight:800}
        .mv-chips-row{display:flex;gap:8px;overflow-x:auto;padding-top:10px;scrollbar-width:none;align-items:center}
        .mv-chips-row::-webkit-scrollbar{display:none}
        .mv-cat-chip{border:1px solid #d5ccb7;background:#fff;color:#18321b;border-radius:999px;padding:6px 14px;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;transition:all .16s}
        .mv-cat-chip.active{background:#0b5313;border-color:#0b5313;color:#fff}
        .mv-clear-inline{margin-left:auto;border:0;background:transparent;color:#9d2a2a;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap;padding:4px 8px}
        .mv-adv-panel{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid #ece5d6}
        .mv-adv-field label{display:block;font-size:11.5px;font-weight:700;color:#334b37;margin-bottom:4px}
        .mv-adv-field input,.mv-adv-field select{width:100%;border:1px solid #d5ccb7;background:#fdf8f0;color:#18321b;border-radius:10px;padding:8px 10px;font-size:13.5px;outline:none}
        .mv-adv-field input:focus,.mv-adv-field select:focus{border-color:#0b5313}
        .mv-adv-actions{display:flex;justify-content:flex-end;align-items:end;gap:8px}
        .mv-adv-clear{width:100%;border:1px solid #c9dcc9;background:#fff;color:#073b12;border-radius:10px;padding:8px 12px;font-size:13px;font-weight:700;cursor:pointer}
        .mv-adv-clear:hover{background:#edf3e9}
      `}</style>

      <div className="mv-filter-top">
        <div className="mv-search-wrap">
          <input
            type="search"
            className="mv-search-input"
            aria-label={label}
            placeholder={placeholder}
            value={query}
            onChange={(e) => setQuery && setQuery(e.target.value)}
          />
        </div>
        {hasAdvanced && (
          <button
            type="button"
            className="mv-filter-toggle"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <span>Filters</span>
            {activeAdvancedCount > 0 && (
              <span className="mv-filter-badge">{activeAdvancedCount}</span>
            )}
          </button>
        )}
      </div>

      {setCategory && (
        <div className="mv-chips-row" role="group" aria-label="Category filter">
          {CATEGORIES.map((item) => (
            <button
              key={item.value}
              type="button"
              className={"mv-cat-chip" + (category === item.value ? " active" : "")}
              onClick={() => setCategory(item.value)}
            >
              {item.label}
            </button>
          ))}
          {hasAnyFilter && (
            <button type="button" className="mv-clear-inline" onClick={clearAll}>
              Clear
            </button>
          )}
        </div>
      )}

      {hasAdvanced && open && (
        <div className="mv-adv-panel">
          {setMinPrice && (
            <div className="mv-adv-field">
              <label htmlFor="mv-min-price">Min price (₹)</label>
              <input
                id="mv-min-price"
                type="number"
                min="0"
                inputMode="numeric"
                placeholder="e.g. 10000"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
              />
            </div>
          )}
          {setMaxPrice && (
            <div className="mv-adv-field">
              <label htmlFor="mv-max-price">Max price (₹)</label>
              <input
                id="mv-max-price"
                type="number"
                min="0"
                inputMode="numeric"
                placeholder="e.g. 50000"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </div>
          )}
          {setDuration && (
            <div className="mv-adv-field">
              <label htmlFor="mv-duration">Trip length</label>
              <select
                id="mv-duration"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              >
                <option value="all">Any length</option>
                <option value="short">Short (1–4 days)</option>
                <option value="week">Classic (5–7 days)</option>
                <option value="long">Extended (8+ days)</option>
              </select>
            </div>
          )}
          {setDepartureHub && (
            <div className="mv-adv-field">
              <label htmlFor="mv-hub">Departure from Kerala</label>
              <select
                id="mv-hub"
                value={departureHub}
                onChange={(e) => setDepartureHub(e.target.value)}
              >
                <option value="all">Any hub</option>
                <option value="COK">Kochi (COK)</option>
                <option value="CCJ">Kozhikode (CCJ)</option>
                <option value="CNN">Kannur (CNN)</option>
                <option value="TRV">Trivandrum (TRV)</option>
              </select>
            </div>
          )}
          {setVisaStatus && (
            <div className="mv-adv-field">
              <label htmlFor="mv-visa">Visa status</label>
              <select
                id="mv-visa"
                value={visaStatus}
                onChange={(e) => setVisaStatus(e.target.value)}
              >
                <option value="all">Any status</option>
                <option value="not_required">Not Required</option>
                <option value="visa_free">Visa-Free</option>
                <option value="e_visa">E-Visa</option>
                <option value="visa_assisted">Visa Assisted</option>
              </select>
            </div>
          )}
          <div className="mv-adv-actions">
            <button type="button" className="mv-adv-clear" onClick={clearAll}>
              Clear all
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
