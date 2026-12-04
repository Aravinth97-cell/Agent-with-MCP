import { bookings, getToday, rooms } from "./roomData.js";
const minutes = t => { const [h,m] = String(t).split(":").map(Number); return h*60+m; };
const fail = (reason,nextStep) => ({ ok:false, reason, nextStep });
const validDate = d => { if(!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false; const x=new Date(`${d}T00:00:00Z`); return !Number.isNaN(x.valueOf()) && x.toISOString().slice(0,10)===d; };
const addDays = (d,n) => { const x=new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate()+n); return x.toISOString().slice(0,10); };
function validateSlot(date,startTime,endTime) {
  const today=getToday();
  if(!validDate(date)) return fail("The date must be a valid YYYY-MM-DD date.","Use a real date such as 2027-01-11.");
  if(date<=today) return fail(`Bookings must be in the future. Today is ${today}.`,"Choose a date after today.");
  if(date>addDays(today,30)) return fail(`Bookings can be made only up to 30 days after today (${today}).`,"Choose a date within the next 30 days.");
  const start=minutes(startTime), end=minutes(endTime);
  if(!Number.isFinite(start)||!Number.isFinite(end)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime)) return fail("Times must use 24-hour HH:MM format.","Use times such as 10:00 and 11:00.");
  if(start%30!==0||end%30!==0) return fail("Times must be in 30-minute steps.","Choose times on :00 or :30.");
  if(start<540||end>1140) return fail("Bookings are allowed only between 09:00 and 19:00, Monday to Friday.","Choose a weekday time between 09:00 and 19:00.");
  if(end-start<30) return fail("A booking must last at least 30 minutes.","Choose a slot lasting 30 minutes or longer.");
  if(end-start>180) return fail("A booking cannot last more than 3 hours.","Choose a slot of 3 hours or less.");
  const weekday=new Date(`${date}T00:00:00Z`).getUTCDay();
  if(weekday===0||weekday===6) return fail("Bookings are allowed Monday to Friday only.","Choose a weekday.");
  return {ok:true,start,end};
}
const overlaps=(b,date,start,end)=>b.date===date && start<minutes(b.endTime) && end>minutes(b.startTime);
export function listRooms({minCapacity=1,needsVideo=false}={}) { return rooms.filter(r=>r.capacity>=minCapacity&&(!needsVideo||r.videoCall)).map(({id,name,capacity,videoCall,location})=>({id,name,capacity,videoCall,location})); }
export function checkAvailability({roomName,date,startTime,endTime,attendees=1}) {
  const room=rooms.find(r=>r.name.toLowerCase()===String(roomName).toLowerCase());
  if(!room) return fail(`Room "${roomName}" was not found.`,"Call list_rooms to see valid room names.");
  if(!Number.isInteger(attendees)||attendees<1) return fail("Attendees must be a positive whole number.","Provide the number of attendees.");
  if(attendees>room.capacity) return fail(`${room.name} holds at most ${room.capacity} people, but ${attendees} were requested.`,"Call find_available_rooms with the requested attendee count.");
  const slot=validateSlot(date,startTime,endTime); if(!slot.ok)return slot;
  const clash=bookings.find(b=>b.roomId===room.id&&overlaps(b,date,slot.start,slot.end));
  if(clash)return fail(`${room.name} is busy ${clash.startTime}–${clash.endTime}.`,"Call find_available_rooms for another room or choose a different time.");
  return {ok:true,available:true,room:{id:room.id,name:room.name,capacity:room.capacity,videoCall:room.videoCall},date,startTime,endTime};
}
export function findAvailableRooms({date,startTime,endTime,attendees,needsVideo=false,excludeRoomName}={}) {
  const slot=validateSlot(date,startTime,endTime); if(!slot.ok)return {...slot,rooms:[]};
  const available=rooms.filter(r=>r.capacity>=attendees&&(!needsVideo||r.videoCall)&&(!excludeRoomName||r.name.toLowerCase()!==excludeRoomName.toLowerCase())&&!bookings.some(b=>b.roomId===r.id&&overlaps(b,date,slot.start,slot.end))).map(({id,name,capacity,videoCall,location})=>({id,name,capacity,videoCall,location}));
  return {ok:true,rooms:available,message:available.length?"These rooms fit and are free for the requested slot.":"No rooms match the requested slot and capacity.",nextStep:available.length?"Suggest these options; do not book a different room without employee confirmation.":"Ask the employee for a different time or smaller attendee count."};
}
export function bookRoom(input) {
  const {employeeId,roomName,date,startTime,endTime,purpose,attendees}=input;
  if(!employeeId||!String(employeeId).trim())return fail("Employee ID is required.","Ask the employee for their employee ID.");
  if(!purpose||!String(purpose).trim())return fail("Meeting purpose is required.","Ask the employee for the meeting purpose.");
  if(!Number.isInteger(attendees)||attendees<1)return fail("Attendee count is required as a positive whole number.","Ask how many people will attend.");
  const check=checkAvailability({roomName,date,startTime,endTime,attendees}); if(!check.ok)return check;
  const room=rooms.find(r=>r.name.toLowerCase()===roomName.toLowerCase());
  const booking={id:`BOOK-${String(bookings.filter(b=>!b.id.startsWith("BOOK-SEED")).length+1).padStart(4,"0")}`,roomId:room.id,employeeId:String(employeeId).trim(),date,startTime,endTime,purpose:String(purpose).trim(),attendees};
  bookings.push(booking); return {ok:true,booking:{...booking,roomName:room.name,roomCapacity:room.capacity}};
}
export function cancelBooking({employeeId,bookingId}) {
  if(!employeeId)return fail("Employee ID is required.","Ask the employee for their employee ID.");
  if(!bookingId)return fail("Booking ID is required.","Ask for the booking ID to cancel.");
  const index=bookings.findIndex(b=>b.id===bookingId); if(index<0)return fail(`Booking ID "${bookingId}" was not found.`,"Call list_rooms or ask the employee to check the booking ID.");
  if(bookings[index].employeeId!==String(employeeId))return fail("Only the employee who created this booking can cancel it.","Sign in as the booking owner or contact the booking owner.");
  const [removed]=bookings.splice(index,1); const room=rooms.find(r=>r.id===removed.roomId); return {ok:true,cancelled:{...removed,roomName:room?.name??"Unknown room"}};
}
