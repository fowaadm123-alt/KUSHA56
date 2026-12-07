import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Animated,
} from "react-native";

export default function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("مرحباً بك في KUSHA56");
  const [visible, setVisible] = useState(true);
  const slideAnim = useState(new Animated.Value(-80))[0];

  useEffect(() => {
    if (!visible) return;
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 250,
        useNativeDriver: true,
      }).start(() => setVisible(false));
    }, 4000);

    return () => clearTimeout(timer);
  }, [visible, slideAnim]);

  const showMessage = (msg: string) => {
    setNotice(msg);
    setVisible(true);
    slideAnim.setValue(-80);
  };

  const handleLogin = () => {
    if (!email.trim() || !password.trim()) {
      showMessage("يرجى إدخال البريد الإلكتروني وكلمة المرور");
      return;
    }
    showMessage("جاري تسجيل الدخول إلى KUSHA56...");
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

      <View style={styles.form}>
        <Text style={styles.title}>KUSHA56</Text>

        <TextInput
          style={styles.input}
          placeholder="البريد الإلكتروني"
          placeholderTextColor="#71717a"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <TextInput
          style={styles.input}
          placeholder="كلمة المرور"
          placeholderTextColor="#71717a"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity style={styles.button} onPress={handleLogin}>
          <Text style={styles.buttonText}>دخول</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => showMessage("إنشاء حساب جديد في KUSHA56")}>
          <Text style={styles.link}>حساب جديد</Text>
        </TouchableOpacity>
      </View>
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
  title: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "left",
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
  button: {
    backgroundColor: "#3b1d6e",
    borderRadius: 8,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 6,
  },
  buttonText: {
    color: "#e9d5ff",
    fontSize: 15,
    fontWeight: "600",
  },
  link: {
    color: "#6b7280",
    fontSize: 13,
    textAlign: "center",
    marginTop: 18,
  },
});
