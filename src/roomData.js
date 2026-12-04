// In-memory demo data. Restarting the MCP server resets bookings.
export const rooms = [
  { id: "ROOM-001", name: "Everest", capacity: 10, videoCall: true, location: "Floor 4" },
  { id: "ROOM-002", name: "Nilgiri", capacity: 6, videoCall: true, location: "Floor 3" },
  { id: "ROOM-003", name: "Ooty", capacity: 8, videoCall: false, location: "Floor 2" },
  { id: "ROOM-004", name: "Kodaikanal", capacity: 4, videoCall: true, location: "Floor 2" }
];
// Seed booking makes the third sample request demonstrate conflict handling.
export const bookings = [{
  id: "BOOK-SEED-001", roomId: "ROOM-002", employeeId: "E104", date: "2027-01-11",
  startTime: "10:00", endTime: "11:00", purpose: "Existing team meeting", attendees: 5
}];
export function getToday() {
  const override = process.env.ROOM_TODAY;
  if (override && /^\d{4}-\d{2}-\d{2}$/.test(override)) return override;
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
}
