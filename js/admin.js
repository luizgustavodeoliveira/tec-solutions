/*
 * ===================== PAINEL DE CONFIGURAÇÃO =====================
 *
 * Como funciona:
 * - O token do GitHub é criptografado (AES-GCM) com uma chave derivada da sua
 *   senha (PBKDF2) e salvo apenas no localStorage deste navegador.
 * - Ao salvar, o painel usa a API do GitHub para atualizar data/config.js e
 *   data/projects.js no repositório. O GitHub Pages republica o site sozinho.
 */

const VAULT_KEY = "admin-vault";
const PBKDF2_ITERATIONS = 310000;
const CONFIG_PATH = "data/config.js";
const PROJECTS_PATH = "data/projects.js";
const IMAGES_DIR = "assets/projetos";
const MAX_IMAGE_MB = 2;

const state = {
  token: null,
  repo: null, // { owner, name, branch }
  config: null,
  configSha: null,
  projects: [],
  projectsSha: null,
  dirty: { config: false, projects: false },
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// ===================== TEMA =====================
$("#theme-toggle").addEventListener("click", () => {
  const root = document.documentElement;
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  localStorage.setItem("theme", next);
});

// ===================== AVISOS =====================
let toastTimer;
function toast(message, isError = false) {
  const node = $("#toast");
  node.textContent = message;
  node.classList.toggle("toast--error", isError);
  node.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove("is-visible"), isError ? 6000 : 3500);
}

async function withLoading(button, task) {
  const label = button.textContent;
  button.disabled = true;
  button.textContent = "Aguarde...";
  try {
    return await task();
  } finally {
    button.disabled = false;
    button.textContent = label;
  }
}

// ===================== CODIFICAÇÃO =====================
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToBase64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(base64) {
  const binary = atob(base64.replace(/\s/g, ""));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

const textToBase64 = (text) => bytesToBase64(encoder.encode(text));
const base64ToText = (base64) => decoder.decode(base64ToBytes(base64));

// ===================== CRIPTOGRAFIA DO TOKEN =====================
async function deriveKey(password, salt) {
  const baseKey = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptToken(token, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(token));
  return { salt: bytesToBase64(salt), iv: bytesToBase64(iv), data: bytesToBase64(new Uint8Array(data)) };
}

async function decryptToken(vault, password) {
  const key = await deriveKey(password, base64ToBytes(vault.salt));
  const data = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: base64ToBytes(vault.iv) },
    key,
    base64ToBytes(vault.data)
  );
  return decoder.decode(data);
}

const loadVault = () => JSON.parse(localStorage.getItem(VAULT_KEY) || "null");

