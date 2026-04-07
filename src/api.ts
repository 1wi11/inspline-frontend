const BASE_URL = "https://v4x4bbkxoh.execute-api.ap-northeast-2.amazonaws.com/Prod";

export interface EventRecord {
  event_id: string;
  event_type: string;
  clinic_id: string;
  patient_id: string;
  channels: string[];
  status: string;
  created_at: string;
}

export interface NotificationRecord {
  event_id: string;
  channel: string;
  provider: string;
  status: string;
  sent_at: string | null;
  created_at: string;
}

export interface EventDetail extends EventRecord {
  notifications: NotificationRecord[];
}

export interface PostEventRequest {
  event_type: string;
  clinic_id: string;
  patient_id: string;
  channels: string[];
}

export async function postEvent(data: PostEventRequest) {
  const res = await fetch(`${BASE_URL}/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function getEvent(eventId: string): Promise<EventDetail> {
  const res = await fetch(`${BASE_URL}/events/${eventId}`);
  return res.json();
}

export async function listEvents(
  clinicId: string,
  status?: string,
): Promise<{ events: EventRecord[] }> {
  const params = new URLSearchParams({ clinic_id: clinicId });
  if (status) params.set("status", status);
  const res = await fetch(`${BASE_URL}/events?${params}`);
  return res.json();
}
