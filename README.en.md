# Tec Solutions

[Português](README.md) | **English**

Personal portfolio to showcase the technology solutions I build, with an admin panel integrated with GitHub to edit the content without touching the code.

🔗 **[Visit the website](https://luizgustavodeoliveira.github.io/tec-solutions/)**

> The website itself is currently available in Portuguese only.

<table>
  <tr>
    <th>Light theme</th>
    <th>Dark theme</th>
  </tr>
  <tr>
    <td><img src="assets/screenshot-light.png" alt="Website screenshot – light theme"></td>
    <td><img src="assets/screenshot-dark.png" alt="Website screenshot – dark theme"></td>
  </tr>
</table>

---

## Features

- **Light and dark theme**: follows the system preference and remembers the visitor's choice
- **Responsive**: works on phones, tablets and desktops
- **Centralized data**: name and contacts live in a single file and are applied across the whole site
- **Projects in a separate file**: cards are generated automatically from a list
- **Password-protected admin panel**: edits data and projects and saves them straight to the repository through GitHub
- **Image upload** for projects from the panel itself
- **Accessible**: respects the reduced motion preference (`prefers-reduced-motion`)

## Tech stack

- Plain HTML, CSS and JavaScript
- [Web Crypto API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API): encryption of the access token
- [GitHub REST API](https://docs.github.com/en/rest): saving the changes made in the panel
- [GitHub Pages](https://pages.github.com/): hosting

The project intentionally uses no framework. For a small site, plain HTML, CSS and JavaScript keep everything lightweight, with no build step and no dependencies to maintain.

## Folder structure

```
tec-solutions/
├── index.html          # Main page
├── admin.html          # Admin panel
├── css/
│   ├── style.css       # Site styles and light/dark themes
│   └── admin.css       # Panel styles
├── js/
│   ├── main.js         # Theme, data binding and project rendering
│   └── admin.js        # Panel logic (encryption and GitHub API)
├── data/
│   ├── config.js       # Personal data (name and contacts)
│   └── projects.js     # Project list
└── assets/
    └── projetos/       # Project images (created by the panel)
```

## Running locally

```bash
git clone https://github.com/luizgustavodeoliveira/tec-solutions.git
cd tec-solutions
```

Then just open `index.html` in your browser. Nothing to install.

## Admin panel

The panel lives at `/admin.html` and lets you edit personal data and projects without opening the code.

### How it works

Since this is a static site with no server, the panel saves changes directly to the repository through the GitHub API. On every save, GitHub Pages redeploys the site automatically.

### Security

- Access depends on a **GitHub token** with permission to this repository only.
- The token is **encrypted with your password** (AES-GCM, key derived with PBKDF2) and stored only in the browser.
- The password is **never stored** anywhere: it is only used to decrypt the token.
- Anyone can open `admin.html`, but without the token they cannot change anything. GitHub itself enforces that.

### Creating the token

1. On GitHub, go to **Settings → Developer settings → Personal access tokens → Fine-grained tokens**.
2. Click **Generate new token** and give it a name (e.g. "Site panel").
3. Under **Repository access**, choose **Only select repositories** and select `tec-solutions`.
4. Under **Permissions → Repository permissions**, set **Contents** to **Read and write**.
5. Generate the token and copy it (it is shown only once).

### Usage

1. Go to `https://luizgustavodeoliveira.github.io/tec-solutions/admin.html`.
2. **First access:** confirm user, repository and branch, paste the token and create a password.
3. **Next accesses:** just type the password.
4. Edit the data or projects and click **Salvar** (Save). The site updates in about 1 minute.

> **Tip:** since the panel saves straight to GitHub, run `git pull` before editing files locally to avoid conflicts.

> When the token expires, use **"Esqueci a senha / conectar outro repositório"** (Forgot password / connect another repository) on the login screen and register a new one.

## Manual editing

If you prefer, the data files can also be edited directly.

**`data/config.js`**

```js
const CONFIG = {
  "name": "Your Name",
  "email": "you@example.com",
  "linkedin": "your-username",
  "github": "your-username",
  "whatsapp": "5511912345678"
};
```

**`data/projects.js`**: while the list is empty, the site shows a "Coming soon" message.

```js
const PROJECTS = [
  {
    "title": "Project name",
    "description": "Short description of the problem the project solves.",
    "image": "assets/projetos/image.png",
    "technologies": ["HTML", "CSS", "JavaScript"],
    "repo": "https://github.com/your-username/project",
    "demo": "https://your-username.github.io/project"
  }
];
```

Only `title` and `description` are required.

## Deploy

1. Push the project to the GitHub repository.
2. Go to **Settings → Pages**.
3. Under **Source**, select **Deploy from a branch**, choose the `main` branch and the `/ (root)` folder.
4. Save. In a few minutes the site will be live at `https://luizgustavodeoliveira.github.io/tec-solutions/`.

## Roadmap

- [ ] Publish the first projects
- [ ] English version of the site
- [ ] Custom domain

## Contact

**Luiz Gustavo de Oliveira Souza**

- LinkedIn: [luiz-gustavooliveira](https://www.linkedin.com/in/luiz-gustavooliveira)
- GitHub: [@luizgustavodeoliveira](https://github.com/luizgustavodeoliveira)
- Email: [luizgustavocontatoprof@gmail.com](mailto:luizgustavocontatoprof@gmail.com)

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
