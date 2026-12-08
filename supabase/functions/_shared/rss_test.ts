import { parseRss } from './rss.ts';

Deno.test('parseRss normalizes a Yahoo Finance RSS item', () => {
  const items = parseRss(`<?xml version="1.0"?>
    <rss><channel><item>
      <title>Banking &amp; markets</title>
      <link>https://finance.yahoo.com/news/market-update</link>
      <source>Yahoo Finance</source>
      <pubDate>Mon, 07 Dec 2026 10:00:00 GMT</pubDate>
      <description>&lt;p&gt;Stocks moved higher.&lt;/p&gt;</description>
    </item></channel></rss>`, 'yahoo_finance', 'HDFCBANK.NS');

  if (items.length !== 1) throw new Error('expected one RSS item');
  if (items[0].title !== 'Banking & markets') throw new Error('title entities were not decoded');
  if (items[0].summary !== 'Stocks moved higher.') throw new Error('description markup was not removed');
  if (items[0].symbol !== 'HDFCBANK.NS') throw new Error('ticker was not attached');
});

Deno.test('parseRss discards non-HTTPS and unapproved article links', () => {
  const items = parseRss(`<rss><channel>
    <item><title>Unsafe</title><link>javascript:alert(1)</link></item>
    <item><title>External host</title><link>https://attacker.example/news</link></item>
  </channel></rss>`, 'google_news', null);

  if (items.length !== 0) throw new Error('unapproved article URLs must be discarded');
});

Deno.test('parseRss rejects document type declarations', () => {
  try {
    parseRss('<!DOCTYPE rss [<!ENTITY x "bad">]><rss/>', 'google_news', null);
  } catch {
    return;
  }
  throw new Error('document type declarations must be rejected');
});
