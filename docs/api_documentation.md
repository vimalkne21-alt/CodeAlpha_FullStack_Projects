# Comprehensive REST & Real-Time API Documentation

## Task 1: E-Commerce Store APIs (Port 5001)

### Authentication
- `POST /api/auth/register` — Register user or admin.
- `POST /api/auth/login` — Login & receive JWT token.
- `GET /api/auth/me` — Get authenticated user details.

### Products
- `GET /api/products?search=&category=&sort=` — Get filtered, searched, sorted products.
- `GET /api/products/:id` — Get single product details.
- `POST /api/products` — Create product (Admin only).
- `PUT /api/products/:id` — Update product (Admin only).
- `DELETE /api/products/:id` — Delete product (Admin only).

### Cart & Orders
- `GET /api/cart` — Get user shopping cart.
- `POST /api/cart/add` — Add item to cart with stock validation.
- `PUT /api/cart/update` — Update item quantity.
- `DELETE /api/cart/remove/:productId` — Remove item from cart.
- `POST /api/orders/checkout` — Validate stock, process order, deduct inventory.
- `GET /api/orders/my-orders` — User order history.

---

## Task 2: Social Media Platform APIs (Port 5002)

### Auth & Users
- `POST /api/auth/register` — Create account.
- `POST /api/auth/login` — Sign in.
- `GET /api/users/profile/:username` — Get user profile, posts, follower stats.
- `PUT /api/users/profile` — Update bio, avatar, name.
- `GET /api/users/search?q=` — Search developers.
- `POST /api/users/follow/:targetUserId` — Toggle follow/unfollow.

### Posts & Comments
- `GET /api/posts?feedType=all|following` — Fetch social feed.
- `POST /api/posts` — Create post with text & optional image URL.
- `DELETE /api/posts/:id` — Delete owned post.
- `POST /api/posts/:id/like` — Toggle like/unlike.
- `GET /api/posts/:id/comments` — Get post comments.
- `POST /api/posts/:id/comments` — Add comment.

---

## Task 3: Project Management APIs (Port 5003)

### Projects & Members
- `POST /api/projects` — Create group project.
- `GET /api/projects` — List user projects.
- `GET /api/projects/:id` — Get board tasks, members, activity log.
- `POST /api/projects/:id/members` — Invite team member by email.

### Tasks & Socket.IO Events
- `POST /api/tasks` — Add task card.
- `PUT /api/tasks/:id` — Update task status ('To Do', 'In Progress', 'Review', 'Done'), assignee, priority.
- `DELETE /api/tasks/:id` — Delete task card.
- `POST /api/tasks/:id/comments` — Add comment to task.
- `Socket Event: taskCreated` — Broadcast new task to project room.
- `Socket Event: taskUpdated` — Broadcast move/update to project room.

---

## Task 4: Real-Time Communication APIs (Port 5004)

### Meetings & Files
- `POST /api/meetings/create` — Create meeting room with optional passcode.
- `POST /api/meetings/join` — Verify access and join meeting room.
- `POST /api/files/upload` — Upload file to room (10MB limit, file type security check).
- `GET /api/files/download/:id` — Download meeting attachment.

### Socket.IO & WebRTC Signaling
- `joinRoom` — Join WebRTC room.
- `webrtcOffer` / `webrtcAnswer` / `webrtcIceCandidate` — WebRTC peer handshake.
- `whiteboardDraw` / `whiteboardClear` — Synchronized live canvas drawing.
