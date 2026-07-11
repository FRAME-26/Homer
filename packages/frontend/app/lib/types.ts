// ============================================================
// Core Infrastructure
// ============================================================

/** Information about a single camera participant. */
export interface CameraInfo {
  id: number;
  camera_label: string;
  stream_url: string | null;
  is_active: boolean;
}

/** Information about a session/room. */
export interface SessionInfo {
  room_id: string;
  session_id: number;
  cameras: CameraInfo[];
}

/** A decision made by the AI director to switch camera. */
export interface DirectorDecision {
  id: number;
  camera_id: number | null;
  event_type: string;
  reason: string;
  timestamp: string;
}

// ============================================================
// Signaling Message Types
// ============================================================

/** Base fields shared by all signaling messages. */
interface BaseSignalingMessage {
  type: string;
  room_id: string;
}

/** Register a camera or director into a room. */
export interface RegisterMessage extends BaseSignalingMessage {
  type: 'register';
  role: 'camera' | 'director';
  camera_label?: string;
}

/** WebRTC offer (MVP Placeholder: not yet used for SDP exchange). */
export interface OfferMessage extends BaseSignalingMessage {
  type: 'offer';
  sdp: string;
  from: string;
  to: string;
}

/** WebRTC answer (MVP Placeholder: not yet used for SDP exchange). */
export interface AnswerMessage extends BaseSignalingMessage {
  type: 'answer';
  sdp: string;
  from: string;
  to: string;
}

/** WebRTC ICE candidate (MVP Placeholder: not yet used for SDP exchange). */
export interface IceCandidateMessage extends BaseSignalingMessage {
  type: 'ice_candidate';
  candidate: string;
  from: string;
  to: string;
}

/** Notification that a camera has been switched by the director. */
export interface SwitchMessage extends BaseSignalingMessage {
  type: 'switch';
  camera_id: number;
  reason: string;
}

/** Director decision broadcast. */
export interface DirectorDecisionMessage extends BaseSignalingMessage {
  type: 'director_decision';
  decision: DirectorDecision;
}

/** Session info broadcast. */
export interface SessionInfoMessage extends BaseSignalingMessage {
  type: 'session_info';
  session: SessionInfo;
}

/** Error message from the server. */
export interface ErrorMessage extends BaseSignalingMessage {
  type: 'error';
  message: string;
}

// MVP Placeholder: Additional signaling message types can be added as needed.

/** Union type of all known signaling messages. */
export type SignalingMessage =
  | RegisterMessage
  | OfferMessage
  | AnswerMessage
  | IceCandidateMessage
  | SwitchMessage
  | DirectorDecisionMessage
  | SessionInfoMessage
  | ErrorMessage;