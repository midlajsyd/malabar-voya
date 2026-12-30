import React from "react";
import "./footer.css";
export default function Footer() { return (<footer className={"footer"}>
<div className={"container"}>
<div className={"row gy-4"}>
<div className={"col-lg-4 col-md-6"}>
<h5 className={"fs-4"}>{"Malabar"}<span style={{"color": "#d4a24c"}}>{"Voyages"}</span></h5>
<p className={"small text-light"}>{"Handcrafted journeys from the heart of Kerala to breathtaking destinations across the globe."}</p>
</div>
<div className={"col-lg-2 col-md-6"}>
<h5>{"Quick Links"}</h5>
<ul className={"list-unstyled"}>
<li><a href={"/"}>{"Home"}</a></li>
<li><a href={"/about"}>{"About Us"}</a></li>
<li><a href={"/destination"}>{"Destinations"}</a></li>
<li><a href={"/packages"}>{"Packages"}</a></li>
</ul>
</div>
<div className={"col-lg-3 col-md-6"}>
<h5>{"Top Destinations"}</h5>
<ul className={"list-unstyled"}>
<li><a href={"/munnar"}>{"Munnar"}</a></li>
<li><a href={"/alappy"}>{"Alleppey"}</a></li>
<li><a href={"/destination"}>{"Bali, Indonesia"}</a></li>
<li><a href={"/destination"}>{"Maldives"}</a></li>
</ul>
</div>
<div className={"col-lg-3 col-md-6"}>
<h5>{"Contact"}</h5>
<p className={"small text-light mb-1"}><i className={"bi bi-geo-alt text-warning"}></i>{" Kochi, Kerala, India"}</p>
<p className={"small text-light mb-1"}><i className={"bi bi-envelope text-warning"}></i>{" "}<a href="mailto:midlajsyd@gmail.com">midlajsyd@gmail.com</a></p>
<p className={"small text-light"}><i className={"bi bi-whatsapp text-warning"}></i>{" "}<a href="https://wa.me/918606531540">+91 86065 31540</a></p>
</div>
</div>
<div className={"footer-bottom"}>{"\n          \u00a9 2026 MalabarVoyages. All rights reserved.\n        "}</div>
</div>
</footer>); }
