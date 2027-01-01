// InstaFinder AI types, answered by supabase/functions/insta-finder (INSTA_API_TYPES there).
const INSTA_API_URL = 'https://snxhsboboatjywgwdeds.supabase.co/functions/v1/insta-finder';
const INSTA_API_TYPES = [
  'instagram_profile_to_email', 'instagram_profile_to_phone', 'lead_full_name_to_instagram_url',
  'instagram_profile_to_followers', 'instagram_profile_to_following', 'instagram_post_to_likers',
  'instagram_post_to_commenters', 'instagram_hashtag_to_accounts', 'instagram_keyword_to_accounts',
  'instagram_export_status', 'phone_to_instagram_url',
  'instagram_niche_to_influencers', 'instagram_profile_to_reels'  // 1 Jan 2027
];

// Cloudflare worker "linkedfinderapiaccess" — serves https://api.linkfinderai.com
// Master copy. The live copy is edited in the Cloudflare dashboard (the MCP
// connector can read workers but cannot deploy them). See README.md.
//
// 9 Dec 2026 — two fixes, nothing else changed:
//   1. Sync path: `text` was declared inside a try block and read outside it, so
//      every 401/403 from n8n (bad key, out of credits) became
//      500 "text is not defined". The caller now gets n8n's real status and body.
//   2. Async path (linkedin_profile_to_linkedin_info): the hand-off response was
//      ignored, so a key that n8n refused left the job "processing" until it
//      expired. A refused hand-off (4xx/5xx) is now written to the job record.
//   3. An out-of-credits refusal also carries `upgrade_url` (the plan picker).

