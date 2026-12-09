import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from "react-native";
import { supabase } from "./supabase";

type Props = {
  initialName: string;
  initialHandle: string;
  onClose?: () => void;
  onCompleteAuth: (payload: { displayName: string; handle: string }) => void;
  onContinueAsGuest: () => void;
};

export function AuthGateModal({
  initialName,
  initialHandle,
  onClose,
  onCompleteAuth,
  onContinueAsGuest,
}: Props) {
  const [authTab, setAuthTab] = useState<"email" | "quick">("email");
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [displayName, setDisplayName] = useState(initialName || "");
  const [handle, setHandle] = useState(initialHandle || "@user");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    const authClient = (supabase as any)?.auth;
    if (!authClient || typeof authClient.onAuthStateChange !== "function") return;

    const { data } = authClient.onAuthStateChange((_event: string, session: any) => {
      if (session?.user) {
        const metaName =
          session.user.user_metadata?.display_name ||
          displayName.trim() ||
          initialName ||
          "مستخدم مؤكد";
        const metaHandle =
          session.user.user_metadata?.handle ||
          handle.trim() ||
          initialHandle ||
          "@user";
        const normalizedHandle = metaHandle.startsWith("@") ? metaHandle : `@${metaHandle}`;
        setSuccessMsg("تم تأكيد البريد الإلكتروني وتسجيل الدخول بنجاح.");
        onCompleteAuth({
          displayName: String(metaName),
          handle: String(normalizedHandle),
        });
      }
    });

    return () => {
      try {
        data?.subscription?.unsubscribe?.();
      } catch {}
    };
  }, [displayName, handle, initialName, initialHandle, onCompleteAuth]);

  const handleSendEmailVerification = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName.trim() || initialName || "مستخدم";
    const rawHandle = handle.trim().replace(/^@+/, "") || "user";
    const cleanHandle = `@${rawHandle}`;

    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMsg("يرجى إدخال بريد إلكتروني صحيح لإرسال رمز/رابط التأكيد.");
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const authClient = (supabase as any)?.auth;
      if (!authClient || typeof authClient.signInWithOtp !== "function") {
        setErrorMsg("خدمة مصادقة Supabase غير مهيأة في البيئة الحالية.");
        setLoading(false);
        return;
      }

      const redirectUrl =
        typeof window !== "undefined" && window.location?.origin
          ? window.location.origin
          : undefined;

      const { error } = await authClient.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: redirectUrl,
          data: {
            display_name: cleanName,
            handle: cleanHandle,
          },
        },
      });

      if (error) {
        setErrorMsg(error.message || "تعذر إرسال رسالة التأكيد إلى البريد الإلكتروني.");
        setLoading(false);
        return;
      }

      setCodeSent(true);
      setSuccessMsg(
        "تم إرسال رابط/رمز التأكيد إلى بريدك الإلكتروني. أدخل الرمز هنا أو افتح الرابط المرسل."
      );
    } catch {
      setErrorMsg("حدث خطأ أثناء الاتصال بخدمة التحقق عبر البريد.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpCode = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanToken = otpCode.trim();
    const cleanName = displayName.trim() || initialName || "مستخدم";
    const rawHandle = handle.trim().replace(/^@+/, "") || "user";
    const cleanHandle = `@${rawHandle}`;

    if (!cleanEmail || !cleanToken) {
      setErrorMsg("يرجى إدخال البريد الإلكتروني ورمز التحقق المكوّن من الأرقام المرسلة.");
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const authClient = (supabase as any)?.auth;
      if (!authClient || typeof authClient.verifyOtp !== "function") {
        setErrorMsg("تعذر التحقق من الرمز في البيئة الحالية.");
        setLoading(false);
        return;
      }

      const { data, error } = await authClient.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: "email",
      });

      if (error || !data?.session) {
        setErrorMsg(error?.message || "رمز التحقق غير صحيح أو منتهي الصلاحية.");
        setLoading(false);
        return;
      }

      setSuccessMsg("تم تأكيد تسجيل الدخول بنجاح.");
      onCompleteAuth({
        displayName: cleanName,
        handle: cleanHandle,
      });
    } catch {
      setErrorMsg("تعذر إتمام التحقق من الرمز.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickProfileLogin = () => {
    const cleanName = displayName.trim();
    if (!cleanName) {
      setErrorMsg("يرجى إدخال الاسم الظاهر للدخول.");
      return;
    }
    const rawHandle = handle.trim().replace(/^@+/, "") || "user";
    setErrorMsg(null);
    onCompleteAuth({
      displayName: cleanName,
      handle: `@${rawHandle}`,
    });
  };

  return (
    <View style={styles.backdrop}>
      <ScrollView contentContainerStyle={styles.scrollWrap} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.topRow}>
            <TouchableOpacity style={styles.iconBtn} onPress={onClose || onContinueAsGuest}>
              <Text style={styles.iconBtnText}>✕</Text>
            </TouchableOpacity>
            <View style={styles.logoBox}>
              <Text style={styles.logoText}>A</Text>
            </View>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() =>
                setSuccessMsg(
                  "أدخل بريدك الإلكتروني لإرسال رابط أو رمز التحقق الحقيقي، ثم أكّده لتفعيل حسابك."
                )
              }
            >
              <Text style={styles.iconBtnText}>؟</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>بوابة تسجيل الدخول</Text>
          <Text style={styles.subtitle}>
            أكّد دخولك عبر البريد الإلكتروني لتفعيل ملفك الشخصي، النشر، التعليقات، الرسائل، والاتصال.
          </Text>

          <View style={styles.segmentRow}>
            <TouchableOpacity
              style={[styles.segmentBtn, authTab === "email" && styles.segmentBtnActive]}
              onPress={() => {
                setAuthTab("email");
                setErrorMsg(null);
              }}
            >
              <Text style={[styles.segmentText, authTab === "email" && styles.segmentTextActive]}>
                تأكيد بالإيميل
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.segmentBtn, authTab === "quick" && styles.segmentBtnActive]}
              onPress={() => {
                setAuthTab("quick");
                setErrorMsg(null);
              }}
            >
              <Text style={[styles.segmentText, authTab === "quick" && styles.segmentTextActive]}>
                دخول بالاسم
              </Text>
            </TouchableOpacity>
          </View>

          {errorMsg && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          )}

          {successMsg && (
            <View style={styles.successBox}>
              <Text style={styles.successText}>{successMsg}</Text>
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>الاسم الظاهر</Text>
            <TextInput
              style={styles.input}
              value={displayName}
              onChangeText={(v) => {
                setDisplayName(v);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="مثال: فؤاد"
              placeholderTextColor="#94a3b8"
              textAlign="right"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>اسم المستخدم (@handle)</Text>
            <TextInput
              style={styles.input}
              value={handle}
              onChangeText={setHandle}
              placeholder="@fooow2"
              placeholderTextColor="#94a3b8"
              textAlign="right"
              autoCapitalize="none"
            />
          </View>

          {authTab === "email" ? (
            <>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>البريد الإلكتروني للتأكيد</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="name@example.com"
                  placeholderTextColor="#94a3b8"
                  textAlign="right"
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>

              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={handleSendEmailVerification}
                disabled={loading}
              >
                <Text style={styles.primaryBtnText}>
                  {loading ? "جاري الإرسال..." : "إرسال رابط / رمز تأكيد الإيميل"}
                </Text>
              </TouchableOpacity>

              {codeSent && (
                <View style={styles.otpBox}>
                  <Text style={styles.label}>رمز التحقق المرسل إلى الإيميل</Text>
                  <TextInput
                    style={styles.input}
                    value={otpCode}
                    onChangeText={setOtpCode}
                    placeholder="أدخل رمز التحقق"
                    placeholderTextColor="#94a3b8"
                    textAlign="right"
                    keyboardType="number-pad"
                  />
                  <TouchableOpacity
                    style={styles.verifyBtn}
                    onPress={handleVerifyOtpCode}
                    disabled={loading}
                  >
                    <Text style={styles.primaryBtnText}>
                      {loading ? "جاري التحقق..." : "تأكيد الرمز وتسجيل الدخول"}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          ) : (
            <TouchableOpacity style={styles.primaryBtn} onPress={handleQuickProfileLogin}>
              <Text style={styles.primaryBtnText}>تسجيل الدخول والمتابعة</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.guestBtn} onPress={onContinueAsGuest}>
            <Text style={styles.guestBtnText}>الدخول السريع كتجربة فورية</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute" as any,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(6, 4, 15, 0.92)",
    zIndex: 1000,
  },
  scrollWrap: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#120e24",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#2c2254",
    padding: 18,
    gap: 12,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#1b1436",
    borderWidth: 1,
    borderColor: "#2f245c",
    alignItems: "center",
    justifyContent: "center",
  },
  iconBtnText: { color: "#e2e8f0", fontSize: 15, fontWeight: "800" },
  logoBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#4f46e5",
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: { color: "#ffffff", fontSize: 22, fontWeight: "900" },
  title: { color: "#ffffff", fontSize: 20, fontWeight: "900", textAlign: "center" },
  subtitle: { color: "#cbd5e1", fontSize: 13, lineHeight: 20, textAlign: "center" },
  segmentRow: {
    flexDirection: "row",
    backgroundColor: "#181230",
    borderRadius: 14,
    padding: 4,
    gap: 6,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: "center",
  },
  segmentBtnActive: {
    backgroundColor: "#6d28d9",
  },
  segmentText: { color: "#cbd5e1", fontSize: 12, fontWeight: "800" },
  segmentTextActive: { color: "#ffffff" },
  errorBox: {
    backgroundColor: "#3b1219",
    borderWidth: 1,
    borderColor: "#ef4444",
    borderRadius: 12,
    padding: 10,
  },
  errorText: { color: "#fca5a5", fontSize: 12, fontWeight: "700", textAlign: "center" },
  successBox: {
    backgroundColor: "#0e2920",
    borderWidth: 1,
    borderColor: "#10b981",
    borderRadius: 12,
    padding: 10,
  },
  successText: { color: "#6ee7b7", fontSize: 12, fontWeight: "700", textAlign: "center" },
  fieldGroup: { gap: 5 },
  label: { color: "#c4b5fd", fontSize: 12, fontWeight: "800", textAlign: "right" },
  input: {
    backgroundColor: "#181230",
    color: "#ffffff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#2d2357",
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
  },
  otpBox: {
    backgroundColor: "#16102c",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#2c2254",
    padding: 12,
    gap: 8,
  },
  primaryBtn: {
    backgroundColor: "#7c3aed",
    borderRadius: 16,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 2,
  },
  verifyBtn: {
    backgroundColor: "#4f46e5",
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
  },
  primaryBtnText: { color: "#ffffff", fontSize: 14, fontWeight: "800" },
  guestBtn: {
    backgroundColor: "#1a1433",
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2b2154",
  },
  guestBtnText: { color: "#cbd5e1", fontSize: 13, fontWeight: "700" },
});
