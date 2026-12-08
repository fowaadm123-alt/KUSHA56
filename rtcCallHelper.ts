import { supabase } from "./supabase";

export type IncomingCallData = {
  id: number | string;
  caller_email: string;
  callee_email: string;
  call_type: "audio" | "video";
  status: string;
  offer?: any;
  answer?: any;
  candidates?: any[];
};

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

export async function getLocalMedia(type: "audio" | "video"): Promise<MediaStream | null> {
  const nav: any = typeof navigator !== "undefined" ? navigator : null;
  if (!nav?.mediaDevices?.getUserMedia) return null;
  return await nav.mediaDevices.getUserMedia({
    audio: true,
    video: type === "video" ? { facingMode: "user" } : false,
  });
}

export function createPeerConnection(
  localStream: MediaStream | null,
  onRemoteStream: (stream: MediaStream) => void,
  onIceCandidate: (cand: RTCIceCandidateInit) => void
): RTCPeerConnection | null {
  const PC: any = typeof RTCPeerConnection !== "undefined" ? RTCPeerConnection : null;
  if (!PC) return null;
  const pc: RTCPeerConnection = new PC(RTC_CONFIG);

  if (localStream) {
    localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
  }

  const remoteStream = new MediaStream();
  onRemoteStream(remoteStream);

  pc.ontrack = (event) => {
    event.streams[0]?.getTracks().forEach((t) => remoteStream.addTrack(t));
    if (event.track) remoteStream.addTrack(event.track);
  };

  pc.onicecandidate = (event) => {
    if (event.candidate) onIceCandidate(event.candidate.toJSON());
  };

  return pc;
}

export function subscribeIncomingCalls(
  myEmail: string,
  onCall: (row: IncomingCallData) => void
) {
  const clean = myEmail.trim().toLowerCase();
  const channel = supabase
    .channel("kusha56-calls-" + clean)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "calls" },
      (payload: any) => {
        const row = payload?.new;
        if (!row) return;
        if (
          String(row.callee_email || "").toLowerCase() === clean ||
          String(row.caller_email || "").toLowerCase() === clean
        ) {
          onCall(row);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