export default {
  async fetch(request, env, ctx) {
    const allowedOrigin = '*';
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': allowedOrigin,
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        },
      });
    }

    // ---- GET /status/:job_id — poll for async job results ----
    if (url.pathname.startsWith('/status/') && request.method === 'GET') {
      if (!env.jobs_kv) {
        return jsonResponse({ error: 'Configuration error', message: 'JOBS_KV binding is not configured.' }, 500, allowedOrigin);
      }
      const jobId = url.pathname.split('/status/')[1];
      if (!jobId) {
        return jsonResponse({ error: 'Missing job_id' }, 400, allowedOrigin);
      }
      const stored = await env.jobs_kv.get(jobId);
      if (!stored) {
        return jsonResponse({ error: 'Job not found or expired' }, 404, allowedOrigin);
      }
      return jsonResponse(JSON.parse(stored), 200, allowedOrigin);
    }

    // ---- POST /webhook/complete/:job_id — n8n calls this when a job is done ----
    if (url.pathname.startsWith('/webhook/complete/') && request.method === 'POST') {
      if (!env.jobs_kv) {
        return jsonResponse({ error: 'Configuration error', message: 'JOBS_KV binding is not configured.' }, 500, allowedOrigin);
      }

      const jobId = url.pathname.split('/webhook/complete/')[1];
      if (!jobId) {
        return jsonResponse({ error: 'Missing job_id' }, 400, allowedOrigin);
      }

      const callbackSecret = request.headers.get('X-Callback-Secret');
      if (!env.CALLBACK_SECRET || callbackSecret !== env.CALLBACK_SECRET) {
        return jsonResponse({ error: 'Unauthorized' }, 401, allowedOrigin);
      }

      let payload;
      try {
        payload = await request.json();
      } catch (e) {
        return jsonResponse({ error: 'Invalid JSON' }, 400, allowedOrigin);
      }

      const record = payload.error
        ? { status: 'error', message: payload.error }
        : { status: 'done', http_status: payload.http_status ?? 200, data: payload.data };

      await env.jobs_kv.put(jobId, JSON.stringify(record), { expirationTtl: 600 });

      return jsonResponse({ ok: true }, 200, allowedOrigin);
    }

    try {
      const authHeader = request.headers.get('Authorization') || request.headers.get('authorization');
      if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
        return jsonResponse({
          error: 'Authorization header required',
          message: 'Please include Authorization: Bearer <api_key> in your request headers'
        }, 401, allowedOrigin);
      }

      const apiKey = authHeader.replace(/bearer\s+/i, '');
      const rateLimitKey = apiKey;

      let requestData;
      try {
        requestData = await request.json();
      } catch (e) {
        return jsonResponse({
          error: 'Invalid JSON',
          message: 'Request body must be valid JSON'
        }, 400, allowedOrigin);
      }

      const validTypes = [
        'company_name_to_website',
        'company_name_to_phone',
        'company_name_to_email',
        'company_name_to_linkedin_url',
        'linkedin_profile_to_email',
        'linkedin_profile_to_phone',
        'company_name_to_employees',
        'email_to_linkedin_url',
        'linkedin_company_to_linkedin_info',
        'linkedin_profile_to_linkedin_info',
        'lead_full_name_to_linkedin_url',
        'linkedin_post_to_reactions',
        'linkedin_company_to_employees',
        'linkedin_company_to_employee_count',
        'company_name_to_employee_count',
        'company_domain_to_employees',
        'instagram_profile_to_instagram_info',
        'leads_finder_ai',
        ...INSTA_API_TYPES
      ];

      if (!requestData.type) {
        return jsonResponse({ error: 'Missing required parameter', message: 'Parameter "type" is required' }, 400, allowedOrigin);
      }
      if (!validTypes.includes(requestData.type)) {
        return jsonResponse({ error: 'Invalid type parameter', message: `Type must be one of: ${validTypes.join(', ')}` }, 400, allowedOrigin);
      }
      if (!requestData.input_data) {
        return jsonResponse({ error: 'Missing required parameter', message: 'Parameter "input_data" is required' }, 400, allowedOrigin);
      }

      const isBulkSearch = requestData.is_bulk || false;

      if (env.GLOBAL_RATE_LIMITER) {
        const { success } = await env.GLOBAL_RATE_LIMITER.limit({ key: 'global' });
        if (!success) {
          return jsonResponse({
            error: 'Service busy',
            message: 'Our processing capacity is fully booked right now. Please retry in a few seconds.'
          }, 429, allowedOrigin, { 'Retry-After': '5' });
        }
      } else {
        console.warn('GLOBAL_RATE_LIMITER binding is not configured -- aggregate traffic across all users is currently unprotected.');
      }

      if (!env.RATE_LIMITER) {
        return jsonResponse({ error: 'Configuration error', message: 'RATE_LIMITER binding is not configured.' }, 500, allowedOrigin);
      }
      {
        const { success } = await env.RATE_LIMITER.limit({ key: rateLimitKey });
        if (!success) {
          return jsonResponse({
            error: 'Rate limit exceeded',
            message: 'Too many requests. Maximum 10 requests per 10 seconds per API key.'
          }, 429, allowedOrigin, { 'Retry-After': '10' });
        }
      }

      const rateLimitResult = await checkRateLimit(rateLimitKey, isBulkSearch, env);
      if (!rateLimitResult.allowed) {
        return jsonResponse({
          error: 'Rate limit exceeded',
          message: rateLimitResult.message
        }, 429, allowedOrigin, { 'Retry-After': isBulkSearch ? '10' : '1' });
      }

      requestData.token = apiKey;

      // Channel of each lookup (18 Dec 2026, growth plan: churn by channel). Best effort, never blocks the call.
      ctx.waitUntil(logChannel(apiKey, requestData, channelOf(request, requestData)));

      // InstaFinder AI (30 Dec 2026): Instagram email/phone/name lookups and exports run in the
      // Supabase edge function insta-finder, not n8n. Same key, same prices; answer passed through as is.
      if (INSTA_API_TYPES.includes(requestData.type)) {
        const r = await fetch(INSTA_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
          body: JSON.stringify({ type: requestData.type, input_data: requestData.input_data, max_results: requestData.max_results,
            company: requestData.company, location: requestData.location })
        });
        let body;
        try { body = await r.json(); } catch (e) { body = { error: 'Upstream error', message: 'Instagram service did not answer. Try again in a minute.' }; }
        return jsonResponse(body, r.status, allowedOrigin);
      }

      if (!env.jobs_kv) {
        return jsonResponse({ error: 'Configuration error', message: 'JOBS_KV binding is not configured.' }, 500, allowedOrigin);
      }

      const jobId = crypto.randomUUID();
      requestData.job_id = jobId;
      requestData.callback_url = `${url.origin}/webhook/complete/${jobId}`;

      const asyncTypes = [
        'linkedin_profile_to_linkedin_info'
      ];

      if (asyncTypes.includes(requestData.type)) {
        await env.jobs_kv.put(jobId, JSON.stringify({ status: 'processing' }), { expirationTtl: 600 });

        ctx.waitUntil(
          fetch(RAILWAY_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestData),
          }).then(async (response) => {
            // FIX 2: n8n refuses a bad key / an empty account straight away. Without this
            // the job stayed "processing" for 10 minutes and the caller never learned why.
            if (!response.ok) {
              const record = await refusedJobRecord(response);
              console.error(`Job ${jobId} (${requestData.type}) refused at hand-off: ${response.status}`);
              await env.jobs_kv.put(jobId, JSON.stringify(record), { expirationTtl: 600 });
            }
          }).catch(async (err) => {
            console.error(`Job ${jobId} (${requestData.type}) handoff error:`, err.message);
            await env.jobs_kv.put(jobId, JSON.stringify({
              status: 'error',
              message: 'Failed to hand off job to processing server.'
            }), { expirationTtl: 600 });
          })
        );

        ctx.waitUntil(updateRateLimit(rateLimitKey, isBulkSearch, env));

        return jsonResponse({
          job_id: jobId,
          status: 'processing',
          poll_url: `${url.origin}/status/${jobId}`,
          message: 'This request type always runs asynchronously. Poll the poll_url for the result.'
        }, 202, allowedOrigin);
      }

      // ---- Race Railway against a 27s sync window (for fast/default types) ----
      const startTime = Date.now();

      const railwayPromise = fetch(RAILWAY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestData),
      });

      const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve('TIMEOUT'), 27000));

      let raceResult;
      try {
        raceResult = await Promise.race([railwayPromise, timeoutPromise]);
      } catch (fetchError) {
        console.error('Railway fetch error:', fetchError.message);
        return jsonResponse({
          error: 'Service unavailable',
          message: 'Could not reach the processing server. Please try again.'
        }, 503, allowedOrigin);
      }

      ctx.waitUntil(updateRateLimit(rateLimitKey, isBulkSearch, env));

      if (raceResult === 'TIMEOUT') {
        console.log(`Job ${jobId} exceeded 27s sync window, falling back to async. Type: ${requestData.type}`);

        await env.jobs_kv.put(jobId, JSON.stringify({ status: 'processing' }), { expirationTtl: 600 });

        ctx.waitUntil(
          railwayPromise
            .then(() => {
              const elapsed = Date.now() - startTime;
              console.log(`Job ${jobId} initial Railway response after ${elapsed}ms (fire-and-forget, awaiting callback for final result)`);
            })
            .catch((err) => {
              console.error(`Job ${jobId} background fetch error:`, err.message);
            })
        );

        return jsonResponse({
          job_id: jobId,
          status: 'processing',
          poll_url: `${url.origin}/status/${jobId}`,
          message: 'This request is taking longer than usual. Poll the poll_url for the result.'
        }, 202, allowedOrigin);
      }

      // ---- Fast path: Railway answered within 27s ----
      const response = raceResult;
      const elapsed = Date.now() - startTime;
      console.log(`Job ${jobId} Railway responded after ${elapsed}ms (sync path)`);

      // FIX 1: declared out here, because the 401/403 log below reads it.
      let text = '';
      let data;
      try {
        text = await response.text();
        if (!text || text.trim() === '') {
          return jsonResponse({
            error: 'Empty response',
            message: 'The server returned an empty response. Please try again.'
          }, 502, allowedOrigin);
        }
        data = JSON.parse(text);
      } catch (parseError) {
        return jsonResponse({
          error: 'Invalid response from server',
          message: 'The server returned malformed data. Please try again.'
        }, 502, allowedOrigin);
      }

      if (response.status === 403 || response.status === 401) {
        console.error(`Job ${jobId} (${requestData.type}) got ${response.status} from Railway for key ending in ...${apiKey.slice(-4)}. Upstream body:`, text.slice(0, 500));
      }

      return jsonResponse(withUpgradeHint(data, response.status), response.status, allowedOrigin);

    } catch (error) {
      console.error('Unhandled error in API worker:', error);
      return jsonResponse({
        error: 'Internal server error',
        message: error.message
      }, 500, allowedOrigin);
    }
  },
};

