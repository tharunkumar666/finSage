import { XMLParser } from 'npm:fast-xml-parser@4.5.3';

export interface FeedItem {
  source: 'google_news' | 'yahoo_finance';
  symbol: string | null;
  title: string;
  publisher: string | null;
  article_url: string;
  published_at: string | null;
  summary: string | null;
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  processEntities: false,
  trimValues: true,
});

function asText(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (typeof value === 'object' && value !== null && '#text' in value) {
    return String((value as { '#text': unknown })['#text'] ?? '');
  }
  return '';
}

function decodeEntities(value: string): string {
  return value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (entity, code: string) => {
    if (code.startsWith('#')) {
      const isHex = code.toLowerCase().startsWith('#x');
      const point = parseInt(code.slice(isHex ? 2 : 1), isHex ? 16 : 10);
      if (!Number.isInteger(point) || point < 0 || point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff)) return entity;
      return String.fromCodePoint(point);
    }
    return ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" } as Record<string, string>)[code.toLowerCase()] ?? entity;
  });
}

function cleanText(value: unknown, maxLength: number): string {
  return decodeEntities(asText(value))
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function validArticleUrl(value: unknown): string | null {
  try {
    const url = new URL(asText(value));
    if (url.protocol !== 'https:' || !['news.google.com', 'finance.yahoo.com'].includes(url.hostname)) return null;
    return url.toString().slice(0, 2048);
  } catch {
    return null;
  }
}

export function parseRss(xml: string, source: FeedItem['source'], symbol: string | null): FeedItem[] {
  if (xml.length > 1_000_000 || /<!DOCTYPE|<!ENTITY/i.test(xml)) {
    throw new Error('RSS feed is too large or contains a document type declaration');
  }

  const document = parser.parse(xml);
  const rawItems = document?.rss?.channel?.item ?? [];
  const items = Array.isArray(rawItems) ? rawItems : [rawItems];

  return items.slice(0, 25).flatMap((item: Record<string, unknown>) => {
    const title = cleanText(item.title, 300);
    const articleUrl = validArticleUrl(item.link);
    if (!title || !articleUrl) return [];

    const date = Date.parse(asText(item.pubDate));
    return [{
      source,
      symbol,
      title,
      publisher: cleanText(item.source, 120) || null,
      article_url: articleUrl,
      published_at: Number.isNaN(date) ? null : new Date(date).toISOString(),
      summary: cleanText(item.description, 500) || null,
    }];
  });
}