// ===================== API DO GITHUB =====================
async function github(path, options = {}, token = state.token) {
  const response = await fetch(`https://api.github.com${path}`, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!response.ok) {
    let message = response.statusText;
    try {
      message = (await response.json()).message || message;
    } catch {}
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

function contentsUrl(path, repo = state.repo) {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `/repos/${repo.owner}/${repo.name}/contents/${encoded}`;
}

async function readRepoFile(path, repo = state.repo, token = state.token) {
  const data = await github(`${contentsUrl(path, repo)}?ref=${encodeURIComponent(repo.branch)}`, {}, token);
  return { sha: data.sha, text: base64ToText(data.content) };
}

async function writeRepoFile(path, base64Content, message, sha) {
  const body = { message, content: base64Content, branch: state.repo.branch };
  if (sha) body.sha = sha;
  const data = await github(contentsUrl(path), { method: "PUT", body: JSON.stringify(body) });
  return data.content.sha;
}

function describeError(error) {
  if (error.status === 401) return "Token inválido ou expirado. Use \"Esqueci a senha\" para cadastrar um novo.";
  if (error.status === 403) return "O token não tem permissão de escrita (Contents: Read and write).";
  if (error.status === 404) return "Repositório, branch ou arquivo não encontrado. Confira os dados.";
  if (error.status === 409) return "O arquivo foi alterado em outro lugar. Recarregue a página e tente de novo.";
  if (error.status === 422) return "O GitHub recusou a alteração: " + error.message;
  return "Erro: " + error.message;
}

// ===================== ARQUIVOS DE DADOS =====================
// Os arquivos são JavaScript (const CONFIG = {...}). Eles vêm do seu próprio
// repositório, acessado com o seu token, por isso podem ser executados aqui.
function parseDataFile(text, variableName) {
  return new Function(`${text}\n;return ${variableName};`)();
}

function buildConfigFile(config) {
  return `/*
 * ===================== CONFIGURAÇÕES DO SITE =====================
 *
 * Arquivo gerado pelo painel (admin.html). Pode ser editado à mão também.
 *
 * name      Nome completo (a última palavra fica destacada no logo)
 * email     E-mail
 * linkedin  Usuário do LinkedIn (o que vem depois de linkedin.com/in/)
 * github    Usuário do GitHub (o que vem depois de github.com/)
 * whatsapp  55 + DDD + número, só números (ex.: "5511912345678")
 */

const CONFIG = ${JSON.stringify(config, null, 2)};
`;
}

function buildProjectsFile(projects) {
  return `/*
 * ===================== LISTA DE PROJETOS =====================
 *
 * Arquivo gerado pelo painel (admin.html). Pode ser editado à mão também.
 * Enquanto a lista estiver vazia, o site mostra a mensagem "Em breve".
 *
 * title (obrigatório), description (obrigatório), image, technologies (lista),
 * repo (link do repositório), demo (link da versão online)
 */

const PROJECTS = ${JSON.stringify(projects, null, 2)};
`;
}

// ===================== TELAS =====================
function showView(name) {
  ["setup", "login", "editor"].forEach((view) => {
    $(`#view-${view}`).hidden = view !== name;
  });
  $("#logout-btn").hidden = name !== "editor";
}

function guessRepoFromUrl(form) {
  // Em https://usuario.github.io/repositorio/ preenche usuário e repositório
  const match = location.hostname.match(/^([^.]+)\.github\.io$/i);
  if (!match) return;
  form.owner.value = match[1];
  const firstSegment = location.pathname.split("/").filter(Boolean)[0];
  form.repo.value = firstSegment && !firstSegment.endsWith(".html") ? firstSegment : location.hostname;
}

function start() {
  const vault = loadVault();
  if (vault) {
    $("#login-repo").textContent = `Repositório: ${vault.repo.owner}/${vault.repo.name} (${vault.repo.branch})`;
    showView("login");
    $("#login-form").password.focus();
  } else {
    guessRepoFromUrl($("#setup-form"));
    showView("setup");
  }
}

// ----- Configuração inicial -----
$("#setup-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.target;
  const repo = {
    owner: form.owner.value.trim(),
    name: form.repo.value.trim(),
    branch: form.branch.value.trim() || "main",
  };
  const token = form.token.value.trim();

  if (form.password.value.length < 8) return toast("A senha precisa ter pelo menos 8 caracteres.", true);
  if (form.password.value !== form.confirm.value) return toast("As senhas não conferem.", true);

  await withLoading(form.querySelector("button"), async () => {
    try {
      await readRepoFile(CONFIG_PATH, repo, token); // valida token, repositório e branch
    } catch (error) {
      toast(describeError(error), true);
      return;
    }
    const vault = { repo, ...(await encryptToken(token, form.password.value)) };
    localStorage.setItem(VAULT_KEY, JSON.stringify(vault));
    form.reset();
    state.token = token;
    state.repo = repo;
    await openEditor();
  });
});

// ----- Login -----
$("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.target;
  const vault = loadVault();

  await withLoading(form.querySelector("button"), async () => {
    try {
      state.token = await decryptToken(vault, form.password.value);
    } catch {
      toast("Senha incorreta.", true);
      form.password.select();
      return;
    }
    state.repo = vault.repo;
    form.reset();
    await openEditor();
  });
});

$("#reset-btn").addEventListener("click", () => {
  const ok = confirm(
    "Isso apaga o token salvo neste navegador. Você precisará colar um token do GitHub novamente. Continuar?"
  );
  if (!ok) return;
  localStorage.removeItem(VAULT_KEY);
  start();
});

$("#logout-btn").addEventListener("click", (event) => {
  event.preventDefault();
  if (hasUnsavedChanges() && !confirm("Há alterações não salvas. Sair mesmo assim?")) return;
  state.token = null;
  state.dirty = { config: false, projects: false };
  start();
});

// ===================== EDITOR =====================
async function openEditor() {
  try {
    const [configFile, projectsFile] = await Promise.all([
      readRepoFile(CONFIG_PATH),
      readRepoFile(PROJECTS_PATH),
    ]);
    state.config = parseDataFile(configFile.text, "CONFIG");
    state.configSha = configFile.sha;
    state.projects = parseDataFile(projectsFile.text, "PROJECTS");
    state.projectsSha = projectsFile.sha;
  } catch (error) {
    toast(error.status ? describeError(error) : "Não foi possível ler os arquivos de dados: " + error.message, true);
    return;
  }
  state.dirty = { config: false, projects: false };
  fillConfigForm();
  renderProjectList();
  showView("editor");
}

