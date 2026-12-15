import { expect, it } from 'vitest';
import { mergeQuotes } from '../../scripts/merge-quotes.js';

const existing = [
  { id: 'TN-0001', type: 'TUC_NGU', lang: 'vi', text: 'Có công mài sắt, có ngày nên kim.', author: null, source: 'Tục ngữ Việt Nam', license: 'public-domain' }
];

it('assigns sequential IDs per prefix and skips NFC/NFD duplicates', () => {
  const incoming = [
    { type: 'TUC_NGU', lang: 'vi', text: 'Có công mài sắt, có ngày nên kim.'.normalize('NFD'), author: null, source: 'Tục ngữ Việt Nam', license: 'public-domain' },
    { type: 'QUOTE', lang: 'en', text: 'Waste no more time arguing about what a good man should be. Be one.', author: 'Marcus Aurelius', source: 'Meditations', license: 'public-domain' }
  ];
  const result = mergeQuotes(existing, incoming);
  expect(result.errors).toEqual([]);
  expect(result.addedCount).toBe(1);
  expect(result.skippedDuplicates).toBe(1);
  expect(result.merged.find(e => e.lang === 'en').id).toBe('QT-0001');
});

it('continues from the highest existing ID per prefix and deduplicates within incoming drafts', () => {
  const base = [
    ...existing,
    { id: 'QT-0003', type: 'QUOTE', lang: 'en', text: 'Know thyself.', author: 'Socrates', source: 'Classical Greece', license: 'public-domain' },
    { id: 'CD-0002', type: 'CA_DAO', lang: 'vi', text: 'Nhiễu điều phủ lấy giá gương, người trong một nước phải thương nhau cùng.', author: null, source: 'Ca dao Việt Nam', license: 'public-domain' }
  ];
  const incoming = [
    { type: 'QUOTE', lang: 'en', text: '  KNOW   THYSELF. ', author: 'Socrates', source: 'Classical Greece', license: 'public-domain' },
    { type: 'QUOTE', lang: 'en', text: 'The obstacle is the way.', author: 'Marcus Aurelius', source: 'Meditations', license: 'public-domain' },
    { type: 'QUOTE', lang: 'en', text: 'The obstacle is the way.'.normalize('NFD'), author: 'Marcus Aurelius', source: 'Meditations', license: 'public-domain' },
    { type: 'CA_DAO', lang: 'vi', text: 'Bầu ơi thương lấy bí cùng, tuy rằng khác giống nhưng chung một giàn.', author: null, source: 'Ca dao Việt Nam', license: 'public-domain' }
  ];
  const result = mergeQuotes(base, incoming);
  expect(result.errors).toEqual([]);
  expect(result.addedCount).toBe(2);
  expect(result.skippedDuplicates).toBe(2);
  expect(result.merged.map(e => e.id)).toEqual(['TN-0001', 'QT-0003', 'CD-0002', 'QT-0004', 'CD-0003']);
});

it('returns validation errors for unsupported licenses or missing QUOTE authors', () => {
  const incoming = [
    { type: 'QUOTE', lang: 'en', text: 'Peace is every step.', author: 'Thich Nhat Hanh', source: 'Commercial Book', license: 'proprietary' },
    { type: 'QUOTE', lang: 'en', text: 'Silence is a source of great strength.', author: null, source: 'Tao Te Ching', license: 'public-domain' }
  ];
  const result = mergeQuotes(existing, incoming);
  expect(result.errors.length).toBeGreaterThan(0);
  expect(result.errors.join(' ')).toMatch(/supported license/);
  expect(result.errors.join(' ')).toMatch(/valid author/);
});

it('rejects duplicate explicit IDs and oversized meanings via validateDataset', () => {
  const incoming = [
    { id: 'TN-0001', type: 'TUC_NGU', lang: 'vi', text: 'Uống nước nhớ nguồn.', author: null, source: 'Tục ngữ Việt Nam', license: 'public-domain', meaning: 'x'.repeat(201) }
  ];
  const result = mergeQuotes(existing, incoming);
  expect(result.errors.join(' ')).toMatch(/duplicate id/);
  expect(result.errors.join(' ')).toMatch(/invalid meaning/);
});

it('assigns sequential ID when draft has empty id and does not mutate inputs', () => {
  const baseSnapshot = structuredClone(existing);
  const incoming = [
    { id: '', type: 'TUC_NGU', lang: 'vi', text: 'Đói cho sạch, rách cho thơm.', author: null, source: 'Tục ngữ Việt Nam', license: 'public-domain' }
  ];
  const incomingSnapshot = structuredClone(incoming);
  const result = mergeQuotes(existing, incoming);
  expect(result.errors).toEqual([]);
  expect(result.addedCount).toBe(1);
  expect(result.merged[1].id).toBe('TN-0002');
  expect(existing).toEqual(baseSnapshot);
  expect(incoming).toEqual(incomingSnapshot);
});

it('reserves explicit IDs present in incoming drafts before auto-assigning IDs', () => {
  const incoming = [
    { type: 'QUOTE', lang: 'en', text: 'First auto-assigned quote skips past explicit incoming IDs.', author: 'Marcus Aurelius', source: 'Meditations', license: 'public-domain' },
    { id: 'QT-0005', type: 'QUOTE', lang: 'en', text: 'Explicitly numbered incoming quote.', author: 'Seneca', source: 'Moral Letters to Lucilius', license: 'public-domain' },
    { type: 'QUOTE', lang: 'en', text: 'Second auto-assigned quote continues sequentially.', author: 'Epictetus', source: 'Enchiridion', license: 'public-domain' }
  ];
  const result = mergeQuotes(existing, incoming);
  expect(result.errors).toEqual([]);
  expect(result.addedCount).toBe(3);
  expect(result.merged.slice(1).map(e => e.id)).toEqual(['QT-0006', 'QT-0005', 'QT-0007']);
});
