import * as THREE from "three";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const lightMediaQuery = window.matchMedia("(prefers-color-scheme: light)");
const THEME_STORAGE_KEY = "portfolio-theme";

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// ---------- Theme Management (System Default / Light / Dark) ----------
let applySceneTheme = () => {};

function getStoredThemePreference() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") return saved;
  } catch {
    // Ignore storage access errors
  }
  return "system";
}

function resolveTheme(preference) {
  if (preference === "light" || preference === "dark") return preference;
  return lightMediaQuery.matches ? "light" : "dark";
}

function syncThemeButtons(preference) {
  document.querySelectorAll(".theme-btn").forEach((btn) => {
    btn.setAttribute("aria-checked", String(btn.dataset.themeValue === preference));
  });
}

function setTheme(preference, persist = true) {
  const safePref =
    preference === "light" || preference === "dark" || preference === "system"
      ? preference
      : "system";
  const resolved = resolveTheme(safePref);

  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.themePreference = safePref;

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", resolved === "light" ? "#fbf9f5" : "#070711");
  }

  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, safePref);
    } catch {
      // Ignore storage access errors
    }
  }

  syncThemeButtons(safePref);
  applySceneTheme(resolved);
}

setTheme(getStoredThemePreference(), false);

document.querySelectorAll(".theme-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    setTheme(btn.dataset.themeValue || "system");
  });
});

const handleSystemThemeChange = () => {
  if (getStoredThemePreference() === "system") {
    setTheme("system", false);
  }
};
if (typeof lightMediaQuery.addEventListener === "function") {
  lightMediaQuery.addEventListener("change", handleSystemThemeChange);
} else if (typeof lightMediaQuery.addListener === "function") {
  lightMediaQuery.addListener(handleSystemThemeChange);
}

// ---------- Three.js Hero Scene ----------
const container = document.querySelector("#scene");

