import { useEffect, useState } from "react";

const API_BASE = "http://localhost:8080/api";

export default function App() {
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [appointmentDate, setAppointmentDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split("T")[0];
  });
  const [bookedSlots, setBookedSlots] = useState([]);
  const [slot, setSlot] = useState("");

  // Controlled form state for patient details
  const [patientName, setPatientName] = useState("");
  const [patientEmail, setPatientEmail] = useState("");
  const [patientPhone, setPatientPhone] = useState("");

  // Confirmation & UI state
  const [appointments, setAppointments] = useState([]);
  const [confirmation, setConfirmation] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Load doctors and existing appointments on mount
  useEffect(() => {
    async function loadInitialData() {
      try {
        const [docRes, apptRes] = await Promise.all([
          fetch(`${API_BASE}/doctors`),
          fetch(`${API_BASE}/appointments`),
        ]);
        const docData = await docRes.json();
        const apptData = await apptRes.json();

        setDoctors(docData);
        setAppointments(apptData);
        if (docData.length > 0) {
          setSelectedDoctorId(String(docData[0].id));
        }
      } catch {
        setErrorMsg("Could not connect to backend API on http://localhost:8080.");
      }
    }
    loadInitialData();
  }, []);

  // Load booked slots whenever selected doctor or date changes
  useEffect(() => {
    if (!selectedDoctorId || !appointmentDate) return;

    async function loadBookedSlots() {
      try {
        const res = await fetch(
          `${API_BASE}/appointments/booked-slots?doctorId=${selectedDoctorId}&date=${appointmentDate}`
        );
        const data = await res.json();
        setBookedSlots(data);
        setSlot(""); // Reset chosen slot when doctor or date changes
      } catch {
        setBookedSlots([]);
      }
    }
    loadBookedSlots();
  }, [selectedDoctorId, appointmentDate]);

  const selectedDoctor = doctors.find((d) => String(d.id) === String(selectedDoctorId));
  const availableSlots = selectedDoctor?.availableSlots || [];

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg("");
    setConfirmation(null);

    if (!slot) {
      setErrorMsg("Please choose an available time slot.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId: Number(selectedDoctorId),
          patientName,
          patientEmail,
          patientPhone,
          appointmentDate,
          slot,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || "Booking failed.");
      } else {
        setConfirmation(data);
        setBookedSlots((prev) => [...prev, data.slot]);
        setAppointments((prev) => [...prev, data]);
        setSlot("");
        setPatientName("");
        setPatientEmail("");
        setPatientPhone("");
      }
    } catch {
      setErrorMsg("Network error while booking appointment.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ maxWidth: 820, margin: "2rem auto", fontFamily: "system-ui, sans-serif", padding: "0 1rem" }}>
      <h1>Hospital Appointment Booking</h1>

      {errorMsg && (
        <div style={{ background: "#fee2e2", color: "#991b1b", padding: "0.75rem 1rem", borderRadius: 6, marginBottom: "1rem" }}>
          {errorMsg}
        </div>
      )}

      {confirmation && (
        <div style={{ background: "#dcfce7", color: "#166534", padding: "1rem", borderRadius: 6, marginBottom: "1.5rem" }}>
          <strong>Appointment Confirmed!</strong> Booking #{confirmation.id}
          <div>
            Patient: <strong>{confirmation.patient.name}</strong> | Doctor: <strong>{confirmation.doctor.name}</strong> ({confirmation.doctor.specialization})
          </div>
          <div>
            Date: <strong>{confirmation.appointmentDate}</strong> | Slot: <strong>{confirmation.slot}</strong> | Status: <strong>{confirmation.status}</strong>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: "1rem", border: "1px solid #ddd", padding: "1.25rem", borderRadius: 8 }}>
        <label>
          <strong>1. Choose Doctor:</strong>
          <select
            value={selectedDoctorId}
            onChange={(e) => setSelectedDoctorId(e.target.value)}
            style={{ display: "block", width: "100%", padding: "0.5rem", marginTop: "0.35rem" }}
          >
            {doctors.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.name} — {doc.specialization}
              </option>
            ))}
          </select>
        </label>

        <label>
          <strong>2. Select Date:</strong>
          <input
            type="date"
            value={appointmentDate}
            onChange={(e) => setAppointmentDate(e.target.value)}
            required
            style={{ display: "block", width: "100%", padding: "0.5rem", marginTop: "0.35rem" }}
          />
        </label>

        <div>
          <strong>3. Pick a Slot:</strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.5rem" }}>
            {availableSlots.map((s) => {
              const isBooked = bookedSlots.includes(s);
              const isSelected = slot === s;
              return (
                <button
                  type="button"
                  key={s}
                  disabled={isBooked}
                  onClick={() => setSlot(s)}
                  style={{
                    padding: "0.5rem 0.85rem",
                    borderRadius: 6,
                    border: "1px solid #2563eb",
                    cursor: isBooked ? "not-allowed" : "pointer",
                    background: isBooked ? "#e5e7eb" : isSelected ? "#2563eb" : "#fff",
                    color: isBooked ? "#6b7280" : isSelected ? "#fff" : "#2563eb",
                  }}
                >
                  {s} {isBooked ? "(Booked)" : ""}
                </button>
              );
            })}
          </div>
        </div>

        <label>
          <strong>Patient Full Name:</strong>
          <input
            type="text"
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            placeholder="e.g., Aarav Kulkarni"
            required
            style={{ display: "block", width: "100%", padding: "0.5rem", marginTop: "0.35rem" }}
          />
        </label>

        <label>
          <strong>Patient Email:</strong>
          <input
            type="email"
            value={patientEmail}
            onChange={(e) => setPatientEmail(e.target.value)}
            placeholder="aarav@example.com"
            required
            style={{ display: "block", width: "100%", padding: "0.5rem", marginTop: "0.35rem" }}
          />
        </label>

        <label>
          <strong>Patient Phone:</strong>
          <input
            type="tel"
            value={patientPhone}
            onChange={(e) => setPatientPhone(e.target.value)}
            placeholder="9876543210"
            required
            style={{ display: "block", width: "100%", padding: "0.5rem", marginTop: "0.35rem" }}
          />
        </label>

        <button
          type="submit"
          disabled={submitting}
          style={{ padding: "0.7rem 1rem", background: "#16a34a", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}
        >
          {submitting ? "Booking..." : "Confirm Appointment"}
        </button>
      </form>

      <h2 style={{ marginTop: "2rem" }}>Scheduled Appointments ({appointments.length})</h2>
      <ul>
        {appointments.map((a) => (
          <li key={a.id} style={{ marginBottom: "0.4rem" }}>
            #{a.id}: <strong>{a.patient.name}</strong> with <strong>{a.doctor.name}</strong> on{" "}
            <strong>{a.appointmentDate}</strong> at <strong>{a.slot}</strong> ({a.status})
          </li>
        ))}
      </ul>
    </div>
  );
}