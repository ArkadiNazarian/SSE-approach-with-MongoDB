// app/api/realtime/route.ts
import { connectMongoDB } from "@/lib/mongodb";
import { User } from "@/model/schema";
import { NextResponse } from "next/server";

export async function GET() {
  await connectMongoDB();
  
  console.log("SSE endpoint called - Starting stream");

  const encoder = new TextEncoder();
  
  // IMPORTANT: Start from 1 minute ago to catch recent changes
  let lastModified = new Date(Date.now() - 60 * 1000);

  const readable = new ReadableStream({
    async start(controller) {
      console.log(`Stream started. Polling from: ${lastModified.toISOString()}`);
      
      // Send initial connection message
      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify({
          type: 'connected',
          message: 'SSE connection established',
          timestamp: new Date().toISOString()
        })}\n\n`)
      );

      const interval = setInterval(async () => {
        try {
          console.log(`Polling for changes after: ${lastModified.toISOString()}`);
          
          // Query for updated documents
          const latestUsers = await User
            .find({ updatedAt: { $gt: lastModified } })
            .sort({ updatedAt: -1 })
            .limit(10);
          console.log(latestUsers)
          console.log(`Found ${latestUsers.length} updated users`);

          if (latestUsers.length > 0) {
            lastModified = latestUsers[0].updatedAt;
            
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({
                type: 'update',
                data: latestUsers,
                count: latestUsers.length,
                timestamp: new Date().toISOString()
              })}\n\n`)
            );
            
            // Also log to server console for debugging
            latestUsers.forEach(user => {
              console.log(`User updated: ${user.name}, updatedAt: ${user.updatedAt}`);
            });
          } else {
            // Send heartbeat to keep connection alive
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({
                type: 'heartbeat',
                timestamp: new Date().toISOString()
              })}\n\n`)
            );
          }
        } catch (err) {
          console.error("Polling Error:", err);
        }
      }, 2000);

      // Cleanup when stream closes
      (controller as any)._interval = interval;
    },
    cancel() {
      if ((this as any)._interval) {
        clearInterval((this as any)._interval);
        console.log('Stream closed - interval cleared');
      }
    }
  });

  return new NextResponse(readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no" // Important for SSE
    },
  });
}