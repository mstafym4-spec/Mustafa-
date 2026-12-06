import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  AdminDashboardPayload,
  AnnouncementItem,
  CommentItem,
  PosterItem,
  PosterTimeframe,
  PublicFeedPayload,
  ReactionType,
  ReportItem,
} from './src/types/majalis';
import { toggleReactionState, validatePosterSubmission } from './src/utils/majalisLogic';

dotenv.config();

interface DatabaseState {
  posters: PosterItem[];
  reports: ReportItem[];
  announcements: AnnouncementItem[];
}

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_FILE = path.resolve(DATA_DIR, 'majalis-db.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

function buildInitialSeedState(): DatabaseState {
  const now = Date.now();
  return {
    posters: [
      {
        id: 'seed-poster-1',
        title: 'المسير الحسيني الموحد في قضاء الكفل',
        location: 'قضاء الكفل - طريق النجف الأشرف',
        timeframe: 'today',
        imageUrl: '/src/assets/images/poster_kifl_procession_1796566843064.jpg',
        authorName: 'موكب أنصار الحسين (ع)',
        status: 'approved',
        createdAt: new Date(now - 25 * 60 * 1000).toISOString(),
        reactions: { like: 18, majroorin: 34 },
        likedBy: [],
        majroorinBy: [],
        comments: [
          {
            id: 'seed-comment-1',
            posterId: 'seed-poster-1',
            authorName: 'أبو علي الحلي',
            text: 'مأجورين ومثابين، نسألكم الدعاء في هذا المسير المبارك.',
            createdAt: new Date(now - 14 * 60 * 1000).toISOString(),
          },
          {
            id: 'seed-comment-2',
            posterId: 'seed-poster-1',
            authorName: 'خادم الكفل',
            text: 'بارك الله في جهود الخدمة والأخوة المنظمين.',
            createdAt: new Date(now - 6 * 60 * 1000).toISOString(),
          },
        ],
      },
      {
        id: 'seed-poster-2',
        title: 'المجلس المركزي الأسبوعي في رحاب الإمام القاسم',
        location: 'ناحية القاسم - الصحن الشريف',
        timeframe: 'week',
        imageUrl: '/src/assets/images/poster_qasim_memorial_1796566842315.jpg',
        authorName: 'هيئة خدمة الإمام القاسم',
        status: 'approved',
        createdAt: new Date(now - 3 * 60 * 60 * 1000).toISOString(),
        reactions: { like: 27, majroorin: 49 },
        likedBy: [],
        majroorinBy: [],
        comments: [
          {
            id: 'seed-comment-3',
            posterId: 'seed-poster-2',
            authorName: 'أبو زهراء البصيري',
            text: 'الموعد الساعة الثامنة مساءً بعد صلاة العشاءين مباشرة.',
            createdAt: new Date(now - 90 * 60 * 1000).toISOString(),
          },
        ],
      },
      {
        id: 'seed-poster-3',
        title: 'ليالي الذكرى والعزاء في قضاء المحاويل',
        location: 'قضاء المحاويل - الحسينية المركزية',
        timeframe: 'upcoming',
        imageUrl: '/src/assets/images/poster_mahawil_gathering_1796566842415.jpg',
        authorName: 'حسينية أهل البيت المركزية',
        status: 'approved',
        createdAt: new Date(now - 9 * 60 * 60 * 1000).toISOString(),
        reactions: { like: 15, majroorin: 29 },
        likedBy: [],
        majroorinBy: [],
        comments: [],
      },
    ],
    reports: [],
    announcements: [
      {
        id: 'ann-1',
        title: 'افتتاح السرادق الموحد لخدمة الزائرين',
        location: 'مركز الحلة - شارع 60 قرب مجسر الثورة',
        dateLabel: 'اليوم · 4:00 عصراً',
        details: 'دعوة عامة لخدام المواكب الحسينية لحضور الاجتماع التنسيقي وتوزيع البوسترات.',
        createdAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 'ann-2',
        title: 'تنويه مواكب قضاء الكفل والمناذرة',
        location: 'قضاء الكفل - الشارع العام',
        dateLabel: 'الجمعة القادمة · 7:30 مساءً',
        details: 'يرجى تثبيت مواعيد المجالس الليلية مبكراً لتنظيم التغطية الإعلامية الموحدة.',
        createdAt: new Date(now - 5 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 'ann-3',
        title: 'مجلس عزاء مركزي لخدام أهل البيت في الهاشمية',
        location: 'قضاء الهاشمية - الجامع الكبير',
        dateLabel: 'الأسبوع القادم · 8:00 مساءً',
        details: 'بمشاركة نخبة من الخطباء والرواديد في محافظة بابل.',
        createdAt: new Date(now - 12 * 60 * 60 * 1000).toISOString(),
      },
    ],
  };
}

function loadDatabase(): DatabaseState {
  if (!fs.existsSync(DB_FILE)) {
    const seeded = buildInitialSeedState();
    saveDatabase(seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseState>;
    return {
      posters: Array.isArray(parsed.posters) ? parsed.posters : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      announcements: Array.isArray(parsed.announcements) ? parsed.announcements : [],
    };
  } catch {
    const seeded = buildInitialSeedState();
    saveDatabase(seeded);
    return seeded;
  }
}

function saveDatabase(state: DatabaseState): void {
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

let db: DatabaseState = loadDatabase();
const sseClients = new Set<Response>();

function broadcastSse(eventName: string, payload: Record<string, unknown>): void {
  const data = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(data);
    } catch {
      sseClients.delete(client);
    }
  }
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function verifyAdminPasscode(inputPasscode: string): boolean {
  const configured = (process.env.ADMIN_PASSCODE || '').trim();
  const expected = configured.length > 0 ? configured : '2002';
  return crypto.timingSafeEqual(sha256Buffer(inputPasscode), sha256Buffer(expected));
}

function createAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + 12 * 60 * 60 * 1000,
      nonce: crypto.randomBytes(8).toString('hex'),
    }),
    'utf8',
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!crypto.timingSafeEqual(sha256Buffer(sig), sha256Buffer(expectedSig))) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'يتطلب تسجيل دخول الإدارة أولاً.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'انتهت صلاحية جلسة الإدارة أو الرمز غير صالح.' });
    return;
  }
  next();
}

