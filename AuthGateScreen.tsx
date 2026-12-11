import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { supabase } from "./supabase";

interface AuthCompletePayload { displayName: string; handle: string; email?: string; username?: string; guest?: boolean; }
interface AuthGateScreenProps { visible?: boolean; initialName?: string; initialHandle?: string; onClose?: () => void; onCompleteAuth?: (payload: AuthCompletePayload) => void; onContinueAsGuest?: () => void; onSuccess?: (userInfo?: AuthCompletePayload) => void; }

const normHandle = (raw: string): string => raw.trim().replace(/^@+/, "").toLowerCase().replace(/[^a-z0-9_]/g, "");

export const AuthGateScreen: React.FC<AuthGateScreenProps> = ({ visible = true, initialName = "", initialHandle = "", onClose, onCompleteAuth, onContinueAsGuest, onSuccess }) => {
  const [mode, setMode] = useState<"login" | "signup" | "reset">("signup");
  const [identifier, setIdentifier] = useState(initialHandle || initialName);
  const [displayName, setDisplayName] = useState(initialName);
  const [username, setUsername] = useState(normHandle(initialHandle || initialName));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpRequired, setOtpRequired] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [pendingHandle, setPendingHandle] = useState("");
  const [pendingDisplayName, setPendingDisplayName] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!visible) return null;
  const finishAuth = (payload: AuthCompletePayload) => { onCompleteAuth?.(payload); onSuccess?.(payload); };

  const syncProfile = async (userId: string | undefined, emailVal: string, handleVal: string, nameVal: string) => {
    const cleanHandle = normHandle(handleVal) || emailVal.split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "");
    const cleanName = nameVal.trim() || cleanHandle || emailVal.split("@")[0];
    const row: Record<string, any> = { email: emailVal.trim().toLowerCase(), username: cleanHandle, display_name: cleanName };
    if (userId) row.id = userId;
    await supabase.from("profiles").upsert(row, { onConflict: "email" });
    return { cleanHandle, cleanName };
  };

  const resolveEmail = async (rawInput: string): Promise<{ email: string; handle?: string } | null> => {
    const cleaned = rawInput.trim();
    if (!cleaned) return null;
    if (cleaned.includes("@") && cleaned.includes(".")) return { email: cleaned.toLowerCase() };
    const handle = normHandle(cleaned);
    if (!handle) return null;
    const { data, error } = await supabase.from("profiles").select("email, username").ilike("username", handle).limit(1).maybeSingle();
    if (error || !data?.email) return null;
    return { email: String(data.email).toLowerCase(), handle: String(data.username || handle) };
  };

  const handleLogin = async () => {
    setErrorMsg(null); setInfoMsg(null);
    if (!identifier.trim() || !password) { setErrorMsg("أدخل البريد الإلكتروني أو اسم المستخدم وكلمة المرور"); return; }
    setLoading(true);
    try {
      const resolved = await resolveEmail(identifier);
      if (!resolved?.email) { setErrorMsg("اسم المستخدم أو البريد الإلكتروني غير مسجل"); return; }
      const { data, error } = await supabase.auth.signInWithPassword({ email: resolved.email, password });
      if (error) { setErrorMsg(error.message || "بيانات الدخول غير صحيحة"); return; }
      const { data: prof } = await supabase.from("profiles").select("username, display_name").eq("email", resolved.email).maybeSingle();
      const activeHandle = normHandle(String(prof?.username || resolved.handle || data.user?.user_metadata?.username || ""));
      const activeName = String(prof?.display_name || data.user?.user_metadata?.display_name || activeHandle || resolved.email.split("@")[0]);
      await syncProfile(data.user?.id, data.user?.email ?? resolved.email, activeHandle, activeName);
      finishAuth({ displayName: activeName, handle: activeHandle, email: data.user?.email ?? resolved.email, username: activeHandle || undefined });
    } finally { setLoading(false); }
  };

  const handleSignup = async () => {
    setErrorMsg(null); setInfoMsg(null);
    const cleanEmail = email.trim().toLowerCase();
    const cleanHandle = normHandle(username);
    const cleanName = displayName.trim() || cleanHandle;
    if (!cleanEmail || !password) { setErrorMsg("أدخل البريد الإلكتروني وكلمة المرور"); return; }
    if (!cleanHandle || cleanHandle.length < 3) { setErrorMsg("أدخل اسم مستخدم صحيحاً (3 أحرف إنجليزية أو أرقام على الأقل)"); return; }
    if (password.length < 6) { setErrorMsg("يجب أن تكون كلمة المرور 6 أحرف على الأقل"); return; }
    if (password !== confirmPassword) { setErrorMsg("كلمتا المرور غير متطابقتين"); return; }
    setLoading(true);
    try {
      const { data: existing } = await supabase.from("profiles").select("username").ilike("username", cleanHandle).limit(1).maybeSingle();
      if (existing?.username) { setErrorMsg("اسم المستخدم محجوز بالفعل، اختر اسماً آخر"); return; }
      const redirectUrl = Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : undefined;
      const { data, error } = await supabase.auth.signUp({ email: cleanEmail, password, options: { emailRedirectTo: redirectUrl, data: { username: cleanHandle, display_name: cleanName } } });
      if (error) { setErrorMsg(error.message || "تعذر إنشاء الحساب"); return; }
      setPendingEmail(cleanEmail); setPendingHandle(cleanHandle); setPendingDisplayName(cleanName); setOtpRequired(true); setOtpCode("");
      if (data.session) await syncProfile(data.user?.id, cleanEmail, cleanHandle, cleanName);
      setInfoMsg("تم إرسال رمز التحقق إلى بريدك الإلكتروني. أدخل الرمز لتأكيد الحساب.");
    } finally { setLoading(false); }
  };

  const handleVerifyOtp = async () => {
    setErrorMsg(null); setInfoMsg(null);
    const code = otpCode.trim();
    const targetEmail = pendingEmail || email.trim().toLowerCase();
    if (!targetEmail || !code) { setErrorMsg("أدخل رمز التحقق المرسل إلى بريدك الإلكتروني"); return; }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({ email: targetEmail, token: code, type: "signup" });
      if (error) { setErrorMsg(error.message || "رمز التحقق غير صحيح أو منتهي الصلاحية"); return; }
      const activeHandle = pendingHandle || normHandle(String(data.user?.user_metadata?.username || username)) || targetEmail.split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "");
      const activeName = pendingDisplayName || String(data.user?.user_metadata?.display_name || displayName || activeHandle);
      await syncProfile(data.user?.id, data.user?.email ?? targetEmail, activeHandle, activeName);
      setOtpRequired(false);
      finishAuth({ displayName: activeName, handle: activeHandle, email: data.user?.email ?? targetEmail, username: activeHandle });
    } finally { setLoading(false); }
  };

  const handleResendOtp = async () => {
    setErrorMsg(null); setInfoMsg(null);
    const targetEmail = pendingEmail || email.trim().toLowerCase();
    if (!targetEmail) { setErrorMsg("لا يوجد بريد إلكتروني لإعادة إرسال الرمز"); return; }
    setLoading(true);
    try {
      const redirectUrl = Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : undefined;
      const { error } = await supabase.auth.resend({ type: "signup", email: targetEmail, options: { emailRedirectTo: redirectUrl } });
      if (error) { setErrorMsg(error.message || "تعذر إعادة إرسال رمز التحقق"); return; }
      setInfoMsg("تمت إعادة إرسال رمز التحقق إلى بريدك الإلكتروني.");
    } finally { setLoading(false); }
  };

  const handleResetPassword = async () => {
    setErrorMsg(null); setInfoMsg(null); setLoading(true);
    try {
      const resolved = await resolveEmail(email || identifier);
      if (!resolved?.email) { setErrorMsg("أدخل بريداً إلكترونياً أو اسم مستخدم مسجلاً لاستعادة كلمة المرور"); return; }
      const redirectUrl = Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : undefined;
      const { error } = await supabase.auth.resetPasswordForEmail(resolved.email, { redirectTo: redirectUrl });
      if (error) { setErrorMsg(error.message || "تعذر إرسال رابط الاستعادة"); return; }
      setResetSent(true); setInfoMsg("تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني.");
    } finally { setLoading(false); }
  };

  const handleGuestContinue = () => {
    const cleanHandle = normHandle(username || identifier || initialHandle);
    const cleanName = (displayName || username || identifier || initialName).trim() || "ضيف";
    onContinueAsGuest?.();
    finishAuth({ displayName: cleanName, handle: cleanHandle, guest: true });
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.brandTitle}>TANRA</Text>
            {onClose ? (<TouchableOpacity onPress={onClose} style={styles.closeBtn}><Text style={styles.closeBtnText}>إغلاق</Text></TouchableOpacity>) : null}
          </View>
          <Text style={styles.subtitle}>{otpRequired ? `تأكيد البريد الإلكتروني (${pendingEmail || email})` : mode === "login" ? "تسجيل الدخول بالبريد الإلكتروني أو اسم المستخدم" : mode === "signup" ? "إنشاء حساب جديد مع تأكيد البريد واسم المستخدم" : "استعادة كلمة المرور"}</Text>
          {!otpRequired && (
            <View style={styles.tabsRow}>
              <TouchableOpacity style={[styles.tabBtn, mode === "signup" && styles.tabBtnActive]} onPress={() => { setMode("signup"); setErrorMsg(null); setInfoMsg(null); setResetSent(false); }}>
                <Text style={[styles.tabText, mode === "signup" && styles.tabTextActive]}>حساب جديد</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.tabBtn, mode === "login" && styles.tabBtnActive]} onPress={() => { setMode("login"); setErrorMsg(null); setInfoMsg(null); setResetSent(false); }}>
                <Text style={[styles.tabText, mode === "login" && styles.tabTextActive]}>دخول</Text>
              </TouchableOpacity>
            </View>
          )}
          {otpRequired ? (
            <>
              <TextInput style={styles.input} placeholder="أدخل رمز التحقق (OTP)" placeholderTextColor="#7b8794" value={otpCode} onChangeText={setOtpCode} keyboardType="number-pad" autoCapitalize="none" />
              {infoMsg ? <Text style={styles.infoText}>{infoMsg}</Text> : null}
              {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
              <TouchableOpacity style={styles.primaryBtn} disabled={loading} onPress={handleVerifyOtp}>{loading ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.primaryBtnText}>تأكيد الرمز وتفعيل الحساب</Text>}</TouchableOpacity>
              <TouchableOpacity style={styles.guestBtn} disabled={loading} onPress={handleResendOtp}><Text style={styles.guestBtnText}>إعادة إرسال الرمز</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => { setOtpRequired(false); setErrorMsg(null); setInfoMsg(null); }}><Text style={styles.linkText}>العودة لتعديل البيانات</Text></TouchableOpacity>
            </>
          ) : (
            <>
              {mode === "login" && (
                <>
                  <TextInput style={styles.input} placeholder="البريد الإلكتروني أو اسم المستخدم (@username)" placeholderTextColor="#7b8794" value={identifier} onChangeText={setIdentifier} autoCapitalize="none" />
                  <View style={styles.passwordRow}>
                    <TextInput style={[styles.input, styles.passwordInput]} placeholder="كلمة المرور" placeholderTextColor="#7b8794" value={password} onChangeText={setPassword} secureTextEntry={!showPassword} autoCapitalize="none" />
                    <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword((prev) => !prev)}><Text style={styles.eyeText}>{showPassword ? "إخفاء" : "إظهار"}</Text></TouchableOpacity>
                  </View>
                  <TouchableOpacity onPress={() => { setMode("reset"); setErrorMsg(null); setInfoMsg(null); }}><Text style={styles.linkText}>نسيت كلمة المرور؟</Text></TouchableOpacity>
                </>
              )}
              {mode === "signup" && (
                <>
                  <TextInput style={styles.input} placeholder="الاسم الظاهر" placeholderTextColor="#7b8794" value={displayName} onChangeText={setDisplayName} />
                  <TextInput style={styles.input} placeholder="اسم المستخدم (مثال: fouad_123)" placeholderTextColor="#7b8794" value={username} onChangeText={(val) => setUsername(normHandle(val))} autoCapitalize="none" />
                  <TextInput style={styles.input} placeholder="البريد الإلكتروني" placeholderTextColor="#7b8794" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
                  <TextInput style={styles.input} placeholder="كلمة المرور (6 أحرف فأكثر)" placeholderTextColor="#7b8794" value={password} onChangeText={setPassword} secureTextEntry={!showPassword} autoCapitalize="none" />
                  <TextInput style={styles.input} placeholder="تأكيد كلمة المرور" placeholderTextColor="#7b8794" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry={!showPassword} autoCapitalize="none" />
                </>
              )}
              {mode === "reset" && (
                <>
                  <TextInput style={styles.input} placeholder="البريد الإلكتروني أو اسم المستخدم" placeholderTextColor="#7b8794" value={email || identifier} onChangeText={(val) => { setEmail(val); setIdentifier(val); }} autoCapitalize="none" />
                  {resetSent && infoMsg ? <Text style={styles.infoText}>{infoMsg}</Text> : null}
                </>
              )}
              {infoMsg && !resetSent ? <Text style={styles.infoText}>{infoMsg}</Text> : null}
              {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
              <TouchableOpacity style={styles.primaryBtn} disabled={loading} onPress={mode === "login" ? handleLogin : mode === "signup" ? handleSignup : handleResetPassword}>{loading ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.primaryBtnText}>{mode === "login" ? "تسجيل الدخول" : mode === "signup" ? "إنشاء الحساب وإرسال رمز التحقق" : "إرسال رابط الاستعادة"}</Text>}</TouchableOpacity>
              <TouchableOpacity style={styles.guestBtn} onPress={handleGuestContinue}><Text style={styles.guestBtnText}>متابعة كضيف</Text></TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default AuthGateScreen;

