const http = require('http');
const WebSocket = require('ws');

const PORT = 8080;

// Current poll state
let currentPoll = {
  id: "poll-1",
  question: "Which RxJS operator is best for flattening a stream while cancelling previous inner streams?",
  options: [
    { id: "a", text: "mergeMap", votes: 42 },
    { id: "b", text: "concatMap", votes: 28 },
    { id: "c", text: "switchMap", votes: 156 },
    { id: "d", text: "exhaustMap", votes: 61 }
  ],
  totalVotes: 287
};

// Streamer Bio and Session Information
const sessionInfo = {
  id: "harsh-flux-101",
  streamer: "Harsh",
  streamerBio: "Independent Developer & Core Architect. Building highly scalable web systems, real-time messaging fabric, and interactive reactive visualization engines.",
  title: "Reactive Architectures & Real-time WebSockets in Angular 17",
  description: "Deep-diving into advanced RxJS WebSocketSubject pipelines, custom async token streaming buffers, and structural guard architectures. Live coding and interactive polling.",
  category: "Technology & Software",
  status: "online",
  tags: ["Angular 17", "RxJS", "WebSockets", "TailwindCSS", "CSS Canvas"],
  viewerCount: 1420
};

// Channel static guidelines (to demonstrate interceptor caching)
const staticGuidelines = [
  "Respect other developers in the chat - constructive feedback only.",
  "Keep discussion relevant to web engineering, reactive systems, and Angular patterns.",
  "Participate in the live polls and interactive quizzes to test your knowledge.",
  "No spamming. Enjoy the custom floating reaction animations!",
  "Session keys are temporary and valid only for the active stream window."
];

// Predefined virtual chat configurations
const virtualUsers = [
  { name: "reactive_ninja", isModerator: true },
  { name: "angular_dev", isModerator: false },
  { name: "rx_guru", isModerator: false },
  { name: "tailwind_fan", isModerator: false },
  { name: "js_wizard", isModerator: true },
  { name: "async_queen", isModerator: false },
  { name: "scalar_coder", isModerator: false },
  { name: "flexbox_hero", isModerator: false }
];

const virtualComments = [
  "The custom audio visualizer canvas is super slick!",
  "switchMap is definitely the correct answer for flattening + cancelling.",
  "How are the subscription leaks avoided on page changes here?",
  "Love how there's no boilerplate subscriptions inside the component!",
  "The custom floating reaction animations look incredibly premium.",
  "Angular 17 standalone config makes things so much cleaner.",
  "Are we buffering the token stream using a custom RxJS operator?",
  "Awesome dark mode aesthetics. HSL tailored color palette?",
  "This is running extremely smooth. The latency is practically zero."
];

// Create HTTP Server
const server = http.createServer((req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === '/api/session-info') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(sessionInfo));
  } else if (req.url === '/api/static-guidelines') {
    // Return guidelines with a timestamp to show if they are cached!
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      guidelines: staticGuidelines,
      fetchedAt: new Date().toISOString(),
      source: "Server Live Repository"
    }));
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  }
});

// Initialize WebSocket Server
const wss = new WebSocket.Server({ server });

// Broadcast helper
function broadcast(data) {
  const payload = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}

// Simulated Token Narrator strings
const narrativeTranscripts = [
  "In Angular 17, the standalone components compile to clean, modular structures. By using custom RxJS WebSocketSubject integrations, we create fully multiplexed event channels. Combining this with the async pipe completely eliminates component subscription boilerplate.",
  "Look at the telemetry dashboard. The canvas rendering loop is optimized to match your screen's refresh rate. We handle live state changes dynamically using custom functional interceptors, avoiding unnecessary zone-based rendering loop triggers.",
  "Notice how reactions emitted by clicking the icons float up the screen. Each floating emoji is spawned dynamically as a custom element with a random rotation and micro-animation, fully synced across all clients via real-time WebSocket broadcasting."
];

let isNarratorStreaming = false;

// Trigger Narrator word-by-word streaming
function startNarratorTokenStream() {
  if (isNarratorStreaming) return;
  isNarratorStreaming = true;

  // Pick a random transcript
  const text = narrativeTranscripts[Math.floor(Math.random() * narrativeTranscripts.length)];
  const tokens = text.split(" ");
  let currentTokenIndex = 0;

  broadcast({
    type: "token_stream_start",
    id: "narrator-ai",
    author: "AI Stream Narrator"
  });

  const intervalId = setInterval(() => {
    if (currentTokenIndex < tokens.length) {
      // Send next word/token
      broadcast({
        type: "token",
        id: "narrator-ai",
        token: tokens[currentTokenIndex] + " ",
        done: false
      });
      currentTokenIndex++;
    } else {
      // Done streaming
      broadcast({
        type: "token",
        id: "narrator-ai",
        token: "",
        done: true
      });
      clearInterval(intervalId);
      isNarratorStreaming = false;
    }
  }, 120); // typing speed (approx 8 words per second)
}

