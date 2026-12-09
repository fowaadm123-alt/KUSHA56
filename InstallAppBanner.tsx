import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Platform } from "react-native";

export function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;

    const head = document.head;
    if (!document.querySelector('link[rel="manifest"]')) {
      const link = document.createElement("link");
      link.rel = "manifest";
      link.href = "/manifest.json";
      head.appendChild(link);
    }
    if (!document.querySelector('link[rel="apple-touch-icon"]')) {
      const appleIcon = document.createElement("link");
      appleIcon.rel = "apple-touch-icon";
      appleIcon.href = "/icon-192.png";
      head.appendChild(appleIcon);
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const standalone =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      (window.navigator as any)?.standalone === true;
    if (standalone) {
      setIsInstalled(true);
      return;
    }

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIos(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === "accepted") {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    setShowIosGuide((prev) => !prev);
  };

  if (Platform.OS !== "web" || isInstalled || dismissed) {
    return null;
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => setDismissed(true)}>
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>

        <View style={styles.info}>
          <Text style={styles.title}>تثبيت التطبيق على هاتفك</Text>
          <Text style={styles.sub}>
            ثبّت التطبيق الآن ليعمل بملء الشاشة وبأيقونة مستقلة على جهازك
          </Text>
        </View>

        <TouchableOpacity style={styles.installBtn} onPress={handleInstallClick}>
          <Text style={styles.installBtnText}>تثبيت</Text>
        </TouchableOpacity>
      </View>

      {showIosGuide && (
        <View style={styles.guideBox}>
          <Text style={styles.guideText}>
            {isIos
              ? "على آيفون (Safari): اضغط على زر المشاركة (المربع بسهم لأعلى ⬆️) ثم اختر «إضافة إلى الصفحة الرئيسية»."
              : "من قائمة المتصفح (⋮) في الأعلى اختر «تثبيت التطبيق» أو «الإضافة إلى الشاشة الرئيسية»."}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: "#1a1338",
    borderBottomWidth: 1,
    borderBottomColor: "#37296b",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  closeBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#261c4f",
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: { color: "#cbd5e1", fontSize: 12, fontWeight: "800" },
  info: { flex: 1, alignItems: "flex-end" },
  title: { color: "#ffffff", fontSize: 13, fontWeight: "900" },
  sub: { color: "#c4b5fd", fontSize: 11, textAlign: "right" },
  installBtn: {
    backgroundColor: "#7c3aed",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  installBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "900" },
  guideBox: {
    backgroundColor: "#120c29",
    borderRadius: 10,
    padding: 8,
    borderWidth: 1,
    borderColor: "#2f235c",
  },
  guideText: { color: "#e2e8f0", fontSize: 11, lineHeight: 17, textAlign: "right" },
});