// Lookups made inside the app go straight to n8n; only API, Sheets add-on, n8n/Zapier/Make
// and MCP calls pass here. So an account with no row in lookup_channel_events used the app.
const CHANNEL_LOG_URL = 'https://snxhsboboatjywgwdeds.supabase.co/rest/v1/lookup_channel_events';
const CHANNEL_LOG_KEY = 'sb_publishable_RKidGRs4ch1ixmRfXoYSww_UsQMSe5w'; // publishable key, insert-only table

function channelOf(request, requestData) {
  const own = typeof requestData.source === 'string' ? requestData.source.toLowerCase() : '';
  if (/^[a-z_]{2,20}$/.test(own)) return own;
  const ua = (request.headers.get('User-Agent') || '').toLowerCase();
  if (ua.includes('google-apps-script')) return 'sheets';
  if (ua.includes('n8n')) return 'n8n';
  if (ua.includes('zapier')) return 'zapier';
  if (ua.includes('make/') || ua.includes('integromat')) return 'make';
  if (ua.includes('hubspot')) return 'hubspot';
  const origin = (request.headers.get('Origin') || '').toLowerCase();
  if (origin.includes('linkfinderai.com')) return 'app_api_test';
  return 'api';
}

async function logChannel(apiKey, requestData, channel) {
  try {
    await fetch(CHANNEL_LOG_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: CHANNEL_LOG_KEY, Prefer: 'return=minimal' },
      body: JSON.stringify({ token: String(apiKey).slice(0, 200), type: String(requestData.type).slice(0, 60), channel, is_bulk: !!requestData.is_bulk }),
    });
  } catch (e) { /* the lookup never depends on this */ }
}

