# WB Inteligencia — Deploy no Netlify (sem servidor dedicado)

Este projeto foi adaptado para rodar **100% no Netlify**, sem precisar de Render, Railway ou qualquer servidor Node.js dedicado. O backend Express original foi convertido em **Netlify Functions** (serverless), e o banco de dados usa o **Firebase Firestore via SDK client** (não precisa de credenciais de Service Account).

## Passo a passo do deploy

### 1. Configurar a chave do Gemini (opcional, mas recomendado)

No painel do Netlify, vá em **Site settings → Environment variables** e adicione:

```
GEMINI_API_KEY = sua_chave_do_google_ai_studio
```

Pegue a chave em: https://aistudio.google.com/app/apikey

> Sem essa chave, as ferramentas de IA continuam funcionando, mas em **modo de demonstração** (respostas de exemplo pré-prontas de alta qualidade, sem custo de API).

### 2. Instalar dependências e testar localmente (opcional)

```bash
npm install
npm install -g netlify-cli
netlify dev
```

Isso roda o frontend e as functions juntos em `http://localhost:8888`.

### 3. Deploy

**Opção A — Deploy manual (mais simples):**
```bash
npm install
npm run build
```
Depois arraste a pasta `dist/` **e** a pasta `netlify/` para o Netlify (Add new site → Deploy manually). O Netlify detecta o `netlify.toml` automaticamente e publica as functions.

**Opção B — Deploy via Git (recomendado):**
1. Suba este projeto para um repositório no GitHub
2. No Netlify: **Add new site → Import from Git**
3. Build command: `npm run build`
4. Publish directory: `dist`
5. O Netlify detecta a pasta `netlify/functions` automaticamente

### 4. Pronto!

- Cadastro, login, créditos e admin funcionam via Netlify Functions + Firestore
- As 14 ferramentas de IA funcionam via Gemini (ou modo demo se a chave não for configurada)
- Conta admin: `wesleybizerra@hotmail.com` ou `wesleybizerra1@gmail.com` (recuperação automática no primeiro login)

## Contas permanentes — nenhuma conta é apagada

Este projeto está configurado para que **toda conta cadastrada fique salva para sempre**, em três camadas de proteção:

1. **Banco de dados (`firestore.rules`)** — a coleção `users` permite `create`, `read` e `update`, mas bloqueia explicitamente `delete: if false`. Nem mesmo um acesso direto ao Firestore consegue apagar uma conta.
2. **Backend (Netlify Functions)** — nenhuma function do projeto chama `deleteDoc` na coleção `users`. A função `forbidUserDeletion()` em `_firebase.ts` existe como trava adicional caso algum código futuro tente remover uma conta.
3. **Sessões expiram, contas não** — quando uma sessão expira ou o usuário faz logout, apenas o token de sessão é removido (`sessions`). A conta e os créditos do usuário continuam intactos no banco, prontos para o próximo login.

## O que foi alterado em relação ao projeto original

- `server.ts` (Express) foi removido e dividido em 8 Netlify Functions individuais em `netlify/functions/`
- Firebase Admin SDK foi substituído pelo Firebase Client SDK, que não exige credenciais de Service Account
- O fallback em arquivo JSON local (`data/db.json`) foi removido — agora tudo é Firestore
- `netlify.toml` mapeia cada rota `/api/...` para a function correspondente
