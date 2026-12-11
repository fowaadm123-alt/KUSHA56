import React, { useEffect, useRef, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Platform } from "react-native";
import { CallMode } from "./types";

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

function Portal({ children }: { children: React.ReactNode }) {
  if (Platform.OS === "web" && typeof document !== "undefined" && document.body) {
    try {
      const req = (globalThis as any).require;
      const createPortal = req ? req("react-dom")?.createPortal : null;
      if (typeof createPortal === "function") {
        return createPortal(
          <View
            style={
              {
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: "100vw",
                height: "100vh",
                zIndex: 2147483647,
              } as any
            }
          >
            {children}
          </View>,
          document.body
        );
      }
    } catch {}
  }
  return <>{children}</>;
}

type Props = {
  peer: string;
  mode: CallMode;
  ringEnabled: boolean;
  onPlayTone: (freq: number, durationMs: number, delaySec?: number) => void;
  onEnd: () => void;
};

export function CallOverlayView({ peer, mode, ringEnabled, onPlayTone, onEnd }: Props) {
  const [status, setStatus] = useState("ط¬ط§ط±ظچ ط§ظ„ط§طھطµط§ظ„...");
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(mode === "audio");

  const streamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const ringRef = useRef<any>(null);

  const stopRing = () => {
    if (ringRef.current) {
      clearInterval(ringRef.current);
      ringRef.current = null;
    }
  };

  const cleanup = () => {
    stopRing();
    try {
      pcRef.current?.close();
      pcRef.current = null;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    } catch {}
  };

  useEffect(() => {
    let active = true;
    const burst = () => {
      if (!ringEnabled) return;
      onPlayTone(587.33, 220, 0);
      onPlayTone(783.99, 260, 0.24);
    };
    burst();
    ringRef.current = setInterval(burst, 1800);

    setStatus(
      mode === "video"
        ? "ط±ظ†ظٹظ† ظ…ظƒط§ظ„ظ…ط© ظپظٹط¯ظٹظˆ آ· طھظ‡ظٹط¦ط© ط§ظ„ظƒط§ظ…ظٹط±ط§ ظˆط§ظ„طµظˆطھ..."
        : "ط±ظ†ظٹظ† ظ…ظƒط§ظ„ظ…ط© طµظˆطھظٹط© آ· طھظ‡ظٹط¦ط© ط§ظ„ظ…ظٹظƒط±ظˆظپظˆظ†..."
    );

    (async () => {
      if (
        Platform.OS === "web" &&
        typeof navigator !== "undefined" &&
        navigator.mediaDevices?.getUserMedia
      ) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: mode === "video",
          });
          if (!active) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          streamRef.current = stream;
          if (mode === "video" && videoRef.current) {
            videoRef.current.srcObject = stream;
            await videoRef.current.play().catch(() => {});
          }
          const pc = new RTCPeerConnection(ICE_SERVERS);
          pcRef.current = pc;
          stream.getTracks().forEach((track) => pc.addTrack(track, stream));
          pc.ontrack = (ev) => {
            const [remote] = ev.streams;
            if (remote && remoteAudioRef.current) {
              stopRing();
              remoteAudioRef.current.srcObject = remote;
              remoteAudioRef.current.play().catch(() => {});
            }
          };
          pc.oniceconnectionstatechange = () => {
            const st = pc.iceConnectionState;
            if (st === "connected" || st === "completed") {
              stopRing();
              setStatus("ظ…طھطµظ„ ط¹ط¨ط± ط®ط§ط¯ظ… ط§ظ„ظˆط³ط§ط¦ط·");
            } else if (st === "failed" || st === "disconnected") {
              stopRing();
              setStatus("ط§ظ†ظ‚ط·ط¹ ط§ظ„ط§طھطµط§ظ„ ط£ظˆ طھط¹ط°ط± ط§ظ„ظˆطµظˆظ„ ظ„ظ„ط·ط±ظپ ط§ظ„ط¢ط®ط±");
            }
          };
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          setStatus(
            mode === "video"
              ? "ط±ظ†ظٹظ† ظپظٹط¯ظٹظˆ آ· ط¨ط§ظ†طھط¸ط§ط± ط±ط¯ ط§ظ„ط·ط±ظپ ط§ظ„ط¢ط®ط±"
              : "ط±ظ†ظٹظ† طµظˆطھظٹ آ· ط¨ط§ظ†طھط¸ط§ط± ط±ط¯ ط§ظ„ط·ط±ظپ ط§ظ„ط¢ط®ط±"
          );
        } catch {
          if (active) setStatus("ط±ظ†ظٹظ† ظ†ط´ط· آ· طھط¹ط°ط± ط§ظ„ظˆطµظˆظ„ ظ„ظ„ظ…ظٹظƒط±ظˆظپظˆظ† ط£ظˆ ط§ظ„ظƒط§ظ…ظٹط±ط§");
        }
      }
    })();

    return () => {
      active = false;
      cleanup();
    };
  }, [peer, mode]);

  const toggleMute = () => {
    setMuted((m) => {
      const next = !m;
      streamRef.current?.getAudioTracks().forEach((t) => (t.enabled = !next));
      return next;
    });
  };

  const toggleCam = () => {
    setCameraOff((c) => {
      const next = !c;
      streamRef.current?.getVideoTracks().forEach((t) => (t.enabled = !next));
      return next;
    });
  };

  return (
    <Portal>
      <View style={styles.screen}>
        <View style={styles.top}>
          <Text style={styles.name}>{peer}</Text>
          <Text style={styles.status}>{status}</Text>
        </View>

        {mode === "video" ? (
          <View style={styles.stage}>
            {Platform.OS === "web" && (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                style={{
                  width: "100%",
                  height: "100%",
                  borderRadius: 20,
                  objectFit: "cover",
                  display: cameraOff ? "none" : "block",
                }}
              />
            )}
            {cameraOff && <Text style={styles.stageText}>ط§ظ„ظƒط§ظ…ظٹط±ط§ ظ…طھظˆظ‚ظپط©</Text>}
          </View>
        ) : (
          <View style={styles.avatar}>
            <Text style={styles.avatarLetter}>{(peer.trim()[0] || "U").toUpperCase()}</Text>
          </View>
        )}

        {Platform.OS === "web" && <audio ref={remoteAudioRef} autoPlay />}

        <View style={styles.bar}>
          <TouchableOpacity style={[styles.btn, muted && styles.active]} onPress={toggleMute}>
            <Text style={[styles.btnText, muted && styles.activeText]}>
              {muted ? "ط¥ظ„ط؛ط§ط، ط§ظ„ظƒطھظ…" : "ظƒطھظ…"}
            </Text>
          </TouchableOpacity>

          {mode === "video" && (
            <TouchableOpacity style={[styles.btn, cameraOff && styles.active]} onPress={toggleCam}>
              <Text style={[styles.btnText, cameraOff && styles.activeText]}>
                {cameraOff ? "طھط´ط؛ظٹظ„ ط§ظ„ظƒط§ظ…ظٹط±ط§" : "ط¥ظٹظ‚ط§ظپ ط§ظ„ظƒط§ظ…ظٹط±ط§"}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.endBtn}
            onPress={() => {
              cleanup();
              onEnd();
            }}
          >
            <Text style={styles.endText}>ط¥ظ†ظ‡ط§ط،</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0c091a", justifyContent: "space-between", alignItems: "center", paddingVertical: 54, paddingHorizontal: 20 },
  top: { alignItems: "center", gap: 6 },
  name: { color: "#ffffff", fontSize: 24, fontWeight: "800" },
  status: { color: "#a78bfa", fontSize: 14 },
  stage: { width: "100%", height: 240, borderRadius: 24, backgroundColor: "#181230", borderWidth: 1, borderColor: "#312463", alignItems: "center", justifyContent: "center", padding: 8, overflow: "hidden" },
  stageText: { color: "#e9d5ff", fontSize: 15, fontWeight: "700" },
  avatar: { width: 120, height: 120, borderRadius: 60, backgroundColor: "#251c5c", alignItems: "center", justifyContent: "center" },
  avatarLetter: { color: "#ffffff", fontSize: 44, fontWeight: "800" },
  bar: { flexDirection: "row", justifyContent: "space-evenly", alignItems: "center", width: "100%", backgroundColor: "#17122e", borderRadius: 28, paddingVertical: 14, gap: 8 },
  btn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, backgroundColor: "#28204a" },
  active: { backgroundColor: "#ffffff" },
  btnText: { color: "#f8fafc", fontWeight: "700", fontSize: 13 },
  activeText: { color: "#0c091a" },
  endBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 18, backgroundColor: "#ef4444" },
  endText: { color: "#ffffff", fontWeight: "800", fontSize: 13 },
});
