import test from "node:test";
import assert from "node:assert/strict";
process.env.ROOM_TODAY="2027-01-01";
const {listRooms,checkAvailability}=await import("../src/roomRules.js");
test("filters capacity and video-call capability",()=>assert.deepEqual(listRooms({minCapacity:6,needsVideo:true}).map(r=>r.name),["Everest","Nilgiri"]));
test("back-to-back slot is allowed",()=>assert.equal(checkAvailability({roomName:"Nilgiri",date:"2027-01-11",startTime:"11:00",endTime:"12:00",attendees:6}).ok,true));
test("overlap is rejected with next step",()=>{const r=checkAvailability({roomName:"Nilgiri",date:"2027-01-11",startTime:"10:30",endTime:"11:30",attendees:6});assert.equal(r.ok,false);assert.match(r.reason,/busy/);assert.match(r.nextStep,/find_available_rooms/);});
test("capacity overflow is rejected",()=>{const r=checkAvailability({roomName:"Kodaikanal",date:"2027-01-11",startTime:"13:00",endTime:"14:00",attendees:8});assert.equal(r.ok,false);assert.match(r.reason,/holds at most/);});
test("weekend is rejected",()=>{const r=checkAvailability({roomName:"Everest",date:"2027-01-10",startTime:"10:00",endTime:"11:00",attendees:3});assert.equal(r.ok,false);assert.match(r.reason,/Monday to Friday/);});
