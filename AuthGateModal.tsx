import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";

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
  onCompleteAuth,
  onContinueAsGuest,
}: Props) {
  const [name, setName] = useState(initialName || "");
  const [handle, setHandle] = useState(initialHandle || "@user");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = () => {
    const cleanName = name.trim();
    if (!cleanName) {
      setErrorMsg("يرجى إدخال الاسم الظاهر للدخول إلى التطبيق.");
      return;
    }
    const rawHandle = handle.trim().replace(/^@+/, "");
    const cleanHandle = rawHandle ? `@${rawHandle}` : "@user";
    setErrorMsg(null);
    onCompleteAuth({ displayName: cleanName, handle: cleanHandle });
  };

  return (
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <View style={styles.logoBadge}>
          <Text style={styles.logoLetter}>A</Text>
        </View>

        <Text style={styles.title}>بوابة تسجيل الدخول</Text>
        <Text style={styles.subtitle}>
          سجّل دخولك لتفعيل ملفك الشخصي، النشر، التعليقات، الرسائل الفورية، والاتصال.
        </Text>

        {errorMsg && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>الاسم الظاهر</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={(t) => {
              setName(t);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="مثال: فؤاد أو أحمد"
            placeholderTextColor="#94a3b8"
            textAlign="right"
            onSubmitEditing={handleSubmit}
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
            onSubmitEditing={handleSubmit}
          />
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmit}>
          <Text style={styles.primaryBtnText}>تسجيل الدخول والمتابعة</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.guestBtn} onPress={onContinueAsGuest}>
          <Text style={styles.guestBtnText}>الدخول السريع كتجربة فورية</Text>
        </TouchableOpacity>
      </View>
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
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#120e24",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#2c2254",
    padding: 20,
    gap: 12,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#4f46e5",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  logoLetter: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "900",
  },
  title: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "900",
    textAlign: "center",
  },
  subtitle: {
    color: "#cbd5e1",
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
  },
  errorBox: {
    backgroundColor: "#3b1219",
    borderWidth: 1,
    borderColor: "#ef4444",
    borderRadius: 12,
    padding: 10,
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    color: "#c4b5fd",
    fontSize: 12,
    fontWeight: "800",
    textAlign: "right",
  },
  input: {
    backgroundColor: "#181230",
    color: "#ffffff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#2d2357",
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  primaryBtn: {
    backgroundColor: "#7c3aed",
    borderRadius: 16,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 4,
  },
  primaryBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "800",
  },
  guestBtn: {
    backgroundColor: "#1a1433",
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2b2154",
  },
  guestBtnText: {
    color: "#cbd5e1",
    fontSize: 13,
    fontWeight: "700",
  },
});
