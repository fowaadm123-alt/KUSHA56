import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from "react-native";

type Props = {
  myName: string;
  myHandle: string;
  ringEnabled: boolean;
  privateAccount: boolean;
  postsCount: number;
  friendsCount: number;
  onClose: () => void;
  onToggleRing: () => void;
  onTogglePrivate: () => void;
  onOpenEditProfile: () => void;
  onOpenFriends: () => void;
};

export function SettingsPrivacyModal({
  myName,
  myHandle,
  ringEnabled,
  privateAccount,
  postsCount,
  friendsCount,
  onClose,
  onToggleRing,
  onTogglePrivate,
  onOpenEditProfile,
  onOpenFriends,
}: Props) {
  const [activeSubPanel, setActiveSubPanel] = useState<string | null>(null);
  const [autoPlayMedia, setAutoPlayMedia] = useState(true);
  const [personalizedAds, setPersonalizedAds] = useState(true);
  const [liveReady, setLiveReady] = useState(true);
  const [shareToast, setShareToast] = useState<string | null>(null);

  const triggerShare = () => {
    setShareToast(`تم تجهيز بطاقة ملفك (${myName} · ${myHandle}) للمشاركة`);
    setTimeout(() => setShareToast(null), 2800);
  };

  return (
    <View style={styles.screen}>
      {/* شريط علوي مطابق لشاشة الإعدادات والخصوصية */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>الإعدادات والخصوصية</Text>
        <TouchableOpacity style={styles.backBtn} onPress={onClose}>
          <Text style={styles.backArrow}>→</Text>
        </TouchableOpacity>
      </View>

      {shareToast && (
        <View style={styles.toastBanner}>
          <Text style={styles.toastText}>{shareToast}</Text>
        </View>
      )}

      {activeSubPanel && (
        <View style={styles.detailBox}>
          <View style={styles.detailTop}>
            <TouchableOpacity onPress={() => setActiveSubPanel(null)}>
              <Text style={styles.closeDetail}>إغلاق ✕</Text>
            </TouchableOpacity>
            <Text style={styles.detailTitle}>{activeSubPanel}</Text>
          </View>

          {activeSubPanel === "مركز الأنشطة" && (
            <Text style={styles.detailBody}>
              منشوراتك الحالية: {postsCount} · الأصدقاء المضافون: {friendsCount} · البريد الإلكتروني: مخفي بالكامل.
            </Text>
          )}

          {activeSubPanel === "الأمان والأذونات" && (
            <Text style={styles.detailBody}>
              أذونات الميكروفون والكاميرا جاهزة للمكالمات الصوتية والمرئية والتسجيل الصوتي، والبيانات الحساسة محمية.
            </Text>
          )}

          {activeSubPanel !== "مركز الأنشطة" && activeSubPanel !== "الأمان والأذونات" && (
            <Text style={styles.detailBody}>
              تم تحديث تفضيلات «{activeSubPanel}» بنجاح لحساب {myName} ({myHandle}).
            </Text>
          )}
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* المجموعة الأولى: الحساب، الخصوصية، الأمان والأذونات، مشاركة الملف الشخصي */}
        <View style={styles.groupCard}>
          <TouchableOpacity
            style={styles.row}
            onPress={() => {
              onClose();
              onOpenEditProfile();
            }}
          >
            <Text style={styles.chevron}>‹</Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowLabel}>الحساب</Text>
              <Text style={styles.rowIcon}>👤</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.row} onPress={onTogglePrivate}>
            <Text style={styles.valueHint}>
              {privateAccount ? "خاص 🔒 ‹" : "عام 🌐 ‹"}
            </Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowLabel}>الخصوصية</Text>
              <Text style={styles.rowIcon}>🔒</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.row}
            onPress={() => setActiveSubPanel("الأمان والأذونات")}
          >
            <Text style={styles.chevron}>‹</Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowLabel}>الأمان والأذونات</Text>
              <Text style={styles.rowIcon}>🛡️</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.row} onPress={triggerShare}>
            <Text style={styles.chevron}>‹</Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowLabel}>مشاركة الملف الشخصي</Text>
              <Text style={styles.rowIcon}>↪</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* عنوان قسم المحتوى والعرض */}
        <Text style={styles.sectionHeading}>المحتوى والعرض</Text>

        {/* المجموعة الثانية: الإشعارات، LIVE، موسيقى، صندوق الوارد والمراسلة، مركز الأنشطة، عناصر التحكم في الجمهور، الإعلانات، تشغيل، العرض */}
        <View style={styles.groupCard}>
          <TouchableOpacity style={styles.row} onPress={onToggleRing}>
            <Text style={styles.valueHint}>
              {ringEnabled ? "رنين مفعّل 🔔 ‹" : "مكتوم 🔕 ‹"}
            </Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowLabel}>الإشعارات</Text>
              <Text style={styles.rowIcon}>🔔</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.row}
            onPress={() => {
              setLiveReady((v) => !v);
              setActiveSubPanel("LIVE");
            }}
          >
            <Text style={styles.valueHint}>{liveReady ? "جاهز ‹" : "مغلق ‹"}</Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowLabel}>LIVE</Text>
              <Text style={styles.rowIcon}>📺</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.row}
            onPress={() => setActiveSubPanel("موسيقى")}
          >
            <Text style={styles.chevron}>‹</Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowLabel}>موسيقى</Text>
              <Text style={styles.rowIcon}>🎵</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.row}
            onPress={() => setActiveSubPanel("صندوق الوارد والمراسلة")}
          >
            <Text style={styles.chevron}>‹</Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowLabel}>صندوق الوارد والمراسلة</Text>
              <Text style={styles.rowIcon}>✉️</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.row}
            onPress={() => setActiveSubPanel("مركز الأنشطة")}
          >
            <Text style={styles.chevron}>‹</Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowLabel}>مركز الأنشطة</Text>
              <Text style={styles.rowIcon}>🕒</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.row}
            onPress={() => {
              onClose();
              onOpenFriends();
            }}
          >
            <Text style={styles.chevron}>‹</Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowLabel}>عناصر التحكم في الجمهور</Text>
              <Text style={styles.rowIcon}>👥</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.row}
            onPress={() => {
              setPersonalizedAds((a) => !a);
              setActiveSubPanel("الإعلانات");
            }}
          >
            <Text style={styles.valueHint}>
              {personalizedAds ? "مخصص ‹" : "قياسي ‹"}
            </Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowLabel}>الإعلانات</Text>
              <Text style={styles.rowIcon}>📢</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.row}
            onPress={() => {
              setAutoPlayMedia((m) => !m);
              setActiveSubPanel("تشغيل");
            }}
          >
            <Text style={styles.valueHint}>
              {autoPlayMedia ? "تلقائي ‹" : "يدوي ‹"}
            </Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowLabel}>تشغيل</Text>
              <Text style={styles.rowIcon}>▶️</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.row}
            onPress={() => setActiveSubPanel("العرض")}
          >
            <Text style={styles.valueHint}>داكن ‹</Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowLabel}>العرض</Text>
              <Text style={styles.rowIcon}>🌙</Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    position: "absolute" as any,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#090716",
    zIndex: 980,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#1b1536",
    backgroundColor: "#0c091d",
  },
  headerTitle: {
    color: "#ffffff",
    fontSize: 17,
    fontWeight: "800",
    flex: 1,
    textAlign: "center",
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#191333",
    alignItems: "center",
    justifyContent: "center",
  },
  backArrow: { color: "#ffffff", fontSize: 18, fontWeight: "800" },
  toastBanner: {
    marginHorizontal: 14,
    marginTop: 10,
    backgroundColor: "#251c5c",
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: "#6d28d9",
  },
  toastText: { color: "#f8fafc", fontSize: 12, fontWeight: "700", textAlign: "center" },
  detailBox: {
    marginHorizontal: 14,
    marginTop: 10,
    backgroundColor: "#141029",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#352869",
    padding: 12,
    gap: 6,
  },
  detailTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  detailTitle: { color: "#c4b5fd", fontSize: 14, fontWeight: "800" },
  closeDetail: { color: "#f87171", fontSize: 12, fontWeight: "800" },
  detailBody: { color: "#e2e8f0", fontSize: 13, lineHeight: 20, textAlign: "right" },
  scrollContent: { padding: 14, paddingBottom: 40, gap: 12 },
  sectionHeading: {
    color: "#94a3b8",
    fontSize: 13,
    fontWeight: "700",
    textAlign: "right",
    marginTop: 4,
    paddingHorizontal: 4,
  },
  groupCard: {
    backgroundColor: "#120e24",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#221a42",
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  rowIcon: { fontSize: 16 },
  rowLabel: { color: "#f8fafc", fontSize: 14, fontWeight: "700" },
  chevron: { color: "#94a3b8", fontSize: 18, fontWeight: "700" },
  valueHint: { color: "#a78bfa", fontSize: 12, fontWeight: "700" },
  divider: { height: 1, backgroundColor: "#1d1638", marginHorizontal: 12 },
});
