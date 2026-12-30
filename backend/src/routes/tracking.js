import express from 'express';
import { z } from 'zod';
import { prisma } from '../index.js';
import { AppError } from '../middleware/errorHandler.js';
import { optionalAuth } from '../middleware/auth.js';

const router = express.Router();

const trackEventSchema = z.object({
  dashboardId: z.string().min(1),
  eventName: z.string().min(1),
  eventData: z.record(z.any()).optional(),
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
  utmCampaign: z.string().optional(),
  utmContent: z.string().optional(),
  utmTerm: z.string().optional()
});

const batchTrackSchema = z.object({
  events: z.array(trackEventSchema).min(1).max(100)
});

router.post('/event', optionalAuth, async (req, res, next) => {
  try {
    const data = trackEventSchema.parse(req.body);

    const dashboard = await prisma.dashboard.findUnique({
      where: { id: data.dashboardId }
    });

    if (!dashboard) {
      throw new AppError('Dashboard não encontrado', 404);
    }

    const referrer = req.headers.referer || req.headers.referrer;
    const userAgent = req.headers['user-agent'];
    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';

    const event = await prisma.trackingEvent.create({
      data: {
        dashboardId: data.dashboardId,
        eventName: data.eventName,
        eventData: data.eventData,
        utmSource: data.utmSource,
        utmMedium: data.utmMedium,
        utmCampaign: data.utmCampaign,
        utmContent: data.utmContent,
        utmTerm: data.utmTerm,
        referrer,
        userAgent,
        ip
      }
    });

    res.status(201).json({ event });
  } catch (error) {
    next(error);
  }
});

router.post('/batch', optionalAuth, async (req, res, next) => {
  try {
    const data = batchTrackSchema.parse(req.body);

    const dashboardIds = [...new Set(data.events.map(e => e.dashboardId))];
    const dashboards = await prisma.dashboard.findMany({
      where: { id: { in: dashboardIds } }
    });

    if (dashboards.length !== dashboardIds.length) {
      throw new AppError('Um ou mais dashboards não encontrados', 404);
    }

    const referrer = req.headers.referer || req.headers.referrer;
    const userAgent = req.headers['user-agent'];
    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';

    const events = await prisma.trackingEvent.createMany({
      data: data.events.map(e => ({
        ...e,
        referrer,
        userAgent,
        ip
      })),
      skipDuplicates: true
    });

    res.status(201).json({ count: events.count });
  } catch (error) {
    next(error);
  }
});

router.get('/events', async (req, res, next) => {
  try {
    const { dashboardId, eventName, startDate, endDate, limit = '100', offset = '0' } = req.query;

    if (!dashboardId) {
      throw new AppError('dashboardId é obrigatório', 400);
    }

    const dashboard = await prisma.dashboard.findFirst({
      where: { id: dashboardId, userId: req.user.id }
    });

    if (!dashboard) {
      throw new AppError('Dashboard não encontrado', 404);
    }

    const where = { dashboardId };
    if (eventName) where.eventName = eventName;
    if (startDate || endDate) {
      where.timestamp = {};
      if (startDate) where.timestamp.gte = new Date(startDate);
      if (endDate) where.timestamp.lte = new Date(endDate);
    }

    const [events, total] = await Promise.all([
      prisma.trackingEvent.findMany({
        where,
        orderBy: { timestamp: 'desc' },
        take: parseInt(limit),
        skip: parseInt(offset)
      }),
      prisma.trackingEvent.count({ where })
    ]);

    res.json({ events, total });
  } catch (error) {
    next(error);
  }
});

router.get('/stats', async (req, res, next) => {
  try {
    const { dashboardId, startDate, endDate } = req.query;

    if (!dashboardId) {
      throw new AppError('dashboardId é obrigatório', 400);
    }

    const dashboard = await prisma.dashboard.findFirst({
      where: { id: dashboardId, userId: req.user.id }
    });

    if (!dashboard) {
      throw new AppError('Dashboard não encontrado', 404);
    }

    const where = { dashboardId };
    if (startDate || endDate) {
      where.timestamp = {};
      if (startDate) where.timestamp.gte = new Date(startDate);
      if (endDate) where.timestamp.lte = new Date(endDate);
    }

    const events = await prisma.trackingEvent.findMany({ where });

    const byEvent = events.reduce((acc, e) => {
      acc[e.eventName] = (acc[e.eventName] || 0) + 1;
      return acc;
    }, {});

    const byUtmSource = events.reduce((acc, e) => {
      if (e.utmSource) acc[e.utmSource] = (acc[e.utmSource] || 0) + 1;
      return acc;
    }, {});

    const byUtmMedium = events.reduce((acc, e) => {
      if (e.utmMedium) acc[e.utmMedium] = (acc[e.utmMedium] || 0) + 1;
      return acc;
    }, {});

    const byUtmCampaign = events.reduce((acc, e) => {
      if (e.utmCampaign) acc[e.utmCampaign] = (acc[e.utmCampaign] || 0) + 1;
      return acc;
    }, {});

    const byHour = events.reduce((acc, e) => {
      const hour = new Date(e.timestamp).getHours();
      acc[hour] = (acc[hour] || 0) + 1;
      return acc;
    }, {});

    const byDay = events.reduce((acc, e) => {
      const day = new Date(e.timestamp).toISOString().split('T')[0];
      acc[day] = (acc[day] || 0) + 1;
      return acc;
    }, {});

    res.json({
      total: events.length,
      byEvent,
      byUtmSource,
      byUtmMedium,
      byUtmCampaign,
      byHour,
      byDay
    });
  } catch (error) {
    next(error);
  }
});

router.get('/realtime', async (req, res, next) => {
  try {
    const { dashboardId } = req.query;

    if (!dashboardId) {
      throw new AppError('dashboardId é obrigatório', 400);
    }

    const dashboard = await prisma.dashboard.findFirst({
      where: { id: dashboardId, userId: req.user.id }
    });

    if (!dashboard) {
      throw new AppError('Dashboard não encontrado', 404);
    }

    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

    const recentEvents = await prisma.trackingEvent.findMany({
      where: {
        dashboardId,
        timestamp: { gte: fiveMinutesAgo }
      },
      orderBy: { timestamp: 'desc' },
      take: 50
    });

    const activeUsers = new Set(recentEvents.map(e => e.ip)).size;

    res.json({
      activeUsers,
      eventsLast5Min: recentEvents.length,
      recentEvents: recentEvents.slice(0, 10)
    });
  } catch (error) {
    next(error);
  }
});

export default router;