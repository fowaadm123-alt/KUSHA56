import React, { useEffect, useState, useRef } from "react";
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
import {
  getLocalMedia,
  subscribeIncomingCalls,
  IncomingCallData,
} from "./rtcCallHelper";

type ProfileItem = {
  id: string;
  email: string;
  username: string;
  full_name: string;
};

type ChatMessage = {
  id: number | string;
  sender_email: string;
  receiver_email: string;
  body: string;
  created_at?: string;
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

  const [peerEmail, setPeerEmail] = useState<string>("");
  const [peerName, setPeerName] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draftMsg, setDraftMsg] = useState<string>("");
  const [sendingMsg, setSendingMsg] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string>("");

  const [callMode, setCallMode] = useState<"audio" | "video" | null>(null);
  const [callId, setCallId] = useState<number | string | null>(null);
  const [micMuted, setMicMuted] = useState<boolean>(false);
  const [camOff, setCamOff] = useState<boolean>(false);
  const remoteAudioRef = useRef<any>(null);
  const playRemoteAudio = () => {
    try {
      const el = remoteAudioRef.current;
      if (el) {
        el.muted = false;
        el.volume = 1;
        el.play?.().catch(() => {});
      }
    } catch (_) {}
  };
  const [incomingCall, setIncomingCall] = useState<IncomingCallData | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const em = data?.session?.user?.email || "";
      if (em) setUserEmail(em.toLowerCase());
    });
  }, []);

  useEffect(() => {
    if (!userEmail) return;
    return subscribeIncomingCalls(userEmail, (row) => {
      const me = userEmail.toLowerCase();
      if (
        row.status === "calling" &&
        String(row.callee_email || "").toLowerCase() === me
      ) {
        setIncomingCall(row);
      } else if (row.status === "ended" || row.status === "rejected") {
        setIncomingCall((cur) =>
          cur && String(cur.id) === String(row.id) ? null : cur
        );
        if (callId && String(callId) === String(row.id)) {
          localStreamRef.current?.getTracks().forEach((t) => t.stop());
          localStreamRef.current = null;
          setCallMode(null);
          setCallId(null);
        }
      }
    });
  }, [userEmail, callId]);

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

  useEffect(() => {
    if (!userEmail || !peerEmail) return;
    let active = true;
    const me = userEmail.toLowerCase();
    const other = peerEmail.toLowerCase();

    const fetchThread = async () => {
      try {
        const { data, error } = await supabase
          .from("messages")
          .select("id, sender_email, receiver_email, body, created_at")
          .or(
            `and(sender_email.eq.${me},receiver_email.eq.${other}),and(sender_email.eq.${other},receiver_email.eq.${me})`
          )
          .order("id", { ascending: true })
          .limit(100);

        if (!active) return;
        if (error) {
          setChatError("تعذر تحميل الرسائل: " + error.message);
        } else {
          setChatError("");
          setMessages(Array.isArray(data) ? data : []);
        }
      } catch (_) {}
    };

    fetchThread();
    const timer = setInterval(fetchThread, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [userEmail, peerEmail]);

  const startCall = async (
    mode: "audio" | "video",
    targetEmail?: string,
    existingId?: number | string
  ) => {
    const dest = (targetEmail || peerEmail || "").toLowerCase();
    if (!userEmail || !dest) return;

    setMicMuted(false);
    setCamOff(mode === "audio");
    setCallMode(mode);

    try {
      const stream = await getLocalMedia(mode);
      localStreamRef.current = stream;
    } catch (_) {}

    if (existingId) {
      setCallId(existingId);
      try {
        await supabase
          .from("calls")
          .update({ status: "connected" })
          .eq("id", existingId);
      } catch (_) {}
      return;
    }

    try {
      const { data } = await supabase
        .from("calls")
        .insert({
          caller_email: userEmail.toLowerCase(),
          callee_email: dest,
          call_type: mode,
          status: "calling",
        })
        .select("id")
        .single();
      if (data?.id) setCallId(data.id);
    } catch (_) {}
  };

  const endCall = async () => {
    const curId = callId;
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    setCallMode(null);
    setCallId(null);
    if (curId) {
      try {
        await supabase.from("calls").update({ status: "ended" }).eq("id", curId);
      } catch (_) {}
    }
  };

  const toggleMic = () => {
    const next = !micMuted;
    setMicMuted(next);
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
  };

  const toggleCam = () => {
    const next = !camOff;
    setCamOff(next);
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = !next;
    });
  };

  const acceptIncoming = async () => {
    if (!incomingCall) return;
    const inc = incomingCall;
    setIncomingCall(null);
    setPeerEmail(inc.caller_email.toLowerCase());
    setPeerName(inc.caller_email.toLowerCase());
    setTab("chats");
    await startCall(inc.call_type, inc.caller_email, inc.id);
  };

  const rejectIncoming = async () => {
    if (!incomingCall) return;
    const inc = incomingCall;
    setIncomingCall(null);
    try {
      await supabase.from("calls").update({ status: "rejected" }).eq("id", inc.id);
    } catch (_) {}
  };

  const openChatWith = (target: ProfileItem) => {
    setPeerEmail(target.email.toLowerCase());
    setPeerName(target.full_name || target.username || target.email);
    setTab("chats");
  };

  const handleSendMessage = async () => {
    const text = draftMsg.trim();
    if (!text || !userEmail || !peerEmail) return;
    setSendingMsg(true);
    setChatError("");
    try {
      const payload = {
        sender_email: userEmail.toLowerCase(),
        receiver_email: peerEmail.toLowerCase(),
        body: text,
      };
      const { data, error } = await supabase
        .from("messages")
        .insert(payload)
        .select("id, sender_email, receiver_email, body, created_at")
        .single();

      if (error) {
        setChatError("تعذر إرسال الرسالة: " + error.message);
      } else {
        setDraftMsg("");
        setMessages((prev) => [
          ...prev,
          data || { ...payload, id: Date.now() },
        ]);
      }
    } finally {
      setSendingMsg(false);
    }
  };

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
          setUserEmail((data.user?.email || cleanEmail).toLowerCase());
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
          setUserEmail((data.user?.email || cleanEmail).toLowerCase());
        }
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await endCall();
    await supabase.auth.signOut();
    setUserEmail("");
    setPasswordInput("");
    setPeerEmail("");
    setMessages([]);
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

      {incomingCall && (
        <View style={styles.incomingBanner}>
          <Text style={styles.callTitle}>
            مكالمة {incomingCall.call_type === "video" ? "فيديو" : "صوتية"} واردة من{" "}
            {incomingCall.caller_email}
          </Text>
          <View style={styles.callControlsRow}>
            <TouchableOpacity style={styles.acceptBtn} onPress={acceptIncoming}>
              <Text style={styles.callBtnText}>قبول</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.endCallBtn} onPress={rejectIncoming}>
              <Text style={styles.endCallText}>رفض</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {tab === "search" && (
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
              <View key={String(item?.id || item?.email || item?.username || "row")} style={styles.chatRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{(((item?.full_name || item?.username || item?.email || "U")[0] || "U").toUpperCase())}</Text>
                </View>
                <View style={styles.rowInfo}>
                  <Text style={styles.rowName}>{item?.full_name || item?.username || item?.email || "مستخدم"}</Text>
                  <Text style={styles.rowSub}>
                    @"F" • "F"
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.actionPill}
                  onPress={() => { const em = String(item?.email || item?.username || ""); if (em) { setPeerEmail(em); } setPeerName(String(item?.full_name || item?.username || em || "مستخدم")); setTab("chats"); }}
                >
                  <Text style={styles.actionPillText}>مراسلة</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {tab === "chats" && (
          <View style={{ marginTop: 10 }}>
            {!peerEmail ? (
              <View>
                <Text style={styles.sectionHeading}>اختر حساباً لبدء الدردشة</Text>
                {visibleProfiles.map((item) => (
                  <TouchableOpacity
                    key={String(item?.id || item?.email || item?.username || "row")}
                    style={styles.chatRow}
                    onPress={() => {}}
                  >
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{(((item?.full_name || item?.username || item?.email || "U")[0] || "U").toUpperCase())}</Text>
                    </View>
                    <View style={styles.rowInfo}>
                      <Text style={styles.rowName}>{item?.full_name || item?.username || item?.email || "مستخدم"}</Text>
                      <Text style={styles.rowSub}>{item?.username ? `@${item.username}` : (item?.email || "")}</Text>
                    </View>
                    <Text style={styles.openHint}>فتح</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={styles.threadBox}>
                <View style={styles.threadTop}>
                  <TouchableOpacity onPress={() => setPeerEmail("")}>
                    <Text style={styles.backLink}>← القائمة</Text>
                  </TouchableOpacity>

                  <View style={{ alignItems: "flex-end", flex: 1, marginHorizontal: 8 }}>
                    <Text style={styles.rowName}>{peerName}</Text>
                    <Text style={styles.rowSub}>{peerEmail}</Text>
                  </View>

                  <View style={styles.callActionsRow}>
                    <TouchableOpacity
                      style={styles.videoCallBtn}
                      onPress={() => startCall("video")}
                    >
                      <Text style={styles.callBtnText}>فيديو</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.voiceCallBtn}
                      onPress={() => startCall("audio")}
                    >
                      <Text style={styles.callBtnText}>صوتي</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {callMode && (
                  <View style={styles.callOverlayCard}>
                    <Text style={styles.callTitle}>
                      {callMode === "video" ? "مكالمة فيديو مع " : "مكالمة صوتية مع "}
                      {peerName || peerEmail}
                    </Text>
                    <Text style={styles.callStatusModern}>{statusMsg || "جاري الاتصال..."}</Text>

                    <View style={[styles.callActiveCrimsonBg, { position: "fixed" as any, top: 0, left: 0, right: 0, bottom: 0, width: "100vw" as any, height: "100vh" as any, zIndex: 999999 }]}>
      <View style={{ alignItems: "flex-end", width: "100%", paddingHorizontal: 6 }}>
      <Text style={{ color: "#f8fafc", fontSize: 16, fontWeight: "700" }}>
        "F"
      </Text>
      <Text style={{ color: "#94a3b8", fontSize: 12, marginTop: 2 }}>
        🔒 مشفرة تماماً بين الطرفين
      </Text>
    </View>
    <View style={styles.callCrimsonHeader}>
        <View style={styles.callCrimsonAvatar}>
          <Text style={styles.callCrimsonInitial}>
            "F"
          </Text>
        </View>
        <Text style={styles.callCrimsonName}>
          {"fowadtaha2"}
        </Text>
        <Text style={styles.callCrimsonSub}>
          {(statusMsg as any) || "جاري الاتصال..."}
        </Text>
      </View>

      <View style={[styles.callActiveCrimsonBg, { position: "fixed" as any, top: 0, left: 0, right: 0, bottom: 0, width: "100vw" as any, height: "100vh" as any, zIndex: 999999 }]}>
      <View style={styles.callTopBarRef}>
        <View style={styles.callTopLeftIcons}>
          <TouchableOpacity style={styles.callTopIconBtn} onPress={() => {}}>
            <Text style={styles.callTopIconText}>⋮</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.callTopIconBtn} onPress={() => {}}>
            <Text style={styles.callTopIconText}>+👤</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.callTopRightInfo}>
          <Text style={styles.callTopTitleRef} numberOfLines={1}>
            {((undefined as any)?.full_name || (undefined as any)?.username || (undefined as any)?.email || "fowadtaha2")}
          </Text>
          <Text style={styles.callTopEncRef}>
            🔒 مشفرة تماماً بين الطرفين
          </Text>
        </View>

        <TouchableOpacity style={styles.callTopCollapseBtn} onPress={() => {}}>
          <Text style={styles.callTopIconText}>⌄</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.callCrimsonHeader}>
        <View style={styles.callCrimsonAvatar}>
          <Text style={styles.callCrimsonInitial}>{((((undefined as any)?.full_name || (undefined as any)?.username || (undefined as any)?.email || "F")[0] || "F").toUpperCase())}</Text>
        </View>
        <Text style={styles.callCrimsonName}>
          {((undefined as any)?.full_name || (undefined as any)?.username || (undefined as any)?.email || "fowadtaha2")}
        </Text>
        <Text style={styles.callCrimsonSub}>
          {(typeof statusMsg !== "undefined" && statusMsg) || "جارٍ الاتصال..."}
        </Text>
      </View>

      <View style={styles.callCrimsonBottomBar}>
        <TouchableOpacity style={styles.callCrimsonEndBtn} onPress={endCall}>
          <Text style={styles.callHangupTextModern}>📞✕</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.callCrimsonCircleBtn} onPress={playRemoteAudio}>
          <Text style={styles.callCrimsonBtnLabel}>🔊</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.callCrimsonCircleBtn, micMuted && styles.callCrimsonCircleActive]}
          onPress={toggleMic}
        >
          <Text style={[styles.callCrimsonBtnLabel, micMuted && styles.callCrimsonBtnLabelActive]}>
            {micMuted ? "🔇" : "🎤"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.callCrimsonCircleBtn} onPress={toggleCam}>
          <Text style={styles.callCrimsonBtnLabel}>{camOff ? "📷✕" : "📷"}</Text>
        </TouchableOpacity>
      </View>
    </View>
    </View>
                  </View>
                )}

                {!!chatError && <Text style={styles.errorText}>{chatError}</Text>}

                <View style={styles.messagesList}>
                  {messages.length === 0 && (
                    <Text style={styles.emptyText}>لا توجد رسائل بعد، ابدأ المحادثة</Text>
                  )}
                  {messages.map((m) => {
                    const mine =
                      String(m.sender_email || "").toLowerCase() ===
                      userEmail.toLowerCase();
                    return (
                      <View
                        key={String(m.id)}
                        style={[
                          styles.bubble,
                          mine ? styles.bubbleMine : styles.bubbleOther,
                        ]}
                      >
                        <Text style={styles.bubbleText}>{m.body}</Text>
                      </View>
                    );
                  })}
                </View>

                <View style={styles.composerRow}>
                  <TextInput
                    style={styles.composerInput}
                    placeholder="اكتب رسالة..."
                    placeholderTextColor="#8696a0"
                    value={draftMsg}
                    onChangeText={setDraftMsg}
                  />
                  <TouchableOpacity
                    style={styles.sendBtn}
                    onPress={handleSendMessage}
                    disabled={sendingMsg}
                  >
                    <Text style={styles.sendBtnText}>
                      {sendingMsg ? "..." : "إرسال"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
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

function renderCallPortal(node: any) {
  if (typeof document !== "undefined" && document.body) {
    try {
      const req = (globalThis as any).require;
      const portalFn = req ? req("react-dom")?.createPortal : null;
      if (typeof portalFn === "function") return portalFn(node, document.body);
    } catch {}
  }
  return node;
}

const styles = StyleSheet.create({
  callStatusModern: {
    color: "#cbd5e1",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 4,
    textAlign: "center",
  },
  callActiveCrimsonBg: {
    position: "fixed" as any,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: "100vw" as any,
    height: "100vh" as any,
    backgroundColor: "#242527",
    justifyContent: "space-between",
    paddingTop: 24,
    paddingBottom: 24,
    paddingHorizontal: 18,
    zIndex: 999999,
  },
  callTopBarRef: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    paddingTop: 6,
  },
  callTopLeftIcons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  callTopIconBtn: {
    padding: 4,
  },
  callTopIconText: {
    color: "#f3f4f6",
    fontSize: 18,
    fontWeight: "700",
  },
  callTopRightInfo: {
    flex: 1,
    alignItems: "flex-end",
    marginHorizontal: 12,
  },
  callTopTitleRef: {
    color: "#f8fafc",
    fontSize: 16,
    fontWeight: "700",
  },
  callTopEncRef: {
    color: "#cbd5e1",
    fontSize: 12,
    marginTop: 2,
  },
  callTopCollapseBtn: {
    padding: 4,
  },
  callCrimsonHeader: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: -24,
  },
  callCrimsonAvatar: {
    width: 118,
    height: 118,
    borderRadius: 59,
    backgroundColor: "#37393d",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
    borderWidth: 2,
    borderColor: "#4d5057",
  },
  callCrimsonInitial: {
    color: "#ffffff",
    fontSize: 42,
    fontWeight: "800",
  },
  callCrimsonName: {
    color: "#f8fafc",
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
  },
  callCrimsonSub: {
    color: "#cbd5e1",
    fontSize: 15,
    fontWeight: "500",
    marginTop: 6,
    textAlign: "center",
  },
  callCrimsonBottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#1b1c1e",
    borderRadius: 36,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 6,
  },
  callCrimsonCircleBtn: {
    width: 52,
    height: 44,
    borderRadius: 22,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  callCrimsonCircleActive: {
    backgroundColor: "#ffffff",
  },
  callCrimsonBtnLabel: {
    color: "#f3f4f6",
    fontSize: 18,
    fontWeight: "700",
  },
  callCrimsonBtnLabelActive: {
    color: "#1b1c1e",
    fontSize: 18,
    fontWeight: "800",
  },
  callCrimsonEndBtn: {
    width: 58,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#ef6c65",
    alignItems: "center",
    justifyContent: "center",
  },
  callHangupTextModern: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "800",
  },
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
  incomingBanner: {
    backgroundColor: "#182229",
    borderBottomWidth: 1,
    borderBottomColor: "#25d366",
    padding: 12,
    alignItems: "center",
  },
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
  sectionHeading: {
    color: "#e9edef",
    fontSize: 16,
    fontWeight: "700",
    textAlign: "right",
    marginBottom: 8,
  },
  openHint: { color: "#25d366", fontSize: 13, fontWeight: "700" },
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
  threadBox: {
    flex: 1,
    maxHeight: "100%" as any,
    overflow: "hidden" as any,
    backgroundColor: "#111b21",
    borderRadius: 14,
    padding: 12,
  },
  threadTop: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#202c33",
  },
  backLink: { color: "#25d366", fontSize: 14, fontWeight: "700" },
  callActionsRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
  },
  voiceCallBtn: {
    backgroundColor: "#00a884",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    marginRight: 6,
  },
  videoCallBtn: {
    backgroundColor: "#202c33",
    borderWidth: 1,
    borderColor: "#25d366",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  callBtnText: { color: "#e9edef", fontSize: 12, fontWeight: "700" },
  callOverlayCard: {
    backgroundColor: "#182229",
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#25d366",
    alignItems: "center",
  },
  callTitle: { color: "#e9edef", fontSize: 14, fontWeight: "700", textAlign: "center" },
  callStatusText: { color: "#25d366", fontSize: 12, marginTop: 4 },
  callControlsRow: {
    flexDirection: "row-reverse",
    marginTop: 10,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  ctrlBtn: {
    backgroundColor: "#202c33",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    marginHorizontal: 4,
    marginVertical: 3,
  },
  acceptBtn: {
    backgroundColor: "#00a884",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    marginHorizontal: 4,
    marginVertical: 3,
  },
  ctrlBtnText: { color: "#e9edef", fontSize: 12, fontWeight: "600" },
  endCallBtn: {
    backgroundColor: "#ea4335",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    marginHorizontal: 4,
    marginVertical: 3,
  },
  endCallText: { color: "#ffffff", fontSize: 12, fontWeight: "700" },
  messagesList: {
    flex: 1,
    minHeight: 180,
    paddingVertical: 10,
  },
  bubble: {
    maxWidth: "82%",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bubbleMine: {
    backgroundColor: "#005c4b",
    alignSelf: "flex-start",
  },
  bubbleOther: {
    backgroundColor: "#202c33",
    alignSelf: "flex-end",
  },
  bubbleText: { color: "#e9edef", fontSize: 14, textAlign: "right" },
  composerRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    marginTop: 6,
  },
  composerInput: {
    flex: 1,
    backgroundColor: "#202c33",
    color: "#e9edef",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    textAlign: "right",
    marginLeft: 8,
  },
  sendBtn: {
    backgroundColor: "#25d366",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  sendBtnText: { color: "#0b141a", fontWeight: "700" },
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