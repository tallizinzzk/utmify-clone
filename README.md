# Utmify Clone - Dashboard de Trackeamento Completo

Clone funcional do Utmify com backend Node.js/Express + Prisma + SQLite e frontend React + TypeScript + Vite + Tailwind CSS.

## 🏗️ Arquitetura

### Backend (Node.js + Express + Prisma)
- **Autenticação**: JWT com refresh token, bcrypt para hash de senha
- **Banco de Dados**: SQLite (dev) / PostgreSQL (prod) via Prisma ORM
- **APIs RESTful**: Dashboards, Meta Ads, Tracking, Links UTM
- **Rate Limiting**: 1000 req/15min por IP
- **Validação**: Zod schemas em todas as rotas

### Frontend (React 18 + TypeScript + Vite)
- **Estado Global**: Zustand com persistência
- **Roteamento**: React Router v6
- **Gráficos**: Recharts (Area, Line, Bar, Pie, Funnel)
- **UI**: Tailwind CSS + Lucide React icons
- **Forms**: Validação nativa + toast notifications

## 📊 Funcionalidades Implementadas

### Dashboard Principal
- ✅ Métricas principais: Gasto, Receita, ROAS, CPA
- ✅ Gráficos: Gasto vs Receita (30d), ROAS diário, Gasto por campanha, Distribuição de conversões
- ✅ Abas: Visão Geral, Campanhas, Funil, Criativos
- ✅ Seletor de período com presets (Hoje, 7d, 30d, 90d)

### Funil de Conversão
- ✅ Criação/edição/exclusão de etapas personalizadas
- ✅ Visualização em tabela + gráfico de funil (FunnelChart)
- ✅ Taxa de conversão entre etapas
- ✅ Eventos de tracking automáticos

### Integração Meta Ads (Mock)
- ✅ Conexão de contas (Account ID + Access Token)
- ✅ Sincronização de campanhas, adsets, ads
- ✅ Busca de objetos por nível (campaign/adset/ad)
- ✅ Atualização de orçamentos (diário/vitalício)
- ✅ Duplicação de objetos
- ✅ Exclusão de objetos

### Links UTM
- ✅ Criação com todos os parâmetros (source, medium, campaign, content, term)
- ✅ Short codes únicos (8 chars)
- ✅ Redirecionamento com tracking automático de cliques
- ✅ Estatísticas: cliques por dia, referenciadores, total

### Tracking de Eventos
- ✅ Evento único e em lote (batch)
- ✅ Captura automática: referrer, user-agent, IP
- ✅ Parâmetros UTM automáticos
- ✅ Stats em tempo real (últimos 5 min)
- ✅ Agregações: por evento, UTM, hora, dia

### Autenticação
- ✅ Registro/Login com validação
- ✅ JWT com expiração 30 dias
- ✅ Refresh token automático
- ✅ Logout com invalidação de sessão
- ✅ Proteção de rotas (frontend + backend)

## 🚀 Como Rodar

### Pré-requisitos
- Node.js 18+
- npm ou yarn

### Backend
```bash
cd backend
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:migrate
npm run dev
```
Servidor em `http://localhost:3001`

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
App em `http://localhost:5173`

## 📁 Estrutura do Projeto

```
utmify-clone/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma          # Modelos do banco
│   ├── src/
│   │   ├── index.js               # Entry point
│   │   ├── middleware/
│   │   │   ├── auth.js            # JWT auth
│   │   │   └── errorHandler.js    # Error handling
│   │   ├── routes/
│   │   │   ├── auth.js            # /api/auth/*
│   │   │   ├── dashboard.js       # /api/dashboards/*
│   │   │   ├── meta.js            # /api/meta/*
│   │   │   ├── tracking.js        # /api/tracking/*
│   │   │   └── utm.js             # /api/utm/*
│   │   └── services/              # Lógica de negócio
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── Layout.tsx         # Layout principal + sidebar
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── DashboardList.tsx
│   │   │   ├── DashboardDetail.tsx
│   │   │   ├── DashboardSettings.tsx
│   │   │   ├── UTMLinks.tsx
│   │   │   └── Profile.tsx
│   │   ├── stores/
│   │   │   ├── authStore.ts       # Zustand auth
│   │   │   ├── dashboardStore.ts
│   │   │   ├── metaStore.ts
│   │   │   ├── trackingStore.ts
│   │   │   └── utmStore.ts
│   │   ├── styles/
│   │   │   └── index.css          # Tailwind + componentes
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── package.json
└── README.md
```

## 🔌 Endpoints da API

### Auth
- `POST /api/auth/register` - Registrar
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Usuario atual
- `POST /api/auth/refresh` - Refresh token

### Dashboards
- `GET /api/dashboards` - Listar
- `POST /api/dashboards` - Criar
- `GET /api/dashboards/:id` - Detalhes
- `PUT /api/dashboards/:id` - Atualizar
- `DELETE /api/dashboards/:id` - Excluir
- `GET /api/dashboards/:id/insights` - Métricas agregadas
- `GET /api/dashboards/:id/funnel` - Dados do funil
- `POST /api/dashboards/:id/funnel` - Add etapa
- `PUT /api/dashboards/:id/funnel/:stepId` - Update etapa
- `DELETE /api/dashboards/:id/funnel/:stepId` - Delete etapa

### Meta Ads
- `GET /api/meta/accounts` - Contas conectadas
- `POST /api/meta/accounts` - Conectar conta
- `DELETE /api/meta/accounts/:id` - Desconectar
- `POST /api/meta/search-objects` - Buscar objetos
- `POST /api/meta/sync` - Sincronizar dashboard
- `PUT /api/meta/objects/budget` - Atualizar orçamentos
- `POST /api/meta/objects/duplicate` - Duplicar
- `DELETE /api/meta/objects` - Deletar objetos

### Tracking
- `POST /api/tracking/event` - Track evento único
- `POST /api/tracking/batch` - Track em lote
- `GET /api/tracking/events` - Listar eventos
- `GET /api/tracking/stats` - Estatísticas agregadas
- `GET /api/tracking/realtime` - Tempo real (5 min)

### UTM Links
- `POST /api/utm` - Criar link
- `GET /api/utm` - Listar links
- `GET /api/utm/:id` - Detalhes
- `PUT /api/utm/:id` - Atualizar
- `DELETE /api/utm/:id` - Excluir
- `GET /api/utm/:shortCode/redirect` - Redirect + track
- `GET /api/utm/:id/stats` - Estatísticas do link

## 🎯 Próximos Passos (Produção)

1. **Banco PostgreSQL** - Trocar SQLite por PostgreSQL
2. **Meta Ads Real** - Implementar chamadas reais à Graph API
3. **Webhooks** - Receber eventos do Meta Ads em tempo real
4. **Jobs/Queue** - BullMQ para sincronização em background
5. **Cache** - Redis para métricas frequentes
6. **Testes** - Jest + Supertest (backend), Vitest + RTL (frontend)
7. **CI/CD** - GitHub Actions
8. **Docker** - Dockerfile + docker-compose
9. **Monitoring** - Sentry + LogRocket
10. **Rate Limit por usuário** - Não apenas por IP

## 📝 Licença

MIT - Clone educacional do Utmify para fins de estudo.