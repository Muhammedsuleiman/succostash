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
  // isInIframe is set synchronously on mount — before the SDK initialises.
  // Use this for fallback logic that must work even if the SDK hasn't loaded yet.
  const [isInIframe, setIsInIframe] = useState(false);
  const sdkRef = useRef<WhopIframeSdk | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let inIframe = false;
    try {
      inIframe = window.self !== window.top;
    } catch {
      // SecurityError means cross-origin iframe
      inIframe = true;
    }

    console.log("[WhopIframe] inIframe:", inIframe, "| referrer:", document.referrer);
    setIsInIframe(inIframe);

    if (!inIframe) return;

    try {
      const sdk = createSdk({ appId: HARDCODED_APP_ID });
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

  /**
   * Opens a URL correctly regardless of iframe context.
   *
   * - Inside Whop iframe: uses sdk.openExternalUrl so Whop handles the
   *   navigation (popup blockers won't interfere).
   * - Outside iframe: falls back to window.open.
   *
   * Always use this instead of window.open when a checkout URL needs opening.
   */
  const openWhopUrl = useCallback(
    async (url: string) => {
      if (sdkRef.current) {
        // SDK is ready — use Whop's own navigation handler
        await sdkRef.current.openExternalUrl({ url, newTab: true });
      } else if (isInIframe) {
        // In iframe but SDK not ready yet — post a message as a best-effort
        // (the SDK may not have handshaked in time). Try window.open as a last
        // resort; it may be blocked but is better than silently doing nothing.
        console.warn("[WhopIframe] openWhopUrl: SDK not ready, attempting window.open");
        window.open(url, '_blank');
      } else {
        // Not in an iframe — plain window.open is fine
        window.open(url, '_blank');
      }
    },
    [isInIframe]
  );

  return {
    isReady,
    isInIframe,
    inAppPurchase,
    openExternalUrl,
    openWhopUrl,
    isInWhopIframe: isReady && isInIframe,
  };
}
