import React, { useLayoutEffect } from "react";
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
  const trip = packages[slug];
  if (!trip) return <><SiteNav/><main className="detail-empty"><h1>Package not found</h1><a href="/packages">See packages</a></main></>;
  return <>
    <DetailScrollAnimation/>
    <SiteNav/>
    <main className="travel-detail package-detail">
      <section className="detail-hero">
        <img src={"/media/" + encodeURIComponent(trip.image).replaceAll("%2F", "/")} alt={trip.name}/>
        <div className="detail-hero-shade"/>
        <div className="detail-hero-copy">
          <p>{trip.duration} · MALABAR VOYAGES</p>
          <h1>{trip.name}</h1>
          <div>{trip.route}</div>
          <a className="detail-button" href={"/login?package=" + encodeURIComponent(trip.name)}>Choose this package</a>
        </div>
      </section>
      <section className="detail-content">
        <p className="detail-eyebrow">YOUR TRIP AT A GLANCE</p>
        <h2>{trip.duration}</h2>
        <p className="detail-summary">{trip.description}</p>
        <div className="detail-highlights">
          {trip.highlights.map((highlight) => <article key={highlight}>
            <span aria-hidden="true">✓</span><h3>{highlight}</h3>
            <p>Included in this travel package.</p>
          </article>)}
        </div>
        <div className="detail-booking-row">
          <div><small>Starting from</small><strong>{trip.price} <small>/ person</small></strong></div>
          <a className="detail-button" href={"/login?package=" + encodeURIComponent(trip.name)}>Continue to booking</a>
        </div>
        <a className="detail-text-link" href="/packages">← Back to all packages</a>
      </section>
    </main>
    <DetailFooter/>
  </>;
}