if (container) {
  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0, 8.2);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    const isMobileViewport = window.innerWidth <= 760;
    renderer.setPixelRatio(isMobileViewport ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    // Core faceted geometry (glossy violet in dark; frosted ceramic wireframe in light).
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0x8b5cf6,
      metalness: 0.72,
      roughness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.18,
      emissive: 0x240b52,
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 1
    });
    const crystal = new THREE.Mesh(new THREE.IcosahedronGeometry(1.42, 1), crystalMat);
    group.add(crystal);

    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xe9d5ff,
      wireframe: true,
      transparent: true,
      opacity: 0.18
    });
    const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.46, 1), wireMat);
    group.add(wire);

    // Orbit rings sized conservatively so they never clip beneath the header.
    const ringAMat = new THREE.MeshBasicMaterial({ color: 0xc4a5fd, transparent: true, opacity: 0.34 });
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.005, 8, 180), ringAMat);
    ringA.rotation.set(1.08, 0.24, 0.38);
    group.add(ringA);

    const ringBMat = new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.2 });
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.004, 8, 180), ringBMat);
    ringB.rotation.set(0.32, 1.12, 0.65);
    group.add(ringB);

    // Subtle orbital nodes representing distributed terminals & smart meters.
    const nodeGeo = new THREE.SphereGeometry(0.044, 12, 12);
    const nodeMatA = new THREE.MeshBasicMaterial({ color: 0xd9f99d });
    const nodeMatB = new THREE.MeshBasicMaterial({ color: 0xf5d0fe });
    const nodes = [
      { ring: ringA, radius: 1.98, angle: 0.4, mesh: new THREE.Mesh(nodeGeo, nodeMatA) },
      { ring: ringA, radius: 1.98, angle: 3.55, mesh: new THREE.Mesh(nodeGeo, nodeMatB) },
      { ring: ringB, radius: 2.26, angle: 1.85, mesh: new THREE.Mesh(nodeGeo, nodeMatB) },
      { ring: ringB, radius: 2.26, angle: 4.95, mesh: new THREE.Mesh(nodeGeo, nodeMatA) }
    ];
    nodes.forEach(({ ring, radius, angle, mesh }) => {
      mesh.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      ring.add(mesh);
    });

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xc9b8ff, 1.15);
    scene.add(ambientLight);
    const keyLight = new THREE.PointLight(0xd8b4fe, 50, 30);
    keyLight.position.set(3, 3, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x7c3aed, 42, 25);
    rimLight.position.set(-4, -2, -2);
    scene.add(rimLight);

    // Starfield / ambient dust (lighter count on mobile to save battery)
    const starCount = window.innerWidth <= 760 ? 220 : 650;
    const starPositions = [];
    for (let i = 0; i < starCount; i++) {
      starPositions.push(
        (Math.random() - 0.5) * 24,
        (Math.random() - 0.5) * 14,
        -2 - Math.random() * 14
      );
    }
    const starsGeometry = new THREE.BufferGeometry();
    starsGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
    const starsMat = new THREE.PointsMaterial({ color: 0xdccaff, size: 0.018, transparent: true, opacity: 0.62 });
    const stars = new THREE.Points(starsGeometry, starsMat);
    scene.add(stars);

    applySceneTheme = (theme) => {
      if (theme === "light") {
        // Refined architectural frosted-glass + teal/copper wireframe (no harsh glossy blob!)
        crystalMat.color.setHex(0xdceceb);
        crystalMat.metalness = 0.06;
        crystalMat.roughness = 0.85;
        crystalMat.clearcoat = 0.08;
        crystalMat.clearcoatRoughness = 0.7;
        crystalMat.emissive.setHex(0x0f766e);
        crystalMat.emissiveIntensity = 0.08;
        crystalMat.opacity = 0.44;
        wireMat.color.setHex(0x0f766e);
        wireMat.opacity = 0.42;
        ringAMat.color.setHex(0x0f766e);
        ringAMat.opacity = 0.34;
        ringBMat.color.setHex(0xb45309);
        ringBMat.opacity = 0.28;
        nodeMatA.color.setHex(0x0f766e);
        nodeMatB.color.setHex(0xb45309);
        ambientLight.color.setHex(0xffffff);
        ambientLight.intensity = 1.85;
        keyLight.color.setHex(0xfffbeb);
        keyLight.intensity = 16;
        rimLight.color.setHex(0x0f766e);
        rimLight.intensity = 12;
        starsMat.color.setHex(0x0f766e);
        starsMat.size = 0.022;
        starsMat.opacity = 0.2;
      } else {
        crystalMat.color.setHex(0x8b5cf6);
        crystalMat.metalness = 0.72;
        crystalMat.roughness = 0.22;
        crystalMat.clearcoat = 0.9;
        crystalMat.clearcoatRoughness = 0.18;
        crystalMat.emissive.setHex(0x240b52);
        crystalMat.emissiveIntensity = 0.5;
        crystalMat.opacity = 1;
        wireMat.color.setHex(0xe9d5ff);
        wireMat.opacity = 0.18;
        ringAMat.color.setHex(0xc4a5fd);
        ringAMat.opacity = 0.34;
        ringBMat.color.setHex(0xe879f9);
        ringBMat.opacity = 0.2;
        nodeMatA.color.setHex(0xd9f99d);
        nodeMatB.color.setHex(0xf5d0fe);
        ambientLight.color.setHex(0xc9b8ff);
        ambientLight.intensity = 1.15;
        keyLight.color.setHex(0xd8b4fe);
        keyLight.intensity = 50;
        rimLight.color.setHex(0x7c3aed);
        rimLight.intensity = 42;
        starsMat.color.setHex(0xdccaff);
        starsMat.size = 0.018;
        starsMat.opacity = 0.62;
      }
    };
    applySceneTheme(document.documentElement.dataset.theme || "dark");

    let targetX = 0;
    let targetY = 0;
    let baseY = -0.15;
    window.addEventListener(
      "pointermove",
      (event) => {
        targetX = (event.clientX / window.innerWidth - 0.5) * 0.5;
        targetY = (event.clientY / window.innerHeight - 0.5) * 0.3;
      },
      { passive: true }
    );

    function resize() {
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(width <= 760 ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      if (width <= 760) {
        group.position.x = 1.05;
        baseY = 1.25;
        group.scale.setScalar(0.56);
      } else if (width < 1100) {
        group.position.x = 1.85;
        baseY = -0.2;
        group.scale.setScalar(0.8);
      } else {
        group.position.x = 2.45;
        baseY = -0.18;
        group.scale.setScalar(0.92);
      }
    }
    resize();
    window.addEventListener("resize", resize);

    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      if (!reducedMotion) {
        const scrollShift = Math.min(window.scrollY / 900, 1);
        group.rotation.y += (targetX + scrollShift * 0.45 - group.rotation.y) * 0.02;
        group.rotation.x += (-targetY + scrollShift * 0.14 - group.rotation.x) * 0.02;
        group.rotation.z = Math.sin(t * 0.24) * 0.06;
        group.position.y = baseY + Math.sin(t * 0.55) * 0.1 - scrollShift * 0.35;
        ringA.rotation.z += 0.0016;
        ringB.rotation.x += 0.001;
        stars.rotation.z += 0.00012;
      } else {
        group.position.y = baseY;
      }
      renderer.render(scene, camera);
    }
    animate();
  } catch (err) {
    console.warn("WebGL scene unavailable:", err);
  }
}

// ---------- Live IST Clock ----------
const istClockEl = document.querySelector("#ist-clock");
const contactTimeEl = document.querySelector("#contact-time");
const mobileIstEl = document.querySelector("#mobile-ist-time");
function updateIstClock() {
  try {
    const formatted = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    }).format(new Date());
    if (istClockEl) istClockEl.textContent = `${formatted.toUpperCase()} IST · MANGALORE`;
    if (contactTimeEl) contactTimeEl.textContent = `LOCAL TIME: ${formatted.toUpperCase()} IST`;
    if (mobileIstEl) mobileIstEl.textContent = `Mangalore, IN · ${formatted.toUpperCase()} IST`;
  } catch {
    if (istClockEl) istClockEl.textContent = "IST · MANGALORE";
  }
}
updateIstClock();
setInterval(updateIstClock, 30000);

// ---------- Print / Save Resume PDF ----------
document.querySelectorAll("[data-print-resume]").forEach((btn) => {
  btn.addEventListener("click", () => {
    window.print();
  });
});

