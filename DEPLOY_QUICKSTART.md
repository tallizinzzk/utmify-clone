# Deploy Passo a Passo para Iniciantes (Railway - Grátis)

> **Tempo total:** ~10-15 minutos  
> **Custo:** $0 (plano gratuito Railway)  
> **Pré-requisitos:** Conta no GitHub + navegador

---

## PARTE 1: Preparar o Código no GitHub

### 1.1 Abra o PowerShell como Administrador
- Pressione tecla `Windows`
- Digite `PowerShell`
- Clique com botão direito em "Windows PowerShell" → **Executar como administrador**
- Clique "Sim" se pedir permissão

### 1.2 Entre na pasta do projeto
```powershell
cd C:\Users\saulo\utmify-clone
```
> **Dica:** Copie a linha acima, cole no PowerShell (botão direito cola), aperte Enter.

### 1.3 Inicialize o Git
```powershell
git init
```
> Deve aparecer: `Initialized empty Git repository in C:/Users/saulo/utmify-clone/.git/`

### 1.4 Adicione todos os arquivos
```powershell
git add .
```
> Não aparece nada, é normal.

### 1.5 Faça o primeiro commit
```powershell
git commit -m "utmify clone - initial commit"
```
> Deve aparecer lista de arquivos sendo commitados.

### 1.6 Crie repositório no GitHub (no navegador)
1. Abra **https://github.com** e faça login
2. Clique no botão verde **"New"** (canto superior esquerdo) ou **+** → **"New repository"**
3. Preencha:
   - **Repository name:** `utmify-clone` (exato, minúsculas)
   - **Description:** (deixe vazio)
   - **Public** ← marque esta opção (bolinha)
   - **NÃO marque** "Add a README file"
   - **NÃO marque** "Add .gitignore"
   - **NÃO marque** "Choose a license"
4. Clique no botão verde **"Create repository"** (final da página)

### 1.7 Conecte seu código local ao GitHub
Copie e cole **uma linha por vez** no PowerShell (substitua `SEU_USUARIO` pelo seu usuário do GitHub):

```powershell
git remote add origin https://github.com/SEU_USUARIO/utmify-clone.git
```

```powershell
git branch -M main
```

```powershell
git push -u origin main
```

> **Se pedir login:** Abre janela do navegador → autorize o Git CLI → volta pro PowerShell.
> Deve aparecer: `branch 'main' set up to track 'origin/main'.`

### 1.8 Verifique se subiu
- Atualize a página do GitHub (F5)
- Deve aparecer todos os arquivos (backend, frontend, docker-compose.yml, etc.)

---

## PARTE 2: Deploy no Railway

### 2.1 Crie conta no Railway
1. Abra **https://railway.app**
2. Clique **"Login"** (canto superior direito)
3. Clique **"Login with GitHub"** (botão verde)
4. Autorize: clique **"Authorize Railway"** (botão verde)

### 2.2 Crie o Projeto
1. No dashboard do Railway, clique botão **"+ New Project"** (canto superior direito)
2. Clique **"Deploy from GitHub repo"**
3. Na lista, procure `utmify-clone` (digite no search se não aparecer)
4. Clique no repo **utmify-clone** → botão **"Deploy Now"** (azul, final da página)

> **Aguarde 2-3 minutos.** Você verá logs rolando. O Railway vai:
> - Detectar `railway.json`
> - Criar 2 serviços: `backend` e `frontend`
> - Buildar as imagens Docker

### 2.3 Adicione o Banco de Dados (PostgreSQL)
1. No painel do projeto (onde vê `backend` e `frontend`), clique **"+ New"** (botão azul, canto superior direito)
2. Clique **"Database"** → **"PostgreSQL"**
3. Aguarde 30 segundos → aparece `PostgreSQL` na lista

### 2.4 Conecte o Banco ao Backend
1. Clique no serviço **`backend`** (não no PostgreSQL)
2. Clique na aba **"Variables"** (menu lateral esquerdo)
3. Clique **"+ New Variable"** (botão azul)
4. Adicione **uma por uma** (clique "Add" após cada uma):

