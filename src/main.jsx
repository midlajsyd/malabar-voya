import React from "react";
import { apiFetch } from "./lib/api";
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
  const form = document.querySelector('form[action*="formspree"]');
  if (!form) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    if (button) button.disabled = true;

    const fields = Object.fromEntries(new FormData(form).entries());
    const notes = [fields.message, fields.destination && `Destination: ${fields.destination}`, fields.service && `Service: ${fields.service}`].filter(Boolean);
    const payload = {
      name: String(fields.name || "").trim(),
      email: String(fields.email || "").trim(),
      phone: String(fields.phone || "").trim(),
      package: String(fields.package || fields.destination || "Custom trip enquiry").trim(),
      travel_date: fields.travel_date || "",
      travellers: Number(fields.travellers || 1),
      message: notes.join("\n\n"),
    };

    try {
      const response = await apiFetch("/api/bookings/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save the enquiry.");
      form.innerHTML = '<p role="status">Thanks! Your enquiry was saved. Our team will contact you shortly.</p>';
    } catch (error) {
      window.alert(error.message || "Could not send. Please try again.");
      if (button) button.disabled = false;
    }
  });
}

function addChatWidget() {
  if (document.querySelector('.mv-chat')) return;
  const style = document.createElement('style');
  style.textContent = `
    .mv-chat{position:fixed;right:20px;bottom:20px;z-index:15000;display:flex;flex-direction:column;align-items:flex-end;gap:10px;font-family:'Inter','Noto Sans Malayalam',Arial,sans-serif}
    .mv-chat-panel{display:none;flex-direction:column;width:min(370px,calc(100vw - 24px));height:min(490px,calc(100vh - 110px));background:#fdf8f0;border:1px solid rgba(212,162,76,.5);border-radius:22px;overflow:hidden;box-shadow:0 24px 60px rgba(4,24,7,.34)}
    .mv-chat-panel.open{display:flex}
    .mv-chat-head{background:linear-gradient(135deg,#073b12,#0b5313);color:#fff;padding:13px 15px;border-bottom:2px solid #d4a24c;display:flex;align-items:center;justify-content:space-between;gap:8px}
    .mv-chat-title{font-family:'Fraunces',Georgia,serif;font-size:15.5px;font-weight:700;line-height:1.15}
    .mv-chat-sub{font-size:11px;color:rgba(253,248,240,.85);display:flex;align-items:center;gap:5px;margin-top:2px}
    .mv-chat-dot{width:7px;height:7px;border-radius:50%;background:#4ade80;display:inline-block}
    .mv-chat-close{width:30px;height:30px;border:0;border-radius:10px;background:rgba(255,255,255,.14);color:#fff;cursor:pointer;font-size:19px;line-height:1;display:grid;place-items:center}
    .mv-chat-close:hover{background:rgba(255,255,255,.26)}
    .mv-chat-log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:9px}
    .mv-chat-msg{max-width:88%;padding:10px 13px;font-size:13.5px;line-height:1.48;white-space:pre-wrap;word-break:break-word}
    .mv-chat-bot{background:#fff;color:#18321b;border:1px solid #e5dfd2;border-radius:16px 16px 16px 4px;align-self:flex-start}
    .mv-chat-user{background:linear-gradient(135deg,#0b5313,#155724);color:#fff;border-radius:16px 16px 4px 16px;align-self:flex-end}
    .mv-chat-nav{width:100%;max-width:88%;text-align:left;padding:9px 12px;border-radius:12px;border:1px solid #c9dcc9;background:#edf3e9;color:#073b12;font-weight:700;font-size:12px;cursor:pointer;display:flex;justify-content:space-between;align-items:center}
    .mv-chat-nav:hover{background:#e1eee0}
    .mv-chat-fb{display:flex;flex-wrap:wrap;gap:6px;max-width:92%}
    .mv-chat-fb button{border:1px solid #c9dcc9;background:#edf3e9;color:#073b12;border-radius:999px;padding:5px 10px;font-size:11.5px;font-weight:600;cursor:pointer}
    .mv-chat-fb button.primary{background:#f3e6c8;border-color:#d4a24c;color:#3d2807}
    .mv-chat-typing{display:inline-flex;gap:4px;padding:10px 14px;background:#fff;border:1px solid #e5dfd2;border-radius:16px 16px 16px 4px;align-self:flex-start}
    .mv-chat-typing span{width:6px;height:6px;border-radius:50%;background:#0b5313;animation:mvBounce 1.1s infinite ease-in-out}
    .mv-chat-typing span:nth-child(2){animation-delay:.15s}
    .mv-chat-typing span:nth-child(3){animation-delay:.3s}
    @keyframes mvBounce{0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-4px);opacity:1}}
    .mv-chat-chips{display:flex;gap:6px;overflow-x:auto;padding:6px 12px 8px;border-top:1px solid #e5dfd2;scrollbar-width:none}
    .mv-chat-chips::-webkit-scrollbar{display:none}
    .mv-chat-chip{white-space:nowrap;border:1px solid #d5ccb7;background:#fff;color:#073b12;border-radius:999px;padding:5px 11px;font-size:11.5px;font-weight:600;cursor:pointer}
    .mv-chat-chip:hover{background:#f3e6c8;border-color:#d4a24c}
    .mv-chat-form{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#fff;border-top:1px solid #e5dfd2}
    .mv-chat-form input{flex:1;border:1px solid #d9d1c0;background:#fdf8f0;color:#18321b;border-radius:999px;padding:9px 14px;font-size:13.5px;outline:none;min-width:0}
    .mv-chat-form input:focus{border-color:#0b5313}
    .mv-chat-form button{width:38px;height:38px;border:0;border-radius:50%;background:#0b5313;color:#e8b154;font-weight:700;font-size:16px;cursor:pointer;flex-shrink:0}
    .mv-launcher-row{display:inline-flex;align-items:center;gap:8px}
    .mv-ask-pill{background:#fff;color:#073b12;border:1px solid #e5dfd2;border-radius:10px;padding:7px 12px;font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;box-shadow:0 8px 20px rgba(7,59,18,.16);cursor:pointer}
    .mv-fab-circle{width:56px;height:56px;border-radius:50%;border:2px solid #e8b154;background:linear-gradient(135deg,#073b12,#0b5313);color:#e8b154;display:grid;place-items:center;cursor:pointer;box-shadow:0 12px 30px rgba(7,59,18,.36)}
    .mv-fab-circle:hover{transform:scale(1.05)}
  `;
  document.head.appendChild(style);
  const wrap = document.createElement('div');
  wrap.className = 'mv-chat';
  wrap.innerHTML = `
    <section class="mv-chat-panel" aria-label="Travel assistant">
      <header class="mv-chat-head">
        <div>
          <div class="mv-chat-title">Malabar Voyages</div>
          <div class="mv-chat-sub"><span class="mv-chat-dot"></span> Trip assistant · Online</div>
        </div>
        <button class="mv-chat-close" type="button" aria-label="Close chat">&times;</button>
      </header>
      <div class="mv-chat-log" aria-live="polite">
        <div class="mv-chat-msg mv-chat-bot">Hi! Ask me about Kerala, India, or world packages in English or മലയാളം.</div>
      </div>
      <div class="mv-chat-chips">
        <button class="mv-chat-chip" type="button" data-q="Show me Kerala packages">Kerala packages</button>
        <button class="mv-chat-chip" type="button" data-q="How do I book?">How to book</button>
        <button class="mv-chat-chip" type="button" data-q="Contact details">Contact</button>
        <button class="mv-chat-chip" type="button" data-q="കേരള പാക്കേജുകൾ കാണിക്കൂ">കേരളം</button>
      </div>
      <form class="mv-chat-form">
        <input aria-label="Ask a question" placeholder="Ask about packages…" required />
        <button type="submit" aria-label="Send">→</button>
      </form>
    </section>
    <div class="mv-launcher-row">
      <button class="mv-ask-pill" type="button">ASK US</button>
      <button class="mv-fab-circle" type="button" aria-label="Open trip assistant" aria-expanded="false">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
      </button>
    </div>
  `;
  document.body.appendChild(wrap);
  const panel = wrap.querySelector('.mv-chat-panel');
  const fab = wrap.querySelector('.mv-fab-circle');
  const log = wrap.querySelector('.mv-chat-log');
  const form = wrap.querySelector('.mv-chat-form');
  const input = form.querySelector('input');
  const toggle = (force) => {
    const open = typeof force === 'boolean' ? force : !panel.classList.contains('open');
    panel.classList.toggle('open', open);
    fab.setAttribute('aria-expanded', String(open));
  };
  fab.addEventListener('click', () => toggle());
  wrap.querySelector('.mv-ask-pill').addEventListener('click', () => toggle());
  wrap.querySelector('.mv-chat-close').addEventListener('click', () => toggle(false));
  const addFallback = () => {
    const row = document.createElement('div');
    row.className = 'mv-chat-fb';
    [['Ask our team', '/contact', true], ['Browse packages', '/packages', false], ['Check FAQ', '/faq', false]].forEach(([label, path, primary]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      if (primary) btn.className = 'primary';
      btn.textContent = label;
      btn.addEventListener('click', () => window.location.assign(path));
      row.appendChild(btn);
    });
    log.appendChild(row);
  };
  async function send(text) {
    const msg = text.trim();
    if (!msg) return;
    const u = document.createElement('div');
    u.className = 'mv-chat-msg mv-chat-user';
    u.textContent = msg;
    log.appendChild(u);
    input.value = '';
    const typing = document.createElement('div');
    typing.className = 'mv-chat-typing';
    typing.innerHTML = '<span></span><span></span><span></span>';
    log.appendChild(typing);
    log.scrollTop = log.scrollHeight;
    try {
      const data = await apiFetch('/api/chat/', { method: 'POST', body: JSON.stringify({ message: msg }) });
      typing.remove();
      const b = document.createElement('div');
      b.className = 'mv-chat-msg mv-chat-bot';
      b.textContent = data.answer || "I don't have the exact answer to that yet, so I won't guess. Here's how I can help:";
      log.appendChild(b);
      if (data.navigate_to) {
        const nav = document.createElement('button');
        nav.type = 'button';
        nav.className = 'mv-chat-nav';
        nav.innerHTML = '<span>Open ' + data.navigate_to + '</span><span>→</span>';
        nav.addEventListener('click', () => window.location.assign(data.navigate_to));
        log.appendChild(nav);
      }
      if (data.matched === false || !data.answer) {
        addFallback();
      }
    } catch (err) {
      typing.remove();
      const e = document.createElement('div');
      e.className = 'mv-chat-msg mv-chat-bot';
      e.textContent = err.message + ' Check that Django is running.';
      log.appendChild(e);
      addFallback();
    }
    log.scrollTop = log.scrollHeight;
  }
  wrap.querySelectorAll('.mv-chat-chip').forEach((c) => c.addEventListener('click', () => send(c.dataset.q)));
  form.addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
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
  if (pageName === "login") connectBookingForm();
  addChatWidget();
  if (pageName === "gellary") {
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

