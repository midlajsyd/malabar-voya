import React from "react";
import "./cards.css";

// Search box. category കൊടുത്താൽ മാത്രം dropdown കാണിക്കും
export default function CardSearch({ label, placeholder, query, setQuery, category, setCategory, found }) {
  function clear() {
    setQuery("");
    if (setCategory) setCategory("all");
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
        <button type="button" className="travel-search-reset" onClick={clear}>Clear</button>
      </div>
      {found === 0 && <p className="travel-card-search-empty" role="status">No matching results. Try another name or category.</p>}
    </div>
  );
}
