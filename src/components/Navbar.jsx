import React from "react";
import "./navbar.css";
// Main pages എല്ലാത്തിനും ഒരൊറ്റ Navbar
var links = [
  { href: "/", text: "Home" },
  { href: "/about", text: "About Us" },
  { href: "/destination", text: "Destinations" },
  { href: "/packages", text: "Packages" },
  { href: "/gellary", text: "Gallery" },
  { href: "/contact", text: "Contact" }
];

var regions = [
  { id: "kerala", text: "Kerala" },
  { id: "india", text: "India" },
  { id: "world", text: "World" }
];

// current = ഇപ്പോഴത്തെ page, bookHref = Book Now പോകേണ്ട സ്ഥലം
export default function Navbar({ current, bookHref = "/login", fixed = false, regionBase = "" }) {
  var items = [];

  for (var i = 0; i < links.length; i++) {
    var link = links[i];
    var className = link.href === current ? "nav-link active" : "nav-link";

    // Destinations page-ലും Kerala pages-ലും dropdown
    if (link.href === "/destination" && (current === "/destination" || regionBase)) {
      var options = [];
      for (var j = 0; j < regions.length; j++) {
        options.push(
          <li key={regions[j].id}><a className="dropdown-item" href={(regionBase || "#") + regions[j].id}>{regions[j].text}</a></li>
        );
      }
      items.push(
        <li className="nav-item dropdown" key={link.href}>
          <a className={className + " dropdown-toggle"} href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">{link.text}</a>
          <ul className="dropdown-menu">{options}</ul>
        </li>
      );
    } else {
      items.push(
        <li className="nav-item" key={link.href}><a className={className} href={link.href}>{link.text}</a></li>
      );
    }
  }

  return (
    <nav className={"navbar navbar-expand-lg nav" + (fixed ? " fixed-top w-100" : "")}>
      <div className="container">
        <a className="navbar-brand text-light fw-bold nav-logo" href="/">Malabar<span>Voyages</span></a>
        <button className="navbar-toggler text-white" type="button" data-bs-toggle="offcanvas" data-bs-target="#offcanvasNavbar" aria-label="Open menu">
          <span className="navbar-toggler-icon"></span>
        </button>
        <div className="offcanvas offcanvas-end" tabIndex="-1" id="offcanvasNavbar">
          <div className="offcanvas-header">
            <h5 className="offcanvas-title text-white">Malabar Voyages</h5>
            <button type="button" className="btn-close btn-close-white" data-bs-dismiss="offcanvas" aria-label="Close menu"></button>
          </div>
          <div className="offcanvas-body">
            <ul className="navbar-nav justify-content-end flex-grow-1 pe-3">{items}</ul>
            <a href={bookHref} className="btn rounded-pill btn-book px-4">Book Now</a>
          </div>
        </div>
      </div>
    </nav>
  );
}
