import {
  addCallIceCandidate,
  answerCallSignal,
  createCallSignal,
  subscribeCallCandidates,
  updateCallStatus,
} from './firestoreGameService.ts';
import type { CallSignalRecord } from '../shared/types.ts';

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export interface WebRtcSessionCallbacks {
  onLocalStream: (stream: MediaStream | null) => void;
  onRemoteStream: (stream: MediaStream | null) => void;
  onConnectionStateChange: (state: string) => void;
}

export class WebRtcCallSession {
  private pc: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private unsubCandidates: (() => void) | null = null;
  private pendingRemoteCandidates: RTCIceCandidateInit[] = [];
  private remoteDescSet = false;
  private callId: string | null = null;

  public async acquireMedia(callType: 'audio' | 'video'): Promise<MediaStream | null> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === 'video',
      });
      this.localStream = stream;
      return stream;
    } catch {
      if (callType === 'video') {
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          this.localStream = audioOnly;
          return audioOnly;
        } catch {
          return null;
        }
      }
      return null;
    }
  }

  private setupPeerConnection(
    callId: string,
    myUid: string,
    callbacks: WebRtcSessionCallbacks,
  ): RTCPeerConnection {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    this.pc = pc;
    this.remoteStream = new MediaStream();
    callbacks.onRemoteStream(this.remoteStream);

    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        pc.addTrack(track, this.localStream);
      }
    } else {
      // Ensure transceivers exist even when mic/cam permission is denied so SDP negotiation works
      pc.addTransceiver('audio', { direction: 'recvonly' });
    }

    pc.ontrack = (event) => {
      if (!this.remoteStream) {
        this.remoteStream = new MediaStream();
      }
      event.streams[0]?.getTracks().forEach((track) => {
        if (!this.remoteStream!.getTracks().some((t) => t.id === track.id)) {
          this.remoteStream!.addTrack(track);
        }
      });
      if (event.streams.length === 0 && event.track) {
        this.remoteStream.addTrack(event.track);
      }
      callbacks.onRemoteStream(this.remoteStream);
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && this.callId) {
        void addCallIceCandidate(this.callId, myUid, JSON.stringify(event.candidate.toJSON()));
      }
    };

    pc.onconnectionstatechange = () => {
      callbacks.onConnectionStateChange(pc.connectionState);
    };

    this.unsubCandidates = subscribeCallCandidates(callId, myUid, async (candInit) => {
      if (!this.pc) return;
      if (this.remoteDescSet) {
        try {
          await this.pc.addIceCandidate(new RTCIceCandidate(candInit));
        } catch {
          // Ignore stale candidate
        }
      } else {
        this.pendingRemoteCandidates.push(candInit);
      }
    });

    return pc;
  }

  public async startOutgoingCall(params: {
    callerUid: string;
    callerName: string;
    calleeUid: string;
    calleeName: string;
    callType: 'audio' | 'video';
    callbacks: WebRtcSessionCallbacks;
  }): Promise<string> {
    this.cleanup(false);
    const stream = await this.acquireMedia(params.callType);
    params.callbacks.onLocalStream(stream);

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    this.pc = pc;
    this.remoteStream = new MediaStream();
    params.callbacks.onRemoteStream(this.remoteStream);

    if (stream) {
      for (const track of stream.getTracks()) pc.addTrack(track, stream);
    } else {
      pc.addTransceiver('audio', { direction: 'recvonly' });
    }
    if (params.callType === 'video' && (!stream || stream.getVideoTracks().length === 0)) {
      pc.addTransceiver('video', { direction: 'recvonly' });
    }

    const bufferedLocalIce: RTCIceCandidateInit[] = [];
    pc.ontrack = (event) => {
      if (!this.remoteStream) this.remoteStream = new MediaStream();
      event.streams[0]?.getTracks().forEach((track) => {
        if (!this.remoteStream!.getTracks().some((t) => t.id === track.id)) {
          this.remoteStream!.addTrack(track);
        }
      });
      if (event.streams.length === 0 && event.track) {
        this.remoteStream.addTrack(event.track);
      }
      params.callbacks.onRemoteStream(this.remoteStream);
    };
    pc.onconnectionstatechange = () => {
      params.callbacks.onConnectionStateChange(pc.connectionState);
    };
    pc.onicecandidate = (event) => {
      if (!event.candidate) return;
      const json = event.candidate.toJSON();
      if (this.callId) {
        void addCallIceCandidate(this.callId, params.callerUid, JSON.stringify(json));
      } else {
        bufferedLocalIce.push(json);
      }
    };

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    const callId = await createCallSignal({
      callerUid: params.callerUid,
      calleeUid: params.calleeUid,
      callerName: params.callerName,
      calleeName: params.calleeName,
      callType: params.callType,
      offerSdp: JSON.stringify(pc.localDescription),
    });
    this.callId = callId;

    for (const c of bufferedLocalIce) {
      void addCallIceCandidate(callId, params.callerUid, JSON.stringify(c));
    }

    this.unsubCandidates = subscribeCallCandidates(callId, params.callerUid, async (candInit) => {
      if (!this.pc) return;
      if (this.remoteDescSet) {
        try {
          await this.pc.addIceCandidate(new RTCIceCandidate(candInit));
        } catch {
          // Ignore
        }
      } else {
        this.pendingRemoteCandidates.push(candInit);
      }
    });

    return callId;
  }

  public async acceptIncomingCall(params: {
    call: CallSignalRecord;
    myUid: string;
    callType: 'audio' | 'video';
    callbacks: WebRtcSessionCallbacks;
  }): Promise<void> {
    this.cleanup(false);
    this.callId = params.call.id;
    const stream = await this.acquireMedia(params.callType);
    params.callbacks.onLocalStream(stream);

    const pc = this.setupPeerConnection(params.call.id, params.myUid, params.callbacks);
    const offerDesc = JSON.parse(params.call.offerSdp) as RTCSessionDescriptionInit;
    await pc.setRemoteDescription(new RTCSessionDescription(offerDesc));
    this.remoteDescSet = true;
    await this.flushRemoteCandidates();

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await answerCallSignal(params.call.id, JSON.stringify(pc.localDescription));
  }

  public async handleRemoteAnswer(answerSdp: string): Promise<void> {
    if (!this.pc || this.remoteDescSet) return;
    const answerDesc = JSON.parse(answerSdp) as RTCSessionDescriptionInit;
    await this.pc.setRemoteDescription(new RTCSessionDescription(answerDesc));
    this.remoteDescSet = true;
    await this.flushRemoteCandidates();
  }

  private async flushRemoteCandidates(): Promise<void> {
    if (!this.pc) return;
    const queued = [...this.pendingRemoteCandidates];
    this.pendingRemoteCandidates = [];
    for (const c of queued) {
      try {
        await this.pc.addIceCandidate(new RTCIceCandidate(c));
      } catch {
        // Ignore
      }
    }
  }

  public setMicMuted(muted: boolean): void {
    if (!this.localStream) return;
    this.localStream.getAudioTracks().forEach((t) => {
      t.enabled = !muted;
    });
  }

  public setCameraEnabled(enabled: boolean): void {
    if (!this.localStream) return;
    this.localStream.getVideoTracks().forEach((t) => {
      t.enabled = enabled;
    });
  }

  public cleanup(notifyRemote = true): void {
    const activeId = this.callId;
    this.callId = null;
    this.remoteDescSet = false;
    this.pendingRemoteCandidates = [];
    if (this.unsubCandidates) {
      this.unsubCandidates();
      this.unsubCandidates = null;
    }
    if (this.pc) {
      this.pc.close();
      this.pc = null;
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    this.remoteStream = null;
    if (notifyRemote && activeId) {
      void updateCallStatus(activeId, 'ended');
    }
  }
}