function saveBase64Image(dataUrl: string): string {
  const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    throw new Error('صيغة الصورة غير مدعومة. يرجى رفع صورة JPG أو PNG أو WebP.');
  }
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > 6 * 1024 * 1024) {
    throw new Error('حجم الصورة يجب ألا يتجاوز 6 ميجابايت.');
  }
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, fileName);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('مسار حفظ الصورة غير صالح.');
  }
  fs.writeFileSync(targetPath, buffer);
  return `/uploads/${fileName}`;
}

function deleteUploadedFileIfLocal(imageUrl: string): void {
  if (!imageUrl.startsWith('/uploads/')) return;
  const safeName = path.basename(imageUrl);
  const resolved = path.resolve(UPLOADS_DIR, safeName);
  if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
    try {
      fs.unlinkSync(resolved);
    } catch {
      // Ignore file unlink failure
    }
  }
}

function buildPublicFeedPayload(): PublicFeedPayload {
  return {
    posters: db.posters
      .filter((p) => p.status === 'approved')
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    announcements: db.announcements
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
  };
}

function buildAdminDashboardPayload(): AdminDashboardPayload {
  const pendingPosters = db.posters
    .filter((p) => p.status === 'pending')
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const approvedPosters = db.posters
    .filter((p) => p.status === 'approved')
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return {
    pendingPosters,
    approvedPosters,
    reports: db.reports
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    announcements: db.announcements
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Serve uploaded poster images safely
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const safeName = path.basename(String(req.params.filename || ''));
    if (!safeName) {
      res.status(400).end();
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(resolved);
  });

  // Real-time SSE stream
  app.get('/api/events', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write('retry: 3000\n\n');
    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

    sseClients.add(res);
    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  // Public feed
  app.get('/api/feed', (_req: Request, res: Response) => {
    res.json(buildPublicFeedPayload());
  });

  // Submit new poster (goes to admin pending queue)
  app.post('/api/posters', (req: Request, res: Response) => {
    const body = req.body as {
      title?: unknown;
      location?: unknown;
      timeframe?: unknown;
      authorName?: unknown;
      imageDataUrl?: unknown;
    };

    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const location = typeof body.location === 'string' ? body.location.trim() : '';
    const timeframe = typeof body.timeframe === 'string' ? body.timeframe.trim() : '';
    const authorName = typeof body.authorName === 'string' ? body.authorName.trim() : '';
    const imageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl : '';

    if (authorName.length < 2 || authorName.length > 50) {
      res.status(400).json({ error: 'يرجى تسجيل الدخول بالاسم أولاً.' });
      return;
    }

    const validation = validatePosterSubmission({
      title,
      location,
      timeframe,
      hasImage: imageDataUrl.length > 0,
    });
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    let storedImageUrl: string;
    try {
      storedImageUrl = saveBase64Image(imageDataUrl);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'تعذر حفظ الصورة.';
      res.status(400).json({ error: message });
      return;
    }

    const newPoster: PosterItem = {
      id: `poster-${crypto.randomUUID()}`,
      title: title || 'مجلس حسيني في بابل',
      location: location || 'محافظة بابل',
      timeframe: timeframe as PosterTimeframe,
      imageUrl: storedImageUrl,
      authorName,
      status: 'pending',
      createdAt: new Date().toISOString(),
      reactions: { like: 0, majroorin: 0 },
      likedBy: [],
      majroorinBy: [],
      comments: [],
    };

    db.posters.unshift(newPoster);
    saveDatabase(db);
    broadcastSse('admin:notification', {
      type: 'new_pending_poster',
      authorName,
      title: newPoster.title,
      timestamp: Date.now(),
    });

    res.status(201).json({
      ok: true,
      message: 'تم إرسال البوستر إلى قائمة انتظار الإدارة للمراجعة والموافقة.',
      id: newPoster.id,
    });
  });

  // Toggle reaction on an approved poster
  app.post('/api/posters/:id/react', (req: Request, res: Response) => {
    const posterId = String(req.params.id || '');
    const body = req.body as { clientId?: unknown; type?: unknown };
    const clientId = typeof body.clientId === 'string' ? body.clientId.trim() : '';
    const type = body.type === 'like' || body.type === 'majroorin' ? (body.type as ReactionType) : null;

    if (!clientId || !type) {
      res.status(400).json({ error: 'بيانات التفاعل غير مكتملة.' });
      return;
    }

    const index = db.posters.findIndex((p) => p.id === posterId && p.status === 'approved');
    if (index === -1) {
      res.status(404).json({ error: 'البوستر غير موجود.' });
      return;
    }

    const updated = toggleReactionState(db.posters[index], clientId, type);
    db.posters[index] = updated;
    saveDatabase(db);
    broadcastSse('feed:updated', { reason: 'reaction', posterId });
    res.json({ poster: updated });
  });

  // Add comment to an approved poster
  app.post('/api/posters/:id/comments', (req: Request, res: Response) => {
    const posterId = String(req.params.id || '');
    const body = req.body as { authorName?: unknown; text?: unknown };
    const authorName = typeof body.authorName === 'string' ? body.authorName.trim() : '';
    const text = typeof body.text === 'string' ? body.text.trim() : '';

    if (authorName.length < 2 || authorName.length > 50) {
      res.status(400).json({ error: 'يرجى تسجيل الاسم لإضافة تعليق.' });
      return;
    }
    if (text.length < 1 || text.length > 400) {
      res.status(400).json({ error: 'التعليق يجب أن يكون بين 1 و400 حرف.' });
      return;
    }

    const poster = db.posters.find((p) => p.id === posterId && p.status === 'approved');
    if (!poster) {
      res.status(404).json({ error: 'البوستر غير موجود.' });
      return;
    }

    const newComment: CommentItem = {
      id: `comment-${crypto.randomUUID()}`,
      posterId,
      authorName,
      text,
      createdAt: new Date().toISOString(),
    };
    poster.comments.push(newComment);
    saveDatabase(db);
    broadcastSse('feed:updated', { reason: 'comment', posterId });
    res.status(201).json({ comment: newComment, poster });
  });

  // Report inappropriate poster or comment
  app.post('/api/reports', (req: Request, res: Response) => {
    const body = req.body as {
      targetType?: unknown;
      posterId?: unknown;
      commentId?: unknown;
      reporterName?: unknown;
      reason?: unknown;
    };

    const targetType = body.targetType === 'poster' || body.targetType === 'comment' ? body.targetType : null;
    const posterId = typeof body.posterId === 'string' ? body.posterId.trim() : '';
    const commentId = typeof body.commentId === 'string' ? body.commentId.trim() : undefined;
    const reporterName = typeof body.reporterName === 'string' ? body.reporterName.trim() : 'مستخدم';
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';

    if (!targetType || !posterId) {
      res.status(400).json({ error: 'بيانات البلاغ غير صالحة.' });
      return;
    }

    const poster = db.posters.find((p) => p.id === posterId);
    if (!poster) {
      res.status(404).json({ error: 'المنشور المبلغ عنه غير موجود.' });
      return;
    }

    let preview = poster.title || poster.authorName;
    if (targetType === 'comment') {
      const comment = poster.comments.find((c) => c.id === commentId);
      if (!comment) {
        res.status(404).json({ error: 'التعليق المبلغ عنه غير موجود.' });
        return;
      }
      preview = `${comment.authorName}: ${comment.text.slice(0, 80)}`;
    }

    const report: ReportItem = {
      id: `report-${crypto.randomUUID()}`,
      targetType,
      posterId,
      commentId,
      targetPreview: preview,
      reporterName: reporterName.slice(0, 50) || 'خادم',
      reason: reason.slice(0, 200) || 'محتوى غير مناسب',
      createdAt: new Date().toISOString(),
    };

    db.reports.unshift(report);
    saveDatabase(db);
    broadcastSse('admin:notification', {
      type: 'new_report',
      targetType,
      timestamp: Date.now(),
    });
    res.status(201).json({ ok: true, message: 'تم إرسال البلاغ إلى الإدارة للمراجعة.' });
  });

  // Admin authentication
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const body = req.body as { passcode?: unknown };
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (!passcode || !verifyAdminPasscode(passcode)) {
      res.status(401).json({ error: 'الرمز السري غير صحيح.' });
      return;
    }
    const token = createAdminToken();
    res.json({ token, dashboard: buildAdminDashboardPayload() });
  });

  // Protected admin dashboard
  app.get('/api/admin/dashboard', requireAdminAuth, (_req: Request, res: Response) => {
    res.json(buildAdminDashboardPayload());
  });

  // Approve pending poster
  app.post('/api/admin/posters/:id/approve', requireAdminAuth, (req: Request, res: Response) => {
    const posterId = String(req.params.id || '');
    const poster = db.posters.find((p) => p.id === posterId);
    if (!poster) {
      res.status(404).json({ error: 'البوستر غير موجود.' });
      return;
    }
    poster.status = 'approved';
    saveDatabase(db);
    broadcastSse('feed:updated', { reason: 'approved', posterId });
    res.json({ ok: true, dashboard: buildAdminDashboardPayload() });
  });

  // Delete/reject poster (pending or approved)
  app.delete('/api/admin/posters/:id', requireAdminAuth, (req: Request, res: Response) => {
    const posterId = String(req.params.id || '');
    const index = db.posters.findIndex((p) => p.id === posterId);
    if (index === -1) {
      res.status(404).json({ error: 'البوستر غير موجود.' });
      return;
    }
    const [removed] = db.posters.splice(index, 1);
    deleteUploadedFileIfLocal(removed.imageUrl);
    db.reports = db.reports.filter((r) => r.posterId !== posterId);
    saveDatabase(db);
    broadcastSse('feed:updated', { reason: 'poster_deleted', posterId });
    res.json({ ok: true, dashboard: buildAdminDashboardPayload() });
  });

  // Delete inappropriate comment
  app.delete(
    '/api/admin/comments/:posterId/:commentId',
    requireAdminAuth,
    (req: Request, res: Response) => {
      const posterId = String(req.params.posterId || '');
      const commentId = String(req.params.commentId || '');
      const poster = db.posters.find((p) => p.id === posterId);
      if (!poster) {
        res.status(404).json({ error: 'البوستر غير موجود.' });
        return;
      }
      const before = poster.comments.length;
      poster.comments = poster.comments.filter((c) => c.id !== commentId);
      if (poster.comments.length === before) {
        res.status(404).json({ error: 'التعليق غير موجود.' });
        return;
      }
      db.reports = db.reports.filter((r) => r.commentId !== commentId);
      saveDatabase(db);
      broadcastSse('feed:updated', { reason: 'comment_deleted', posterId, commentId });
      res.json({ ok: true, dashboard: buildAdminDashboardPayload() });
    },
  );

  // Dismiss report
  app.post('/api/admin/reports/:id/dismiss', requireAdminAuth, (req: Request, res: Response) => {
    const reportId = String(req.params.id || '');
    db.reports = db.reports.filter((r) => r.id !== reportId);
    saveDatabase(db);
    res.json({ ok: true, dashboard: buildAdminDashboardPayload() });
  });

  // Add Babil important announcement
  app.post('/api/admin/announcements', requireAdminAuth, (req: Request, res: Response) => {
    const body = req.body as {
      title?: unknown;
      location?: unknown;
      dateLabel?: unknown;
      details?: unknown;
    };
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const location = typeof body.location === 'string' ? body.location.trim() : '';
    const dateLabel = typeof body.dateLabel === 'string' ? body.dateLabel.trim() : '';
    const details = typeof body.details === 'string' ? body.details.trim() : '';

    if (title.length < 3 || location.length < 2) {
      res.status(400).json({ error: 'يرجى إدخال عنوان التنويه والموقع في بابل.' });
      return;
    }

    const item: AnnouncementItem = {
      id: `ann-${crypto.randomUUID()}`,
      title: title.slice(0, 100),
      location: location.slice(0, 80),
      dateLabel: dateLabel.slice(0, 60) || 'تحديث عاجل',
      details: details.slice(0, 240),
      createdAt: new Date().toISOString(),
    };
    db.announcements.unshift(item);
    saveDatabase(db);
    broadcastSse('feed:updated', { reason: 'announcement_added' });
    res.status(201).json({ ok: true, dashboard: buildAdminDashboardPayload() });
  });

  // Delete announcement
  app.delete('/api/admin/announcements/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    db.announcements = db.announcements.filter((a) => a.id !== id);
    saveDatabase(db);
    broadcastSse('feed:updated', { reason: 'announcement_deleted' });
    res.json({ ok: true, dashboard: buildAdminDashboardPayload() });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Majalis Babil server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
