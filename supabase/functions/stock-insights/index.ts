import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { getCorsHeaders } from '../_shared/cors.ts';
import { authenticateRequest } from '../_shared/auth.ts';
import { errorResponse, handleEdgeFunctionError } from '../_shared/errors.ts';
import { checkRateLimit } from '../_shared/rateLimiter.ts';
import { stockInsightsSchema } from '../_shared/validators.ts';
import { completeWithOpenRouter } from '../_shared/openRouter.ts';
import { createRupeeRates } from '../_shared/quotes.ts';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

// Popular Indian stock symbols mapping for validation
const INDIAN_STOCK_SUFFIXES = ['.NS', '.BO'];
const POPULAR_INDIAN_STOCKS: Record<string, { name: string; exchange: string }> = {
  'RELIANCE.NS': { name: 'Reliance Industries Ltd', exchange: 'NSE' },
  'TCS.NS': { name: 'Tata Consultancy Services Ltd', exchange: 'NSE' },
  'INFY.NS': { name: 'Infosys Ltd', exchange: 'NSE' },
  'HDFCBANK.NS': { name: 'HDFC Bank Ltd', exchange: 'NSE' },
  'ICICIBANK.NS': { name: 'ICICI Bank Ltd', exchange: 'NSE' },
  'HINDUNILVR.NS': { name: 'Hindustan Unilever Ltd', exchange: 'NSE' },
  'SBIN.NS': { name: 'State Bank of India', exchange: 'NSE' },
  'BHARTIARTL.NS': { name: 'Bharti Airtel Ltd', exchange: 'NSE' },
  'ITC.NS': { name: 'ITC Ltd', exchange: 'NSE' },
  'KOTAKBANK.NS': { name: 'Kotak Mahindra Bank Ltd', exchange: 'NSE' },
  'LT.NS': { name: 'Larsen & Toubro Ltd', exchange: 'NSE' },
  'HCLTECH.NS': { name: 'HCL Technologies Ltd', exchange: 'NSE' },
  'AXISBANK.NS': { name: 'Axis Bank Ltd', exchange: 'NSE' },
  'WIPRO.NS': { name: 'Wipro Ltd', exchange: 'NSE' },
  'BAJFINANCE.NS': { name: 'Bajaj Finance Ltd', exchange: 'NSE' },
  'MARUTI.NS': { name: 'Maruti Suzuki India Ltd', exchange: 'NSE' },
  'TATAMOTORS.NS': { name: 'Tata Motors Ltd', exchange: 'NSE' },
  'SUNPHARMA.NS': { name: 'Sun Pharmaceutical Industries Ltd', exchange: 'NSE' },
  'TITAN.NS': { name: 'Titan Company Ltd', exchange: 'NSE' },
  'ADANIENT.NS': { name: 'Adani Enterprises Ltd', exchange: 'NSE' },
  'TATASTEEL.NS': { name: 'Tata Steel Ltd', exchange: 'NSE' },
  'POWERGRID.NS': { name: 'Power Grid Corporation of India Ltd', exchange: 'NSE' },
  'NTPC.NS': { name: 'NTPC Ltd', exchange: 'NSE' },
  'ONGC.NS': { name: 'Oil & Natural Gas Corporation Ltd', exchange: 'NSE' },
  'ASIANPAINT.NS': { name: 'Asian Paints Ltd', exchange: 'NSE' },
};

