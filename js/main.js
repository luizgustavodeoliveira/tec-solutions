// ===================== TEMA CLARO / ESCURO =====================
const root = document.documentElement;
const themeToggle = document.getElementById("theme-toggle");

themeToggle.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  localStorage.setItem("theme", next);
});

// ===================== MENU MOBILE =====================
const menuToggle = document.getElementById("menu-toggle");
const nav = document.getElementById("nav");

function setMenu(open) {
  nav.classList.toggle("is-open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
}

if (menuToggle && nav) {
  menuToggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  // Fecha ao escolher um link, ao clicar fora ou ao apertar Esc
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".header")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false);
  });
}

// ===================== DADOS DE CONFIGURAÇÃO =====================
// Lê data/config.js e preenche todos os elementos marcados no HTML:
//   data-config="name" | "logo"  -> nome
//   data-link="email" | ...      -> href do link
//   data-display="email" | ...   -> texto exibido
function formatWhatsapp(number) {
  const digits = number.replace(/\D/g, "").replace(/^55/, "");
  const ddd = digits.slice(0, 2);
  const rest = digits.slice(2);
  const split = rest.length === 9 ? 5 : 4;
  return `(${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}`;
}

function applyConfig(config) {
  const contacts = {
    email: { href: `mailto:${config.email}`, display: config.email },
    linkedin: { href: `https://www.linkedin.com/in/${config.linkedin}`, display: `/in/${config.linkedin}` },
    github: { href: `https://github.com/${config.github}`, display: `@${config.github}` },
    whatsapp: { href: `https://wa.me/${config.whatsapp.replace(/\D/g, "")}`, display: formatWhatsapp(config.whatsapp) },
  };

  document.title = `${config.name} | Soluções em Tecnologia`;

  document.querySelectorAll('[data-config="name"]').forEach((node) => {
    node.textContent = config.name;
  });

  // Logo: a última palavra do nome fica destacada.
  // Gera duas versões: nome completo (desktop) e primeiro + último nome (celular).
  function buildLogoName(className, firstPart, last) {
    const wrapper = el("span", className, firstPart + (last ? " " : ""));
    if (last) wrapper.appendChild(el("span", "logo__accent", last));
    return wrapper;
  }

  document.querySelectorAll('[data-config="logo"]').forEach((node) => {
    const words = config.name.trim().split(/\s+/);
    const last = words.length > 1 ? words.pop() : "";
    node.textContent = "";
    node.appendChild(buildLogoName("logo__full", words.join(" "), last));
    node.appendChild(buildLogoName("logo__short", words[0], last));
  });

  document.querySelectorAll("[data-link]").forEach((node) => {
    const contact = contacts[node.dataset.link];
    if (contact) node.href = contact.href;
  });

  document.querySelectorAll("[data-display]").forEach((node) => {
    const contact = contacts[node.dataset.display];
    if (contact) node.textContent = contact.display;
  });
}

// ===================== ANO NO RODAPÉ =====================
document.getElementById("year").textContent = new Date().getFullYear();

// ===================== PROJETOS =====================
const grid = document.getElementById("projects-grid");

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// Só aceita links http(s), evitando links maliciosos como "javascript:"
const isSafeUrl = (url) => typeof url === "string" && /^https?:\/\//i.test(url);

function createLink(href, label) {
  const a = el("a", "project-card__link", label);
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}

function createProjectCard(project) {
  const card = el("article", "project-card reveal");

  if (project.image) {
    const img = el("img", "project-card__image");
    img.src = project.image;
    img.alt = `Imagem do projeto ${project.title}`;
    img.loading = "lazy";
    card.appendChild(img);
  }

  const body = el("div", "project-card__body");
  body.appendChild(el("h3", "project-card__title", project.title));
  body.appendChild(el("p", "project-card__description", project.description));

  if (project.technologies && project.technologies.length) {
    const tags = el("ul", "project-card__tags");
    project.technologies.forEach((tech) => tags.appendChild(el("li", "tag", tech)));
    body.appendChild(tags);
  }

  if (isSafeUrl(project.repo) || isSafeUrl(project.demo)) {
    const links = el("div", "project-card__links");
    if (isSafeUrl(project.repo)) links.appendChild(createLink(project.repo, "Repositório"));
    if (isSafeUrl(project.demo)) links.appendChild(createLink(project.demo, "Ver demo →"));
    body.appendChild(links);
  }

  card.appendChild(body);
  return card;
}

function renderProjects() {
  const projects = typeof PROJECTS !== "undefined" ? PROJECTS : [];

  if (projects.length === 0) {
    grid.classList.add("projects--empty");
    const empty = el("div", "coming-soon reveal");
    empty.appendChild(el("span", "coming-soon__badge", "Em breve"));
    empty.appendChild(el("h3", "coming-soon__title", "Em breve, projetos para demonstração"));
    empty.appendChild(
      el("p", "coming-soon__text", "Estou desenvolvendo minhas primeiras soluções. Volte em breve para conferir!")
    );
    grid.appendChild(empty);
    return;
  }

  projects.forEach((project) => grid.appendChild(createProjectCard(project)));
}

if (typeof CONFIG !== "undefined") applyConfig(CONFIG);
renderProjects();

// ===================== ANIMAÇÃO AO ROLAR =====================
const revealEls = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  revealEls.forEach((node) => observer.observe(node));
} else {
  revealEls.forEach((node) => node.classList.add("is-visible"));
}
