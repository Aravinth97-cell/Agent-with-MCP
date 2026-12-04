import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
import path from "node:path";
const here=path.dirname(fileURLToPath(import.meta.url));
export class RoomMcpClient {
  constructor(){this.client=new Client({name:"meeting-room-booking-agent",version:"1.0.0"});this.transport=new StdioClientTransport({command:process.execPath,args:[path.join(here,"mcpServer.js")],env:{...process.env}});this.tools=[];}
  async connect(){await this.client.connect(this.transport);this.tools=(await this.client.listTools()).tools;return this.tools;}
  toGroqTools(){return this.tools.map(t=>({type:"function",function:{name:t.name,description:t.description??"",parameters:t.inputSchema??{type:"object",properties:{}}}}));}
  async callTool(name,args){const r=await this.client.callTool({name,arguments:args});const raw=(r.content??[]).filter(c=>c.type==="text").map(c=>c.text).join("\n");let data;try{data=JSON.parse(raw);}catch{data={result:raw};}return r.isError?{...data,isError:true}:data;}
  async close(){try{await this.client.close();}catch{/* best effort */}}
}
