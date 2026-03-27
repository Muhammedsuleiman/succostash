import { WhopServerSdk } from '@whop/api';

let _sdk: ReturnType<typeof WhopServerSdk> | null = null;

const HARDCODED_APP_ID = 'app_pDcwGMq6BhBOYz';
const HARDCODED_API_KEY = 'apik_CMu8AWIZEnrP3_A2027722_C_78d57c085fc69ffb1d5865edf1ac45fc06806d0bb00a5605c65b7c4160d275';

export const PLAN_IDS = {
  growth: process.env.NEXT_PUBLIC_GROWTH_PLAN_ID || 'plan_VZbHDS5virwd6',
  pro: process.env.NEXT_PUBLIC_PRO_PLAN_ID || 'plan_DfudiETWVMafV',
  scale: process.env.NEXT_PUBLIC_SCALE_PLAN_ID || 'plan_tcaJXCxwnAjnD',
} as const;

export function getWhopSdk() {
  if (!_sdk) {
    _sdk = WhopServerSdk({
      appId: HARDCODED_APP_ID,
      appApiKey: HARDCODED_API_KEY,
    });
  }
  return _sdk;
}

const ACCESS_CACHE_TTL_MS = 60_000;
const accessCache = new Map<string, { result: { has_access: boolean; access_level: string }; expiresAt: number }>();

export async function checkUserAccess(userId: string, resourceId: string): Promise<{ has_access: boolean; access_level: string }> {
  const cacheKey = `${userId}:${resourceId}`;
  const cached = accessCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.result;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(
      `https://api.whop.com/api/v1/users/${userId}/access/${resourceId}`,
      {
        headers: { 'Authorization': `Bearer ${HARDCODED_API_KEY}` },
        signal: controller.signal,
      }
    );
    if (!response.ok) {
      // Do not cache failed access checks — return deny without poisoning cache.
      console.warn(`[checkUserAccess] Whop API returned ${response.status} for user=${userId} resource=${resourceId}`);
      return { has_access: false, access_level: '' };
    }
    const result = await response.json();
    accessCache.set(cacheKey, { result, expiresAt: Date.now() + ACCESS_CACHE_TTL_MS });
    return result;
  } finally {
    clearTimeout(timeout);
  }
}

export async function createCheckoutSession(
  planId: string,
  companyId: string,
  redirectUrl?: string,
) {
  const sdk = getWhopSdk();
  const result = await sdk.payments.createCheckoutSession({
    planId,
    metadata: { company_id: companyId },
    redirectUrl: redirectUrl || `${process.env.NEXT_PUBLIC_APP_URL}/api/webhooks/checkout`,
  });

  if (!result) {
    throw new Error('Failed to create checkout session');
  }

  return result;
}

/** @deprecated Use getWhopSdk() instead */
export const whopSdk = new Proxy({} as ReturnType<typeof WhopServerSdk>, {
  get(_target, prop) {
    return (getWhopSdk() as any)[prop];
  },
});
