import express from 'express';
import { z } from 'zod';
import { prisma } from '../index.js';
import { AppError } from '../middleware/errorHandler.js';

const router = express.Router();

const createDashboardSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').max(100),
  metaAccountId: z.string().optional(),
  currency: z.string().default('BRL'),
  timezone: z.string().default('America/Sao_Paulo')
});

const updateDashboardSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  currency: z.string().optional(),
  timezone: z.string().optional(),
  isDefault: z.boolean().optional()
});

const funnelStepSchema = z.object({
  name: z.string().min(1).max(50),
  order: z.number().int().min(0),
  eventName: z.string().min(1),
  eventParams: z.record(z.any()).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional()
});

router.get('/', async (req, res, next) => {
  try {
    const dashboards = await prisma.dashboard.findMany({
      where: { userId: req.user.id },
      include: {
        metaAccount: {
          select: { id: true, name: true, metaAccountId: true }
        },
        _count: {
          select: { campaigns: true, adSets: true, ads: true }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    res.json({ dashboards });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const dashboard = await prisma.dashboard.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: {
        metaAccount: true,
        campaigns: {
          include: {
            adSets: { include: { ads: true } },
            insights: { orderBy: { date: 'desc' }, take: 30 }
          }
        },
        funnelSteps: { orderBy: { order: 'asc' } }
      }
    });

    if (!dashboard) {
      throw new AppError('Dashboard não encontrado', 404);
    }

    res.json({ dashboard });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const data = createDashboardSchema.parse(req.body);

    if (data.metaAccountId) {
      const metaAccount = await prisma.metaAdAccount.findFirst({
        where: { id: data.metaAccountId, userId: req.user.id }
      });
      if (!metaAccount) {
        throw new AppError('Conta Meta Ads não encontrada', 404);
      }
    }

    const isFirst = await prisma.dashboard.count({ where: { userId: req.user.id } }) === 0;

    const dashboard = await prisma.dashboard.create({
      data: {
        ...data,
        userId: req.user.id,
        isDefault: isFirst
      },
      include: { metaAccount: true }
    });

    res.status(201).json({ dashboard });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const data = updateDashboardSchema.parse(req.body);

    const dashboard = await prisma.dashboard.findFirst({
      where: { id: req.params.id, userId: req.user.id }
    });

    if (!dashboard) {
      throw new AppError('Dashboard não encontrado', 404);
    }

    if (data.isDefault && !dashboard.isDefault) {
      await prisma.dashboard.updateMany({
        where: { userId: req.user.id, isDefault: true },
        data: { isDefault: false }
      });
    }

    const updated = await prisma.dashboard.update({
      where: { id: req.params.id },
      data,
      include: { metaAccount: true }
    });

    res.json({ dashboard: updated });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const dashboard = await prisma.dashboard.findFirst({
      where: { id: req.params.id, userId: req.user.id }
    });

    if (!dashboard) {
      throw new AppError('Dashboard não encontrado', 404);
    }

    await prisma.dashboard.delete({ where: { id: req.params.id } });

    res.json({ message: 'Dashboard deletado com sucesso' });
  } catch (error) {
    next(error);
  }
});

router.get('/:id/insights', async (req, res, next) => {
  try {
    const { startDate, endDate, groupBy } = req.query;

    const dashboard = await prisma.dashboard.findFirst({
      where: { id: req.params.id, userId: req.user.id }
    });

    if (!dashboard) {
      throw new AppError('Dashboard não encontrado', 404);
    }

    const where = {
      dashboardId: req.params.id,
      date: {
        gte: startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        lte: endDate ? new Date(endDate) : new Date()
      }
    };

    const insights = await prisma.insight.findMany({
      where,
      orderBy: { date: 'asc' }
    });

    const aggregated = insights.reduce((acc, item) => {
      const key = groupBy === 'campaign' ? item.campaignId 
        : groupBy === 'adset' ? item.adSetId 
        : groupBy === 'ad' ? item.adId : 'total';
      
      if (!acc[key]) {
        acc[key] = { spend: 0, impressions: 0, clicks: 0, conversions: 0, conversionValue: 0, count: 0 };
      }
      acc[key].spend += item.spend;
      acc[key].impressions += item.impressions;
      acc[key].clicks += item.clicks;
      acc[key].conversions += item.conversions;
      acc[key].conversionValue += item.conversionValue;
      acc[key].count += 1;
      return acc;
    }, {});

    Object.keys(aggregated).forEach(key => {
      const a = aggregated[key];
      a.ctr = a.impressions > 0 ? (a.clicks / a.impressions) * 100 : 0;
      a.cpc = a.clicks > 0 ? a.spend / a.clicks : 0;
      a.cpm = a.impressions > 0 ? (a.spend / a.impressions) * 1000 : 0;
      a.roas = a.spend > 0 ? a.conversionValue / a.spend : 0;
      a.cpa = a.conversions > 0 ? a.spend / a.conversions : 0;
    });

    res.json({ insights: aggregated });
  } catch (error) {
    next(error);
  }
});

router.get('/:id/funnel', async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    const dashboard = await prisma.dashboard.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { funnelSteps: { orderBy: { order: 'asc' } } }
    });

    if (!dashboard) {
      throw new AppError('Dashboard não encontrado', 404);
    }

    const events = await prisma.trackingEvent.findMany({
      where: {
        dashboardId: req.params.id,
        timestamp: {
          gte: startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          lte: endDate ? new Date(endDate) : new Date()
        }
      }
    });

    const funnelData = dashboard.funnelSteps.map(step => {
      const count = events.filter(e => e.eventName === step.eventName).length;
      return {
        ...step,
        count,
        conversionRate: 0
      };
    });

    for (let i = 1; i < funnelData.length; i++) {
      if (funnelData[i - 1].count > 0) {
        funnelData[i].conversionRate = (funnelData[i].count / funnelData[i - 1].count) * 100;
      }
    }

    res.json({ funnel: funnelData });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/funnel', async (req, res, next) => {
  try {
    const data = funnelStepSchema.parse(req.body);

    const dashboard = await prisma.dashboard.findFirst({
      where: { id: req.params.id, userId: req.user.id }
    });

    if (!dashboard) {
      throw new AppError('Dashboard não encontrado', 404);
    }

    const step = await prisma.funnelStep.create({
      data: {
        ...data,
        dashboardId: req.params.id
      }
    });

    res.status(201).json({ step });
  } catch (error) {
    next(error);
  }
});

router.put('/:id/funnel/:stepId', async (req, res, next) => {
  try {
    const data = funnelStepSchema.partial().parse(req.body);

    const step = await prisma.funnelStep.findFirst({
      where: { id: req.params.stepId, dashboardId: req.params.id }
    });

    if (!step) {
      throw new AppError('Etapa do funil não encontrada', 404);
    }

    const updated = await prisma.funnelStep.update({
      where: { id: req.params.stepId },
      data
    });

    res.json({ step: updated });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id/funnel/:stepId', async (req, res, next) => {
  try {
    const step = await prisma.funnelStep.findFirst({
      where: { id: req.params.stepId, dashboardId: req.params.id }
    });

    if (!step) {
      throw new AppError('Etapa do funil não encontrada', 404);
    }

    await prisma.funnelStep.delete({ where: { id: req.params.stepId } });

    res.json({ message: 'Etapa removida com sucesso' });
  } catch (error) {
    next(error);
  }
});

export default router;