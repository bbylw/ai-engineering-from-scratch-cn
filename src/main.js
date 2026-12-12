/* ============================================================
   AI Engineering from Scratch — 中文网站交互脚本
   ============================================================ */

import "./styles/main.css";
import curriculum from "./data/curriculum.json";

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// ---- Render phase accordion headers; lesson tables load on first open ----
function renderPhases() {
  const container = document.getElementById("phases-container");
  if (!container) return;

  container.innerHTML = curriculum.phases
    .map((phase) => {
      const bodyId = `phase-body-${phase.num}`;
      const headerId = `phase-header-${phase.num}`;
      return `
    <div class="phase-accordion" id="phase-${phase.num}">
      <h3 class="phase-heading">
        <button
          class="phase-header"
          type="button"
          id="${headerId}"
          aria-expanded="false"
          aria-controls="${bodyId}"
        >
          <span class="phase-header-left">
            <span class="phase-number" aria-hidden="true">${phase.num}</span>
            <span class="phase-title-block">
              <span class="phase-title" title="${esc(phase.title)}">${esc(phase.title)}</span>
              ${phase.desc ? `<span class="phase-desc">${esc(phase.desc)}</span>` : ""}
            </span>
            <span class="phase-lesson-count">${phase.items.length} 节课</span>
          </span>
          <svg class="phase-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
        </button>
      </h3>
      <div class="phase-body" id="${bodyId}" role="region" aria-labelledby="${headerId}" inert>
        <div class="phase-body-inner">
          <div class="table-scroll" tabindex="0" aria-label="${esc(phase.title)}课程表">
          <table class="lesson-table">
            <thead>
              <tr>
                <th style="width:2.5rem" scope="col">#</th>
                <th scope="col">课程</th>
                <th style="width:4rem" scope="col">类型</th>
                <th style="width:8rem" scope="col">语言</th>
              </tr>
            </thead>
            <tbody></tbody>
          </table>
          </div>
        </div>
      </div>
    </div>`;
    })
    .join("");

  container.querySelectorAll(".phase-accordion").forEach((accordion) => {
    const phase = curriculum.phases.find((p) => `phase-${p.num}` === accordion.id);
    accordion
      .querySelector(".phase-header")
      .addEventListener("click", (event) => togglePhase(accordion, phase, event));
  });
}

function renderLessons(accordion, phase) {
  const tbody = accordion.querySelector(".lesson-table tbody");
  if (!tbody || tbody.dataset.rendered) return;
  tbody.innerHTML = phase.items
    .map(
      (item) => `
                <tr>
                  <td class="lesson-num">${item.num}</td>
                  <td><a href="${esc(item.url)}" class="lesson-link" target="_blank" rel="noopener">${esc(item.name)}</a></td>
                  <td><span class="lesson-type ${esc(item.type)}">${item.type === "build" ? "构建" : "学习"}</span></td>
                  <td class="lesson-lang">${esc(item.lang)}</td>
                </tr>`,
    )
    .join("");
  tbody.dataset.rendered = "true";
}

// ---- Toggle phase accordion (grid-template-rows animation, no scrollHeight) ----
function togglePhase(accordion, phase, event) {
  const header = accordion.querySelector(".phase-header");
  const body = accordion.querySelector(".phase-body");
  const isOpen = accordion.classList.contains("open");

  if (isOpen && event?.type === "click") {
    accordion.classList.remove("open");
    body.inert = true;
    header.setAttribute("aria-expanded", "false");
    return;
  }
  if (isOpen) return;

  renderLessons(accordion, phase);
  body.inert = false;
  accordion.classList.add("open");
  header.setAttribute("aria-expanded", "true");
}

function openPhaseFromHash() {
  const match = /^#phase-(\d+)$/.exec(window.location.hash);
  if (!match) return false;
  const accordion = document.getElementById(window.location.hash.slice(1));
  if (!accordion) return false;
  const phase = curriculum.phases.find((p) => String(p.num) === match[1]);
  if (!phase) return false;
  const wasOpen = accordion.classList.contains("open");
  togglePhase(accordion, phase);
  if (wasOpen) return false;
  accordion.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    block: "start",
  });
  return true;
}

// ---- Scroll effects: one rAF-throttled handler ----
function initScrollEffects() {
  const navbar = document.getElementById("navbar");
  const navLinks = document.querySelectorAll(".nav-link");
  const sections = [...document.querySelectorAll("section[id]")];
  const backToTop = document.createElement("button");
  backToTop.className = "back-to-top";
  backToTop.setAttribute("aria-label", "回到顶部");
  backToTop.innerHTML =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  backToTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  });
  document.body.appendChild(backToTop);

  const progress = document.createElement("div");
  progress.className = "scroll-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.appendChild(progress);

  let ticking = false;
  function update() {
    ticking = false;
    const y = window.scrollY;
    navbar?.classList.toggle("scrolled", y > 20);

    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (docHeight > 0 ? (y / docHeight) * 100 : 0) + "%";
    backToTop.classList.toggle("visible", y > 600);

    let current = "";
    sections.forEach((section) => {
      if (y >= section.offsetTop - 100) current = section.id;
    });
    navLinks.forEach((link) => {
      const active = link.getAttribute("href") === `#${current}`;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate, { passive: true });
  update();
}

// ---- Mobile menu: ARIA state, Esc close, initial focus ----
function initMobileMenu() {
  const btn = document.getElementById("mobile-menu-btn");
  const menu = document.getElementById("mobile-menu");
  if (!btn || !menu) return;

  const setOpen = (open) => {
    menu.classList.toggle("hidden", !open);
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
    document.body.style.overflow = open ? "hidden" : "";
    if (open) menu.querySelector("a")?.focus();
    else btn.focus();
  };

  btn.addEventListener("click", () => {
    setOpen(menu.classList.contains("hidden"));
  });

  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menu.classList.add("hidden");
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-label", "打开菜单");
      document.body.style.overflow = "";
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !menu.classList.contains("hidden")) {
      setOpen(false);
    }
  });
}

// ---- Scroll reveal (Intersection Observer) ----
function initStaggerAnimations() {
  const staggerSelectors = [
    ".stat-item",
    ".lesson-beat-card",
    ".artifact-card",
    ".option-card",
    ".flow-node",
  ];

  staggerSelectors.forEach((selector) => {
    document.querySelectorAll(selector).forEach((el, i) => {
      el.classList.add("stagger-item");
      el.style.transitionDelay = `${i * 50}ms`;
    });
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 },
  );

  document.querySelectorAll(".stagger-item").forEach((el) => observer.observe(el));
}

// ---- Smooth scroll for hash links ----
function initSmoothScroll() {
  const behavior = prefersReducedMotion() ? "auto" : "smooth";
  document.addEventListener("click", (event) => {
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    const href = anchor.getAttribute("href");
    if (href === "#") {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior });
      return;
    }
    if (/^#phase-\d+$/.test(href)) {
      event.preventDefault();
      history.pushState(null, "", href);
      openPhaseFromHash();
      return;
    }
    const target = document.querySelector(href);
    if (!target) return;
    event.preventDefault();
    history.pushState(null, "", href);
    const top = target.getBoundingClientRect().top + window.scrollY - 80;
    window.scrollTo({ top, behavior });
  });
}

// ---- Init ----
document.addEventListener("DOMContentLoaded", () => {
  renderPhases();
  initMobileMenu();
  initScrollEffects();
  initStaggerAnimations();
  initSmoothScroll();
  openPhaseFromHash();
  window.addEventListener("hashchange", openPhaseFromHash);
});