| Name (Nome) | Value (Valor) |
|-------------|---------------|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
| `JWT_SECRET` | `utmify-super-secret-key-2024-change-this-in-production-32-chars-min` |
| `FRONTEND_URL` | `https://utmify-frontend.railway.app` *(temporário, vamos corrigir depois)* |
| `NODE_ENV` | `production` |
| `PORT` | `3001` |

> **Importante:** O `DATABASE_URL` deve ser **exatamente** `${{Postgres.DATABASE_URL}}` (com as chaves). Isso faz o Railway conectar automaticamente.

### 2.5 Configure o Frontend
1. Clique no serviço **`frontend`** (na lista lateral)
2. Aba **"Variables"**
3. Clique **"+ New Variable"**
4. Adicione:

| Name | Value |
|------|-------|
| `VITE_API_URL` | `https://utmify-backend.railway.app` *(temporário)* |

### 2.6 Descubra as URLs Reais
1. Volte no serviço **`backend`**
2. Aba **"Settings"** (menu lateral)
3. Em **"Domains"**, clique **"Generate Domain"**
3. Copie a URL (ex: `https://utmify-backend-production-xxxx.up.railway.app`)
4. Faça o mesmo no serviço **`frontend`** → copie a URL (ex: `https://utmify-frontend-production-xxxx.up.railway.app`)

### 2.7 Atualize as Variáveis com URLs Reais
**No Backend:**
1. Serviço `backend` → aba `Variables`
2. Edite `FRONTEND_URL` → cole a URL do **frontend** (a que você copiou)
4. Clique no ícone de check ✓ para salvar

**No Frontend:**
1. Serviço `frontend` → aba `Variables`
2. Edite `VITE_API_URL` → cole a URL do **backend** (a que você copiou)
3. Clique no ícone de check ✓ para salvar

> **O Railway fará redeploy automático** (você verá "Deploying..." nos serviços). Aguarde 1-2 minutos.

---

## PARTE 3: Teste se Funcionou

### 3.1 Acesse o Frontend
- Clique na URL do **frontend** (abre nova aba)
- Deve carregar a tela de **Login** do Utmify

### 3.2 Crie sua Conta
1. Clique **"Cadastre-se grátis"**
2. Preencha:
   - Nome: `Seu Nome`
   - Email: `seu@email.com`
   - Senha: `123456` (mínimo 6 caracteres)
   - Confirme senha: `123456`
3. Marque "Concordo com os Termos..."
4. Clique **"Criar conta grátis"**

### 3.3 Crie o Primeiro Dashboard
1. Logado, clique **"+ Novo Dashboard"** (botão azul, sidebar esquerda)
2. Nome: `Meu Primeiro Dashboard`
3. Deixe "Conta Meta Ads" vazio por enquanto
4. Clique **"Criar Dashboard"**

### 3.4 Veja os Gráficos
1. Clique no dashboard criado
2. Aba **"Visão Geral"** → deve mostrar 4 gráficos com dados mock
3. Aba **"Funil"** → clique **"Adicionar Etapa"** → crie: "Visita", "Carrinho", "Compra"
4. Aba **"Campanhas"** → mostra tabela mock

### 3.5 Teste Link UTM
1. Menu lateral: **"Links UTM"**
2. Clique **"+ Novo Link UTM"**
3. Preencha:
   - Dashboard: selecione o seu
   - URL Base: `https://google.com`
   - utm_source: `teste`
   - utm_medium: `email`
   - utm_campaign: `primeiro_teste`
4. Clique **"Criar Link"**
5. Na lista, clique no ícone **📋 Copiar** (do link criado)
6. Abra nova aba → cole → Enter
7. Deve redirecionar para Google + trackear o clique
8. Volte no Utmify → clique no ícone **📊 Gráfico** do link → vê estatísticas

---

