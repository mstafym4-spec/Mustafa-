import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildShareLinks,
  filterPostersByTimeframe,
  formatRelativeArabicTime,
  toggleReactionState,
  validatePosterSubmission,
  validateServantLogin,
} from './majalisLogic';
import type { PosterItem } from '../types/majalis';

const samplePosters: PosterItem[] = [
  {
    id: 'p1',
    title: 'مجلس العزاء المركزي',
    location: 'الحلة - حي الجمعية',
    timeframe: 'today',
    imageUrl: '/src/assets/images/p1.jpg',
    authorName: 'خادم الحسين أبو علي',
    status: 'approved',
    createdAt: '2026-12-06T10:00:00.000Z',
    reactions: { like: 2, majroorin: 1 },
    likedBy: ['c1', 'c2'],
    majroorinBy: ['c1'],
    comments: [],
  },
  {
    id: 'p2',
    title: 'موكب شباب الكفل',
    location: 'قضاء الكفل',
    timeframe: 'week',
    imageUrl: '/src/assets/images/p2.jpg',
    authorName: 'أبو زهراء',
    status: 'approved',
    createdAt: '2026-12-06T11:00:00.000Z',
    reactions: { like: 0, majroorin: 0 },
    likedBy: [],
    majroorinBy: [],
    comments: [],
  },
  {
    id: 'p3',
    title: 'بوستر قيد المراجعة',
    location: 'القاسم',
    timeframe: 'today',
    imageUrl: '/src/assets/images/p3.jpg',
    authorName: 'مؤمل',
    status: 'pending',
    createdAt: '2026-12-06T12:00:00.000Z',
    reactions: { like: 0, majroorin: 0 },
    likedBy: [],
    majroorinBy: [],
    comments: [],
  },
];

test('validateServantLogin requires both non-empty name and salawat confirmation', () => {
  assert.equal(validateServantLogin('', true).valid, false);
  assert.equal(validateServantLogin('أ', true).valid, false);
  assert.equal(validateServantLogin('أبو علي', false).valid, false);
  const ok = validateServantLogin('  أبو   علي الحلي  ', true);
  assert.equal(ok.valid, true);
  assert.equal(ok.normalizedName, 'أبو علي الحلي');
});

test('filterPostersByTimeframe excludes pending posters and filters by timeframe and search', () => {
  const allApproved = filterPostersByTimeframe(samplePosters, 'all');
  assert.equal(allApproved.length, 2);
  assert.equal(allApproved[0].id, 'p2');

  const todayOnly = filterPostersByTimeframe(samplePosters, 'today');
  assert.equal(todayOnly.length, 1);
  assert.equal(todayOnly[0].id, 'p1');

  const searchKifl = filterPostersByTimeframe(samplePosters, 'all', 'الكفل');
  assert.equal(searchKifl.length, 1);
  assert.equal(searchKifl[0].id, 'p2');
});

test('toggleReactionState increments and decrements without duplicates', () => {
  const afterAdd = toggleReactionState(samplePosters[1], 'client-9', 'majroorin');
  assert.equal(afterAdd.reactions.majroorin, 1);
  assert.deepEqual(afterAdd.majroorinBy, ['client-9']);

  const afterRemove = toggleReactionState(afterAdd, 'client-9', 'majroorin');
  assert.equal(afterRemove.reactions.majroorin, 0);
  assert.deepEqual(afterRemove.majroorinBy, []);
});

test('formatRelativeArabicTime renders natural Arabic time strings', () => {
  const now = new Date('2026-12-06T12:00:00.000Z').getTime();
  assert.equal(formatRelativeArabicTime('2026-12-06T11:59:40.000Z', now), 'الآن');
  assert.equal(formatRelativeArabicTime('2026-12-06T11:55:00.000Z', now), 'منذ 5 دقائق');
  assert.equal(formatRelativeArabicTime('2026-12-06T10:00:00.000Z', now), 'منذ ساعتين');
});

test('validatePosterSubmission requires image and valid timeframe', () => {
  assert.equal(
    validatePosterSubmission({ title: 'مجلس', location: 'الحلة', timeframe: 'today', hasImage: false }).valid,
    false,
  );
  assert.equal(
    validatePosterSubmission({ title: 'مجلس', location: 'الحلة', timeframe: 'invalid', hasImage: true }).valid,
    false,
  );
  assert.equal(
    validatePosterSubmission({ title: 'مجلس', location: 'الحلة', timeframe: 'upcoming', hasImage: true }).valid,
    true,
  );
});

test('buildShareLinks creates WhatsApp and Telegram URLs with poster metadata', () => {
  const links = buildShareLinks(
    { title: 'مجلس الحلة', location: 'الحلة', timeframe: 'today' },
    'https://example.com/?poster=p1',
  );
  assert.ok(links.whatsappUrl.startsWith('https://wa.me/?text='));
  assert.ok(links.telegramUrl.startsWith('https://t.me/share/url?url='));
});