// Websocket Events Handler
wss.on('connection', (ws) => {
  console.log(`[WS Server] Client connected. Total: ${wss.clients.size}`);

  // 1. Send Connection State
  ws.send(JSON.stringify({
    type: "connection_state",
    status: "connected",
    clientCount: wss.clients.size
  }));

  // 2. Send Welcome message
  ws.send(JSON.stringify({
    type: "welcome",
    message: "Connected to HarshStream Event Hub. Real-time websocket channels established."
  }));

  // 3. Send Current Poll Status
  ws.send(JSON.stringify({
    type: "poll_update",
    poll: currentPoll
  }));

  // Handle client messages
  ws.on('message', (messageString) => {
    try {
      const data = JSON.parse(messageString);
      console.log(`[WS Server] Received message type: ${data.type}`);

      switch (data.type) {
        case 'chat':
          // Append timestamp and broadcast to all
          broadcast({
            type: 'chat',
            message: {
              id: "msg-" + Date.now() + "-" + Math.floor(Math.random()*1000),
              user: data.user || "anonymous_user",
              text: data.text,
              timestamp: new Date().toISOString(),
              isModerator: data.isModerator || false
            }
          });
          break;

        case 'reaction':
          // Broadcast reaction event to float it on all client screens
          broadcast({
            type: 'reaction',
            emoji: data.emoji || '👍'
          });
          break;

        case 'vote':
          // Update vote in local currentPoll state
          const option = currentPoll.options.find(opt => opt.id === data.optionId);
          if (option) {
            option.votes++;
            currentPoll.totalVotes++;
            broadcast({
              type: 'poll_update',
              poll: currentPoll
            });
          }
          break;

        case 'heartbeat':
          ws.send(JSON.stringify({ type: 'heartbeat_ack', timestamp: Date.now() }));
          break;

        default:
          console.warn(`[WS Server] Unknown event: ${data.type}`);
      }
    } catch (err) {
      console.error("[WS Server] Error parsing client packet:", err);
    }
  });

  ws.on('close', () => {
    console.log(`[WS Server] Client disconnected. Total: ${wss.clients.size}`);
    broadcast({
      type: "connection_state",
      status: "active",
      clientCount: wss.clients.size
    });
  });
});

// Periodic Telemetry Updates (Every 1 second)
setInterval(() => {
  if (wss.clients.size === 0) return;
  
  const metrics = {
    bitrate: 4500 + Math.floor(Math.random() * 600) - 300, // kbps
    latency: 12 + Math.floor(Math.random() * 8) - 4,       // ms
    fps: 59 + Math.floor(Math.random() * 2),              // frames
    viewers: sessionInfo.viewerCount + wss.clients.size - 1 + Math.floor(Math.random() * 10) - 5,
    cpu: 8 + Math.floor(Math.random() * 10),              // %
    memory: 1.15 + (Math.random() * 0.08)                  // GB
  };

  broadcast({
    type: "telemetry",
    metrics
  });
}, 1000);

// Periodic Chat Simulation (Every 4.5 seconds)
setInterval(() => {
  if (wss.clients.size === 0 || isNarratorStreaming) return;

  const randomUserIndex = Math.floor(Math.random() * virtualUsers.length);
  const randomCommentIndex = Math.floor(Math.random() * virtualComments.length);
  
  const user = virtualUsers[randomUserIndex];
  const text = virtualComments[randomCommentIndex];

  broadcast({
    type: 'chat',
    message: {
      id: "msg-sim-" + Date.now(),
      user: user.name,
      text: text,
      timestamp: new Date().toISOString(),
      isModerator: user.isModerator
    }
  });
}, 4500);

// Periodic Narrator Token Streams (Every 25 seconds)
setInterval(() => {
  if (wss.clients.size === 0) return;
  startNarratorTokenStream();
}, 25000);

// Start listening
server.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 HarshStream Mock Server is active on port ${PORT}`);
  console.log(`👉 WS Endpoint:  ws://localhost:${PORT}`);
  console.log(`👉 REST API:     http://localhost:${PORT}/api/session-info`);
  console.log(`======================================================\n`);
});