// ---------- Header, Scroll Progress & Back-to-Top ----------
const header = document.querySelector("#header");
const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav");
const navLinks = Array.from(document.querySelectorAll('.nav a[href^="#"]'));
const heroProgress = document.querySelector(".hero-progress");
const scrollProgressBar = document.querySelector("#scroll-progress");
const backToTopBtn = document.querySelector("#back-to-top");

function onScroll() {
  const y = window.scrollY;
  header?.classList.toggle("scrolled", y > 24);
  if (scrollProgressBar) {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxScroll > 0 ? Math.min((y / maxScroll) * 100, 100) : 0;
    scrollProgressBar.style.width = `${pct}%`;
  }
  if (backToTopBtn) {
    backToTopBtn.hidden = y < 520;
  }
}
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

backToTopBtn?.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
});

function closeMenu() {
  nav?.classList.remove("open");
  menuButton?.setAttribute("aria-expanded", "false");
}

menuButton?.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
});

navLinks.forEach((link) => link.addEventListener("click", closeMenu));

document.addEventListener("click", (event) => {
  if (!nav?.classList.contains("open")) return;
  if (!nav.contains(event.target) && !menuButton?.contains(event.target)) {
    closeMenu();
  }
});

// Active section highlight (Desktop nav + Mobile bottom dock)
const dockLinks = Array.from(document.querySelectorAll(".mobile-dock [data-dock]"));
const dockMoreBtn = document.querySelector("#dock-more-btn");
const sections = Array.from(document.querySelectorAll("main section[id]"));
if ("IntersectionObserver" in window && sections.length) {
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.getAttribute("id");
        navLinks.forEach((link) => {
          const isMatch = link.getAttribute("href") === `#${id}`;
          link.classList.toggle("active", isMatch && !link.classList.contains("nav-cta"));
        });
        const matchedDock = dockLinks.some((d) => d.dataset.dock === id);
        dockLinks.forEach((d) => {
          d.classList.toggle("active", d.dataset.dock === id);
        });
        if (dockMoreBtn) {
          dockMoreBtn.classList.toggle("active", !matchedDock && id !== "home");
        }
        const idx = sections.findIndex((s) => s.id === id);
        if (heroProgress && idx >= 0) {
          heroProgress.textContent = `${String(idx + 1).padStart(2, "0")} / ${String(sections.length).padStart(2, "0")}`;
        }
      });
    },
    { rootMargin: "-40% 0px -45% 0px", threshold: 0.01 }
  );
  sections.forEach((section) => navObserver.observe(section));
}

// ---------- Mobile "More" Drawer Sheet ----------
const mobileDrawer = document.querySelector("#mobile-drawer");
const drawerCloseBtn = document.querySelector("#drawer-close");

function openMobileDrawer() {
  if (!mobileDrawer) return;
  mobileDrawer.hidden = false;
  document.body.classList.add("modal-open");
  dockMoreBtn?.setAttribute("aria-expanded", "true");
  drawerCloseBtn?.focus();
}

function closeMobileDrawer() {
  if (!mobileDrawer || mobileDrawer.hidden) return;
  mobileDrawer.hidden = true;
  document.body.classList.remove("modal-open");
  dockMoreBtn?.setAttribute("aria-expanded", "false");
}

dockMoreBtn?.addEventListener("click", () => {
  if (mobileDrawer?.hidden) openMobileDrawer();
  else closeMobileDrawer();
});
drawerCloseBtn?.addEventListener("click", closeMobileDrawer);
mobileDrawer?.addEventListener("click", (event) => {
  if (event.target === mobileDrawer) closeMobileDrawer();
});
mobileDrawer?.querySelectorAll("a, [data-print-resume]").forEach((el) => {
  el.addEventListener("click", closeMobileDrawer);
});

// ---------- Card Pointer Spotlight Glow ----------
if (!reducedMotion) {
  document.querySelectorAll(".skill-card, .edu-card, .note-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      card.style.setProperty("--my", `${event.clientY - rect.top}px`);
    });
  });
}

// ---------- Scroll Reveal ----------
const revealItems = Array.from(document.querySelectorAll(".reveal"));
if (reducedMotion || !("IntersectionObserver" in window)) {
  revealItems.forEach((el) => el.classList.add("is-visible"));
} else {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
  );
  revealItems.forEach((el) => revealObserver.observe(el));
}

// ---------- Animated Stat Counters ----------
const statElements = Array.from(document.querySelectorAll(".about-stats strong[data-count]"));
function animateStat(el) {
  const target = Number(el.dataset.count || 0);
  const suffix = el.dataset.suffix || "";
  const useComma = el.dataset.format === "comma";
  if (reducedMotion || target <= 0) {
    const val = useComma ? target.toLocaleString("en-US") : String(target);
    el.innerHTML = `${val}<span>${suffix}</span>`;
    return;
  }
  const duration = 850;
  const start = performance.now();
  function frame(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(target * eased);
    const formatted = useComma ? current.toLocaleString("en-US") : String(current);
    el.innerHTML = `${formatted}<span>${suffix}</span>`;
    if (progress < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if ("IntersectionObserver" in window && statElements.length) {
  const statsContainer = document.querySelector(".about-stats");
  if (statsContainer) {
    const statsObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          statElements.forEach(animateStat);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.35 }
    );
    statsObserver.observe(statsContainer);
  }
}

// ---------- Experience Domain Filter Tabs & Mobile Accordion ----------
const expTabs = Array.from(document.querySelectorAll(".exp-tab"));
const expBlocks = Array.from(document.querySelectorAll(".exp-block"));

// Default first block open on mobile accordion
expBlocks.forEach((block, idx) => {
  if (idx === 0) block.classList.add("is-expanded");
  const heading = block.querySelector("h4");
  if (!heading) return;
  heading.setAttribute("role", "button");
  heading.setAttribute("tabindex", "0");
  heading.setAttribute("aria-expanded", String(idx === 0));
  const toggleBlock = () => {
    if (window.innerWidth > 760) return;
    const expanded = block.classList.toggle("is-expanded");
    heading.setAttribute("aria-expanded", String(expanded));
  };
  heading.addEventListener("click", toggleBlock);
  heading.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleBlock();
    }
  });
});

expTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const track = tab.dataset.track;
    expTabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle("active", active);
      t.setAttribute("aria-selected", String(active));
    });
    let firstShown = true;
    expBlocks.forEach((block) => {
      const match = track === "all" || block.dataset.track === track;
      block.classList.toggle("is-hidden", !match);
      if (match) {
        const shouldOpen = track !== "all" || firstShown;
        block.classList.toggle("is-expanded", shouldOpen);
        block.querySelector("h4")?.setAttribute("aria-expanded", String(shouldOpen));
        firstShown = false;
      }
    });
  });
});

// ---------- Mobile Swipeable Carousel Dots ----------
function initCarouselDots(gridSelector, dotsSelector) {
  const grid = document.querySelector(gridSelector);
  const dotsEl = document.querySelector(dotsSelector);
  if (!grid || !dotsEl) return;

  const cards = Array.from(grid.children).filter(
    (el) => !el.classList.contains("github-skeleton")
  );
  if (cards.length <= 1) {
    dotsEl.innerHTML = "";
    return;
  }

  dotsEl.innerHTML = cards
    .map(
      (_, i) =>
        `<button class="carousel-dot${i === 0 ? " active" : ""}" type="button" aria-label="Go to slide ${i + 1}" data-index="${i}"></button>`
    )
    .join("");

  const dots = Array.from(dotsEl.querySelectorAll(".carousel-dot"));
  dots.forEach((dot) => {
    dot.addEventListener("click", () => {
      const idx = Number(dot.dataset.index || 0);
      const target = cards[idx];
      if (!target) return;
      grid.scrollTo({
        left: target.offsetLeft - grid.offsetLeft,
        behavior: reducedMotion ? "auto" : "smooth"
      });
    });
  });

  const updateActiveDot = () => {
    if (!cards.length) return;
    const scrollPos = grid.scrollLeft + grid.offsetLeft + 24;
    let closest = 0;
    let minDiff = Infinity;
    cards.forEach((card, i) => {
      const diff = Math.abs(card.offsetLeft - scrollPos);
      if (diff < minDiff) {
        minDiff = diff;
        closest = i;
      }
    });
    dots.forEach((d, i) => d.classList.toggle("active", i === closest));
  };

  grid.addEventListener("scroll", updateActiveDot, { passive: true });
}

initCarouselDots(".skills-grid", '[data-dots-for="skills-grid"]');
initCarouselDots(".projects", '[data-dots-for="projects"]');
initCarouselDots(".notes-grid", '[data-dots-for="notes-grid"]');

// ---------- Live GitHub Repositories ----------
const githubContainer = document.querySelector("#github-repos");
const langColors = {
  "C#": "#178600",
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572A5",
  HTML: "#e34c26",
  CSS: "#563d7c",
  SQL: "#e38c00",
  PowerShell: "#012456",
  Shell: "#89e051"
};

function renderGitHubFallback(message) {
  if (!githubContainer) return;
  githubContainer.innerHTML = `
    <div class="github-fallback">
      <p>${escapeHtml(message)} You can browse all public code directly at
        <a class="inline-link" href="https://github.com/mohammedfaahiz" target="_blank" rel="noopener noreferrer">github.com/mohammedfaahiz ↗</a>.
      </p>
    </div>
  `;
  initCarouselDots("#github-repos", '[data-dots-for="github-grid"]');
}

