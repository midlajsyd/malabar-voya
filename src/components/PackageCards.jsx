import React from "react";
import { packageCards } from "../data/packageCards.js";

function isMatch(item, query) {
  var text = item.title + " " + item.route + " " + item.duration + " " + item.price + " " + item.features.join(" ");
  return text.toLowerCase().includes(query.trim().toLowerCase());
}

export function countPackages(query) {
  var count = 0;
  for (var i = 0; i < packageCards.length; i++) {
    if (isMatch(packageCards[i], query)) count++;
  }
  return count;
}

export default function PackageCards({ query }) {
  var cards = [];
  for (var i = 0; i < packageCards.length; i++) {
    var item = packageCards[i];
    var features = [];
    for (var j = 0; j < item.features.length; j++) {
      features.push(<li key={j}><i className="bi bi-check-circle-fill"></i> {item.features[j]}</li>);
    }
    cards.push(
      <div className="col" key={item.link} hidden={!isMatch(item, query)}>
        <a href={item.link} className="package-card p-0">
          <div className="package-media">
            <img loading="lazy" src={item.image} alt={item.alt} />
            <span className="package-duration">{item.duration}</span>
          </div>
          <div className="package-body">
            <h5>{item.title}</h5>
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
  }
  return cards;
}
