import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { pages } from "./pages";
import { DestinationDetail, PackageDetail } from "./components/TravelDetail";

const requested = decodeURIComponent(location.pathname).replace(/^\/+|\/+$/g, "").replace(/\.html$/, "");
const pageName = requested || "index";
const loadPage = pages[pageName];
const root = createRoot(document.getElementById("root"));

const layoutStyle = document.createElement("style");
layoutStyle.textContent = "html, body, #root { max-width: 100%; } body { overflow-x: hidden; }";
document.head.appendChild(layoutStyle);

function resolveMediaUrls(css) {
  return css.replace(/url\(\s*(?:(['"])(.*?)\1|([^)]+?))\s*\)/gi, (original, quote, quotedFile, bareFile) => {
    const file = (quotedFile ?? bareFile ?? "").trim();
    if (/^(https?:|data:|\/|#)/i.test(file)) return original;
    const name = file.replace(/\\\s/g, "%20").replaceAll("\\", "/").split("/").pop().replaceAll(" ", "%20");
    return `url("/media/${name}")`;
  });
}

function enableGalleryLightbox() {
  const images = document.querySelectorAll(".slider img");
  if (!images.length) return;
  const overlay = document.createElement("div");
  overlay.className = "gallery-lightbox";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Gallery image preview");
  overlay.innerHTML = '<button type="button" class="gallery-lightbox-close" aria-label="Close image">×</button><img alt="" />';
  const preview = overlay.querySelector("img");
  const close = () => { overlay.classList.remove("is-open"); document.body.style.overflow = ""; };
  images.forEach(image => {
    image.style.cursor = "zoom-in";
    image.addEventListener("click", () => { preview.src = image.currentSrc || image.src; preview.alt = image.alt || "Travel gallery photo"; overlay.classList.add("is-open"); document.body.style.overflow = "hidden"; overlay.querySelector("button").focus(); });
  });
  overlay.querySelector("button").addEventListener("click", close);
  overlay.addEventListener("click", event => { if (event.target === overlay) close(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape") close(); });
  const style = document.createElement("style");
  style.textContent = `.gallery-lightbox{display:none;position:fixed;inset:0;z-index:20000;align-items:center;justify-content:center;padding:24px;background:rgba(5,10,8,.92)}.gallery-lightbox.is-open{display:flex}.gallery-lightbox img{display:block;max-width:min(92vw,1200px);max-height:86vh;object-fit:contain;border-radius:12px;box-shadow:0 18px 60px #0008}.gallery-lightbox-close{position:absolute;top:16px;right:20px;width:48px;height:48px;border:0;border-radius:50%;background:#fff;color:#102415;font-size:32px;line-height:1;cursor:pointer}`;
  document.head.appendChild(style);
  document.body.appendChild(overlay);
}

function enableGalleryFilters() {
  const sections = [...document.querySelectorAll(".slider[id]")];
  if (!sections.length) return;
  const bar = document.createElement("nav");
  bar.className = "gallery-filter-bar";
  bar.setAttribute("aria-label", "Filter gallery by region");
  bar.innerHTML = '<button type="button" data-gallery-region="all" aria-pressed="true">All</button><button type="button" data-gallery-region="kerala" aria-pressed="false">Kerala</button><button type="button" data-gallery-region="india" aria-pressed="false">India</button><button type="button" data-gallery-region="world" aria-pressed="false">International</button>';
  sections[0].parentElement.insertBefore(bar, sections[0]);
  bar.addEventListener("click", event => {
    const button = event.target.closest("button[data-gallery-region]");
    if (!button) return;
    const selected = button.dataset.galleryRegion;
    bar.querySelectorAll("button").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    sections.forEach(section => { section.hidden = selected !== "all" && section.id !== selected; });
  });
  const style = document.createElement("style");
  style.textContent = `.gallery-filter-bar{display:flex;justify-content:center;flex-wrap:wrap;gap:10px;margin:24px auto;padding:0 16px}.gallery-filter-bar button{min-height:44px;padding:9px 18px;border:1px solid #d4a24c;border-radius:999px;background:#fff;color:#17451e;font:inherit;font-weight:700}.gallery-filter-bar button[aria-pressed=true],.gallery-filter-bar button:hover{background:#0b5313;color:#fff}`;
  document.head.appendChild(style);
}

function improveBookingForm() {
  const form = document.querySelector('form[action*="formspree"]');
  if (!form) return;
  const service = form.querySelector('select[name="service"]');
  if (service) {
    service.innerHTML = '<option value="" selected disabled>Choose a service</option><optgroup label="Trip planning"><option>Complete holiday planning</option><option>Custom itinerary</option><option>Hotel and resort booking</option></optgroup><optgroup label="Travel support"><option>Flight booking</option><option>Visa assistance</option><option>Airport pickup and transfers</option><option>Travel insurance</option><option>Forex assistance</option></optgroup><option value="Other">Other — tell us below</option>';
    service.required = true;
    const message = form.querySelector('textarea[name="message"]');
    if (message) {
      const note = document.createElement("small");
      note.className = "form-note service-help-note";
      note.textContent = "For ‘Other’, please describe what you need here.";
      note.hidden = true;
      message.closest(".col-12")?.appendChild(note);
      service.addEventListener("change", () => { note.hidden = service.value !== "Other"; if (service.value === "Other") message.focus(); });
    }
  }
  const phone = form.querySelector('input[type="tel"]');
  if (phone) { phone.pattern = "[+0-9()\\s-]{7,20}"; phone.title = "Enter a valid phone number."; }
  const travellers = form.querySelector('input[name="travellers"]');
  if (travellers) { travellers.required = true; travellers.addEventListener("input", () => { travellers.setCustomValidity(travellers.validity.rangeUnderflow || travellers.validity.rangeOverflow ? "Enter between 1 and 30 travellers." : ""); }); }
  form.querySelectorAll("input,select,textarea").forEach(field => field.addEventListener("invalid", () => field.setAttribute("aria-invalid", "true")));
  form.querySelectorAll("input,select,textarea").forEach(field => field.addEventListener("input", () => { if (field.checkValidity()) field.removeAttribute("aria-invalid"); }));
}

function enableAboutMotion() {
  const section = document.querySelector(".about-section");
  if (!section || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const style = document.createElement("style");
  style.textContent = `.about-section .about-content,.about-section .about-visual{opacity:0;transform:translateY(28px);transition:opacity .75s ease,transform .75s cubic-bezier(.2,.7,.2,1)}.about-section.is-in-view .about-content,.about-section.is-in-view .about-visual{opacity:1;transform:translateY(0)}.about-section .about-img-main{transition:transform .7s cubic-bezier(.2,.7,.2,1),filter .7s}.about-section.is-in-view .about-img-main{transform:rotateY(-12deg) rotateX(4deg) translateZ(64px);filter:saturate(1.08)}.about-section .about-img-small{transition:transform .8s cubic-bezier(.2,.7,.2,1)}.about-section.is-in-view .about-img-small{transform:rotateY(16deg) rotateX(-4deg) translateZ(110px)}@media(max-width:767px){.about-section .about-visual{min-height:410px}.about-section .about-img-main{height:330px}.about-section .about-img-small{height:190px}}@media(prefers-reduced-motion:reduce){.about-section .about-content,.about-section .about-visual{opacity:1;transform:none;transition:none}}`;
  document.head.appendChild(style);
  const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add("is-in-view"); observer.unobserve(entry.target); } }), { threshold: .18 });
  observer.observe(section);
}

async function loadOriginalScripts(scripts) {
  for (const item of scripts) {
    const script = document.createElement("script");
    if (item.src) {
      script.src = item.src;
      script.async = false;
      await new Promise(resolve => {
        script.onload = resolve;
        script.onerror = resolve;
        document.body.appendChild(script);
      });
    } else {
      script.textContent = item.code;
      document.body.appendChild(script);
    }
  }
  if (document.readyState !== "loading") {
    document.dispatchEvent(new Event("DOMContentLoaded"));
  }
  if (location.hash) {
    document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  }
}

function connectBookingForm() {
  if (import.meta.env.PROD) return; // live site: use Formspree
  const form = document.querySelector('form[action*="formspree"]');
  if (!form) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form).entries());
    const button = form.querySelector('button[type="submit"]');
    if (button) { button.disabled = true; button.dataset.originalText = button.textContent; button.textContent = "Sending…"; }
    try {
      const response = await fetch("/api/bookings/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: values.name, email: values.email, phone: values.phone, package: values.package || values.destination || "Custom trip", travel_date: values.travel_date, travellers: values.travellers || 1, message: values.message }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not send enquiry.");
      form.innerHTML = '<p role="status">Thanks! Your enquiry was received. Our team will contact you.</p>';
    } catch (error) { window.alert(error.message + " Make sure the Django server is running."); if (button) { button.disabled = false; button.textContent = button.dataset.originalText; } }
  });
}

function addChatWidget() {
  const style = document.createElement("style");
  style.textContent = `.mv-chat{position:fixed;right:20px;bottom:20px;z-index:15000;font-family:Arial,sans-serif}.mv-chat-open{border:0;border-radius:999px;background:#155724;color:white;padding:14px 20px;font-weight:700;box-shadow:0 4px 18px #0003;cursor:pointer}.mv-chat-panel{display:none;width:min(360px,calc(100vw - 32px));height:440px;background:white;border:1px solid #ddd;border-radius:16px;box-shadow:0 8px 32px #0003;overflow:hidden;margin-bottom:10px;flex-direction:column}.mv-chat-panel.open{display:flex}.mv-chat-head{padding:14px;background:#155724;color:white;font-weight:700}.mv-chat-log{padding:12px;overflow:auto;flex:1}.mv-chat-msg{padding:9px 11px;border-radius:12px;margin:8px 0;max-width:90%;white-space:pre-wrap;font-size:14px}.mv-chat-user{margin-left:auto;background:#e5f2e7}.mv-chat-bot{background:#f1f1f1}.mv-chat-form{display:flex;padding:10px;border-top:1px solid #ddd;gap:8px}.mv-chat-form input{min-width:0;flex:1;padding:10px;border:1px solid #bbb;border-radius:8px}.mv-chat-form button{border:0;border-radius:8px;background:#155724;color:white;padding:0 12px}`;
  document.head.appendChild(style);
  const box = document.createElement("div"); box.className = "mv-chat";
  box.innerHTML = '<section class="mv-chat-panel" aria-label="Travel assistant"><header class="mv-chat-head">Malabar Voyages · Trip help</header><div class="mv-chat-log" aria-live="polite"><div class="mv-chat-msg mv-chat-bot">Hi! Ask me about our packages.</div></div><form class="mv-chat-form"><input aria-label="Ask a question" placeholder="Ask about packages…" required><button>Send</button></form></section><button class="mv-chat-open" type="button">Ask about a trip</button>';
  document.body.appendChild(box);
  const panel=box.querySelector(".mv-chat-panel"), log=box.querySelector(".mv-chat-log");
  box.querySelector(".mv-chat-open").onclick=()=>panel.classList.toggle("open");
  box.querySelector("form").onsubmit=async event=>{event.preventDefault();const input=event.currentTarget.querySelector("input"), message=input.value.trim();if(!message)return;const add=(text,kind)=>{const el=document.createElement("div");el.className=`mv-chat-msg mv-chat-${kind}`;el.textContent=text;log.appendChild(el);log.scrollTop=log.scrollHeight};add(message,"user");input.value="";try{const response=await fetch("/api/chat/",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Chat unavailable");add(data.answer,"bot")}catch(error){add(error.message+" Check that Django is running.","bot")}};
}
async function start() {
  if (!loadPage) {
    root.render(<main><h1>Page not found</h1><a href="/">Go home</a></main>);
    return;
  }
  const { default: Page, metadata } = await loadPage();
  document.title = metadata.title;
  document.body.className = metadata.bodyClass.join(" ");
  for (const attributes of metadata.links) {
    const link = document.createElement("link");
    for (const [key, value] of Object.entries(attributes)) {
      link.setAttribute(key, Array.isArray(value) ? value.join(" ") : String(value ?? ""));
    }
    document.head.appendChild(link);
  }
  for (const css of metadata.styles) {
    const style = document.createElement("style");
    style.textContent = resolveMediaUrls(css);
    document.head.appendChild(style);
  }
  if (pageName === "index" || pageName === "main") {
    const mobileHero = document.createElement("style");
    mobileHero.textContent = `@media (max-width: 600px){.hero-video .container{padding-left:20px;padding-right:20px}.hero-content{padding-top:110px;padding-bottom:48px}.hero-content h1{max-width:15ch;margin:16px auto;font-size:clamp(2.15rem,9vw,3.15rem);line-height:1.12;letter-spacing:-.025em}.hero-content p{max-width:38ch;margin:18px auto 24px;font-size:1.02rem;line-height:1.55}.hero-coords{font-size:.68rem;letter-spacing:.07em}.hero-subtitle{display:inline-block;max-width:100%;font-size:.68rem;letter-spacing:.12em;line-height:1.5;padding:8px 12px}.hero-content .d-flex{gap:10px!important}.hero-content .d-flex .btn{min-height:48px;padding:11px 16px!important}.stats-bar{margin-top:28px;padding:16px 10px}.stats-bar .row{--bs-gutter-x:.25rem}.stats-bar h3{font-size:clamp(1.25rem,6vw,1.8rem)}.stats-bar small{font-size:.72rem!important;line-height:1.25;display:block}}`;
    document.head.appendChild(mobileHero);
  }
  flushSync(() => root.render(<Page />));
  connectBookingForm();
  if (!import.meta.env.PROD) addChatWidget(); // local only
  if (pageName === "gellary") {
    enableGalleryFilters();
    enableGalleryLightbox();
  } else if (pageName === "about") {
    enableAboutMotion();
  }
  for (const element of document.querySelectorAll("*")) {
    for (const attribute of Array.from(element.attributes)) {
      if (attribute.name.startsWith("data-original-on")) {
        element.setAttribute(attribute.name.replace("data-original-", ""), attribute.value);
        element.removeAttribute(attribute.name);
      }
    }
  }
  if (pageName === "index" || pageName === "main") {
    const cards = document.querySelectorAll(
      ".destinations-preview .travel-card, .packages-preview .package-card"
    );
    cards.forEach((card) => {
      const href = card.dataset.detailHref ||
        card.querySelector('a[href^="/destination/"]')?.getAttribute("href");
      if (!href) return;
      card.setAttribute("role", "link");
      card.setAttribute("tabindex", "0");
      card.style.cursor = "pointer";
      const openDetails = (event) => {
        if (event.target.closest("a, button")) return;
        window.location.href = href;
      };
      card.addEventListener("click", openDetails);
      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          window.location.href = href;
        }
      });
    });
  }
  if (pageName === "login") {
    const form = document.querySelector('form[action*="formspree"]');
    const dateField = form?.querySelector('input[name="travel_date"]');
    if (dateField) {
      const now = new Date();
      dateField.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    }
    const requestedPackage = new URLSearchParams(location.search).get("package");
    const packageField = form?.querySelector('select[name="package"]');
    if (requestedPackage && packageField) {
      const match = Array.from(packageField.options).find(option => option.textContent.trim() === requestedPackage);
      if (match) packageField.value = match.value;
    }
    improveBookingForm();
  }
  await loadOriginalScripts(metadata.scripts);
}

const routeParts = pageName.split("/");
if (routeParts[0] === "destination" && routeParts[1]) {
  document.title = "Explore Destination | Malabar Voyages";
  root.render(<DestinationDetail slug={routeParts[1]} />);
} else if (routeParts[0] === "package" && routeParts[1]) {
  document.title = "Travel Package | Malabar Voyages";
  root.render(<PackageDetail slug={routeParts[1]} />);
} else {
  start().catch(error => {
    console.error(error);
    root.render(<main><h1>Unable to load this page</h1><a href="/">Go home</a></main>);
  });
}

