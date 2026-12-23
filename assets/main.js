(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Always on: progress bar, nav, active link ---------- */
  const bar = $(".progress");
  const nav = $(".nav");
  const sections = $$(".nav-links a").map((a) => ({ a, el: document.getElementById(a.dataset.sec) }));

  function onScroll() {
    const y = window.scrollY;
    const max = root.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    nav.classList.toggle("scrolled", y > 24);
    let current = null;
    sections.forEach(({ el }) => { if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) current = el.id; });
    sections.forEach(({ a }) => a.classList.toggle("active", a.dataset.sec === current));
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Videos: swap the thumbnail for the player on click ---------- */
  $$("a[data-video]").forEach((a) => a.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // open in a new tab as usual
    e.preventDefault();
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.video}?autoplay=1&rel=0`;
    f.title = a.getAttribute("aria-label");
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    const box = document.createElement("div");
    box.className = "vid";
    box.appendChild(f);
    a.replaceWith(box);
    f.focus();
  }));

  if (!root.classList.contains("anim")) return; // no GSAP or reduced motion: static page

  /* ---------- Smooth scroll ---------- */
  gsap.registerPlugin(ScrollTrigger);
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.09 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const target = document.querySelector(a.getAttribute("href"));
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { offset: target.id === "top" ? 0 : -70, duration: 1.4 });
    else target.scrollIntoView({ behavior: "smooth" });
  }));

  // Plays when entering, reverses when leaving: animates scrolling down AND up
  // Elements inside a sticky column stay on screen longer, so they follow the whole section instead
  const both = (el, start = "top 88%", end = "bottom 8%") => {
    const node = typeof el === "string" ? $(el) : el;
    const sticky = node && node.closest(".exp-aside");
    if (sticky) return { trigger: node, start, endTrigger: sticky.parentElement, end: "bottom 30%", toggleActions: "play reverse play reverse" };
    return { trigger: node, start, end, toggleActions: "play reverse play reverse" };
  };

  /* ---------- Hero intro ---------- */
  const intro = gsap.timeline({ defaults: { ease: "expo.out", duration: 1.3 } });
  intro
    .fromTo(".hero-title .line > span", { yPercent: 115, opacity: 1 }, { yPercent: 0, stagger: 0.12 })
    .fromTo(".hero [data-intro]", { y: 24, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 1 }, 0.35)
    .from(".disc", { scale: 0, duration: 1.4 }, 0.1)
    .from(".ring", { scale: 0.6, opacity: 0, duration: 1.6 }, 0.2)
    .from(".scroll-hint", { opacity: 0, y: 10, duration: 0.8 }, 1);

  /* ---------- Hero scroll-out (scrubbed, reverses on the way up) ---------- */
  const heroOut = { trigger: ".hero", start: "top top", end: "bottom top", scrub: true };
  gsap.to(".hero-copy", { yPercent: -22, opacity: 0, ease: "none", scrollTrigger: heroOut });
  gsap.to(".stage", { yPercent: 28, scale: 0.85, ease: "none", scrollTrigger: heroOut });
  gsap.to(".disc", { scale: 1.18, ease: "none", scrollTrigger: heroOut });
  gsap.to(".scroll-hint", { opacity: 0, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "15% top", scrub: true } });

  /* ---------- Clients marquee: speeds up with scroll and follows its direction ---------- */
  const track = $(".marquee-track");
  if (track) {
    const loop = gsap.to(track, { xPercent: -50, ease: "none", duration: 38, repeat: -1 });
    loop.totalTime(loop.duration() * 50);
    let dir = 1;
    ScrollTrigger.create({
      start: 0, end: "max",
      onUpdate(self) {
        dir = self.direction;
        const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 400, 5);
        gsap.to(loop, { timeScale: dir * boost, duration: 0.2, overwrite: true,
          onComplete: () => gsap.to(loop, { timeScale: dir, duration: 1.2, overwrite: true }) });
      },
    });
  }

  /* ---------- Section titles + generic reveals ---------- */
  $$(".sec-title, .contact-title").forEach((h) => {
    gsap.fromTo($$(".line > span", h), { yPercent: 110, opacity: 1 },
      { yPercent: 0, duration: 1.1, ease: "expo.out", scrollTrigger: both(h, "top 90%", "bottom -20%") });
  });
  $$(".sec-num").forEach((n) => {
    gsap.fromTo(n, { x: -20, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8, ease: "power3.out", scrollTrigger: both(n, "top 92%", "bottom -20%") });
  });
  $$("[data-reveal]").forEach((el) => {
    gsap.fromTo(el, { y: 48, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "power3.out", scrollTrigger: both(el) });
  });

  /* ---------- Profile: words light up as you scroll ---------- */
  const words = $(".words");
  if (words) {
    const walker = document.createTreeWalker(words, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        const s = document.createElement("span");
        s.className = "w";
        s.textContent = part;
        frag.appendChild(s);
      });
      node.replaceWith(frag);
    });
    gsap.fromTo($$(".w", words), { opacity: 0.14 }, {
      opacity: 1, stagger: 0.08, ease: "none",
      scrollTrigger: { trigger: words, start: "top 80%", end: "bottom 45%", scrub: true },
    });
  }

  /* ---------- Counters ---------- */
  $$("[data-count]").forEach((el) => {
    const end = +el.dataset.count;
    const suffix = el.dataset.suffix || "";
    const obj = { v: 0 };
    el.textContent = "0" + suffix;
    gsap.to(obj, {
      v: end, duration: 1.6, ease: "power2.out",
      onUpdate: () => { el.textContent = Math.round(obj.v) + suffix; },
      scrollTrigger: both(el, "top 90%", "bottom -10%"),
    });
  });

  /* ---------- Experience: line draws, cards slide in, year follows ---------- */
  const fill = $(".tl-fill");
  if (fill) {
    gsap.fromTo(fill, { scaleY: 0 }, { scaleY: 1, ease: "none",
      scrollTrigger: { trigger: ".jobs", start: "top 65%", end: "bottom 65%", scrub: true } });
  }
  const yearEl = $(".exp-year");
  $$(".job").forEach((job) => {
    gsap.fromTo($(".job-card", job), { x: 80, opacity: 0, rotate: 1.5 },
      { x: 0, opacity: 1, rotate: 0, duration: 1.1, ease: "expo.out", scrollTrigger: both(job, "top 85%", "bottom 5%") });
    ScrollTrigger.create({
      trigger: job, start: "top 65%", end: "bottom 65%",
      onEnter: () => job.classList.add("on"),
      onLeaveBack: () => job.classList.remove("on"),
      onToggle: (self) => {
        if (!self.isActive || !yearEl || yearEl.textContent === job.dataset.year) return;
        gsap.timeline()
          .to(yearEl, { yPercent: -30 * self.direction, opacity: 0, duration: 0.2 })
          .call(() => { yearEl.textContent = job.dataset.year; })
          .fromTo(yearEl, { yPercent: 30 * self.direction }, { yPercent: 0, opacity: 1, duration: 0.45, ease: "expo.out" });
      },
    });
  });

  /* ---------- Projects: rows slide in from alternating sides ---------- */
  $$(".prow").forEach((row, i) => {
    gsap.fromTo(row, { x: i % 2 ? 60 : -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.9, ease: "expo.out", scrollTrigger: both(row, "top 92%", "bottom 4%") });
  });

  /* ---------- Skills: cards rise in, then their tags pop in one by one ---------- */
  $$(".scard").forEach((card, i) => {
    gsap.timeline({ scrollTrigger: both(card, "top 90%", "bottom 5%") })
      .fromTo(card, { y: 50, opacity: 0, rotate: i % 2 ? 1.5 : -1.5 }, { y: 0, opacity: 1, rotate: 0, duration: 0.9, ease: "expo.out" })
      .fromTo($$(".pills li", card), { y: 14, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.03, duration: 0.5, ease: "power2.out" }, 0.2);
  });

  /* ---------- Contact: panel opens up as it arrives ---------- */
  gsap.fromTo(".contact-panel",
    { clipPath: "inset(7% 5% 0% 5% round 40px)" },
    { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none",
      scrollTrigger: { trigger: ".contact", start: "top 90%", end: "top 25%", scrub: true } });
  gsap.fromTo(".contact-kicker", { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, scrollTrigger: both(".contact", "top 70%", "bottom top") });

  /* Recalculate once fonts have loaded (sizes change) */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