async function fetchStockData(symbol: string) {
  const symbolsToTry = [symbol];
  if (!symbol.includes('.')) {
    symbolsToTry.push(`${symbol}.NS`, `${symbol}.BO`);
  }

  for (const sym of symbolsToTry) {
    try {
      const stockUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=1d&range=5d`;
      const stockResponse = await fetch(stockUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
      });

      if (stockResponse.ok) {
        const stockData = await stockResponse.json();
        const result = stockData.chart?.result?.[0];
        if (result && result.meta) {
          return { result, queriedSymbol: sym };
        }
      }
    } catch (e) {
      console.error(`Failed to fetch ${sym}:`, e);
    }
  }
  return null;
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const contentLength = parseInt(req.headers.get('Content-Length') || '0', 10);
    if (contentLength > 10240) {
      return errorResponse(413, 'Request too large', corsHeaders);
    }

    const { user, supabaseClient } = await authenticateRequest(req);

    // Rate limit check
    const rateCheck = await checkRateLimit(supabaseClient, user.id, 'stock-insights');
    if (!rateCheck.allowed) {
      return errorResponse(429, 'Rate limit exceeded. Try again later.', {
        ...corsHeaders,
        'Retry-After': String(rateCheck.retryAfter || 60),
      });
    }

    let parsed;
    try {
      parsed = stockInsightsSchema.parse(await req.json());
    } catch (e) {
      if (e instanceof z.ZodError) {
        return errorResponse(400, e.issues[0].message, corsHeaders);
      }
      throw e;
    }
    const { symbol, action, userBudget } = parsed;

    // Fetch stock data with fallback symbol resolution
    const stockResult = await fetchStockData(symbol.toUpperCase());

    if (!stockResult) {
      return errorResponse(400, `Stock symbol "${symbol}" not found. Add the exchange ending used by Yahoo Finance, such as TCS.NS (India), HSBA.L (London), 7203.T (Tokyo) or SAP.DE (Germany). US stocks need no ending.`, corsHeaders);
    }

    const { result, queriedSymbol } = stockResult;
    const meta = result.meta;
    
    const currentPrice = meta.regularMarketPrice;
    const previousClose = meta.previousClose || meta.chartPreviousClose;
    const priceChange = currentPrice - previousClose;
    const priceChangePercent = previousClose ? (priceChange / previousClose) * 100 : 0;
    const currency = meta.currency || 'INR';
    const exchangeName = meta.exchangeName || 'NSE';
    const longName = meta.longName || POPULAR_INDIAN_STOCKS[queriedSymbol]?.name || queriedSymbol.replace('.NS', '').replace('.BO', '');
    const shortName = meta.shortName || longName;

    // If only validation is requested
    if (action === 'validate') {
      return new Response(
        JSON.stringify({ 
          isValid: true,
          symbol: queriedSymbol,
          shortName,
          name: longName,
          exchange: exchangeName
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // FinSage keeps every amount in rupees, so convert quotes from other exchanges.
    const rupeeRate = await createRupeeRates()(currency);
    if (rupeeRate === null) {
      return errorResponse(502, `The ${currency} to rupee rate is unavailable. Try again shortly.`, corsHeaders);
    }
    const inRupees = (value: number) => Math.round(value * rupeeRate * 100) / 100;
    const rupeeQuote = {
      currentPrice: inRupees(currentPrice),
      previousClose: inRupees(previousClose),
      priceChange: inRupees(priceChange),
      priceChangePercent,
      currency: 'INR',
      quotedPrice: currentPrice,
      quotedCurrency: currency,
    };

    // If only price is requested
    if (action === 'price') {
      return new Response(
        JSON.stringify({ 
          isValid: true,
          symbol: queriedSymbol,
          shortName,
          ...rupeeQuote,
          name: longName,
          exchange: exchangeName
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get AI insights using OpenRouter's free model router.
    const marketCap = meta.marketCap;
    const fiftyTwoWeekHigh = meta.fiftyTwoWeekHigh;
    const fiftyTwoWeekLow = meta.fiftyTwoWeekLow;

    const aiPrompt = `Write educational research notes about this stock using only the supplied data:

Stock: ${longName} (${queriedSymbol})
Short Name: ${shortName}
Exchange: ${exchangeName}
Current Price: ${currency} ${currentPrice}
Previous Close: ${currency} ${previousClose}
Price Change: ${priceChangePercent.toFixed(2)}%
Currency: ${currency}
${marketCap ? `Market Cap: ${currency} ${marketCap}` : ''}
${fiftyTwoWeekHigh ? `52 Week High: ${currency} ${fiftyTwoWeekHigh}` : ''}
${fiftyTwoWeekLow ? `52 Week Low: ${currency} ${fiftyTwoWeekLow}` : ''}
${userBudget ? `User-entered budget for a simple share-count calculation: INR ${userBudget} (one share is about INR ${rupeeQuote.currentPrice})` : ''}

Provide a concise analysis (max 200 words) covering:
1. Brief company overview (what the company does)
2. The supplied price movement and where it sits in the supplied 52-week range
3. Key risks and factors to research further
4. If a budget is supplied, explain only the arithmetic share count shown by the app, before taxes and fees

Do not recommend buying, selling, or holding, predict returns, or decide whether the stock is suitable for this user. Explain that quotes can be delayed and keep all amounts in the supplied currency.`;

    const insights = await completeWithOpenRouter([
          { role: 'system', content: 'You provide neutral, educational company research notes from supplied data. Never tell the user to buy, sell, or hold, predict returns, or make personalized suitability decisions. Explain data limits, mention the full name and ticker, and use the supplied currency.' },
          { role: 'user', content: aiPrompt },
        ], 600, 0.7);

    // Calculate affordability
    let canInvest = true;
    let affordableShares = 0;
    if (userBudget && userBudget > 0) {
      canInvest = userBudget >= rupeeQuote.currentPrice;
      affordableShares = Math.floor(userBudget / rupeeQuote.currentPrice);
    }

    const responseData = {
      isValid: true,
      symbol: queriedSymbol,
      shortName,
      name: longName,
      exchange: exchangeName,
      ...rupeeQuote,
      marketCap: marketCap && inRupees(marketCap),
      fiftyTwoWeekHigh: fiftyTwoWeekHigh && inRupees(fiftyTwoWeekHigh),
      fiftyTwoWeekLow: fiftyTwoWeekLow && inRupees(fiftyTwoWeekLow),
      insights,
      canInvest,
      affordableShares,
      userBudget
    };

    return new Response(
      JSON.stringify(responseData),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in stock-insights:', error);
    return handleEdgeFunctionError(error, corsHeaders);
  }
});
