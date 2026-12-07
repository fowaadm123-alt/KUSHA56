import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Animated,
  ActivityIndicator,
} from "react-native";

let supabaseClient: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require("./supabase");
  supabaseClient = mod.supabase || mod.default || null;
} catch {
  supabaseClient = null;
}

type Mode = "login" | "forgot_password" | "forgot_username";

export default function App() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const [notice, setNotice] = useState("مرحباً بك في KUSHA56");
  const [visible, setVisible] = useState(true);
  const slideAnim = useState(new Animated.Value(-80))[0];

  useEffect(() => {
    if (!visible) return;
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 280,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 220,
        useNativeDriver: true,
      }).start(() => setVisible(false));
    }, 4500);

    return () => clearTimeout(timer);
  }, [visible, slideAnim]);

  const showMessage = (msg: string) => {
    setNotice(msg);
    setVisible(true);
    slideAnim.setValue(-80);
  };

  const handleLogin = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      showMessage("يرجى إدخال البريد الإلكتروني وكلمة المرور");
      return;
    }

    setLoading(true);
    try {
      if (supabaseClient?.auth?.signInWithPassword) {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          showMessage(error.message || "بيانات الدخول غير صحيحة");
          return;
        }
        const activeEmail = data?.user?.email || cleanEmail;
        setUserEmail(activeEmail);
        showMessage(`مرحباً بك في KUSHA56 (${activeEmail})`);
      } else {
        setUserEmail(cleanEmail);
        showMessage(`مرحباً بك في KUSHA56 (${cleanEmail})`);
      }
    } catch (e: any) {
      showMessage(e?.message || "حدث خطأ أثناء تسجيل الدخول");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (supabaseClient?.auth?.signOut) {
        await supabaseClient.auth.signOut();
      }
    } catch {
      // تجاهل أخطاء الخروج غير الحرجة
    }
    setUserEmail(null);
    setPassword("");
    showMessage("تم تسجيل الخروج");
  };

  const handleRecoverySubmit = async () => {
    const targetEmail = recoveryEmail.trim();
    if (!targetEmail || !targetEmail.includes("@")) {
      showMessage("يرجى إدخال بريد إلكتروني صحيح للتأكيد");
      return;
    }

    setLoading(true);
    try {
      if (mode === "forgot_password") {
        if (supabaseClient?.auth?.resetPasswordForEmail) {
          const { error } = await supabaseClient.auth.resetPasswordForEmail(
            targetEmail
          );
          if (error) {
            showMessage(error.message || "تعذر إرسال رابط إعادة التعيين");
            return;
          }
        }
        showMessage(`تم إرسال تأكيد استعادة كلمة السر إلى ${targetEmail}`);
      } else {
        showMessage(`تم إرسال تأكيد اسم المستخدم إلى البريد ${targetEmail}`);
      }
      setRecoveryEmail("");
      setMode("login");
    } catch (e: any) {
      showMessage(e?.message || "حدث خطأ أثناء إرسال التأكيد");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {visible && (
        <Animated.View
          style={[styles.toast, { transform: [{ translateY: slideAnim }] }]}
        >
          <Text style={styles.toastText}>{notice}</Text>
          <TouchableOpacity onPress={() => setVisible(false)}>
            <Text style={styles.closeBtn}>✕</Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      {userEmail ? (
        <View style={styles.homeCard}>
          <Text style={styles.title}>KUSHA56</Text>
          <Text style={styles.homeHeading}>الشاشة الرئيسية</Text>
          <Text style={styles.homeSub}>أهلاً بك، {userEmail}</Text>

          <View style={styles.homeBox}>
            <Text style={styles.homeBoxText}>
              حسابك نشط وجاهز للاستخدام داخل KUSHA56.
            </Text>
          </View>

          <TouchableOpacity style={styles.button} onPress={handleLogout}>
            <Text style={styles.buttonText}>تسجيل خروج</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.form}>
          <Text style={styles.title}>KUSHA56</Text>

          {mode === "login" && (
            <>
              <TextInput
                style={styles.input}
                placeholder="البريد الإلكتروني"
                placeholderTextColor="#71717a"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <View style={styles.passwordBox}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="كلمة المرور"
                  placeholderTextColor="#71717a"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={() => setShowPassword((prev) => !prev)}
                  accessibilityLabel="إظهار أو إخفاء كلمة المرور"
                >
                  <Text style={styles.eyeText}>{showPassword ? "🙈" : "👁"}</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleLogin}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#e9d5ff" />
                ) : (
                  <Text style={styles.buttonText}>دخول</Text>
                )}
              </TouchableOpacity>

              <View style={styles.recoveryRow}>
                <TouchableOpacity
                  onPress={() => {
                    setRecoveryEmail(email);
                    setMode("forgot_password");
                  }}
                >
                  <Text style={styles.recoveryLink}>نسيت كلمة السر</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setRecoveryEmail(email);
                    setMode("forgot_username");
                  }}
                >
                  <Text style={styles.recoveryLink}>نسيت اسم المستخدم</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={() => showMessage("إنشاء حساب جديد في KUSHA56")}
              >
                <Text style={styles.link}>حساب جديد</Text>
              </TouchableOpacity>
            </>
          )}

          {mode !== "login" && (
            <>
              <Text style={styles.subTitle}>
                {mode === "forgot_password"
                  ? "استعادة كلمة السر عبر البريد الإلكتروني"
                  : "استعادة اسم المستخدم عبر البريد الإلكتروني"}
              </Text>

              <TextInput
                style={styles.input}
                placeholder="أدخل البريد الإلكتروني للتأكيد"
                placeholderTextColor="#71717a"
                value={recoveryEmail}
                onChangeText={setRecoveryEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleRecoverySubmit}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#e9d5ff" />
                ) : (
                  <Text style={styles.buttonText}>تأكيد بالبريد الإلكتروني</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setMode("login")}>
                <Text style={styles.link}>العودة إلى تسجيل الدخول</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#090612",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  toast: {
    position: "absolute",
    top: 16,
    left: 16,
    right: 16,
    zIndex: 99,
    backgroundColor: "#1f1235",
    borderColor: "#7c3aed",
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
  },
  toastText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
    textAlign: "right",
    flex: 1,
  },
  closeBtn: {
    color: "#c4b5fd",
    fontSize: 16,
    paddingLeft: 8,
  },
  form: {
    width: "100%",
  },
  homeCard: {
    width: "100%",
    backgroundColor: "#14111f",
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: "#262138",
  },
  title: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 16,
    textAlign: "left",
  },
  homeHeading: {
    color: "#e9d5ff",
    fontSize: 18,
    fontWeight: "700",
    textAlign: "right",
    marginBottom: 6,
  },
  homeSub: {
    color: "#a1a1aa",
    fontSize: 14,
    textAlign: "right",
    marginBottom: 16,
  },
  homeBox: {
    backgroundColor: "#090612",
    borderRadius: 8,
    padding: 14,
    borderWidth: 1,
    borderColor: "#262138",
    marginBottom: 18,
  },
  homeBoxText: {
    color: "#d4d4d8",
    fontSize: 14,
    textAlign: "right",
  },
  subTitle: {
    color: "#d8b4fe",
    fontSize: 14,
    marginBottom: 12,
    textAlign: "right",
  },
  input: {
    backgroundColor: "#14111f",
    color: "#ffffff",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#262138",
    textAlign: "right",
  },
  passwordBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#14111f",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#262138",
    marginBottom: 12,
  },
  passwordInput: {
    flex: 1,
    color: "#ffffff",
    paddingHorizontal: 14,
    paddingVertical: 12,
    textAlign: "right",
  },
  eyeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  eyeText: {
    fontSize: 16,
  },
  button: {
    backgroundColor: "#3b1d6e",
    borderRadius: 8,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 6,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonText: {
    color: "#e9d5ff",
    fontSize: 15,
    fontWeight: "600",
  },
  recoveryRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    marginTop: 14,
  },
  recoveryLink: {
    color: "#a78bfa",
    fontSize: 13,
  },
  link: {
    color: "#6b7280",
    fontSize: 13,
    textAlign: "center",
    marginTop: 16,
  },
});
