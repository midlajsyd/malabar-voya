import { useLayoutEffect } from "react";

export default function HomeScrollAnimations() {
  useLayoutEffect(() => {
    const scope = document.getElementById("root");
    const counters = scope.querySelectorAll(".stats-bar [data-count-target]");
    const formatCounter = (value, counter) => {
      const target = Number(counter.dataset.countTarget);
      const suffix = counter.dataset.countSuffix || "+";
      if (target >= 10000) return `${Math.floor(value / 1000)}${suffix}`;
      return `${Math.floor(value)}${suffix}`;
    };
    const animateCounter = (counter) => {
      if (counter.dataset.counted === "true") return;
      counter.dataset.counted = "true";
      const target = Number(counter.dataset.countTarget);
      const start = performance.now();
      const duration = 2000;
      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        counter.textContent = formatCounter(target * eased, counter);
        if (progress < 1) requestAnimationFrame(tick);
        else counter.textContent = formatCounter(target, counter);
      };
      requestAnimationFrame(tick);
    };
    const countObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const counter = entry.target;
          // The intro preloader covers the hero for about 3.3 seconds.
          // Wait until it is gone so visitors can actually see the count-up.
          const waitForIntro = document.querySelector(".preloader") ? 3500 : 0;
          window.setTimeout(() => {
            animateCounter(counter);
            countObserver.unobserve(counter);
          }, waitForIntro);
        }
      });
    }, { threshold: 0.2 });
    counters.forEach((counter) => {
      counter.textContent = formatCounter(0, counter);
      countObserver.observe(counter);
    });

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    if (!gsap || !ScrollTrigger || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return () => countObserver.disconnect();
    }

    gsap.registerPlugin(ScrollTrigger);
    const context = gsap.context(() => {
      const hero = scope.querySelector(".hero-video");
      const heroTitle = hero?.querySelector("h1");

      if (heroTitle) {
        gsap.from(heroTitle, {
          autoAlpha: 0,
          y: 42,
          duration: 0.9,
          ease: "power2.out",
        });
      }
      const sections = scope.querySelectorAll(
        ".destinations-preview, .packages-preview, .testi-bento"
      );
      sections.forEach((section) => {
        const heading = section.querySelector("h2");
        const cards = section.querySelectorAll(
          ".travel-card, .package-card, .testi-bento-cell"
        );

        if (heading) {
          gsap.fromTo(heading, { autoAlpha: 0, y: 48 }, {
            autoAlpha: 1,
            y: 0,
            ease: "none",
            scrollTrigger: { trigger: section, start: "top 88%", end: "top 56%", scrub: 1 },
          });
        }
        if (cards.length) {
          gsap.fromTo(cards, { autoAlpha: 0, y: 65, scale: 0.94 }, {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            ease: "power2.out",
            stagger: 0.13,
            scrollTrigger: { trigger: section, start: "top 88%", end: "top 48%", scrub: 1 },
          });
        }
      });
      const about = scope.querySelector(".about-preview");
      if (about) {
        const isMobile = window.innerWidth < 768;
        const aboutItems = about.querySelectorAll(".waypoint, h2, p, .btn-book");
        const aboutBox = about.querySelector(".about-img-box");
        const aboutImg = about.querySelector(".about-img-box img");

        if (aboutItems.length) {
          gsap.fromTo(aboutItems, { autoAlpha: 0, y: 36 }, {
            autoAlpha: 1,
            y: 0,
            ease: "power2.out",
            stagger: 0.12,
            scrollTrigger: { trigger: about, start: "top 85%", end: "top 45%", scrub: 1 },
          });
        }
        if (aboutBox && aboutImg) {
          gsap.fromTo(aboutBox, { autoAlpha: 0, x: isMobile ? 0 : 40, y: isMobile ? 28 : 0, scale: 0.96 }, {
            autoAlpha: 1,
            x: 0,
            y: 0,
            scale: 1,
            ease: "power2.out",
            scrollTrigger: { trigger: about, start: "top 85%", end: "top 40%", scrub: 1 },
          });
          gsap.fromTo(aboutImg, { scale: 1.12 }, {
            scale: 1,
            ease: "none",
            scrollTrigger: { trigger: about, start: "top bottom", end: "bottom top", scrub: true },
          });
        }
      }
    }, scope);

    return () => { context.revert(); countObserver.disconnect(); };
  }, []);

  return null;
}