const RAILWAY_URL = 'https://webhook-processor-production-a61c.up.railway.app/webhook/linkfinderapp';

// What a poller sees when n8n refused the job at hand-off.
async function refusedJobRecord(response) {
  let body = null;
  try {
    const t = await response.text();
    body = t ? JSON.parse(t) : null;
  } catch (e) { /* non-JSON body: keep the status only */ }
  return {
    status: 'error',
    http_status: response.status,
    message: (body && (body.message || body.error)) || `Request refused (HTTP ${response.status}).`,
    data: withUpgradeHint(body, response.status)
  };
}

// FIX 3 (9 Dec 2026): running out of credits is the API's upgrade moment. When n8n
// says the account is out of credits, the answer also carries where to buy more.
// Only for a credits refusal: a wrong key ("Enter a valid API key") is not a sale.
// Status and n8n's fields are kept as they are, so no client breaks.
const UPGRADE_URL = 'https://linkfinderai.com/app?action=upgrade';
function isOutOfCredits(data, status) {
  if (!data || typeof data !== 'object') return false;
  if (status !== 402 && status !== 403) return false;
  return /credit/i.test(String(data.message || data.error || ''));
}
function withUpgradeHint(data, status) {
  if (!isOutOfCredits(data, status)) return data;
  return { ...data, upgrade_url: UPGRADE_URL };
}

function jsonResponse(data, status, origin, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': origin,
      ...extraHeaders
    },
  });
}

async function checkRateLimit(key, isBulkSearch, env) {
  if (!env.RATE_LIMIT_KV) return { allowed: true };

  const kvKey = isBulkSearch ? `bulk:${key}` : `individual:${key}`;
  const windowMs = isBulkSearch ? 10000 : 1000;

  try {
    const lastSearch = await env.RATE_LIMIT_KV.get(kvKey);
    if (lastSearch) {
      const timeDiff = Date.now() - parseInt(lastSearch);
      if (timeDiff < windowMs) {
        const remainingTime = Math.ceil((windowMs - timeDiff) / 1000) || 1;
        return {
          allowed: false,
          message: `Rate limit exceeded. Please wait ${remainingTime} second${remainingTime > 1 ? 's' : ''} before making another ${isBulkSearch ? 'bulk ' : ''}request.`
        };
      }
    }
    return { allowed: true };
  } catch (error) {
    console.error('Rate limit check error:', error);
    return { allowed: true };
  }
}

async function updateRateLimit(key, isBulkSearch, env) {
  if (!env.RATE_LIMIT_KV) return;

  const kvKey = isBulkSearch ? `bulk:${key}` : `individual:${key}`;
  const ttl = isBulkSearch ? 10 : 1;

  try {
    await env.RATE_LIMIT_KV.put(kvKey, Date.now().toString(), { expirationTtl: ttl });
  } catch (error) {
    console.error('Rate limit update error:', error);
  }
}
