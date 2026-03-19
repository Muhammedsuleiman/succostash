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

// How long to wait for the Whop parent to respond before giving up.
// In a plain browser (no Whop frame / WebView), getTopLevelUrlData never
// resolves, so we need our own shorter deadline.
const WHOP_DETECT_TIMEOUT_MS = 2500;

// Synchronously detect React Native / WKWebView environments.
// These are set by the host app before the page loads, so they're reliable
// without any async round-trip. getTopLevelUrlData() is iframe-only and will
// never resolve in a WebView, causing the old code to always time out and
// fall back to Safari checkout on mobile.
function detectMobileWebView(): boolean {
  if (typeof window === "undefined") return false;
  // React Native WebView injects window.ReactNativeWebView
  if ("ReactNativeWebView" in window) return true;
  // iOS WKWebView exposes webkit.messageHandlers
  if ("webkit" in window && (window as unknown as { webkit: { messageHandlers?: unknown } }).webkit?.messageHandlers) return true;
  return false;
}

export function useWhopIframe() {
  const [isReady, setIsReady] = useState(false);
  // Quick synchronous iframe check (desktop Whop).
  const [isInIframe, setIsInIframe] = useState(false);
  // isWhopApp = true once we confirm we're running inside Whop (iframe OR native
  // WebView). Pre-seeded to true when a mobile WebView is detected synchronously.
  const [isWhopApp, setIsWhopApp] = useState(() => detectMobileWebView());
  const sdkRef = useRef<WhopIframeSdk | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let mounted = true;

    // --- Fast sync check: are we in an iframe? ---
    // Covers the most common case (Whop desktop). Not reliable for mobile
    // WebViews where window.parent === window.self.
    let inIframe = false;
    try {
      inIframe = window.self !== window.top;
    } catch {
      // SecurityError → cross-origin iframe → definitely in an iframe
      inIframe = true;
    }
    setIsInIframe(inIframe);

    // If we're in a mobile WebView we already know we're inside Whop — skip
    // the async detection entirely (getTopLevelUrlData is iframe-only).
    const isMobileWebView = detectMobileWebView();
    if (isMobileWebView) {
      setIsWhopApp(true);
    }

    // --- Always initialize the SDK ---
    // createSdk auto-detects the transport:
    //   • React Native WebView  → window.ReactNativeWebView.postMessage
    //   • iOS WKWebView         → webkit.messageHandlers.*
    //   • iframe (desktop)      → window.parent postMessage
    // So we must NOT gate this on the iframe check above.
    let sdk: WhopIframeSdk;
    try {
      sdk = createSdk({ appId: HARDCODED_APP_ID });
      sdkRef.current = sdk;
      setIsReady(true);
      console.log("[WhopIframe] SDK initialized");
    } catch (err) {
      console.error("[WhopIframe] SDK init error:", err);
      return;
    }

    // --- Async Whop context detection (iframe / desktop only) ---
    // Skip for mobile WebViews — getTopLevelUrlData is iframe-only and would
    // always time out, causing a spurious 2.5 s delay.
    if (isMobileWebView) {
      return () => {
        mounted = false;
        sdkRef.current = null;
      };
    }

    // Call getTopLevelUrlData() — if Whop (iframe) responds we're inside the
    // app; otherwise our manual timeout fires after 2.5 s (plain browser).
    const detectionTimeout = setTimeout(() => {
      if (mounted) {
        console.log("[WhopIframe] Whop detection timed out — assuming plain browser");
        setIsWhopApp(false);
      }
    }, WHOP_DETECT_TIMEOUT_MS);

    sdk.getTopLevelUrlData({})
      .then((result) => {
        clearTimeout(detectionTimeout);
        if (!mounted) return;
        // Any resolved response (even null/undefined) means Whop answered →
        // we're inside the app. A plain browser never resolves this call.
        console.log("[WhopIframe] Whop context detected via getTopLevelUrlData:", result);
        setIsWhopApp(true);
      })
      .catch(() => {
        clearTimeout(detectionTimeout);
        if (mounted) setIsWhopApp(false);
      });

    return () => {
      mounted = false;
      clearTimeout(detectionTimeout);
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

  const openWhopUrl = useCallback(
    async (url: string) => {
      if (sdkRef.current) {
        await sdkRef.current.openExternalUrl({ url, newTab: true });
      } else {
        window.open(url, '_blank');
      }
    },
    []
  );

  return {
    isReady,
    isInIframe,
    isWhopApp,
    inAppPurchase,
    openExternalUrl,
    openWhopUrl,
    // Kept for backward compat — prefer isWhopApp which covers WebViews too.
    isInWhopIframe: isReady && isInIframe,
  };
}
