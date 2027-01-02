import React from "react";
import "./cards.css";

// ഒരു destination card
export default function DestinationCard({ card, saved, onSave, hidden }) {
  var mapUrl = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(card.title);

  return (
    <div className="col" hidden={hidden}>
      <div className="card travel-card text-bg-dark fade-up">
        <img loading="lazy" src={card.image} className="card-img" alt={card.alt} />
        <div className="card-img-overlay d-flex flex-column justify-content-end p-3">
          <h5 className="card-title">{card.title}</h5>
          <div className="rating"><span>{card.stars}</span><small>{card.rating}</small></div>
          <p className="card-text">{card.text}</p>
          <a href={card.link} className="btn btn-sm btn-book rounded-pill align-self-start">Explore</a>
          <div className="destination-actions">
            <button type="button" className="destination-wishlist" aria-pressed={saved}
              aria-label={"Save " + card.title + " to wishlist"} onClick={function () { onSave(card.title); }}>
              {saved ? "♥ Saved" : "♡ Save"}
            </button>
            <a className="destination-map-link" href={mapUrl} target="_blank" rel="noopener noreferrer"
              aria-label={"View " + card.title + " on map"}>View map ↗</a>
          </div>
        </div>
      </div>
    </div>
  );
}
