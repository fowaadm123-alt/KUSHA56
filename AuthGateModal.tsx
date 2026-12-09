import React, { useEffect, useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { supabase } from "./supabase";

type Mode = "login" | "signup" | "verify";
type RecoveryType = "password" | "username" | null;

interface AuthGateModalProps {
  visible?: boolean;
  onClose?: () => void;
  onAuthenticated?: (userData?: {
    name?: string;
    handle?: string;
    email?: string;
  }) => void;
  onSuccess?: (userData?: {
    name?: string;
    handle?: string;
    email?: string;
  }) => void;
  onCompleteAuth?: (userData: { displayName: string; handle: string; email?: string }) => void;
  onContinueAsGuest?: () => void;
  initialName?: string;
  initialHandle?: string;
}

function normalizeHandle(raw: string): string {
  const cleaned = raw.trim().replace(/^@+/, "").replace(/\s+/g, "_").toLowerCase();
  return cleaned ? `@${cleaned}` : "";
}

export function AuthGateModal({
  visible = true,
  onClose,
  onAuthenticated,
  onSuccess,
  onCompleteAuth,
  onContinueAsGuest,
}: AuthGateModalProps) {
  const [mode, setMode] = useState<Mode>("login");

  // حقول تسجيل الدخول (تبدأ نظيفة للتسجيل/الدخول الجديد)
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // حقول إنشاء حساب جديد
  const [signupUsername, setSignupUsername] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupConfirmPassword, setSignupConfirmPassword] = useState("");

  // حقل التأكيد بالإيميل
  const [verifyEmail, setVerifyEmail] = useState("");

  // استعادة اسم المستخدم أو كلمة المرور
  const [recoveryType, setRecoveryType] = useState<RecoveryType>(null);
  const [recoveryEmail, setRecoveryEmail] = useState("");

  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const notifySuccess = (payload?: { name?: string; handle?: string; email?: string }) => {
    const cleanHandle = payload?.handle || "@user";
    const cleanName = payload?.name || cleanHandle.replace(/^@/, "");
    onAuthenticated?.(payload);
    onSuccess?.(payload);
    onCompleteAuth?.({
      displayName: cleanName,
      handle: cleanHandle,
      email: payload?.email,
    });
    onClose?.();
  };

  // تحديث تلقائي عند عودة الجلسة أو تأكيد البريد الإلكتروني عبر Supabase
  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const session = data?.session;
        if (mounted && session?.user) {
          const meta = (session.user.user_metadata || {}) as Record<string, string>;
          const handle = normalizeHandle(
            meta.handle || meta.username || session.user.email?.split("@")[0] || "user"
          );
          notifySuccess({
            name: meta.display_name || meta.name || handle.replace(/^@/, ""),
            handle,
            email: session.user.email || "",
          });
        }
      } catch {
        // تجاهل الأخطاء الصامتة عند عدم وجود جلسة
      }
    };

    checkSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if ((event === "SIGNED_IN" || event === "USER_UPDATED" || event === "TOKEN_REFRESHED") && session?.user) {
        const meta = session.user.user_metadata || {};
        const handle = normalizeHandle(meta.handle || meta.username || session.user.email?.split("@")[0] || "user");
        setStatusMsg("تم تسجيل الدخول وتأكيد الحساب تلقائياً.");
        setErrorMsg(null);
        notifySuccess({
          name: meta.display_name || meta.name || handle.replace(/^@/, ""),
          handle,
          email: session.user.email || "",
        });
      }
    });

    return () => {
      mounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const resetMessages = () => {
    setStatusMsg(null);
    setErrorMsg(null);
  };

  // البحث عن البريد الإلكتروني المرتبط باسم المستخدم عبر جدول profiles في Supabase
  const resolveEmailFromUsername = async (rawHandle: string): Promise<string | null> => {
    const handle = normalizeHandle(rawHandle);
    if (!handle) return null;
    try {
      const { data } = await supabase
        .from("profiles")
        .select("email, handle, username")
        .or(`handle.eq.${handle},username.eq.${handle.replace(/^@/, "")}`)
        .limit(1)
        .maybeSingle();
      if (data?.email) return String(data.email).trim();
    } catch {
      // في حال عدم وجود عمود email في profiles نتابع حسب المتاح
    }
    return null;
  };

  // 1. تسجيل الدخول باسم المستخدم + كلمة المرور
  const handleLogin = async () => {
    resetMessages();
    const cleanUser = loginUsername.trim();
    if (!cleanUser) {
      setErrorMsg("يرجى إدخال اسم المستخدم.");
      return;
    }
    if (!loginPassword) {
      setErrorMsg("يرجى إدخال كلمة المرور.");
      return;
    }

    setLoading(true);
    try {
      let emailToUse = cleanUser.includes("@") && cleanUser.includes(".") ? cleanUser : "";
      if (!emailToUse) {
        const foundEmail = await resolveEmailFromUsername(cleanUser);
        if (foundEmail) emailToUse = foundEmail;
      }

      if (!emailToUse) {
        setErrorMsg("تعذر العثور على بريد إلكتروني مرتبط باسم المستخدم هذا. استخدم «نسيت اسم المستخدم» أو «تأكيد بالإيميل».");
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailToUse,
        password: loginPassword,
      });

      if (error) {
        setErrorMsg(error.message || "بيانات الدخول غير صحيحة.");
        setLoading(false);
        return;
      }

      const handle = normalizeHandle(cleanUser) || normalizeHandle(emailToUse.split("@")[0]);
      setStatusMsg("تم تسجيل الدخول بنجاح.");
      notifySuccess({
        name: data.user?.user_metadata?.display_name || handle.replace(/^@/, ""),
        handle,
        email: emailToUse,
      });
    } catch (e: any) {
      setErrorMsg(e?.message || "حدث خطأ أثناء تسجيل الدخول.");
    } finally {
      setLoading(false);
    }
  };

  // 2. إنشاء حساب جديد (اسم المستخدم + الإيميل + كلمة السر + تأكيد كلمة السر)
  const handleSignup = async () => {
    resetMessages();
    const handle = normalizeHandle(signupUsername);
    const email = signupEmail.trim().toLowerCase();

    if (!handle || handle.length < 2) {
      setErrorMsg("يرجى إدخال اسم مستخدم صحيح.");
      return;
    }
    if (!email || !email.includes("@")) {
      setErrorMsg("يرجى إدخال بريد إلكتروني صحيح.");
      return;
    }
    if (signupPassword.length < 6) {
      setErrorMsg("يجب أن تتكون كلمة السر من 6 أحرف على الأقل.");
      return;
    }
    if (signupPassword !== signupConfirmPassword) {
      setErrorMsg("كلمة السر وتأكيد كلمة السر غير متطابقين.");
      return;
    }

    setLoading(true);
    try {
      const redirectUrl = typeof window !== "undefined" ? `${window.location.origin}/` : undefined;
      const { data, error } = await supabase.auth.signUp({
        email,
        password: signupPassword,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            handle,
            username: handle.replace(/^@/, ""),
            display_name: handle.replace(/^@/, ""),
          },
        },
      });

      if (error) {
        setErrorMsg(error.message || "تعذر إنشاء الحساب.");
        setLoading(false);
        return;
      }

      if (data?.session?.user) {
        setStatusMsg("تم إنشاء الحساب وتسجيل الدخول بنجاح.");
        notifySuccess({
          name: handle.replace(/^@/, ""),
          handle,
          email,
        });
      } else {
        setVerifyEmail(email);
        setStatusMsg("تم إنشاء الحساب! تم إرسال رسالة تأكيد إلى بريدك الإلكتروني لتفعيل الحساب.");
      }
    } catch (e: any) {
      setErrorMsg(e?.message || "حدث خطأ أثناء إنشاء الحساب.");
    } finally {
      setLoading(false);
    }
  };

  // 3. التأكيد بالإيميل (Magic Link / رابط تأكيد البريد)
  const handleVerifyEmail = async () => {
    resetMessages();
    const email = verifyEmail.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      setErrorMsg("يرجى إدخال بريد إلكتروني صحيح للتأكيد.");
      return;
    }

    setLoading(true);
    try {
      const redirectUrl = typeof window !== "undefined" ? `${window.location.origin}/` : undefined;
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (error) {
        setErrorMsg(error.message || "تعذر إرسال رسالة التأكيد.");
        setLoading(false);
        return;
      }

      setStatusMsg("تم إرسال رابط التأكيد إلى بريدك الإلكتروني. افتح الرسالة واضغط على الرابط لتسجيل الدخول تلقائياً.");
    } catch (e: any) {
      setErrorMsg(e?.message || "حدث خطأ أثناء إرسال رسالة التأكيد.");
    } finally {
      setLoading(false);
    }
  };

  // 4. نسيت كلمة المرور / نسيت اسم المستخدم
  const handleRecoverySubmit = async () => {
    resetMessages();
    const email = recoveryEmail.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      setErrorMsg("يرجى إدخال البريد الإلكتروني المسجل بالحساب.");
      return;
    }

    setLoading(true);
    try {
      if (recoveryType === "password") {
        const redirectUrl = typeof window !== "undefined" ? `${window.location.origin}/` : undefined;
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: redirectUrl,
        });
        if (error) {
          setErrorMsg(error.message || "تعذر إرسال رابط استعادة كلمة المرور.");
        } else {
          setStatusMsg("تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.");
        }
      } else if (recoveryType === "username") {
        const { data } = await supabase
          .from("profiles")
          .select("handle, username")
          .eq("email", email)
          .limit(1)
          .maybeSingle();

        if (data?.handle || data?.username) {
          const foundHandle = normalizeHandle(String(data.handle || data.username));
          setStatusMsg(`اسم المستخدم المرتبط بهذا البريد هو: ${foundHandle}`);
          setLoginUsername(foundHandle);
        } else {
          setStatusMsg("إذا كان هذا البريد مسجلاً لدينا، تحقق من صندوق الوارد أو تواصل لاستعادة اسم المستخدم.");
        }
      }
    } catch (e: any) {
      setErrorMsg(e?.message || "تعذر إتمام طلب الاستعادة.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.backdrop}
      >
        <View style={styles.card}>
          <View style={styles.topBar}>
            <TouchableOpacity style={styles.iconCircle} onPress={() => setMode("verify")}>
              <Text style={styles.iconCircleText}>✉</Text>
            </TouchableOpacity>
            <Text style={styles.brandTitle}>TANRA</Text>
            <TouchableOpacity style={styles.iconCircle} onPress={onClose}>
              <Text style={styles.iconCircleText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* التبويبات الرئيسية الثلاثة */}
          <View style={styles.tabsRow}>
            <TouchableOpacity
              style={[styles.tabBtn, mode === "login" && styles.tabBtnActive]}
              onPress={() => {
                setMode("login");
                setRecoveryType(null);
                resetMessages();
              }}
            >
              <Text style={[styles.tabText, mode === "login" && styles.tabTextActive]}>
                دخول
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, mode === "signup" && styles.tabBtnActive]}
              onPress={() => {
                setMode("signup");
                setRecoveryType(null);
                resetMessages();
              }}
            >
              <Text style={[styles.tabText, mode === "signup" && styles.tabTextActive]}>
                إنشاء حساب
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, mode === "verify" && styles.tabBtnActive]}
              onPress={() => {
                setMode("verify");
                setRecoveryType(null);
                resetMessages();
              }}
            >
              <Text style={[styles.tabText, mode === "verify" && styles.tabTextActive]}>
                تأكيد بالإيميل
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {errorMsg ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {statusMsg ? (
              <View style={styles.successBox}>
                <Text style={styles.successText}>{statusMsg}</Text>
              </View>
            ) : null}

            {recoveryType ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  {recoveryType === "password" ? "نسيت كلمة المرور" : "نسيت اسم المستخدم"}
                </Text>
                <Text style={styles.hintText}>
                  {recoveryType === "password"
                    ? "أدخل بريدك الإلكتروني لإرسال رابط إعادة تعيين كلمة المرور."
                    : "أدخل بريدك الإلكتروني للبحث عن اسم المستخدم المرتبط بحسابك."}
                </Text>

                <Text style={styles.label}>البريد الإلكتروني</Text>
                <TextInput
                  style={styles.input}
                  placeholder="name@example.com"
                  placeholderTextColor="#7c729e"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={recoveryEmail}
                  onChangeText={setRecoveryEmail}
                />

                <TouchableOpacity style={styles.primaryBtn} onPress={handleRecoverySubmit} disabled={loading}>
                  {loading ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      {recoveryType === "password" ? "إرسال رابط الاستعادة" : "عرض اسم المستخدم"}
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.linkCenterBtn}
                  onPress={() => {
                    setRecoveryType(null);
                    resetMessages();
                  }}
                >
                  <Text style={styles.linkText}>العودة إلى تسجيل الدخول</Text>
                </TouchableOpacity>
              </View>
            ) : mode === "login" ? (
              <View style={styles.section}>
                <Text style={styles.label}>اسم المستخدم</Text>
                <TextInput
                  style={styles.input}
                  placeholder="@username"
                  placeholderTextColor="#7c729e"
                  autoCapitalize="none"
                  value={loginUsername}
                  onChangeText={setLoginUsername}
                />

                <Text style={styles.label}>كلمة المرور</Text>
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor="#7c729e"
                  secureTextEntry
                  autoCapitalize="none"
                  value={loginPassword}
                  onChangeText={setLoginPassword}
                />

                <View style={styles.recoveryRow}>
                  <TouchableOpacity
                    onPress={() => {
                      resetMessages();
                      setRecoveryEmail(signupEmail || verifyEmail || "");
                      setRecoveryType("password");
                    }}
                  >
                    <Text style={styles.linkText}>نسيت كلمة المرور</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      resetMessages();
                      setRecoveryEmail(signupEmail || verifyEmail || "");
                      setRecoveryType("username");
                    }}
                  >
                    <Text style={styles.linkText}>نسيت اسم المستخدم</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin} disabled={loading}>
                  {loading ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text style={styles.primaryBtnText}>تسجيل الدخول</Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : mode === "signup" ? (
              <View style={styles.section}>
                <Text style={styles.label}>اسم المستخدم</Text>
                <TextInput
                  style={styles.input}
                  placeholder="@username"
                  placeholderTextColor="#7c729e"
                  autoCapitalize="none"
                  value={signupUsername}
                  onChangeText={setSignupUsername}
                />

                <Text style={styles.label}>البريد الإلكتروني</Text>
                <TextInput
                  style={styles.input}
                  placeholder="name@example.com"
                  placeholderTextColor="#7c729e"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={signupEmail}
                  onChangeText={setSignupEmail}
                />

                <Text style={styles.label}>كلمة السر</Text>
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor="#7c729e"
                  secureTextEntry
                  autoCapitalize="none"
                  value={signupPassword}
                  onChangeText={setSignupPassword}
                />

                <Text style={styles.label}>تأكيد كلمة السر</Text>
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor="#7c729e"
                  secureTextEntry
                  autoCapitalize="none"
                  value={signupConfirmPassword}
                  onChangeText={setSignupConfirmPassword}
                />

                <TouchableOpacity style={styles.primaryBtn} onPress={handleSignup} disabled={loading}>
                  {loading ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text style={styles.primaryBtnText}>إنشاء حساب</Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.section}>
                <Text style={styles.hintText}>
                  أدخل بريدك الإلكتروني لإرسال رابط التأكيد، وسيتم تحديث دخولك تلقائياً بمجرد الضغط على الرابط.
                </Text>

                <Text style={styles.label}>البريد الإلكتروني</Text>
                <TextInput
                  style={styles.input}
                  placeholder="name@example.com"
                  placeholderTextColor="#7c729e"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={verifyEmail}
                  onChangeText={setVerifyEmail}
                />

                <TouchableOpacity style={styles.primaryBtn} onPress={handleVerifyEmail} disabled={loading}>
                  {loading ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text style={styles.primaryBtnText}>إرسال رابط التأكيد بالإيميل</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
                      {onContinueAsGuest ? (
              <TouchableOpacity
                style={styles.linkCenterBtn}
                onPress={() => {
                  onContinueAsGuest();
                  onClose?.();
                }}
              >
                <Text style={styles.linkText}>المتابعة كضيف</Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(5, 3, 15, 0.85)",
    justifyContent: "center",
    padding: 16,
  },
  card: {
    backgroundColor: "#130e29",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#2d2159",
    padding: 16,
    maxHeight: "90%",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#211847",
    alignItems: "center",
    justifyContent: "center",
  },
  iconCircleText: {
    color: "#e2e8f0",
    fontSize: 14,
    fontWeight: "800",
  },
  brandTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 1,
  },
  tabsRow: {
    flexDirection: "row",
    backgroundColor: "#0c081c",
    borderRadius: 14,
    padding: 4,
    marginBottom: 14,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 11,
    alignItems: "center",
  },
  tabBtnActive: {
    backgroundColor: "#6d28d9",
  },
  tabText: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "800",
  },
  tabTextActive: {
    color: "#ffffff",
  },
  scrollContent: {
    paddingBottom: 6,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "900",
    textAlign: "right",
  },
  hintText: {
    color: "#cbd5e1",
    fontSize: 12,
    lineHeight: 18,
    textAlign: "right",
    marginBottom: 4,
  },
  label: {
    color: "#e2e8f0",
    fontSize: 12,
    fontWeight: "800",
    textAlign: "right",
    marginTop: 4,
  },
  input: {
    backgroundColor: "#0b071a",
    borderWidth: 1,
    borderColor: "#2e225c",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#ffffff",
    fontSize: 13,
    textAlign: "right",
  },
  recoveryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
    marginBottom: 4,
  },
  linkText: {
    color: "#a78bfa",
    fontSize: 12,
    fontWeight: "800",
  },
  linkCenterBtn: {
    alignItems: "center",
    marginTop: 8,
  },
  primaryBtn: {
    backgroundColor: "#7c3aed",
    borderRadius: 13,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  primaryBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "900",
  },
  errorBox: {
    backgroundColor: "rgba(220, 38, 38, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(248, 113, 113, 0.45)",
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 12,
    textAlign: "right",
    lineHeight: 18,
  },
  successBox: {
    backgroundColor: "rgba(16, 185, 129, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(52, 211, 153, 0.45)",
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
  },
  successText: {
    color: "#6ee7b7",
    fontSize: 12,
    textAlign: "right",
    lineHeight: 18,
  },
});
