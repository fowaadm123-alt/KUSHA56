import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { supabase } from "./supabase";

type ProfileItem = {
  id: string;
  email: string;
  username: string;
  full_name: string;
};

export default function App() {
  const [userEmail, setUserEmail] = useState<string>("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [emailInput, setEmailInput] = useState<string>("");
  const [passwordInput, setPasswordInput] = useState<string>("");
  const [nameInput, setNameInput] = useState<string>("");
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>("");

  const [tab, setTab] = useState<"chats" | "search" | "profile">("search");
  const [query, setQuery] = useState<string>("");
  const [profiles, setProfiles] = useState<ProfileItem[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState<boolean>(false);
  const [dbInfo, setDbInfo] = useState<string>("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const em = data?.session?.user?.email || "";
      if (em) setUserEmail(em);
    });
  }, []);

  useEffect(() => {
    let active = true;
    const loadProfiles = async () => {
      setLoadingProfiles(true);
      try {
        const cleanQ = query.trim().replace(/^@/, "");
        let req = supabase
          .from("profiles")
          .select("email, username, full_name")
          .limit(50);

        if (cleanQ) {
          req = supabase
            .from("profiles")
            .select("email, username, full_name")
            .or(
              `email.ilike.%${cleanQ}%,username.ilike.%${cleanQ}%,full_name.ilike.%${cleanQ}%`
            )
            .limit(50);
        }

        const { data, error } = await req;
        if (!active) return;

        if (error) {
          setDbInfo("خطأ في جلب الحسابات: " + error.message);
          setProfiles([]);
        } else {
          const list: ProfileItem[] = (data || []).map((row: any, idx: number) => {
            const mail = String(row?.email || "").trim();
            const uname =
              String(row?.username || "").replace(/^@/, "").trim() ||
              (mail.includes("@") ? mail.split("@")[0] : `user_${idx + 1}`);
            const fname = String(row?.full_name || uname || mail).trim();
            return {
              id: mail || `p_${idx}`,
              email: mail,
              username: uname,
              full_name: fname,
            };
          });
          setProfiles(list);
          setDbInfo(`الحسابات الظاهرة: ${list.length}`);
        }
      } catch (e: any) {
        if (active) setDbInfo("خطأ غير متوقع: " + (e?.message || String(e)));
      } finally {
        if (active) setLoadingProfiles(false);
      }
    };

    loadProfiles();
    return () => {
      active = false;
    };
  }, [tab, query]);

  const handleAuth = async () => {
    const cleanEmail = emailInput.trim().toLowerCase();
    if (!cleanEmail.includes("@") || passwordInput.length < 6) {
      setStatusMsg("أدخل بريداً إلكترونياً صحيحاً وكلمة مرور من 6 أحرف على الأقل");
      return;
    }
    setAuthLoading(true);
    setStatusMsg("");
    try {
      if (authMode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: passwordInput,
        });
        if (error) {
          setStatusMsg("بيانات الدخول غير صحيحة: " + error.message);
        } else {
          setUserEmail(data.user?.email || cleanEmail);
        }
      } else {
        const cleanUser =
          nameInput.trim() || cleanEmail.split("@")[0] || "kusha_user";
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: passwordInput,
        });
        if (error) {
          setStatusMsg("تعذر إنشاء الحساب: " + error.message);
        } else {
          await supabase.from("profiles").upsert({
            email: cleanEmail,
            username: cleanUser,
            full_name: cleanUser,
          });
          setUserEmail(data.user?.email || cleanEmail);
        }
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUserEmail("");
    setPasswordInput("");
  };

  if (!userEmail) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.authBox}>
          <Text style={styles.brandTitle}>KUSHA56</Text>
          <Text style={styles.brandSub}>تواصل سريع وبسيط</Text>

          <View style={styles.switchRow}>
            <TouchableOpacity
              style={[styles.switchBtn, authMode === "login" && styles.switchBtnActive]}
              onPress={() => setAuthMode("login")}
            >
              <Text style={styles.switchText}>تسجيل الدخول</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.switchBtn, authMode === "signup" && styles.switchBtnActive]}
              onPress={() => setAuthMode("signup")}
            >
              <Text style={styles.switchText}>حساب جديد</Text>
            </TouchableOpacity>
          </View>

          {authMode === "signup" && (
            <TextInput
              style={styles.input}
              placeholder="الاسم أو اسم المستخدم"
              placeholderTextColor="#8696a0"
              value={nameInput}
              onChangeText={setNameInput}
            />
          )}

          <TextInput
            style={styles.input}
            placeholder="البريد الإلكتروني"
            placeholderTextColor="#8696a0"
            autoCapitalize="none"
            keyboardType="email-address"
            value={emailInput}
            onChangeText={setEmailInput}
          />

          <TextInput
            style={styles.input}
            placeholder="كلمة المرور"
            placeholderTextColor="#8696a0"
            secureTextEntry
            value={passwordInput}
            onChangeText={setPasswordInput}
          />

          {!!statusMsg && <Text style={styles.errorText}>{statusMsg}</Text>}

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleAuth}
            disabled={authLoading}
          >
            {authLoading ? (
              <ActivityIndicator color="#0b141a" />
            ) : (
              <Text style={styles.primaryBtnText}>
                {authMode === "login" ? "دخول" : "إنشاء الحساب"}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const visibleProfiles = profiles.filter(
    (p) => p.email.toLowerCase() !== userEmail.toLowerCase()
  );

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>KUSHA56</Text>
        <Text style={styles.headerUser}>{userEmail}</Text>
      </View>

      {tab !== "profile" && (
        <View style={styles.searchWrap}>
          <TextInput
            style={styles.searchInput}
            placeholder="ابحث بالاسم أو اسم المستخدم أو البريد..."
            placeholderTextColor="#8696a0"
            value={query}
            onChangeText={setQuery}
          />
          <Text style={styles.diagLine}>{dbInfo}</Text>
        </View>
      )}

      <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 24 }}>
        {tab === "search" && (
          <View>
            {loadingProfiles && (
              <ActivityIndicator color="#25d366" style={{ marginVertical: 14 }} />
            )}
            {!loadingProfiles && visibleProfiles.length === 0 && (
              <Text style={styles.emptyText}>لا توجد حسابات مطابقة حالياً</Text>
            )}
            {visibleProfiles.map((item) => (
              <View key={item.id} style={styles.chatRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {item.full_name.slice(0, 1).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.rowInfo}>
                  <Text style={styles.rowName}>{item.full_name}</Text>
                  <Text style={styles.rowSub}>
                    @{item.username} • {item.email}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.actionPill}
                  onPress={() => setTab("chats")}
                >
                  <Text style={styles.actionPillText}>مراسلة</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {tab === "chats" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>الدردشات</Text>
            <Text style={styles.emptyText}>
              واجهة الدردشات جاهزة — في الخطوة 2 سنربط إرسال واستقبال الرسائل الفورية.
            </Text>
          </View>
        )}

        {tab === "profile" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>حسابي</Text>
            <Text style={styles.rowSub}>البريد المسجل: {userEmail}</Text>
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Text style={styles.logoutText}>تسجيل الخروج</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.tabBtn} onPress={() => setTab("chats")}>
          <Text style={[styles.tabText, tab === "chats" && styles.tabTextActive]}>
            الدردشات
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabBtn} onPress={() => setTab("search")}>
          <Text style={[styles.tabText, tab === "search" && styles.tabTextActive]}>
            البحث والأصدقاء
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabBtn} onPress={() => setTab("profile")}>
          <Text style={[styles.tabText, tab === "profile" && styles.tabTextActive]}>
            أنت
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0b141a" },
  header: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#111b21",
    borderBottomWidth: 1,
    borderBottomColor: "#202c33",
  },
  headerTitle: { color: "#e9edef", fontSize: 21, fontWeight: "700" },
  headerUser: { color: "#8696a0", fontSize: 12 },
  searchWrap: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
    backgroundColor: "#0b141a",
  },
  searchInput: {
    backgroundColor: "#202c33",
    color: "#e9edef",
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    textAlign: "right",
  },
  diagLine: {
    color: "#8696a0",
    fontSize: 12,
    marginTop: 6,
    textAlign: "right",
    paddingHorizontal: 6,
  },
  body: { flex: 1, paddingHorizontal: 12 },
  chatRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#182229",
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#00a884",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  avatarText: { color: "#0b141a", fontSize: 18, fontWeight: "700" },
  rowInfo: { flex: 1, alignItems: "flex-end" },
  rowName: { color: "#e9edef", fontSize: 16, fontWeight: "600" },
  rowSub: { color: "#8696a0", fontSize: 13, marginTop: 2 },
  actionPill: {
    backgroundColor: "#00a884",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
  },
  actionPillText: { color: "#0b141a", fontWeight: "700", fontSize: 13 },
  emptyText: {
    color: "#8696a0",
    textAlign: "center",
    marginTop: 28,
    fontSize: 14,
    lineHeight: 22,
  },
  card: {
    backgroundColor: "#111b21",
    borderRadius: 14,
    padding: 16,
    marginTop: 14,
    alignItems: "flex-end",
  },
  cardTitle: {
    color: "#e9edef",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 8,
  },
  bottomBar: {
    flexDirection: "row-reverse",
    backgroundColor: "#111b21",
    borderTopWidth: 1,
    borderTopColor: "#202c33",
    paddingVertical: 10,
  },
  tabBtn: { flex: 1, alignItems: "center", justifyContent: "center" },
  tabText: { color: "#8696a0", fontSize: 14, fontWeight: "600" },
  tabTextActive: { color: "#25d366", fontWeight: "700" },
  authBox: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 22,
  },
  brandTitle: {
    color: "#25d366",
    fontSize: 30,
    fontWeight: "800",
    textAlign: "center",
  },
  brandSub: {
    color: "#8696a0",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 22,
    marginTop: 4,
  },
  switchRow: {
    flexDirection: "row-reverse",
    backgroundColor: "#111b21",
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  switchBtn: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 10 },
  switchBtnActive: { backgroundColor: "#202c33" },
  switchText: { color: "#e9edef", fontWeight: "600" },
  input: {
    backgroundColor: "#202c33",
    color: "#e9edef",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    textAlign: "right",
  },
  primaryBtn: {
    backgroundColor: "#25d366",
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 4,
  },
  primaryBtnText: { color: "#0b141a", fontSize: 16, fontWeight: "700" },
  errorText: { color: "#f15c6d", textAlign: "right", marginBottom: 10, fontSize: 13 },
  logoutBtn: {
    backgroundColor: "#202c33",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 16,
  },
  logoutText: { color: "#f15c6d", fontWeight: "700" },
});