const styles = StyleSheet.create({
  container: { position: Platform.OS === "web" ? ("fixed" as any) : "absolute", top: 0, left: 0, right: 0, bottom: 0, width: "100%", height: "100%", zIndex: 99999, elevation: 99999, backgroundColor: "#0b0f17" },
  scrollContent: { flexGrow: 1, justifyContent: "center", padding: 20 },
  card: { backgroundColor: "#141b29", borderRadius: 16, padding: 20, borderWidth: 1, borderColor: "#243047" },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  brandTitle: { color: "#ffffff", fontSize: 22, fontWeight: "700" },
  closeBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: "#1f293d" },
  closeBtnText: { color: "#cbd5e1", fontSize: 13 },
  subtitle: { color: "#94a3b8", fontSize: 14, marginBottom: 16 },
  tabsRow: { flexDirection: "row", backgroundColor: "#0b0f17", borderRadius: 10, padding: 4, marginBottom: 14 },
  tabBtn: { flex: 1, paddingVertical: 8, alignItems: "center", borderRadius: 8 },
  tabBtnActive: { backgroundColor: "#2563eb" },
  tabText: { color: "#94a3b8", fontWeight: "600" },
  tabTextActive: { color: "#ffffff" },
  input: { backgroundColor: "#0b0f17", borderWidth: 1, borderColor: "#243047", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, color: "#ffffff", marginBottom: 12 },
  passwordRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  passwordInput: { flex: 1, marginBottom: 0 },
  eyeBtn: { marginStart: 8, paddingHorizontal: 12, paddingVertical: 12, borderRadius: 10, backgroundColor: "#1f293d" },
  eyeText: { color: "#e2e8f0", fontSize: 13 },
  linkText: { color: "#60a5fa", fontSize: 13, marginTop: 10, marginBottom: 10 },
  infoText: { color: "#34d399", fontSize: 13, marginBottom: 12 },
  errorText: { color: "#f87171", fontSize: 13, marginBottom: 12 },
  primaryBtn: { backgroundColor: "#2563eb", borderRadius: 10, paddingVertical: 13, alignItems: "center", marginBottom: 10 },
  primaryBtnText: { color: "#ffffff", fontWeight: "700", fontSize: 15 },
  guestBtn: { borderWidth: 1, borderColor: "#334155", borderRadius: 10, paddingVertical: 11, alignItems: "center" },
  guestBtnText: { color: "#cbd5e1", fontWeight: "600", fontSize: 14 },
});
