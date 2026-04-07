import { useState } from "react";
import { postEvent, getEvent, listEvents } from "./api";
import type { PostEventRequest, EventRecord, EventDetail } from "./api";
import "./App.css";

const EVENT_TYPES = [
  "appointment_confirmed",
  "insurance_approved",
  "claim_completed",
];
const CHANNELS = ["email", "sms", "webhook"];

interface LogEntry {
  timestamp: string;
  type: "success" | "error";
  message: string;
  detail?: unknown;
}

function App() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<EventDetail | null>(null);
  const [clinicId, setClinicId] = useState("clinic-001");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const [form, setForm] = useState<PostEventRequest>({
    event_type: EVENT_TYPES[0],
    clinic_id: "clinic-001",
    patient_id: "patient-001",
    channels: ["email", "sms", "webhook"],
  });

  const addLog = (type: "success" | "error", message: string, detail?: unknown) => {
    const entry: LogEntry = {
      timestamp: new Date().toLocaleTimeString(),
      type,
      message,
      detail,
    };
    setLogs((prev) => [entry, ...prev]);
  };

  const handlePost = async () => {
    setLoading(true);
    try {
      const result = await postEvent(form);
      addLog("success", `이벤트 발행 완료 — ${form.event_type}`, result);
      await handleList();
    } catch (e) {
      addLog("error", `이벤트 발행 실패: ${(e as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleList = async () => {
    setLoading(true);
    try {
      const data = await listEvents(clinicId, statusFilter || undefined);
      setEvents(data.events);
      addLog("success", `이벤트 ${data.events.length}건 조회 완료`);
    } catch (e) {
      addLog("error", `목록 조회 실패: ${(e as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDetail = async (eventId: string) => {
    setLoading(true);
    try {
      const data = await getEvent(eventId);
      setSelectedEvent(data);
      addLog("success", `상세 조회: ${eventId}`);
    } catch (e) {
      addLog("error", `상세 조회 실패: ${(e as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  const toggleChannel = (ch: string) => {
    setForm((prev) => ({
      ...prev,
      channels: prev.channels.includes(ch)
        ? prev.channels.filter((c) => c !== ch)
        : [...prev.channels, ch],
    }));
  };

  const statusBadge = (status: string) => {
    const classMap: Record<string, string> = {
      completed: "completed",
      pending: "pending",
      partial_failure: "partial",
      sent: "completed",
      failed: "failed",
    };
    return (
      <span className={`badge ${classMap[status] ?? ""}`}>{status}</span>
    );
  };

  return (
    <div className="page">
      <header className="header">
        <h1>InSpline 알림 대시보드</h1>
      </header>

      <div className="dashboard">
        {/* 좌상: 이벤트 목록 */}
        <section className="panel">
          <div className="panel-header">
            <h2>이벤트 목록</h2>
            <div className="panel-actions">
              <input
                className="input-sm"
                value={clinicId}
                onChange={(e) => setClinicId(e.target.value)}
                placeholder="clinic_id"
              />
              <select
                className="select-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">전체</option>
                <option value="pending">pending</option>
                <option value="completed">completed</option>
                <option value="partial_failure">partial_failure</option>
              </select>
              <button className="btn sm" onClick={handleList} disabled={loading}>
                조회
              </button>
            </div>
          </div>
          <div className="panel-body scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>event_id</th>
                  <th>type</th>
                  <th>status</th>
                  <th>created_at</th>
                </tr>
              </thead>
              <tbody>
                {events.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="empty">
                      조회 버튼을 눌러주세요
                    </td>
                  </tr>
                ) : (
                  events.map((evt) => (
                    <tr
                      key={evt.event_id}
                      onClick={() => handleDetail(evt.event_id)}
                      className={`clickable ${selectedEvent?.event_id === evt.event_id ? "active" : ""}`}
                    >
                      <td className="mono">{evt.event_id.slice(0, 8)}...</td>
                      <td>{evt.event_type}</td>
                      <td>{statusBadge(evt.status)}</td>
                      <td>{new Date(evt.created_at).toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* 우상: 이벤트 생성 폼 */}
        <section className="panel">
          <div className="panel-header">
            <h2>이벤트 생성</h2>
          </div>
          <div className="panel-body">
            <div className="form">
              <label className="form-label">
                이벤트 타입
                <select
                  className="form-input"
                  value={form.event_type}
                  onChange={(e) => setForm({ ...form, event_type: e.target.value })}
                >
                  {EVENT_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label className="form-label">
                클리닉 ID
                <input
                  className="form-input"
                  value={form.clinic_id}
                  onChange={(e) => setForm({ ...form, clinic_id: e.target.value })}
                />
              </label>
              <label className="form-label">
                환자 ID
                <input
                  className="form-input"
                  value={form.patient_id}
                  onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
                />
              </label>
              <div className="form-label">
                채널 선택
                <div className="channel-group">
                  {CHANNELS.map((ch) => (
                    <label key={ch} className="checkbox">
                      <input
                        type="checkbox"
                        checked={form.channels.includes(ch)}
                        onChange={() => toggleChannel(ch)}
                      />
                      {ch}
                    </label>
                  ))}
                </div>
              </div>
              <button
                className="btn primary full"
                onClick={handlePost}
                disabled={loading || form.channels.length === 0}
              >
                {loading ? "발행 중..." : "이벤트 발행"}
              </button>
            </div>
          </div>
        </section>

        {/* 좌하: 이벤트 상세 */}
        <section className="panel">
          <div className="panel-header">
            <h2>이벤트 상세</h2>
          </div>
          <div className="panel-body scroll">
            {selectedEvent ? (
              <>
                <div className="detail-grid">
                  <div className="detail-item">
                    <span className="detail-key">event_id</span>
                    <span className="mono">{selectedEvent.event_id}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-key">type</span>
                    <span>{selectedEvent.event_type}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-key">clinic_id</span>
                    <span>{selectedEvent.clinic_id}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-key">patient_id</span>
                    <span>{selectedEvent.patient_id}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-key">status</span>
                    {statusBadge(selectedEvent.status)}
                  </div>
                  <div className="detail-item">
                    <span className="detail-key">created_at</span>
                    <span>{new Date(selectedEvent.created_at).toLocaleString()}</span>
                  </div>
                </div>

                <h3 className="sub-title">채널별 발송 상태</h3>
                <table className="table">
                  <thead>
                    <tr>
                      <th>channel</th>
                      <th>provider</th>
                      <th>status</th>
                      <th>sent_at</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedEvent.notifications.map((n) => (
                      <tr key={n.channel}>
                        <td>{n.channel}</td>
                        <td className="mono">{n.provider}</td>
                        <td>{statusBadge(n.status)}</td>
                        <td>{n.sent_at ? new Date(n.sent_at).toLocaleString() : "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : (
              <div className="empty-state">
                이벤트를 클릭하면 상세 정보가 표시됩니다
              </div>
            )}
          </div>
        </section>

        {/* 우하: API 응답 로그 */}
        <section className="panel">
          <div className="panel-header">
            <h2>API 응답 로그</h2>
            {logs.length > 0 && (
              <button className="btn sm" onClick={() => setLogs([])}>
                지우기
              </button>
            )}
          </div>
          <div className="panel-body scroll">
            {logs.length === 0 ? (
              <div className="empty-state">
                API 호출 결과가 여기에 표시됩니다
              </div>
            ) : (
              <div className="log-list">
                {logs.map((log, i) => (
                  <div key={i} className={`log-entry ${log.type}`}>
                    <span className="log-time">{log.timestamp}</span>
                    <span className="log-msg">{log.message}</span>
                    {log.detail != null && (
                      <pre className="log-detail">
                        {JSON.stringify(log.detail, null, 2) as string}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default App;