## PARTE 4: (Opcional) Domínio Personalizado

### 4.1 No Railway
1. Serviço `frontend` → Settings → Domains
2. Clique **"Custom Domain"**
3. Digite: `utmify.seudominio.com`
4. Railway dá 2 registros DNS (CNAME + TXT)

### 4.2 No seu provedor de domínio (GoDaddy, Cloudflare, Registro.br, etc.)
1. Painel DNS do domínio
2. Adicione os 2 registros que o Railway mostrou
3. Aguarde propagação (5 min a 24h)

### 4.3 Atualize Variável
- Backend → Variables → `FRONTEND_URL` = `https://utmify.seudominio.com`
- Frontend → Variables → `VITE_API_URL` = `https://api.seudominio.com` (se fizer backend separado)

---

## CHECKLIST FINAL ✅

- [ ] GitHub repo criado e código pushado
- [ ] Railway project criado
- [ ] PostgreSQL adicionado
- [ ] 5 variáveis no Backend configuradas
- [ ] 1 variável no Frontend configurada
- [ ] URLs reais descobertas e variáveis atualizadas
- [ ] Frontend carrega (tela de login)
- [ ] Registro/Login funciona
- [ ] Cria dashboard → vê gráficos
- [ ] Cria link UTM → redireciona + trackea

---

## SE DER ERRO (Troubleshooting)

| Problema | O que fazer |
|----------|-------------|
| **Build falha no Railway** | Clique no serviço → aba "Logs" → procure erro vermelho. Comum: `DATABASE_URL` errada. Verifique se é exatamente `${{Postgres.DATABASE_URL}}` |
| **Tela branca / erro 500** | Backend → Logs → veja erro. Comum: `JWT_SECRET` muito curto (mín 32 chars) |
| **CORS error no console do navegador (F12)** | `FRONTEND_URL` no backend deve ser **exata** à URL do frontend (https://... sem barra final) |
| **Login não funciona** | Backend → Logs → veja se `prisma migrate` rodou. Se não: Settings → "Restart Service" |
| **Variável não atualiza** | Clique no ✓ (check) depois de editar. Railway só salva com o check. |
| **Domínio não funciona** | DNS propaga em até 24h. Teste: `nslookup seudominio.com` deve mostrar IP do Railway. |

---

## COMANDOS ÚTEIS (se precisar mexer no banco)

```bash
# No Railway: Backend → Settings → "Connect" → "Shell"
# Abre terminal no container

# Rodar migrações manualmente:
npx prisma migrate deploy

# Ver dados no banco:
npx prisma studio
# (não funciona no Railway shell, só local)

# Resetar banco (CUIDADO - apaga tudo):
npx prisma migrate reset --force
```

---

## PARABÉNS! 🎉

Seu **Utmify Clone** está no ar, público, com HTTPS, banco PostgreSQL real, e funcionando 24/7 de graça.

**URLs finais (exemplo):**
- Frontend: `https://utmify-frontend-production-abc123.up.railway.app`
- Backend: `https://utmify-backend-production-xyz789.up.railway.app`

Guarde essas URLs. Compartilhe o link do **frontend** com quem quiser testar.

---

## Próximos Passos (quando quiser evoluir)

1. **Meta Ads Real:** Configure `META_APP_ID` e `META_APP_SECRET` no backend → implemente chamadas reais à Graph API
2. **Webhooks:** Adicione rota `/api/meta/webhook` para receber eventos em tempo real
3. **Jobs/Queue:** Use BullMQ + Redis para sincronização em background
4. **Monitoring:** Adicione Sentry (erros) + LogRocket (sessões)
5. **Testes:** `npm test` no backend + `npm test` no frontend
6. **CI/CD:** O `.github/workflows/deploy.yml` já faz build + push automático no push para main

---

**Dúvidas?** Abra issue no GitHub do seu repo ou consulte docs:
- Railway: https://docs.railway.app
- Prisma: https://www.prisma.io/docs
- React: https://react.dev