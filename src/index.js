import "dotenv/config";
import readline from "node:readline";
import { MeetingRoomAgent } from "./agent.js";
const agent=new MeetingRoomAgent();
const rl=readline.createInterface({input:process.stdin,output:process.stdout,prompt:"\nYou > "});
try{await agent.connect();console.log("\nMeeting Room Booking Assistant (Groq + MCP)\nType a request or 'exit' to quit.");rl.prompt();for await(const line of rl){const input=line.trim();if(["exit","quit"].includes(input.toLowerCase()))break;if(input){try{console.log(`\nAssistant > ${await agent.ask(input)}`);}catch(e){console.error(`\nRequest failed: ${e.message}`);}}rl.prompt();}}finally{rl.close();await agent.close();}
