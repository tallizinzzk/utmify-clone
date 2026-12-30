import express from 'express';
import { z } from 'zod';
import { prisma } from '../index.js';
import { AppError } from '../middleware/errorHandler.js';
import { optionalAuth } from '../middleware/auth.js';

const router = express.Router();

const createUtmLinkSchema = z.object({
  dashboardId: z.string().min(1),
  baseUrl: z.string().url('URL base inválida'),
  utmSource: z.string().min(1),
  utmMedium: z.string().min(1),
  utmCampaign: z.string().min(1),
  utmContent: z.string().optional(),
  utmTerm: z.string().optional()
});

const updateUtmLinkSchema = z.object({
  baseUrl: z.string().url().optional(),
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
  utmCampaign: z.string().optional(),
  utmContent: z.string().optional(),
  utmTerm: z.string().optional()
});

function generateShortCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function buildUtmUrl(baseUrl, params) {
  const url = new URL(baseUrl);
  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
  });
  return url.toString();
}

router.post('/', async (req, res, next) => {
  try {
    const data = createUtmLinkSchema.parse(req.body);

    const dashboard = await prisma.dashboard.findFirst({
      where: { id: data.dashboardId, userId: req.user.id }
    });

    if (!dashboard) {
      throw new AppError('Dashboard não encontrado', 404);
    }

    let shortCode = generateShortCode();
    let exists = await prisma.uTMLink.findUnique({ where: { shortCode } });
    while (exists) {
      shortCode = generateShortCode();
      exists = await prisma.uTMLink.findUnique({ where: { shortCode } });
    }

    const utmParams = {
      utm_source: data.utmSource,
      utm_medium: data.utmMedium,
      utm_campaign: data.utmCampaign,
      utm_content: data.utmContent,
      utm_term: data.utmTerm
    };

    const fullUrl = buildUtmUrl(data.baseUrl, utmParams);

    const link = await prisma.uTMLink.create({
      data: {
        ...data,
        shortCode,
        fullUrl
      }
    });

    res.status(201).json({ link });
  } catch (error) {
    next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { dashboardId, limit = '50', offset = '0' } = req.query;

    if (!dashboardId) {
      throw new AppError('dashboardId é obrigatório', 400);
    }

    const dashboard = await prisma.dashboard.findFirst({
      where: { id: dashboardId, userId: req.user.id }
    });

    if (!dashboard) {
      throw new AppError('Dashboard não encontrado', 404);
    }

    const [links, total] = await Promise.all([
      prisma.uTMLink.findMany({
        where: { dashboardId },
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit),
        skip: parseInt(offset)
      }),
      prisma.uTMLink.count({ where: { dashboardId } })
    ]);

    res.json({ links, total });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const link = await prisma.uTMLink.findFirst({
      where: { id: req.params.id },
      include: { dashboard: true }
    });

    if (!link) {
      throw new AppError('Link não encontrado', 404);
    }

    if (link.dashboard.userId !== req.user.id) {
      throw new AppError('Acesso negado', 403);
    }

    res.json({ link });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const data = updateUtmLinkSchema.parse(req.body);

    const link = await prisma.uTMLink.findFirst({
      where: { id: req.params.id },
      include: { dashboard: true }
    });

    if (!link) {
      throw new AppError('Link não encontrado', 404);
    }

    if (link.dashboard.userId !== req.user.id) {
      throw new AppError('Acesso negado', 403);
    }

    const utmParams = {
      utm_source: data.utmSource ?? link.utmSource,
      utm_medium: data.utmMedium ?? link.utmMedium,
      utm_campaign: data.utmCampaign ?? link.utmCampaign,
      utm_content: data.utmContent ?? link.utmContent,
      utm_term: data.utmTerm ?? link.utmTerm
    };

    const fullUrl = buildUtmUrl(data.baseUrl ?? link.baseUrl, utmParams);

    const updated = await prisma.uTMLink.update({
      where: { id: req.params.id },
      data: {
        ...data,
        fullUrl
      }
    });

    res.json({ link: updated });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const link = await prisma.uTMLink.findFirst({
      where: { id: req.params.id },
      include: { dashboard: true }
    });

    if (!link) {
      throw new AppError('Link não encontrado', 404);
    }

    if (link.dashboard.userId !== req.user.id) {
      throw new AppError('Acesso negado', 403);
    }

    await prisma.uTMLink.delete({ where: { id: req.params.id } });

    res.json({ message: 'Link deletado com sucesso' });
  } catch (error) {
    next(error);
  }
});

router.get('/:shortCode/redirect', optionalAuth, async (req, res, next) => {
  try {
    const link = await prisma.uTMLink.findUnique({
      where: { shortCode: req.params.shortCode },
      include: { dashboard: true }
    });

    if (!link) {
      throw new AppError('Link não encontrado', 404);
    }

    await prisma.uTMLink.update({
      where: { id: link.id },
      data: { clicks: { increment: 1 } }
    });

    const referrer = req.headers.referer || req.headers.referrer;
    const userAgent = req.headers['user-agent'];
    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';

    await prisma.trackingEvent.create({
      data: {
        dashboardId: link.dashboardId,
        eventName: 'utm_click',
        eventData: { shortCode: link.shortCode, fullUrl: link.fullUrl },
        utmSource: link.utmSource,
        utmMedium: link.utmMedium,
        utmCampaign: link.utmCampaign,
        utmContent: link.utmContent,
        utmTerm: link.utmTerm,
        referrer,
        userAgent,
        ip
      }
    });

    res.redirect(302, link.fullUrl);
  } catch (error) {
    next(error);
  }
});

router.get('/:id/stats', async (req, res, next) => {
  try {
    const link = await prisma.uTMLink.findFirst({
      where: { id: req.params.id },
      include: { dashboard: true }
    });

    if (!link) {
      throw new AppError('Link não encontrado', 404);
    }

    if (link.dashboard.userId !== req.user.id) {
      throw new AppError('Acesso negado', 403);
    }

    const clicks = await prisma.trackingEvent.findMany({
      where: {
        dashboardId: link.dashboardId,
        eventName: 'utm_click',
        eventData: { path: ['shortCode'], equals: link.shortCode }
      },
      orderBy: { timestamp: 'desc' }
    });

    const byDay = clicks.reduce((acc, e) => {
      const day = new Date(e.timestamp).toISOString().split('T')[0];
      acc[day] = (acc[day] || 0) + 1;
      return acc;
    }, {});

    const byReferrer = clicks.reduce((acc, e) => {
      if (e.referrer) {
        try {
          const host = new URL(e.referrer).hostname;
          acc[host] = (acc[host] || 0) + 1;
        } catch {
          acc['direct'] = (acc['direct'] || 0) + 1;
        }
      } else {
        acc['direct'] = (acc['direct'] || 0) + 1;
      }
      return acc;
    }, {});

    res.json({
      totalClicks: link.clicks,
      recentClicks: clicks.slice(0, 10),
      byDay,
      byReferrer
    });
  } catch (error) {
    next(error);
  }
});

export default router;