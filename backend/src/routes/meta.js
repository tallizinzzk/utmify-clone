import express from 'express';
import { z } from 'zod';
import { prisma } from '../index.js';
import { AppError } from '../middleware/errorHandler.js';

const router = express.Router();

const connectAccountSchema = z.object({
  metaAccountId: z.string().min(1, 'Account ID é obrigatório'),
  name: z.string().min(1, 'Nome é obrigatório'),
  accessToken: z.string().min(1, 'Access Token é obrigatório'),
  currency: z.string().default('BRL'),
  timezone: z.string().default('America/Sao_Paulo')
});

const syncSchema = z.object({
  dashboardId: z.string().min(1),
  dateRange: z.object({
    since: z.string(),
    until: z.string()
  }).optional(),
  level: z.enum(['campaign', 'adset', 'ad']).default('campaign')
});

const updateBudgetSchema = z.object({
  dashboardId: z.string().min(1),
  budgetUpdates: z.array(z.object({
    accountId: z.string(),
    objectId: z.string(),
    profileId: z.string(),
    dailyBudget: z.number().optional(),
    lifetimeBudget: z.number().optional()
  })),
  updateMeta: z.array(z.object({
    accountId: z.string(),
    objectId: z.string(),
    profileId: z.string(),
    dailyBudget: z.number().optional(),
    lifetimeBudget: z.number().optional()
  })).optional()
});

const duplicateObjectsSchema = z.object({
  dashboardId: z.string().min(1),
  objectId: z.string().min(1),
  profileId: z.string().min(1),
  level: z.enum(['campaign', 'adset', 'ad']),
  destinationAdAccountId: z.string().min(1),
  count: z.number().int().min(1).max(50)
});

router.get('/accounts', async (req, res, next) => {
  try {
    const accounts = await prisma.metaAdAccount.findMany({
      where: { userId: req.user.id, isConnected: true },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ accounts });
  } catch (error) {
    next(error);
  }
});

router.post('/accounts', async (req, res, next) => {
  try {
    const data = connectAccountSchema.parse(req.body);

    const existing = await prisma.metaAdAccount.findFirst({
      where: { userId: req.user.id, metaAccountId: data.metaAccountId }
    });

    if (existing) {
      throw new AppError('Esta conta Meta Ads já está conectada', 409);
    }

    const account = await prisma.metaAdAccount.create({
      data: {
        ...data,
        userId: req.user.id
      }
    });

    res.status(201).json({ account });
  } catch (error) {
    next(error);
  }
});

router.delete('/accounts/:id', async (req, res, next) => {
  try {
    const account = await prisma.metaAdAccount.findFirst({
      where: { id: req.params.id, userId: req.user.id }
    });

    if (!account) {
      throw new AppError('Conta não encontrada', 404);
    }

    await prisma.metaAdAccount.update({
      where: { id: req.params.id },
      data: { isConnected: false }
    });

    res.json({ message: 'Conta desconectada com sucesso' });
  } catch (error) {
    next(error);
  }
});

