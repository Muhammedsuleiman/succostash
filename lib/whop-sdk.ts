import { WhopServerSdk } from '@whop/api';

let _sdk: ReturnType<typeof WhopServerSdk> | null = null;

const HARDCODED_APP_ID = 'app_pDcwGMq6BhBOYz';
const HARDCODED_API_KEY = 'apik_CMu8AWIZEnrP3_A2027722_C_78d57c085fc69ffb1d5865edf1ac45fc06806d0bb00a5605c65b7c4160d275';

export function getWhopSdk() {
  if (!_sdk) {
    _sdk = WhopServerSdk({
      appId: HARDCODED_APP_ID,
      appApiKey: HARDCODED_API_KEY,
    });
  }
  return _sdk;
}

export async function checkUserAccess(userId: string, resourceId: string): Promise<{ has_access: boolean; access_level: string }> {
  const response = await fetch(
    `https://api.whop.com/api/v1/users/${userId}/access/${resourceId}`,
    {
      headers: {
        'Authorization': `Bearer ${HARDCODED_API_KEY}`,
      },
    }
  );
  return response.json();
}

/** @deprecated Use getWhopSdk() instead */
export const whopSdk = new Proxy({} as ReturnType<typeof WhopServerSdk>, {
  get(_target, prop) {
    return (getWhopSdk() as any)[prop];
  },
});
