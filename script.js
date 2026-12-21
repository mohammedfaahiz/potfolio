import * as THREE from "three";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Three.js Hero Scene ----------
const container = document.querySelector("#scene");

if (container) {
  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0, 8);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    // Core faceted geometry representing resilient systems architecture.
    const crystal = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.66, 2),
      new THREE.MeshPhysicalMaterial({
        color: 0x8b5cf6,
        metalness: 0.72,
        roughness: 0.2,
        clearcoat: 1,
        clearcoatRoughness: 0.15,
        emissive: 0x240b52,
        emissiveIntensity: 0.55
      })
    );
    group.add(crystal);

    const wire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.7, 2),
      new THREE.MeshBasicMaterial({
        color: 0xe9d5ff,
        wireframe: true,
        transparent: true,
        opacity: 0.16
      })
    );
    group.add(wire);

    // Orbit rings symbolizing distributed cloud & telemetry networks.
    const ringAMat = new THREE.MeshBasicMaterial({ color: 0xc4a5fd, transparent: true, opacity: 0.34 });
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.006, 8, 180), ringAMat);
    ringA.rotation.set(1.05, 0.25, 0.4);
    group.add(ringA);

    const ringBMat = new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.2 });
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.0045, 8, 180), ringBMat);
    ringB.rotation.set(0.25, 1.15, 0.7);
    group.add(ringB);

    // Small glowing orbital nodes echoing smart meters & distributed terminals.
    const nodeGeo = new THREE.SphereGeometry(0.055, 12, 12);
    const nodeMatA = new THREE.MeshBasicMaterial({ color: 0xd9f99d });
    const nodeMatB = new THREE.MeshBasicMaterial({ color: 0xf5d0fe });
    const nodes = [
      { ring: ringA, radius: 2.3, angle: 0.4, mesh: new THREE.Mesh(nodeGeo, nodeMatA) },
      { ring: ringA, radius: 2.3, angle: 3.5, mesh: new THREE.Mesh(nodeGeo, nodeMatB) },
      { ring: ringB, radius: 2.65, angle: 1.9, mesh: new THREE.Mesh(nodeGeo, nodeMatB) },
      { ring: ringB, radius: 2.65, angle: 5.0, mesh: new THREE.Mesh(nodeGeo, nodeMatA) }
    ];
    nodes.forEach(({ ring, radius, angle, mesh }) => {
      mesh.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      ring.add(mesh);
    });

    // Lighting
    scene.add(new THREE.AmbientLight(0xc9b8ff, 1.15));
    const keyLight = new THREE.PointLight(0xd8b4fe, 55, 30);
    keyLight.position.set(3, 3, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x7c3aed, 45, 25);
    rimLight.position.set(-4, -2, -2);
    scene.add(rimLight);

    // Starfield particles
    const starPositions = [];
    for (let i = 0; i < 850; i++) {
      starPositions.push(
        (Math.random() - 0.5) * 24,
        (Math.random() - 0.5) * 15,
        -2 - Math.random() * 15
      );
    }
    const starsGeometry = new THREE.BufferGeometry();
    starsGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starsGeometry,
      new THREE.PointsMaterial({ color: 0xdccaff, size: 0.018, transparent: true, opacity: 0.65 })
    );
    scene.add(stars);

    let targetX = 0;
    let targetY = 0;
    window.addEventListener(
      "pointermove",
      (event) => {
        targetX = (event.clientX / window.innerWidth - 0.5) * 0.55;
        targetY = (event.clientY / window.innerHeight - 0.5) * 0.35;
      },
      { passive: true }
    );

    function resize() {
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      group.position.x = width < 720 ? 0.45 : width < 1024 ? 1.55 : 2.35;
      group.scale.setScalar(width < 720 ? 0.64 : width < 1024 ? 0.84 : 1);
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
        group.rotation.x += (-targetY + scrollShift * 0.15 - group.rotation.x) * 0.02;
        group.rotation.z = Math.sin(t * 0.25) * 0.07;
        group.position.y = Math.sin(t * 0.6) * 0.12 - scrollShift * 0.4;
        ringA.rotation.z += 0.0018;
        ringB.rotation.x += 0.0012;
        stars.rotation.z += 0.00014;
      }
      renderer.render(scene, camera);
    }
    animate();
  } catch (err) {
    console.warn("WebGL scene unavailable:", err);
  }
}

