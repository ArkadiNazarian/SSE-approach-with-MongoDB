// app/page.tsx - Update your useEffect
'use client'

import { useEffect, useState } from "react";

export default function Home() {
  const [events, setEvents] = useState<any[]>([]);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');

  useEffect(() => {
    console.log("Setting up EventSource...");
    const es = new EventSource("/api/realtime");

    es.onopen = () => {
      console.log("SSE Connection opened successfully");
      setConnectionStatus('connected');
    };

    es.onmessage = (e) => {
      console.log("Raw SSE message:", e.data);
      
      try {
        const data = JSON.parse(e.data);
        console.log("Parsed event:", data);
        
        setEvents(prev => [data, ...prev.slice(0, 19)]); // Keep last 20 events
        
        if (data.type === 'update') {
          console.log(`Received ${data.count} user updates at ${data.timestamp}`);
          if (data.data && data.data.length > 0) {
            data.data.forEach((user: any) => {
              console.log(`- ${user.name}: ${user.email} (updated: ${user.updatedAt})`);
            });
          }
        }
      } catch (error) {
        console.error("Error parsing SSE data:", error, "Raw data:", e.data);
      }
    };

    es.onerror = (error) => {
      console.error("SSE Error:", error);
      setConnectionStatus('error');
      es.close();
    };

    return () => {
      console.log("Cleaning up EventSource");
      es.close();
      setConnectionStatus('disconnected');
    };
  }, []);

  // Add a simple UI to see events
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">SSE Test</h1>
      <div className="mb-4">
        <div className={`inline-block px-4 py-2 rounded ${
          connectionStatus === 'connected' ? 'bg-green-500' : 
          connectionStatus === 'error' ? 'bg-red-500' : 'bg-yellow-500'
        } text-white`}>
          Status: {connectionStatus}
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-8">
        <div>
          <h2 className="text-xl font-semibold mb-2">Live Events ({events.length})</h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {events.map((event, index) => (
              <div key={index} className="p-3 border rounded bg-black">
                <div className="font-medium">{event.type} at {event.timestamp?.split('T')[1]?.split('.')[0]}</div>
                {event.type === 'update' && (
                  <div className="text-sm text-gray-600">
                    {event.count} users updated
                    {event.data?.[0] && (
                      <div className="mt-1">Latest: {event.data[0].name}</div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        
        <div>
          <h2 className="text-xl font-semibold mb-2">How to Test</h2>
          <div className="p-4 bg-black rounded">
            <ol className="list-decimal pl-5 space-y-2">
              <li>Open MongoDB Compass or terminal</li>
              <li>Connect to mongodb://localhost:27017/chat</li>
              <li>Find the "users" collection</li>
              <li>Update a user document (change name, email, etc)</li>
              <li>Save the document</li>
              <li>Check browser console for updates</li>
            </ol>
            
            <div className="mt-4 p-3 bg-black rounded">
              <strong>Quick test in MongoDB shell:</strong>
              <pre className="text-sm mt-1 bg-black p-2 rounded">
{`// Update a user
db.users.updateOne(
  { email: "nazarianarkadi@gmail.com" },
  { $set: { name: "Updated Name" } }
)

// Or create a new user
db.users.insertOne({
  email: "test@test.com",
  name: "Test User",
  image: "",
  friends: []
})`}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}