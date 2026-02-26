import { WhopServerSdk } from '@whop/api';

let _sdk: ReturnType<typeof WhopServerSdk> | null = null;

export function getWhopSdk() {
  if (!_sdk) {
    _sdk = WhopServerSdk({
      appId: process.env.NEXT_PUBLIC_WHOP_APP_ID!,
      appApiKey: process.env.WHOP_API_KEY!,
    });
  }
  return _sdk;
}

/** @deprecated Use getWhopSdk() instead */
export const whopSdk = new Proxy({} as ReturnType<typeof WhopServerSdk>, {
  get(_target, prop) {
    return (getWhopSdk() as any)[prop];
  },
});
