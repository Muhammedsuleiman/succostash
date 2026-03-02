"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { createSdk, type WhopIframeSdk } from "@whop/iframe";

interface InAppPurchaseOptions {
  planId: string;
  id?: string;
}

interface InAppPurchaseResponse {
  success: boolean;
  receiptId?: string;
  sessionId?: string;
  error?: string;
}

const HARDCODED_APP_ID = 'app_pDcwGMq6BhBOYz';

export function useWhopIframe() {
  const [isReady, setIsReady] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);
  const sdkRef = useRef<WhopIframeSdk | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const inIframe = window.self !== window.top;
    console.log("[WhopIframe] In iframe:", inIframe);
    setIsInIframe(inIframe);

    if (!inIframe) {
      console.log("[WhopIframe] Not in iframe, skipping SDK init");
      return;
    }

    const appId = process.env.NEXT_PUBLIC_WHOP_APP_ID;
    if (!appId) {
      console.warn("[WhopIframe] NEXT_PUBLIC_WHOP_APP_ID not set");
      return;
    }

    try {
      console.log("[WhopIframe] Initializing SDK with appId:", appId);
      const sdk = createSdk({ appId });
      sdkRef.current = sdk;
      setIsReady(true);
      console.log("[WhopIframe] SDK initialized successfully");
    } catch (error) {
      console.error("[WhopIframe] SDK init error:", error);
    }

    return () => {
      sdkRef.current = null;
    };
  }, []);

  const inAppPurchase = useCallback(
    async (options: InAppPurchaseOptions): Promise<InAppPurchaseResponse> => {
      if (!sdkRef.current) {
        return { success: false, error: "Whop iframe SDK not available" };
      }

      try {
        const result = await sdkRef.current.inAppPurchase({
          planId: options.planId,
          id: options.id,
        });

        if (!result) {
          return { success: false, error: "No response from Whop" };
        }

        if (result.status === "ok") {
          return {
            success: true,
            receiptId: result.data.receiptId,
            sessionId: result.data.sessionId,
          };
        }

        return { success: false, error: result.error };
      } catch (error) {
        console.error("[WhopIframe] Purchase error:", error);
        return { success: false, error: String(error) };
      }
    },
    []
  );

  const openExternalUrl = useCallback(
    async (url: string, newTab?: boolean) => {
      if (!sdkRef.current) return;
      await sdkRef.current.openExternalUrl({ url, newTab });
    },
    []
  );

  return {
    isReady,
    inAppPurchase,
    openExternalUrl,
    isInWhopIframe: isReady && isInIframe,
  };
}