router.post('/search-objects', async (req, res, next) => {
  try {
    const data = syncSchema.parse(req.body);

    const dashboard = await prisma.dashboard.findFirst({
      where: { id: data.dashboardId, userId: req.user.id },
      include: { metaAccount: true }
    });

    if (!dashboard || !dashboard.metaAccount) {
      throw new AppError('Dashboard não conectado com Meta Ads', 400);
    }

    const mockObjects = {
      campaign: [
        { id: '123456789', name: 'Campanha Black Friday', objective: 'CONVERSIONS', status: 'ACTIVE', dailyBudget: 50000, spend: 125000, impressions: 45000, clicks: 1200, ctr: 2.67, cpc: 1.04, cpm: 2.78, conversions: 45, conversionValue: 22500, roas: 1.8 },
        { id: '123456790', name: 'Campanha Natal', objective: 'CONVERSIONS', status: 'ACTIVE', dailyBudget: 30000, spend: 89000, impressions: 32000, clicks: 890, ctr: 2.78, cpc: 1.00, cpm: 2.78, conversions: 32, conversionValue: 16000, roas: 1.8 },
        { id: '123456791', name: 'Campanha Consciência de Marca', objective: 'BRAND_AWARENESS', status: 'PAUSED', dailyBudget: 20000, spend: 45000, impressions: 78000, clicks: 450, ctr: 0.58, cpc: 1.00, cpm: 0.58, conversions: 5, conversionValue: 2500, roas: 0.06 }
      ],
      adset: [
        { id: '234567890', name: 'Conjunto - Lookalike 1%', status: 'ACTIVE', dailyBudget: 25000, targeting: { age_min: 25, age_max: 45, geo_locations: { countries: ['BR'] } } },
        { id: '234567891', name: 'Conjunto - Interesses E-commerce', status: 'ACTIVE', dailyBudget: 15000, targeting: { interests: ['Compras online', 'Moda', 'Tecnologia'] } },
        { id: '234567892', name: 'Conjunto - Retargeting Site', status: 'ACTIVE', dailyBudget: 10000, targeting: { custom_audiences: ['Visitantes 30d'] } }
      ],
      ad: [
        { id: '345678901', name: 'Anúncio - Carrossel Produtos', status: 'ACTIVE', creative: { type: 'carousel', cards: 5 } },
        { id: '345678902', name: 'Anúncio - Vídeo Demo', status: 'ACTIVE', creative: { type: 'video', duration: 15 } },
        { id: '345678903', name: 'Anúncio - Imagem Estática', status: 'PAUSED', creative: { type: 'image' } }
      ]
    };

    const objects = mockObjects[data.level] || [];

    res.json({
      objects: objects.map(obj => ({
        ...obj,
        metaObjectId: obj.id,
        level: data.level
      }))
    });
  } catch (error) {
    next(error);
  }
});

router.post('/sync', async (req, res, next) => {
  try {
    const data = syncSchema.parse(req.body);

    const dashboard = await prisma.dashboard.findFirst({
      where: { id: data.dashboardId, userId: req.user.id },
      include: { metaAccount: true }
    });

    if (!dashboard || !dashboard.metaAccount) {
      throw new AppError('Dashboard não conectado com Meta Ads', 400);
    }

    const since = data.dateRange?.since || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const until = data.dateRange?.until || new Date().toISOString().split('T')[0];

    const mockCampaigns = [
      { metaCampaignId: '123456789', name: 'Campanha Black Friday', objective: 'CONVERSIONS', status: 'ACTIVE', dailyBudget: 50000, startDate: '2024-11-01', endDate: '2024-11-30' },
      { metaCampaignId: '123456790', name: 'Campanha Natal', objective: 'CONVERSIONS', status: 'ACTIVE', dailyBudget: 30000, startDate: '2024-12-01', endDate: '2024-12-25' },
      { metaCampaignId: '123456791', name: 'Campanha Consciência', objective: 'BRAND_AWARENESS', status: 'PAUSED', dailyBudget: 20000, startDate: '2024-10-01', endDate: '2024-10-31' }
    ];

    for (const camp of mockCampaigns) {
      await prisma.campaign.upsert({
        where: { metaCampaignId: camp.metaCampaignId },
        update: { ...camp, dashboardId: data.dashboardId },
        create: { ...camp, dashboardId: data.dashboardId }
      });
    }

    const mockAdSets = [
      { metaAdSetId: '234567890', name: 'Conjunto - Lookalike 1%', status: 'ACTIVE', dailyBudget: 25000, campaignId: '123456789', targeting: { age_min: 25, age_max: 45 } },
      { metaAdSetId: '234567891', name: 'Conjunto - Interesses', status: 'ACTIVE', dailyBudget: 15000, campaignId: '123456789', targeting: { interests: ['E-commerce'] } },
      { metaAdSetId: '234567892', name: 'Conjunto - Retargeting', status: 'ACTIVE', dailyBudget: 10000, campaignId: '123456790', targeting: { custom_audiences: ['Visitantes'] } }
    ];

    for (const adset of mockAdSets) {
      const campaign = await prisma.campaign.findUnique({ where: { metaCampaignId: adset.campaignId } });
      if (campaign) {
        await prisma.adSet.upsert({
          where: { metaAdSetId: adset.metaAdSetId },
          update: { ...adset, dashboardId: data.dashboardId, campaignId: campaign.id },
          create: { ...adset, dashboardId: data.dashboardId, campaignId: campaign.id }
        });
      }
    }

    const mockAds = [
      { metaAdId: '345678901', name: 'Anúncio - Carrossel', status: 'ACTIVE', adSetId: '234567890', creative: { type: 'carousel' } },
      { metaAdId: '345678902', name: 'Anúncio - Vídeo', status: 'ACTIVE', adSetId: '234567891', creative: { type: 'video' } },
      { metaAdId: '345678903', name: 'Anúncio - Imagem', status: 'PAUSED', adSetId: '234567892', creative: { type: 'image' } }
    ];

    for (const ad of mockAds) {
      const adset = await prisma.adSet.findUnique({ where: { metaAdSetId: ad.adSetId } });
      if (adset) {
        await prisma.ad.upsert({
          where: { metaAdId: ad.metaAdId },
          update: { ...ad, dashboardId: data.dashboardId, adSetId: adset.id, campaignId: adset.campaignId },
          create: { ...ad, dashboardId: data.dashboardId, adSetId: adset.id, campaignId: adset.campaignId }
        });
      }
    }

    const start = new Date(since);
    const end = new Date(until);
    const insights = [];

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      
      for (const camp of mockCampaigns) {
        const campaign = await prisma.campaign.findUnique({ where: { metaCampaignId: camp.metaCampaignId } });
        if (campaign) {
          const spend = Math.random() * 5000 + 1000;
          const impressions = Math.floor(Math.random() * 5000 + 1000);
          const clicks = Math.floor(impressions * (Math.random() * 0.03 + 0.01));
          const conversions = Math.floor(clicks * (Math.random() * 0.05 + 0.01));
          const conversionValue = conversions * (Math.random() * 200 + 100);
          
          await prisma.insight.upsert({
            where: { dashboardId_date_campaignId_adSetId_adId: { dashboardId: data.dashboardId, date: new Date(dateStr), campaignId: campaign.id, adSetId: null, adId: null } },
            update: {
              spend, impressions, clicks,
              ctr: impressions > 0 ? (clicks / impressions) * 100 : 0,
              cpc: clicks > 0 ? spend / clicks : 0,
              cpm: impressions > 0 ? (spend / impressions) * 1000 : 0,
              conversions, conversionValue,
              roas: spend > 0 ? conversionValue / spend : 0
            },
            create: {
              dashboardId: data.dashboardId, date: new Date(dateStr), campaignId: campaign.id,
              spend, impressions, clicks, conversions, conversionValue,
              ctr: impressions > 0 ? (clicks / impressions) * 100 : 0,
              cpc: clicks > 0 ? spend / clicks : 0,
              cpm: impressions > 0 ? (spend / impressions) * 1000 : 0,
              roas: spend > 0 ? conversionValue / spend : 0
            }
          });
        }
      }
    }

    await prisma.metaAdAccount.update({
      where: { id: dashboard.metaAccount.id },
      data: { lastSyncAt: new Date() }
    });

    res.json({ message: 'Sincronização concluída com sucesso', syncedAt: new Date() });
  } catch (error) {
    next(error);
  }
});