async function loadGitHubRepos() {
  if (!githubContainer) return;
  try {
    const res = await fetch("https://api.github.com/users/mohammedfaahiz/repos?sort=updated&per_page=6", {
      headers: { Accept: "application/vnd.github+json" }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const repos = await res.json();
    const visible = Array.isArray(repos) ? repos.filter((r) => !r.fork).slice(0, 6) : [];
    const list = visible.length ? visible : Array.isArray(repos) ? repos.slice(0, 6) : [];
    if (!list.length) {
      renderGitHubFallback("No public repositories are listed right now.");
      return;
    }
    githubContainer.innerHTML = list
      .map((repo) => {
        const lang = repo.language || "Code";
        const color = langColors[lang] || "var(--accent)";
        const updated = repo.updated_at
          ? new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" }).format(new Date(repo.updated_at))
          : "";
        return `
          <a class="github-card" href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener noreferrer">
            <div class="gh-head">
              <span class="gh-name">${escapeHtml(repo.name)}</span>
              <span class="gh-arrow" aria-hidden="true">↗</span>
            </div>
            <p class="gh-desc">${escapeHtml(repo.description || "Repository hosted on GitHub.")}</p>
            <div class="gh-meta">
              <span class="gh-lang"><i style="background:${color}"></i>${escapeHtml(lang)}</span>
              <span>★ ${Number(repo.stargazers_count || 0)}</span>
              <span>⑂ ${Number(repo.forks_count || 0)}</span>
              ${updated ? `<span>${escapeHtml(updated)}</span>` : ""}
            </div>
          </a>
        `;
      })
      .join("");
    initCarouselDots("#github-repos", '[data-dots-for="github-grid"]');
  } catch {
    renderGitHubFallback("Live GitHub data couldn't be loaded right now (offline or API rate-limited).");
  }
}
loadGitHubRepos();

// ---------- Project Details & Architecture Modal ----------
const projectDetails = {
  kiosk: {
    type: "SELF-SERVICE PLATFORM · AZURE · .NET · APRIL 2026 PROMOTION",
    title: "Kiosk Application — Cloud Sync, Portal APIs & Activator",
    summary:
      "Customer self-service platform where technical ownership directly earned promotion to Senior Software Engineer in April 2026. Connects field terminals with cloud infrastructure using reliable, asynchronous, event-driven synchronization.",
    metrics: [
      { value: "Apr 2026", label: "Promotion Milestone" },
      { value: "Real-Time", label: "Cloud Sync" },
      { value: "Automated", label: "IIS & Activation" }
    ],
    arch: [
      { title: "Kiosk Terminal", sub: "Activator · Local" },
      { title: "Service Bus", sub: "Async Commands", highlight: true },
      { title: "Azure Functions", sub: "Blob Triggers" },
      { title: "SQL / Postgres", sub: "Synced State" },
      { title: "Customer Portal", sub: "REST APIs" }
    ],
    points: [
      "Led bidirectional data synchronization between local systems and cloud infrastructure, ensuring consistent real-time records.",
      "Collaborated with the customer portal team to design and integrate additional RESTful APIs for kiosk workflows.",
      "Developed the Activator service and companion application streamlining kiosk provisioning, activation, and field deployment.",
      "Implemented asynchronous terminal communication via Azure Service Bus supporting remote commands, maintenance mode, and automated IIS restarts.",
      "Built Azure Functions triggered by Azure Blob Storage events to ingest uploaded files and sync database records with retry resilience."
    ],
    tags: ["C#", ".NET Core", "ASP.NET Core Web API", "Azure Service Bus", "Azure Functions", "Blob Storage", "SQL Server", "PostgreSQL"]
  },
  onebill: {
    type: "ENTERPRISE BILLING · MULTI-TENANT · SQL OPTIMIZATION",
    title: "OneBill — High-Volume Utility Billing Solution",
    summary:
      "Enterprise multi-tenant billing platform engineered for high-throughput smart meter ingestion, capacity-based billing cycles, and secure international payment processing.",
    metrics: [
      { value: "10K+", label: "Daily Transactions" },
      { value: "60%", label: "Faster SQL Queries" },
      { value: "4 Gateways", label: "Payment Integrations" }
    ],
    arch: [
      { title: "Meter Feeds", sub: "10K+ Txn / Day" },
      { title: "Parsing Engine", sub: ".NET Core API", highlight: true },
      { title: "Billing Core", sub: "Multi-Tenant" },
      { title: "PostgreSQL", sub: "Tuned Procs" },
      { title: "Pay Gateways", sub: "Stripe · PayOne · UTAP" }
    ],
    points: [
      "Built a resilient data parsing engine processing 10K+ daily smart meter transactions accurately across client sites.",
      "Developed a capacity-based billing module tailored for complex multi-tenant environments.",
      "Optimized database stored procedures, indexes, and complex SQL queries, achieving 60% faster execution times.",
      "Migrated enterprise SQL Server schemas, DDL/DML scripts, and stored procedures to PostgreSQL while maintaining compatibility.",
      "Integrated Stripe, PayOne, TotalPay, and e& UTAP payment workflows covering initiation, webhooks, verification, refunds, and reconciliation."
    ],
    tags: ["ASP.NET Core Web API", "Entity Framework Core", "SQL Server", "PostgreSQL", "Stripe", "PayOne", "TotalPay", "e& UTAP", "Webhooks"]
  },
  smartbill: {
    type: "UTILITY BILLING · IOT PROTOCOLS · REPORTING",
    title: "Smart Bill Lite — Differential Tariff & Protocol Decoder",
    summary:
      "Smart utility billing platform combining industrial field protocol decoding with differential tariff engines and automated consumption reporting.",
    metrics: [
      { value: "500+", label: "Meters Decoded" },
      { value: "40%", label: "Less Processing Time" },
      { value: "3 Protocols", label: "Modbus · M-Bus · BACnet" }
    ],
    arch: [
      { title: "Field Meters", sub: "Modbus · M-Bus · BACnet" },
      { title: "Decoder Layer", sub: "500+ Devices", highlight: true },
      { title: "Tariff Engine", sub: "Differential Billing" },
      { title: "SQL Storage", sub: "Reading History" },
      { title: "Report APIs", sub: "Excel · Crystal · Bold" }
    ],
    points: [
      "Developed a differential tariff-based billing engine reducing billing processing time by 40%.",
      "Engineered smart meter data decoders for Modbus, M-Bus, and BACnet protocols supporting 500+ active field meters.",
      "Developed backend Data Collection Unit (DCU) modules handling telemetry ingestion and parameter parsing.",
      "Created automated report generation APIs and exports for utility reading history, billing, and monitoring using Excel APIs, Crystal Reports, and Bold Reports."
    ],
    tags: ["C#", ".NET Core", "Modbus", "M-Bus", "BACnet", "DCU", "Excel Report APIs", "SAP Crystal Reports", "Bold Reports"]
  },
  ensmart: {
    type: "ENERGY MONITORING · REAL-TIME ANALYTICS · EXPORTS",
    title: "EnSmart — Live Energy Telemetry & Health Platform",
    summary:
      "Real-time energy monitoring system giving operations teams live visibility into meter health, consumption patterns, and exportable analytical reports.",
    metrics: [
      { value: "1,000+", label: "Meters Deployed" },
      { value: "Live", label: "Health Monitoring" },
      { value: "Zero", label: "Critical Issues" }
    ],
    arch: [
      { title: "Smart Meters", sub: "1,000+ Nodes" },
      { title: "DCU Ingestion", sub: "Telemetry Stream" },
      { title: "Health Service", sub: "Live Status", highlight: true },
      { title: "Analytics API", sub: "Filter · Export" },
      { title: "Web Dashboard", sub: "React · Angular" }
    ],
    points: [
      "Built real-time monitoring dashboards visualizing live smart meter data streams and historical consumption trends.",
      "Implemented meter health monitoring with real-time device status tracking and operational alerting.",
      "Created comprehensive reporting modules supporting dynamic filtering, aggregation, pagination, and downloadable Excel exports.",
      "Integrated backend APIs cleanly with React and Angular frontends for responsive cross-device analytics."
    ],
    tags: ["C#", "ASP.NET Core", "React.js", "Angular", "SQL Server", "PostgreSQL", "Excel Export APIs", "IoT Telemetry"]
  }
};

const projectKeys = Object.keys(projectDetails);
const projectModal = document.querySelector("#project-modal");
const projectModalClose = projectModal?.querySelector(".modal-close");
const modalType = document.querySelector("#modal-type");
const modalTitle = document.querySelector("#modal-title");
const modalSummary = document.querySelector("#modal-summary");
const modalMetrics = document.querySelector("#modal-metrics");
const modalArch = document.querySelector("#modal-arch");
const modalList = document.querySelector("#modal-list");
const modalChips = document.querySelector("#modal-chips");
const modalPrev = document.querySelector("#modal-prev");
const modalNext = document.querySelector("#modal-next");
const modalCounter = document.querySelector("#modal-counter");
let lastFocusedElement = null;
let currentProjectIndex = 0;

function renderArchitecture(steps) {
  if (!steps?.length) return "";
  const nodesHtml = steps
    .map(
      (s, i) => `
      <div class="arch-node${s.highlight ? " highlight" : ""}">
        <b>${escapeHtml(s.title)}</b>
        <small>${escapeHtml(s.sub)}</small>
      </div>
      ${i < steps.length - 1 ? '<span class="arch-arrow" aria-hidden="true">→</span>' : ""}
    `
    )
    .join("");
  return `<div class="arch-label">System Architecture Flow</div><div class="arch-flow">${nodesHtml}</div>`;
}

function renderProjectModal(index) {
  const safeIndex = (index + projectKeys.length) % projectKeys.length;
  currentProjectIndex = safeIndex;
  const data = projectDetails[projectKeys[safeIndex]];
  if (!data) return;
  modalType.textContent = data.type;
  modalTitle.textContent = data.title;
  modalSummary.textContent = data.summary;
  modalMetrics.innerHTML = data.metrics
    .map((m) => `<div class="modal-metric-box"><strong>${escapeHtml(m.value)}</strong><small>${escapeHtml(m.label)}</small></div>`)
    .join("");
  if (modalArch) modalArch.innerHTML = renderArchitecture(data.arch);
  modalList.innerHTML = data.points.map((p) => `<li>${escapeHtml(p)}</li>`).join("");
  modalChips.innerHTML = data.tags.map((t) => `<span>${escapeHtml(t)}</span>`).join("");
  if (modalCounter) {
    modalCounter.textContent = `${String(safeIndex + 1).padStart(2, "0")} / ${String(projectKeys.length).padStart(2, "0")}`;
  }
}

function openProjectModal(key) {
  const idx = projectKeys.indexOf(key);
  if (idx < 0 || !projectModal) return;
  lastFocusedElement = document.activeElement;
  renderProjectModal(idx);
  projectModal.hidden = false;
  document.body.classList.add("modal-open");
  projectModalClose?.focus();
}

function closeProjectModal() {
  if (!projectModal || projectModal.hidden) return;
  projectModal.hidden = true;
  document.body.classList.remove("modal-open");
  lastFocusedElement?.focus();
}

document.querySelectorAll("[data-project]").forEach((card) => {
  card.addEventListener("click", () => openProjectModal(card.dataset.project));
});
modalPrev?.addEventListener("click", () => renderProjectModal(currentProjectIndex - 1));
modalNext?.addEventListener("click", () => renderProjectModal(currentProjectIndex + 1));
projectModalClose?.addEventListener("click", closeProjectModal);
projectModal?.addEventListener("click", (event) => {
  if (event.target === projectModal) closeProjectModal();
});

// ---------- Engineering Notes Reader Modal ----------
const engineeringNotes = {
  "pg-migration": {
    meta: "DATABASE · SQL SERVER → POSTGRESQL · 4 MIN READ",
    title: "Migrating SQL Server Stored Procedures to PostgreSQL",
    body: `
      <p>Migrating production transaction and reporting databases from SQL Server to PostgreSQL isn't just syntax translation — the real risks hide in casing, implicit casts, temp tables, and query planner differences.</p>
      <h4>Key Lessons from Production</h4>
      <ul>
        <li><strong>Standardize identifier casing early:</strong> PostgreSQL folds unquoted identifiers to lowercase. Keep DDL/DML scripts consistent to avoid fragile quoted names in EF Core queries.</li>
        <li><strong>Replace procedural assumptions cleanly:</strong> Convert <code>ISNULL</code> → <code>COALESCE</code>, <code>GETDATE()</code> → <code>NOW()</code>, and audit string concatenation with <code>NULL</code> semantics.</li>
        <li><strong>Benchmark heavy reports first:</strong> Capture baseline execution plans for billing/consumption reports before cutover, then tune composite indexes and pagination queries for PostgreSQL.</li>
        <li><strong>Keep application contracts stable:</strong> Preserve DTO shapes and API response schemas so Angular and React clients require zero breaking changes during migration.</li>
      </ul>
    `,
    tags: ["PostgreSQL", "SQL Server", "DDL / DML", "Stored Procedures", "EF Core", "Query Tuning"]
  },
  "service-bus": {
    meta: "AZURE · DISTRIBUTED SYSTEMS · 3 MIN READ",
    title: "Reliable Remote Terminal Ops with Azure Service Bus",
    body: `
      <p>When managing distributed self-service kiosks, synchronous HTTP calls fail whenever field networks blink. Decoupling terminal commands through asynchronous messaging turns flaky operations into predictable workflows.</p>
      <h4>Core Reliability Pattern</h4>
      <ul>
        <li><strong>Command decoupling:</strong> Enqueue actions like <code>maintenance_mode</code>, <code>config_sync</code>, and automated <code>iis_restart</code> onto Azure Service Bus instead of holding portal HTTP connections open.</li>
        <li><strong>Idempotent execution &amp; retries:</strong> Design handlers with correlation IDs and safe retry backoff so duplicate message delivery never leaves a kiosk in a broken state.</li>
        <li><strong>Automated file ingestion:</strong> Pair Azure Blob Storage events with Azure Functions to process uploaded logs/records automatically and sync database state asynchronously.</li>
        <li><strong>Operational visibility:</strong> Centralized structured logging across terminal acknowledgements makes triage fast without SSH/RDP access to every site.</li>
      </ul>
    `,
    tags: ["Azure Service Bus", "Azure Functions", "Blob Storage", "IIS Automation", ".NET Core", "Retries"]
  },
  "iot-decoders": {
    meta: "IOT · SMART METERS · .NET · 4 MIN READ",
    title: "Decoding Modbus, M-Bus & BACnet Meter Payloads in .NET",
    body: `
      <p>Smart utility platforms ingest wildly different raw telemetry formats across hardware vendors. Keeping protocol parsing cleanly separated from billing and dashboard logic is what keeps deployments maintainable past 1,000+ meters.</p>
      <h4>Architecture Checklist</h4>
      <ul>
        <li><strong>Normalize at the edge/ingestion boundary:</strong> Translate Modbus registers, M-Bus frames, and BACnet objects into a single strongly-typed reading contract before persisting.</li>
        <li><strong>Isolate DCU failures:</strong> Validate checksums, unit scaling, and out-of-range spikes early so one noisy field meter never corrupts billing calculations.</li>
        <li><strong>Decouple billing math from telemetry:</strong> Differential and capacity-based tariff engines operate purely on clean time-series readings, making tariff updates faster and testable.</li>
        <li><strong>Design for export &amp; monitoring:</strong> Surface device health timestamps alongside consumption feeds so operators spot offline meters before billing cycles close.</li>
      </ul>
    `,
    tags: ["Modbus", "M-Bus", "BACnet", "DCU", "C#", ".NET Core", "Telemetry"]
  }
};

const noteModal = document.querySelector("#note-modal");
const noteModalClose = noteModal?.querySelector(".modal-close");
const noteMeta = document.querySelector("#note-modal-meta");
const noteTitle = document.querySelector("#note-modal-title");
const noteBody = document.querySelector("#note-modal-body");
const noteTags = document.querySelector("#note-modal-tags");

function openNoteModal(key) {
  const note = engineeringNotes[key];
  if (!note || !noteModal) return;
  lastFocusedElement = document.activeElement;
  noteMeta.textContent = note.meta;
  noteTitle.textContent = note.title;
  noteBody.innerHTML = note.body;
  noteTags.innerHTML = note.tags.map((t) => `<span>${escapeHtml(t)}</span>`).join("");
  noteModal.hidden = false;
  document.body.classList.add("modal-open");
  noteModalClose?.focus();
}

function closeNoteModal() {
  if (!noteModal || noteModal.hidden) return;
  noteModal.hidden = true;
  document.body.classList.remove("modal-open");
  lastFocusedElement?.focus();
}

document.querySelectorAll("[data-note]").forEach((card) => {
  card.addEventListener("click", () => openNoteModal(card.dataset.note));
});
noteModalClose?.addEventListener("click", closeNoteModal);
noteModal?.addEventListener("click", (event) => {
  if (event.target === noteModal) closeNoteModal();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeProjectModal();
    closeNoteModal();
    closeMobileDrawer();
    closeMenu();
  } else if (projectModal && !projectModal.hidden) {
    if (event.key === "ArrowLeft") renderProjectModal(currentProjectIndex - 1);
    if (event.key === "ArrowRight") renderProjectModal(currentProjectIndex + 1);
  }
});

// ---------- Touch Swipe-Down to Dismiss Bottom Sheets ----------
function attachSwipeToDismiss(sheet, onDismiss) {
  if (!sheet) return;
  let startY = 0;
  let deltaY = 0;
  let dragging = false;

  sheet.addEventListener(
    "touchstart",
    (event) => {
      if (window.innerWidth > 760) return;
      const fromHandle = Boolean(event.target.closest(".sheet-handle"));
      if (!fromHandle && sheet.scrollTop > 0) return;
      startY = event.touches[0].clientY;
      deltaY = 0;
      dragging = true;
      sheet.style.transition = "none";
    },
    { passive: true }
  );

  sheet.addEventListener(
    "touchmove",
    (event) => {
      if (!dragging) return;
      deltaY = event.touches[0].clientY - startY;
      if (deltaY > 0) {
        sheet.style.transform = `translateY(${deltaY}px)`;
      }
    },
    { passive: true }
  );

  const finishDrag = () => {
    if (!dragging) return;
    dragging = false;
    sheet.style.transition = "transform 0.22s ease";
    if (deltaY > 90) {
      sheet.style.transform = "translateY(100%)";
      setTimeout(() => {
        onDismiss();
        sheet.style.transform = "";
        sheet.style.transition = "";
      }, 180);
    } else {
      sheet.style.transform = "";
      setTimeout(() => {
        sheet.style.transition = "";
      }, 220);
    }
  };

  sheet.addEventListener("touchend", finishDrag, { passive: true });
  sheet.addEventListener("touchcancel", finishDrag, { passive: true });
}

attachSwipeToDismiss(projectModal?.querySelector("[data-swipe-sheet]"), closeProjectModal);
attachSwipeToDismiss(noteModal?.querySelector("[data-swipe-sheet]"), closeNoteModal);
attachSwipeToDismiss(mobileDrawer?.querySelector("[data-swipe-sheet]"), closeMobileDrawer);

// ---------- Copy Email ----------
const copyEmailBtn = document.querySelector("#copy-email");
copyEmailBtn?.addEventListener("click", async () => {
  const email = copyEmailBtn.dataset.email || "";
  const original = copyEmailBtn.innerHTML;
  try {
    await navigator.clipboard.writeText(email);
    copyEmailBtn.innerHTML = 'Copied! <span aria-hidden="true">✓</span>';
  } catch {
    copyEmailBtn.innerHTML = email;
  }
  setTimeout(() => {
    copyEmailBtn.innerHTML = original;
  }, 2000);
});

// ---------- Contact Form (Works with Mailto or Optional Endpoint) ----------
const contactForm = document.querySelector("#contact-form");
const formStatus = document.querySelector("#form-status");

contactForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!formStatus) return;

  const name = contactForm.elements.name?.value.trim() || "";
  const email = contactForm.elements.email?.value.trim() || "";
  const message = contactForm.elements.message?.value.trim() || "";
  const endpoint = contactForm.dataset.endpoint?.trim() || "";

  if (!name || !email || !message) {
    formStatus.textContent = "Please fill in your name, email, and message.";
    formStatus.classList.add("error");
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    formStatus.textContent = "Please enter a valid email address.";
    formStatus.classList.add("error");
    return;
  }

  formStatus.classList.remove("error");

  if (endpoint) {
    try {
      formStatus.textContent = "Sending...";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name, email, message })
      });
      if (!res.ok) throw new Error("Request failed");
      formStatus.textContent = "Message sent! I'll get back to you soon.";
      contactForm.reset();
    } catch {
      formStatus.textContent = "Couldn't send right now. Please email mohdfaahiz3565@gmail.com directly.";
      formStatus.classList.add("error");
    }
    return;
  }

  const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
  const body = encodeURIComponent(`Hi Mohammed,\n\n${message}\n\n— ${name}\nReply to: ${email}`);
  window.location.href = `mailto:mohdfaahiz3565@gmail.com?subject=${subject}&body=${body}`;
  formStatus.textContent = "Opening your email client with the message pre-filled.";
});

// ---------- Footer Year ----------
const yearEl = document.querySelector("#year");
if (yearEl) {
  yearEl.textContent = String(new Date().getFullYear());
}
