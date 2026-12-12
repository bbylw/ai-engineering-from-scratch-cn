/* ============================================================
   AI Engineering from Scratch — 中文网站交互脚本
   ============================================================ */

import "./styles/main.css";
import curriculum from "./data/curriculum.json";

// ---- Render Phase Accordions ----
function renderPhases() {
  const container = document.getElementById("phases-container");
  if (!container) return;

  container.innerHTML = curriculum.phases
    .map((phase) => {
      const rows = phase.items
        .map(
          (item) => `
                <tr>
                  <td class="lesson-num">${item.num}</td>
                  <td><a href="${item.url}" class="lesson-link" target="_blank" rel="noopener">${item.name}</a></td>
                  <td><span class="lesson-type ${item.type}">${item.type === "build" ? "构建" : "学习"}</span></td>
                  <td class="lesson-lang">${item.lang}</td>
                </tr>`,
        )
        .join("");

      return `
    <div class="phase-accordion" id="phase-${phase.num}">
      <button class="phase-header" type="button" aria-expanded="false">
        <div class="phase-header-left">
          <span class="phase-number">${phase.num}</span>
          <div class="min-w-0">
            <div class="phase-title">${phase.title}</div>
            <div class="phase-desc">${phase.desc}</div>
          </div>
          <span class="phase-lesson-count">${phase.items.length} 节课</span>
        </div>
        <svg class="phase-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>
      </button>
      <div class="phase-body">
        <div class="phase-body-inner">
          <table class="lesson-table">
            <thead>
              <tr>
                <th style="width:2.5rem">#</th>
                <th>课程</th>
                <th style="width:4rem">类型</th>
                <th style="width:8rem">语言</th>
              </tr>
            </thead>
            <tbody>${rows}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
    })
    .join("");

  container.querySelectorAll(".phase-header").forEach((header) => {
    header.addEventListener("click", () => togglePhase(header));
  });
}

// ---- Toggle Phase Accordion ----
function togglePhase(header) {
  const accordion = header.parentElement;
  const body = accordion.querySelector(".phase-body");
  const isOpen = accordion.classList.contains("open");

  if (isOpen) {
    accordion.classList.remove("open");
    body.style.maxHeight = "0";
    header.setAttribute("aria-expanded", "false");
  } else {
    accordion.classList.add("open");
    body.style.maxHeight = body.scrollHeight + "px";
    header.setAttribute("aria-expanded", "true");
  }
}

// ---- Update max-height on resize ----
function updatePhaseHeights() {
  document.querySelectorAll(".phase-accordion.open .phase-body").forEach((body) => {
    body.style.maxHeight = body.scrollHeight + "px";
  });
}

// ---- Navbar Scroll Effect ----
function initNavbar() {
  const navbar = document.getElementById("navbar");
  if (!navbar) return;

  window.addEventListener("scroll", () => {
    navbar.classList.toggle("scrolled", window.scrollY > 20);
  });
}

// ---- Mobile Menu ----
function initMobileMenu() {
  const btn = document.getElementById("mobile-menu-btn");
  const menu = document.getElementById("mobile-menu");
  if (!btn || !menu) return;

  btn.addEventListener("click", () => {
    const isOpen = menu.classList.contains("hidden");
    menu.classList.toggle("hidden", !isOpen);
    document.body.style.overflow = isOpen ? "hidden" : "";
  });

  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menu.classList.add("hidden");
      document.body.style.overflow = "";
    });
  });
}

// ---- Active Nav Link ----
function initActiveNav() {
  const sections = document.querySelectorAll("section[id]");
  const navLinks = document.querySelectorAll(".nav-link");

  function updateActive() {
    let current = "";
    sections.forEach((section) => {
      if (window.scrollY >= section.offsetTop - 100) current = section.id;
    });
    navLinks.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("href") === "#" + current);
    });
  }

  window.addEventListener("scroll", updateActive, { passive: true });
  updateActive();
}

// ---- Scroll Progress Bar ----
function initScrollProgress() {
  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  document.body.appendChild(bar);

  window.addEventListener(
    "scroll",
    () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0) + "%";
    },
    { passive: true },
  );
}

// ---- Back to Top Button ----
function initBackToTop() {
  const btn = document.createElement("button");
  btn.className = "back-to-top";
  btn.setAttribute("aria-label", "回到顶部");
  btn.innerHTML =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  document.body.appendChild(btn);

  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  });

  window.addEventListener(
    "scroll",
    () => {
      btn.classList.toggle("visible", window.scrollY > 600);
    },
    { passive: true },
  );
}

// ---- Stagger Animation (Intersection Observer) ----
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
      el.style.transitionDelay = i * 50 + "ms";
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

// ---- Check prefers-reduced-motion ----
function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// ---- Smooth scroll for hash links ----
function initSmoothScroll() {
  const behavior = prefersReducedMotion() ? "auto" : "smooth";
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      const href = this.getAttribute("href");
      if (href === "#") return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top, behavior });
    });
  });
}

// ---- Init ----
document.addEventListener("DOMContentLoaded", () => {
  renderPhases();
  initNavbar();
  initMobileMenu();
  initActiveNav();
  initScrollProgress();
  initBackToTop();
  initStaggerAnimations();
  initSmoothScroll();
});

window.addEventListener("resize", updatePhaseHeights);