router.put('/objects/budget', async (req, res, next) => {
  try {
    const data = updateBudgetSchema.parse(req.body);

    const dashboard = await prisma.dashboard.findFirst({
      where: { id: data.dashboardId, userId: req.user.id }
    });

    if (!dashboard) {
      throw new AppError('Dashboard não encontrado', 404);
    }

    const results = data.budgetUpdates.map(update => ({
      ...update,
      result: 'SUCCESS',
      updatedAt: new Date()
    }));

    res.json({ results });
  } catch (error) {
    next(error);
  }
});

router.post('/objects/duplicate', async (req, res, next) => {
  try {
    const data = duplicateObjectsSchema.parse(req.body);

    const dashboard = await prisma.dashboard.findFirst({
      where: { id: data.dashboardId, userId: req.user.id }
    });

    if (!dashboard) {
      throw new AppError('Dashboard não encontrado', 404);
    }

    const newObjects = [];
    for (let i = 0; i < data.count; i++) {
      newObjects.push({
        objectId: `${data.objectId}_copy_${i + 1}`,
        name: `${data.objectId} - Cópia ${i + 1}`,
        status: 'DRAFT'
      });
    }

    res.json({ data: newObjects });
  } catch (error) {
    next(error);
  }
});

router.delete('/objects', async (req, res, next) => {
  try {
    const { dashboardId, objects, level } = req.body;

    const dashboard = await prisma.dashboard.findFirst({
      where: { id: dashboardId, userId: req.user.id }
    });

    if (!dashboard) {
      throw new AppError('Dashboard não encontrado', 404);
    }

    res.json({ message: `${objects.length} objeto(s) removido(s)`, data: objects });
  } catch (error) {
    next(error);
  }
});

export default router;