const hasUnsavedChanges = () => state.dirty.config || state.dirty.projects;

window.addEventListener("beforeunload", (event) => {
  if (state.token && hasUnsavedChanges()) event.preventDefault();
});

// ----- Abas -----
$$(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    $$(".tab").forEach((t) => t.classList.toggle("is-active", t === tab));
    $$(".tab-panel").forEach((panel) => {
      panel.hidden = panel.dataset.panel !== tab.dataset.tab;
    });
  });
});

// ----- Dados pessoais -----
const configForm = $("#config-form");
const CONFIG_FIELDS = ["name", "email", "linkedin", "github", "whatsapp"];

function fillConfigForm() {
  CONFIG_FIELDS.forEach((field) => {
    configForm.elements[field].value = state.config[field] || "";
    configForm.elements[field].classList.remove("is-invalid");
  });
}

configForm.addEventListener("input", () => (state.dirty.config = true));

// Aceita "usuario" ou o link completo e devolve só o usuário
function extractUsername(value) {
  const clean = value.trim().replace(/\/+$/, "");
  return clean.includes("/") ? clean.split("/").pop() : clean.replace(/^@/, "");
}

function readConfigForm() {
  const config = {
    name: configForm.elements.name.value.trim().replace(/\s+/g, " "),
    email: configForm.elements.email.value.trim(),
    linkedin: extractUsername(configForm.elements.linkedin.value),
    github: extractUsername(configForm.elements.github.value),
    whatsapp: configForm.elements.whatsapp.value.replace(/\D/g, ""),
  };

  const errors = {
    name: !config.name,
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.email),
    linkedin: !config.linkedin,
    github: !config.github,
    whatsapp: !/^55\d{10,11}$/.test(config.whatsapp),
  };

  CONFIG_FIELDS.forEach((field) => configForm.elements[field].classList.toggle("is-invalid", errors[field]));
  if (Object.values(errors).some(Boolean)) {
    toast(
      errors.whatsapp
        ? "WhatsApp inválido: use 55 + DDD + número (12 ou 13 dígitos)."
        : "Confira os campos destacados em vermelho.",
      true
    );
    return null;
  }
  return config;
}

configForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const config = readConfigForm();
  if (!config) return;

  await withLoading(configForm.querySelector("button[type=submit]"), async () => {
    try {
      state.configSha = await writeRepoFile(
        CONFIG_PATH,
        textToBase64(buildConfigFile(config)),
        "Atualiza dados pessoais pelo painel",
        state.configSha
      );
      state.config = config;
      state.dirty.config = false;
      fillConfigForm();
      toast("Dados salvos! O site será atualizado em instantes.");
    } catch (error) {
      toast(describeError(error), true);
    }
  });
});

// ----- Projetos -----
const projectList = $("#projects-list");
const projectTemplate = $("#project-template");

function renderProjectList(openIndex = null) {
  projectList.innerHTML = "";
  state.projects.forEach((project, index) => {
    projectList.appendChild(createProjectItem(project, index, index === openIndex));
  });
  $("#projects-empty").hidden = state.projects.length > 0;
}

function updatePreview(item, src) {
  const preview = $(".image-field__preview", item);
  preview.hidden = !src;
  if (src) preview.src = src;
}

