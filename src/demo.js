import "dotenv/config";
import { MeetingRoomAgent } from "./agent.js";
process.env.ROOM_TODAY=process.env.ROOM_TODAY||"2027-01-01";
const requests=[
  "Which rooms can hold 6 people with video call?",
  "I'm E101. Book Everest on 11 Jan 2027, 10:00–11:00, design review, 3 people.",
  "I'm E103. Book Nilgiri on 11 Jan 2027, 10:30–11:30, for 6 people.",
  "I'm E102. Book Everest on 11 Jan 2027, 3–4 PM, for 8 people."
];
const agent=new MeetingRoomAgent();try{await agent.connect();for(let i=0;i<requests.length;i++){console.log(`\n${"=".repeat(70)}\nTEST ${i+1}: ${requests[i]}\n`);console.log(`Assistant > ${await agent.ask(requests[i])}`);}}finally{await agent.close();}
