# Tec Solutions

**Português** | [English](README.en.md)

Portfólio pessoal para exibir as soluções em tecnologia que desenvolvo, com um painel de administração integrado ao GitHub para editar o conteúdo sem mexer no código.

🔗 **[Acesse o site](https://luizgustavodeoliveira.github.io/tec-solutions/)**

<table>
  <tr>
    <th>Tema claro</th>
    <th>Tema escuro</th>
  </tr>
  <tr>
    <td><img src="assets/screenshot-light.png" alt="Captura de tela do site – tema claro"></td>
    <td><img src="assets/screenshot-dark.png" alt="Captura de tela do site – tema escuro"></td>
  </tr>
</table>

---

## Funcionalidades

- **Tema claro e escuro**: segue a preferência do sistema e lembra a escolha do visitante
- **Responsivo**: adaptado para celular, tablet e desktop
- **Dados centralizados**: nome e contatos ficam num único arquivo e são aplicados em todo o site
- **Projetos em arquivo separado**: os cards são gerados automaticamente a partir de uma lista
- **Painel de administração com senha**: edita dados e projetos e salva direto no repositório pelo GitHub
- **Envio de imagens** dos projetos pelo próprio painel
- **Acessível**: respeita a preferência por menos animações (`prefers-reduced-motion`)

## Tecnologias

- HTML, CSS e JavaScript puro
- [Web Crypto API](https://developer.mozilla.org/pt-BR/docs/Web/API/Web_Crypto_API): criptografia do token de acesso
- [GitHub REST API](https://docs.github.com/pt/rest): gravação das alterações feitas pelo painel
- [GitHub Pages](https://pages.github.com/): hospedagem

O projeto não usa framework de propósito. Por ser um site pequeno, HTML, CSS e JavaScript puros deixam tudo mais leve, sem etapa de build e sem dependências para manter.

## Estrutura de pastas

```
tec-solutions/
├── index.html          # Página principal
├── admin.html          # Painel de administração
├── css/
│   ├── style.css       # Estilos do site e temas claro/escuro
│   └── admin.css       # Estilos do painel
├── js/
│   ├── main.js         # Tema, aplicação dos dados e renderização dos projetos
│   └── admin.js        # Lógica do painel (criptografia e API do GitHub)
├── data/
│   ├── config.js       # Dados pessoais (nome e contatos)
│   └── projects.js     # Lista de projetos
└── assets/
    └── projetos/       # Imagens dos projetos (criada pelo painel)
```

## Como rodar localmente

```bash
git clone https://github.com/luizgustavodeoliveira/tec-solutions.git
cd tec-solutions
```

Depois, basta abrir o `index.html` no navegador. Não é preciso instalar nada.

## Painel de administração

O painel fica em `/admin.html` e permite editar os dados pessoais e os projetos sem abrir o código.

### Como funciona

Por ser um site estático, sem servidor, o painel salva as alterações diretamente no repositório usando a API do GitHub. A cada salvamento, o GitHub Pages republica o site automaticamente.

### Segurança

- O acesso depende de um **token do GitHub** com permissão apenas neste repositório.
- O token é **criptografado com a sua senha** (AES-GCM, com chave derivada por PBKDF2) e salvo apenas no navegador.
- A senha **não é armazenada** em lugar nenhum: ela só é usada para descriptografar o token.
- Qualquer pessoa pode abrir o `admin.html`, mas sem o token não consegue alterar nada. Quem bloqueia é o próprio GitHub.

### Criando o token

1. No GitHub, acesse **Settings → Developer settings → Personal access tokens → Fine-grained tokens**.
2. Clique em **Generate new token** e dê um nome (ex.: "Painel do site").
3. Em **Repository access**, escolha **Only select repositories** e selecione `tec-solutions`.
4. Em **Permissions → Repository permissions**, defina **Contents** como **Read and write**.
5. Gere o token e copie (ele só é exibido uma vez).

### Usando

1. Acesse `https://luizgustavodeoliveira.github.io/tec-solutions/admin.html`.
2. **Primeiro acesso:** confirme usuário, repositório e branch, cole o token e crie uma senha.
3. **Próximos acessos:** digite apenas a senha.
4. Edite os dados ou projetos e clique em **Salvar**. O site é atualizado em cerca de 1 minuto.

> **Dica:** como o painel salva direto no GitHub, rode `git pull` antes de editar arquivos localmente para evitar conflitos.

> Quando o token expirar, use **"Esqueci a senha / conectar outro repositório"** na tela de login e cadastre um novo.

## Edição manual

Se preferir, os arquivos de dados também podem ser editados diretamente.

**`data/config.js`**

```js
const CONFIG = {
  "name": "Seu Nome",
  "email": "seuemail@exemplo.com",
  "linkedin": "seu-usuario",
  "github": "seu-usuario",
  "whatsapp": "5511912345678"
};
```

**`data/projects.js`**: enquanto a lista estiver vazia, o site mostra a mensagem "Em breve".

```js
const PROJECTS = [
  {
    "title": "Nome do projeto",
    "description": "Descrição curta do que o projeto resolve.",
    "image": "assets/projetos/imagem.png",
    "technologies": ["HTML", "CSS", "JavaScript"],
    "repo": "https://github.com/seu-usuario/projeto",
    "demo": "https://seu-usuario.github.io/projeto"
  }
];
```

Somente `title` e `description` são obrigatórios.

## Deploy

1. Envie o projeto para o repositório no GitHub.
2. Acesse **Settings → Pages**.
3. Em **Source**, selecione **Deploy from a branch**, escolha a branch `main` e a pasta `/ (root)`.
4. Salve. Em alguns minutos o site estará disponível em `https://luizgustavodeoliveira.github.io/tec-solutions/`.

## Próximos passos

- [ ] Publicar os primeiros projetos
- [ ] Versão do site em inglês
- [ ] Domínio próprio

## Contato

**Luiz Gustavo de Oliveira Souza**

- LinkedIn: [luiz-gustavooliveira](https://www.linkedin.com/in/luiz-gustavooliveira)
- GitHub: [@luizgustavodeoliveira](https://github.com/luizgustavodeoliveira)
- E-mail: [luizgustavocontatoprof@gmail.com](mailto:luizgustavocontatoprof@gmail.com)

## Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.