function createProjectItem(project, index, open) {
  const item = projectTemplate.content.firstElementChild.cloneNode(true);
  item.open = open;
  const title = $(".project-item__title", item);
  title.textContent = project.title || "Novo projeto";

  $$("[data-field]", item).forEach((input) => {
    const field = input.dataset.field;
    const value = project[field];
    input.value = Array.isArray(value) ? value.join(", ") : value || "";

    input.addEventListener("input", () => {
      state.dirty.projects = true;
      input.classList.remove("is-invalid");
      if (field === "technologies") {
        project.technologies = input.value.split(",").map((t) => t.trim()).filter(Boolean);
      } else {
        project[field] = input.value;
      }
      if (field === "title") title.textContent = input.value || "Novo projeto";
      if (field === "image") updatePreview(item, input.value.trim());
    });
  });

  updatePreview(item, project.image);

  // Botões de mover/remover (dentro do <summary>, não devem abrir/fechar o card)
  $$("[data-action]", item).forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      const action = button.dataset.action;
      if (action === "remove") {
        if (!confirm(`Remover o projeto "${project.title || "Novo projeto"}"?`)) return;
        state.projects.splice(index, 1);
      } else {
        const target = action === "up" ? index - 1 : index + 1;
        if (target < 0 || target >= state.projects.length) return;
        [state.projects[index], state.projects[target]] = [state.projects[target], state.projects[index]];
      }
      state.dirty.projects = true;
      renderProjectList();
    });
  });

  // Envio de imagem
  $("[data-upload]", item).addEventListener("change", async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      toast(`A imagem deve ter no máximo ${MAX_IMAGE_MB} MB.`, true);
      return;
    }
    const uploadButton = event.target.closest("label");
    uploadButton.classList.add("is-loading");
    toast("Enviando imagem...");
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const extension = (file.name.split(".").pop() || "png").toLowerCase().replace(/[^a-z0-9]/g, "");
      const baseName = (project.title || "projeto")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const path = `${IMAGES_DIR}/${baseName || "projeto"}-${Date.now()}.${extension}`;
      await writeRepoFile(path, bytesToBase64(bytes), `Adiciona imagem ${path} pelo painel`);

      project.image = path;
      state.dirty.projects = true;
      $('[data-field="image"]', item).value = path;
      updatePreview(item, URL.createObjectURL(file));
      toast("Imagem enviada! Lembre-se de clicar em \"Salvar projetos\".");
    } catch (error) {
      toast(describeError(error), true);
    } finally {
      uploadButton.classList.remove("is-loading");
    }
  });

  return item;
}

$("#add-project").addEventListener("click", () => {
  state.projects.push({ title: "", description: "", image: "", technologies: [], repo: "", demo: "" });
  state.dirty.projects = true;
  renderProjectList(state.projects.length - 1);
  const items = $$(".project-item", projectList);
  $('[data-field="title"]', items[items.length - 1]).focus();
});

const isValidUrl = (value) => !value || /^https?:\/\/\S+$/i.test(value);

function validateProjects() {
  const items = $$(".project-item", projectList);
  let firstInvalid = null;

  state.projects.forEach((project, index) => {
    const checks = {
      title: !!(project.title || "").trim(),
      description: !!(project.description || "").trim(),
      repo: isValidUrl((project.repo || "").trim()),
      demo: isValidUrl((project.demo || "").trim()),
    };
    Object.entries(checks).forEach(([field, ok]) => {
      const input = $(`[data-field="${field}"]`, items[index]);
      input.classList.toggle("is-invalid", !ok);
      if (!ok && !firstInvalid) {
        firstInvalid = input;
        items[index].open = true;
      }
    });
  });

  if (firstInvalid) {
    firstInvalid.focus();
    toast("Confira os campos destacados. Título e descrição são obrigatórios; links devem começar com https://", true);
    return false;
  }
  return true;
}

// Remove campos vazios para manter o arquivo limpo
function cleanProject(project) {
  const clean = {
    title: project.title.trim(),
    description: project.description.trim(),
  };
  if ((project.image || "").trim()) clean.image = project.image.trim();
  if (project.technologies && project.technologies.length) clean.technologies = project.technologies;
  if ((project.repo || "").trim()) clean.repo = project.repo.trim();
  if ((project.demo || "").trim()) clean.demo = project.demo.trim();
  return clean;
}

$("#save-projects").addEventListener("click", async (event) => {
  if (!validateProjects()) return;
  const projects = state.projects.map(cleanProject);

  await withLoading(event.currentTarget, async () => {
    try {
      state.projectsSha = await writeRepoFile(
        PROJECTS_PATH,
        textToBase64(buildProjectsFile(projects)),
        "Atualiza projetos pelo painel",
        state.projectsSha
      );
      state.projects = projects;
      state.dirty.projects = false;
      renderProjectList();
      toast("Projetos salvos! O site será atualizado em instantes.");
    } catch (error) {
      toast(describeError(error), true);
    }
  });
});

// ===================== INÍCIO =====================
if (!window.crypto || !crypto.subtle) {
  document.querySelector("main").innerHTML =
    '<div class="admin-card"><h1>Navegador não suportado</h1><p class="admin-muted">Abra o painel pelo endereço https:// do site (ou localhost).</p></div>';
} else {
  start();
}
