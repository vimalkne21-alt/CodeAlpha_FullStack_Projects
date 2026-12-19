# System Architecture & Sequence Diagrams

## Task 1: Simple E-Commerce Store Architecture
```mermaid
graph TD
    Client[React.js Single Page App] -->|HTTP REST / JWT| ExpressServer[Express.js Server]
    ExpressServer --> AuthMiddleware[JWT Auth & Admin Role Check]
    ExpressServer --> ProductController[Product CRUD & Filter Engine]
    ExpressServer --> CartController[Cart & Stock Manager]
    ExpressServer --> OrderController[Order Checkout & Stock Deductor]
    OrderController --> Mongo[MongoDB / Memory Server]
    ProductController --> Mongo
```

## Task 2: Social Media Platform Architecture
```mermaid
graph TD
    UserClient[React Social Client] -->|REST API| APIBackend[Express.js Node Server]
    APIBackend --> AuthRoute[User Registration & JWT Login]
    APIBackend --> PostRoute[Post Creation & Feed Fetcher]
    APIBackend --> LikeRoute[Like / Unlike Toggle]
    APIBackend --> FollowRoute[Follow / Unfollow Social Graph]
    PostRoute --> MongoDB[(MongoDB Database)]
    FollowRoute --> MongoDB
```

## Task 3: Collaborative Project Management Tool Architecture
```mermaid
graph TD
    ReactBoard[React Kanban Board] -->|HTTP REST| NodeServer[Express Backend]
    ReactBoard <-->|WebSockets| SocketServer[Socket.IO Real-time Engine]
    NodeServer --> TaskManager[Task & Status Controller]
    NodeServer --> ActivityLog[Audit History Tracker]
    TaskManager --> SocketServer
    SocketServer -->|Broadcast Events| ActiveClients[Connected Team Members]
```

## Task 4: Real-Time WebRTC Communication Architecture
```mermaid
graph TD
    PeerA[Participant A Browser] <-->|WebRTC Peer Connection Audio/Video| PeerB[Participant B Browser]
    PeerA <-->|Socket.IO Signaling & ICE| SignalingServer[Node.js / Socket.IO Server]
    PeerB <-->|Socket.IO Signaling & ICE| SignalingServer
    PeerA -->|Whiteboard Canvas Sync| SignalingServer
    PeerB -->|File Share REST Endpoint| ExpressAPI[Express File Server & Multer]
```
