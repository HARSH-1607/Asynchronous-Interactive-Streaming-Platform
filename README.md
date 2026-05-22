# HarshStream 🚀
### Asynchronous Interactive Streaming Platform

**HarshStream** is a premium, high-fidelity, and state-of-the-art interactive streaming command center. Engineered utilizing **Angular 17**, **RxJS**, **WebSockets**, and **TailwindCSS**, it features a fully multiplexed communication pipeline, real-time Canvas visualizations, automated typewriter narrator buffering, functional route guards, and HTTP API caching.

Developed and maintained by **[Harsh (HARSH-1607)](https://github.com/HARSH-1607)**.

---

## 💎 Key Features

- 🛰️ **Multiplexed RxJS WebSocketSubject Layer**: Encapsulates connections under a single, highly resilient WebSocket pipeline. Integrates heartbeat keep-alives and automatic exponential backoff reconnections.
- 🛡️ **Resilient Fallback Engine**: If the backend server goes offline, the frontend seamlessly transitions to local, in-memory client mock-generators. Data structures are identical, ensuring zero interface crashes.
- 📝 **Boilerplate-Free Async Typewriter Buffer**: Decouples live narrations and streams them typewriter-style. Accumulates raw token packets using the `scan` operator and automatically appends them to chat history once finished, eliminating component subscription leaks.
- 🎨 **futuristic Visual Canvas**: An interactive HTML5 Canvas drawing live oscilloscope soundwaves, concentric orbits, and glowing concentric soundbars synced with telemetry.
- 💥 **Full-Duplex Interactive Overlays**: Send emoji reactions (👍, ❤️, 👏, 🔥, 😮) that float up all viewer screens dynamically. Take part in interactive quizzes updating results on-the-fly.
- ⚡ **Functional Security & Caching Interceptors**:
  - `streamAccessGuard`: Restricts active streams to validated handles and sessions.
  - `sessionInterceptor`: Appends JWT tokens, tracks latencies, and caches static content (guidelines) in an in-memory cache for 25 seconds.

---

## 📐 Architecture Pipeline

```mermaid
graph TD
    %% Styling
    classDef client fill:#1e1b4b,stroke:#818cf8,stroke-width:2px,color:#f8fafc;
    classDef server fill:#0f172a,stroke:#06b6d4,stroke-width:2px,color:#f8fafc;
    classDef ws fill:#581c87,stroke:#c084fc,stroke-width:2px,color:#f8fafc;

    subgraph Client ["HarshStream Angular Client"]
        Portal["PortalComponent (Access Landing)"]:::client
        Dashboard["DashboardComponent (Live Hub)"]:::client
        Guard["streamAccessGuard (Functional Security)"]:::client
        Interceptor["sessionInterceptor (HTTP Caching/Headers)"]:::client
        
        subgraph Widgets ["Dashboard Components"]
            Player["StreamPlayerComponent (HTML5 Canvas)"]:::client
            Chat["LiveChatComponent (Async Typewriter Buffer)"]:::client
            Telemetry["TelemetryBarComponent (Sleek Metrics)"]:::client
            Polls["InteractivePollsComponent (Live Quizzes)"]:::client
        end
        
        WSService["WebsocketService (RxJS Subject Wrapper)"]:::client
        SessionService["SessionService (Auth/REST Client)"]:::client
    end

    subgraph Backend ["HarshStream Node Mock Server"]
        HTTP["HTTP API Endpoint (port 8080)"]:::server
        WS["WS Broadcast Server (port 8080)"]:::ws
    end

    %% Routing & Guards
    Portal -->|Credentials| Guard
    Guard -->|Authorizes| Dashboard
    
    %% API Interactions
    SessionService -->|REST Calls| Interceptor
    Interceptor -->|GET /api/session-info| HTTP
    Interceptor -->|GET /api/static-guidelines (Cached)| HTTP
    
    %% WS Multiplexing
    Dashboard -->|Activates| WSService
    WSService <-->|Full-Duplex ws://localhost:8080| WS
    
    %% Data Binding
    WSService -->|telemetry$| Telemetry
    WSService -->|chat$| Chat
    WSService -->|poll$| Polls
    WSService -->|reaction$| Player
    WSService -->|tokenStream$| Chat
```

---

## 🛠️ Tech Stack

- **Frontend Framework**: Angular 17.2 (Standalone, Signals-ready, Lazy routes)
- **Reactive Extension**: RxJS 7.8 (WebSocketSubject, multiplexing, scan, pipe)
- **Design & Themes**: TailwindCSS v3 (Glassmorphism panels, customized layouts, custom micro-animations)
- **Visuals**: HTML5 Canvas API (High-performance 60fps render loop)
- **Backend Hub**: Node.js & built-in `http` with `ws` (WebSocket) protocol

---

## 🚀 Getting Started

### Prerequisites
- Node.js (version 18 or above recommended)
- Angular CLI (installed globally or run via `npx`)

---

### 📦 Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/HARSH-1607/Asynchronous-Interactive-Streaming-Platform.git
   cd Asynchronous-Interactive-Streaming-Platform
   ```

2. **Install Frontend Dependencies**:
   ```bash
   npm install
   ```

3. **Install Backend Dependencies**:
   ```bash
   cd mock-server
   npm install
   cd ..
   ```

---

### 💻 Running the Application

1. **Launch the WebSocket Mock Server**:
   Start the backend broadcast engine (listening on port 8080):
   ```bash
   cd mock-server
   npm start
   ```

2. **Launch the Angular Client**:
   In a separate terminal window, launch the frontend dev server:
   ```bash
   npx ng serve
   ```

3. **Access the platform**:
   Navigate your browser to:
   ```
   http://localhost:4200/
   ```

---

## 🧪 Resiliency & Caching Demonstration

- **Caching Test**: On the portal page, click **Sync Rules**. The first load shows a simulated loading delay. Clicking it again loads instantly because the HTTP interceptor intercepts and serves from the in-memory cache!
- **Fallback Verification**: Shut down the mock server. Watch the badge on the dashboard toggle from `WS: ENGAGED` to `RECONNECTING` (trying exponential intervals) and then switch seamlessly to `WS: OFFLINE (FALLBACK)`. The telemetry counters, interactive chat, reaction feeds, and surveys will continue simulating data perfectly without crashing the UI.

---

## 👤 Author
- **Harsh** - Developer & Core Architect
- GitHub: [@HARSH-1607](https://github.com/HARSH-1607)
