# Deploy Quickstart - Escolha uma opção

## 🚀 Opção 1: Railway (Mais Fácil - 5 min)

### Pré-requisitos
- Conta no [GitHub](https://github.com)
- Conta no [Railway](https://railway.app) (login com GitHub)

### Passos
```bash
# 1. Inicialize git e suba pro GitHub
cd C:\Users\saulo\utmify-clone
git init
git add .
git commit -m "utmify clone - initial commit"

# 2. Crie repo no GitHub (utmify-clone) e faça push
git remote add origin https://github.com/SEU_USUARIO/utmify-clone.git
git branch -M main
git push -u origin main
```

3. No **Railway.app**:
   - New Project → Deploy from GitHub repo
   - Selecione `utmify-clone`
   - Railway detecta `railway.json` e sobe **2 serviços**: backend + frontend
   - Adicione PostgreSQL: New → Database → PostgreSQL
   - Conecte: clique no backend → Variables → `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
   - Variáveis necessárias no backend:
     ```
     JWT_SECRET=gere-uma-chave-forte-aqui-min-32-chars
     FRONTEND_URL=https://utmify-frontend-xxxx.railway.app
     ```

4. **Pronto!** URLs geradas:
   - Frontend: `https://utmify-frontend-xxxx.railway.app`
   - Backend: `https://utmify-backend-xxxx.railway.app`

---

## 🌐 Opção 2: Render (Backend) + Vercel (Frontend) - 10 min

### Backend no Render
1. [Render.com](https://render.com) → New → Web Service → Connect GitHub
2. Selecione repo `utmify-clone`
3. Config:
   - **Runtime**: Docker
   - **Dockerfile Path**: `./backend/Dockerfile`
   - **Docker Context**: `./backend`
4. Add PostgreSQL: New → PostgreSQL → Free
5. Environment Variables (no backend service):
   ```
   NODE_ENV=production
   PORT=3001
   DATABASE_URL=<cole do PostgreSQL criado>
   JWT_SECRET=gere-uma-chave-forte-aqui-min-32-chars
   FRONTEND_URL=https://utmify-frontend.vercel.app
   ```
6. Deploy → URL: `https://utmify-backend.onrender.com`

### Frontend no Vercel
1. [Vercel.com](https://vercel.com) → Add New Project → Import GitHub
2. Selecione repo → **Root Directory**: `frontend`
3. Framework: **Vite** (auto-detect)
4. Environment Variable:
   ```
   VITE_API_URL=https://utmify-backend.onrender.com
   ```
5. Deploy → URL: `https://utmify-frontend.vercel.app`

---

## 🐳 Opção 3: Fly.io (Mais Controle) - 10 min

```bash
# Instale flyctl
winget install flyctl  # Windows
# ou: brew install flyctl  # Mac

# Login
fly auth login

# Backend
cd C:\Users\saulo\utmify-clone
fly launch --name utmify-backend --region gru --dockerfile backend/Dockerfile
fly postgres create --name utmify-db --region gru
fly postgres attach --app utmify-backend utmify-db
fly secrets set JWT_SECRET="gere-uma-chave-forte-aqui-min-32-chars" FRONTEND_URL="https://utmify-frontend.fly.dev"
fly deploy

# Frontend (app separado)
fly launch --name utmify-frontend --region gru --dockerfile frontend/Dockerfile
fly secrets set VITE_API_URL="https://utmify-backend.fly.dev"
fly deploy
```

URLs: `https://utmify-backend.fly.dev` / `https://utmify-frontend.fly.dev`

---

## 🔐 Variáveis Obrigatórias

| Variável | Onde | Valor |
|----------|------|-------|
| `DATABASE_URL` | Backend | PostgreSQL connection string (auto no Railway/Render/Fly) |
| `JWT_SECRET` | Backend | String aleatória 32+ chars: `openssl rand -base64 32` |
| `FRONTEND_URL` | Backend | URL do frontend deployado (CORS) |
| `VITE_API_URL` | Frontend | URL do backend deployado |

---

## 📝 Checklist Pós-Deploy

- [ ] Backend health: `https://SEU_BACKEND/health` → `{"status":"ok"}`
- [ ] Frontend carrega sem erros no console
- [ ] Register/Login funciona
- [ ] Cria dashboard → sincroniza Meta Ads (mock) → vê gráficos
- [ ] Cria link UTM → acessa `/utm/xxxxx` → redireciona + trackea
- [ ] SSL/HTTPS ativo (🔒 no navegador)

---

## 🆘 Troubleshooting Comum

| Erro | Solução |
|------|---------|
| `CORS error` | `FRONTEND_URL` no backend deve ser exato (com https, sem trailing slash) |
| `DATABASE_URL` inválida | Use a string completa do provedor (inclui `?schema=public`) |
| `Prisma Client not found` | Build deve rodar `npx prisma generate` (Dockerfile já faz) |
| `Migration failed` | `fly ssh console -C "npx prisma migrate deploy"` ou redeploy |
| `Frontend 404 on refresh` | SPA fallback no nginx/vercel/railway configurado (já está nos arquivos) |

---

## 💰 Custos (Free Tier)

| Plataforma | Backend | Frontend | DB | Limites |
|------------|---------|----------|-----|---------|
| Railway | ✅ | ✅ | ✅ | 500h/mês, 1GB RAM, 1GB disk |
| Render | ✅ | - | ✅ | 750h/mês, sleep após 15min inativo |
| Vercel | - | ✅ | - | 100GB bandwidth, unlimited personal |
| Fly.io | ✅ | ✅ | ✅ | 3 apps, 256MB RAM, 3GB disk |

**Recomendação**: Comece no **Railway** (tudo junto, menos config, PostgreSQL incluído).