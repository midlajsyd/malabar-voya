import React, { useState } from "react";
import DestinationCard from "./DestinationCard.jsx";
import { destinationCards } from "../data/destinationCards.js";

function isMatch(card, query, category) {
  var text = (card.title + " " + card.text).toLowerCase();
  var rightText = text.includes(query.trim().toLowerCase());
  var rightCategory = category === "all" || card.region === category;
  return rightText && rightCategory;
}

export function countMatches(query, category) {
  var count = 0;
  for (var i = 0; i < destinationCards.length; i++) {
    if (isMatch(destinationCards[i], query, category)) count++;
  }
  return count;
}

// localStorage-ൽ നിന്ന് wishlist വായിക്കുന്നു
function loadWishlist() {
  try {
    return JSON.parse(localStorage.getItem("malabar-wishlist")) || [];
  } catch (error) {
    return [];
  }
}

export default function DestinationCards({ region, query, category }) {
  var [wishlist, setWishlist] = useState(loadWishlist);

  function toggleSave(title) {
    var list = loadWishlist();
    var index = list.indexOf(title);
    if (index === -1) list.push(title);
    else list.splice(index, 1);
    try { localStorage.setItem("malabar-wishlist", JSON.stringify(list)); } catch (error) {}
    setWishlist(list);
  }

  var items = [];
  for (var i = 0; i < destinationCards.length; i++) {
    var card = destinationCards[i];
    if (card.region !== region) continue;
    items.push(
      <DestinationCard key={card.title} card={card} saved={wishlist.indexOf(card.title) !== -1}
        onSave={toggleSave} hidden={!isMatch(card, query, category)} />
    );
  }
  return items;
}
