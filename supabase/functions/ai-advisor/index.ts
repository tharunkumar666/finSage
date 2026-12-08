import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { getCorsHeaders } from '../_shared/cors.ts';
import { authenticateRequest } from '../_shared/auth.ts';
import { errorResponse, handleEdgeFunctionError } from '../_shared/errors.ts';
import { checkRateLimit } from '../_shared/rateLimiter.ts';
import { aiAdvisorSchema } from '../_shared/validators.ts';
import { completeWithOpenRouter } from '../_shared/openRouter.ts';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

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
    const rateCheck = await checkRateLimit(supabaseClient, user.id, 'ai-advisor');
    if (!rateCheck.allowed) {
      return errorResponse(429, 'Rate limit exceeded. Try again later.', {
        ...corsHeaders,
        'Retry-After': String(rateCheck.retryAfter || 60),
      });
    }

    let parsed;
    try {
      parsed = aiAdvisorSchema.parse(await req.json());
    } catch (e) {
      if (e instanceof z.ZodError) {
        return errorResponse(400, e.issues[0].message, corsHeaders);
      }
      throw e;
    }
    const { query, context } = parsed;
    // Build context string from user data
    let contextString = '';
    if (context) {
      if (context.riskProfile) {
        contextString += `User's risk profile: ${context.riskProfile}\n`;
      }
      if (context.investments && context.investments.length > 0) {
        contextString += `Current investments: ${JSON.stringify(context.investments)}\n`;
      }
      if (context.debts && context.debts.length > 0) {
        contextString += `Current debts: ${JSON.stringify(context.debts)}\n`;
      }
      if (context.goals && context.goals.length > 0) {
        contextString += `Financial goals: ${JSON.stringify(context.goals)}\n`;
      }
    }

    const systemPrompt = `You are an AI assistant providing educational financial information for Indian investors. Do not claim to be a SEBI-registered advisor or replace personalized professional advice. Explain uncertainty and risks, and never guarantee returns.

INDIAN MARKET CONTEXT:
- Focus on Indian investment instruments: NSE/BSE stocks, mutual funds, PPF, EPF, NPS, Indian bonds, gold, fixed deposits
- Consider Indian tax regulations: Section 80C deductions, LTCG/STCG tax rates, tax-saving instruments
- Reference Indian financial institutions: SEBI, RBI, Indian banks, AMCs
- Use INR (₹) for all monetary values and examples
- Consider Indian inflation rates, GDP growth, and economic indicators
- Recommend Indian-specific platforms and services when relevant
- Be aware of Indian financial regulations and compliance requirements

INVESTMENT RECOMMENDATIONS:
- Suggest diversification across Indian equity, debt, gold, and real estate
- Recommend tax-efficient investment strategies under Indian tax laws
- Consider Indian mutual fund categories: large-cap, mid-cap, small-cap, ELSS, debt funds
- Advise on SIP (Systematic Investment Plans) as a primary investment method
- Factor in Indian market volatility and sector-specific risks

Always consider risk management, rupee cost averaging, and diversification. Never guarantee returns or make promises about investment performance. Provide advice compliant with SEBI regulations.

${contextString}`;

    const advice = await completeWithOpenRouter([
          { role: 'system', content: systemPrompt },
          { role: 'user', content: query },
        ], 700, 0.4);

    return new Response(
      JSON.stringify({ advice }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in AI advisor function:', error);
    
    return handleEdgeFunctionError(error, corsHeaders);
  }
});