// ---------- Header & Navigation ----------
const header = document.querySelector("#header");
const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav");
const navLinks = Array.from(document.querySelectorAll('.nav a[href^="#"]'));
const heroProgress = document.querySelector(".hero-progress");

function setHeaderState() {
  header?.classList.toggle("scrolled", window.scrollY > 24);
}
setHeaderState();
window.addEventListener("scroll", setHeaderState, { passive: true });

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

// Active section highlight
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
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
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
  const duration = 900;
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

// ---------- Experience Domain Filter Tabs ----------
const expTabs = Array.from(document.querySelectorAll(".exp-tab"));
const expBlocks = Array.from(document.querySelectorAll(".exp-block"));

expTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const track = tab.dataset.track;
    expTabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle("active", active);
      t.setAttribute("aria-selected", String(active));
    });
    expBlocks.forEach((block) => {
      const match = track === "all" || block.dataset.track === track;
      block.classList.toggle("is-hidden", !match);
    });
  });
});

// ---------- Project Details Modal ----------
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
    points: [
      "Built real-time monitoring dashboards visualizing live smart meter data streams and historical consumption trends.",
      "Implemented meter health monitoring with real-time device status tracking and operational alerting.",
      "Created comprehensive reporting modules supporting dynamic filtering, aggregation, pagination, and downloadable Excel exports.",
      "Integrated backend APIs cleanly with React and Angular frontends for responsive cross-device analytics."
    ],
    tags: ["C#", "ASP.NET Core", "React.js", "Angular", "SQL Server", "PostgreSQL", "Excel Export APIs", "IoT Telemetry"]
  }
};

const modal = document.querySelector("#project-modal");
const modalClose = modal?.querySelector(".modal-close");
const modalType = document.querySelector("#modal-type");
const modalTitle = document.querySelector("#modal-title");
const modalSummary = document.querySelector("#modal-summary");
const modalMetrics = document.querySelector("#modal-metrics");
const modalList = document.querySelector("#modal-list");
const modalChips = document.querySelector("#modal-chips");
let lastFocusedElement = null;

function openProjectModal(key) {
  const data = projectDetails[key];
  if (!data || !modal) return;
  lastFocusedElement = document.activeElement;
  modalType.textContent = data.type;
  modalTitle.textContent = data.title;
  modalSummary.textContent = data.summary;
  modalMetrics.innerHTML = data.metrics
    .map((m) => `<div class="modal-metric-box"><strong>${m.value}</strong><small>${m.label}</small></div>`)
    .join("");
  modalList.innerHTML = data.points.map((p) => `<li>${p}</li>`).join("");
  modalChips.innerHTML = data.tags.map((t) => `<span>${t}</span>`).join("");
  modal.hidden = false;
  document.body.classList.add("modal-open");
  modalClose?.focus();
}

function closeProjectModal() {
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.classList.remove("modal-open");
  lastFocusedElement?.focus();
}

document.querySelectorAll("[data-project]").forEach((card) => {
  card.addEventListener("click", () => openProjectModal(card.dataset.project));
});

modalClose?.addEventListener("click", closeProjectModal);
modal?.addEventListener("click", (event) => {
  if (event.target === modal) closeProjectModal();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeProjectModal();
    closeMenu();
  }
});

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

// ---------- Footer Year ----------
const yearEl = document.querySelector("#year");
if (yearEl) {
  yearEl.textContent = String(new Date().getFullYear());
}
