# WhatsApp Web.js API on Docker

A containerized Node.js API that interfaces with WhatsApp Web using `whatsapp-web.js`. It features single-endpoint routing for personal/group chats, media and document file sending, group listing, session persistence, and full workflow documentation.

---

## Getting Started

### Prerequisites

- [Docker](https://www.docker.com/)
- [Docker Compose](https://docs.docker.com/compose/)

### Running the API

1. Start the container:
   ```bash
   docker-compose up -d
   ```
2. The container will spin up a headless Chromium browser and initialize WhatsApp Web.

---

## Development & Deployment Workflow

### 1. Local Testing
```bash
docker-compose up -d --build
```

### 2. Deploying & Releasing
Use the automated build script (`build.sh`) to bump version in `package.json`, build the Docker image, tag it as `:latest`, and commit to GitHub.

**Run Build Script (Linux, macOS, or Windows Git Bash / WSL):**
```bash
chmod +x build.sh
./build.sh
```

Push image to Docker Hub:
```bash
docker push rendrapratama/wa-api:latest
```

---

## Authenticating (Scan QR Code)

1. Open your browser and navigate to `http://localhost:3000/qr`.
2. Open WhatsApp on your phone:
   - Tap **Settings** (iOS) or **Menu** (Android, 3 dots) ➔ **Linked Devices** ➔ **Link a Device**.
   - Scan the QR code displayed on screen.

---

## API Documentation

### Endpoints Overview Table

| Endpoint | Method | Authentication | Description |
| :--- | :--- | :--- | :--- |
| [`/status`](#1-check-status-get-status) | `GET` | None | Get client state (`READY`, `QR_READY`, `INITIALIZING`) & QR data |
| [`/qr`](#2-qr-code-web-view-get-qr) | `GET` | Web View | Render interactive HTML web page for scanning QR code |
| [`/send`](#3-send-message--media--document-post-send) | `POST` | Required (`READY`) | Send text, images, or document attachments to Personal or Group chats |
| [`/broadcast`](#4-bulk-broadcast-post-broadcast) | `POST` | Required (`READY`) | Send bulk text or media messages to multiple recipients with delay |
| [`/groups`](#5-fetch-joined-groups-get-groups) | `GET` | Required (`READY`) | Retrieve all joined WhatsApp groups with group names and JID IDs |
| [`/logout`](#6-logout-session-post-logout) | `POST` | Required (`READY`/`AUTH`) | Terminate active session and trigger re-initialization |

---

### 1. Check Status (`GET /status`)

Verify the connection state, authentication status, and current QR code payload.

- **URL:** `/status`
- **Method:** `GET`
- **Response Example (`READY` state):**
  ```json
  {
    "status": "READY",
    "error": null,
    "authenticated": true,
    "qrCode": null
  }
  ```
- **Response Example (`QR_READY` state):**
  ```json
  {
    "status": "QR_READY",
    "error": null,
    "authenticated": false,
    "qrCode": "2@..."
  }
  ```

---

### 2. QR Code Web View (`GET /qr`)

Render an interactive HTML page displaying the QR code or current connection status.

- **URL:** `/qr`
- **Method:** `GET`
- **Response:** `200 OK` (HTML Web View with auto-refresh / scanning interface).

---

### 3. Send Message / Media / Document (`POST /send`)

Send text messages, images, or document attachments (PDF, Excel, Word, ZIP, MP3, MP4, CSV) to a personal contact or group using **1 single unified endpoint**.

- **URL:** `/send`
- **Method:** `POST`
- **Headers:** `Content-Type: application/json`
- **Body Parameters:**
  - `to` (string, **required**): Recipient ID or raw phone number.
    - Personal Chat: `"628123456789"` or `"628123456789@c.us"` -> automatically normalized to `@c.us` (`chatType: "PERSONAL"`).
    - Group Chat: `"120363024849645229@g.us"` -> automatically normalized to `@g.us` (`chatType: "GROUP"`).
  - `message` / `caption` (string, optional): Text message or attachment caption.
  - `imageUrl` / `mediaUrl` (string, optional): Public web URL of image/file to download and send.
  - `mediaBase64` (string, optional): Base64-encoded image or document file string.
  - `mimetype` (string, optional): MIME type (e.g. `image/jpeg`, `application/pdf`, `application/octet-stream`). Required when providing `mediaBase64`.
  - `filename` (string, optional): Attachment file name (defaults to `image.jpg`).
  - `filePath` / `localPath` (string, optional): Local file path on the server filesystem.

#### Chat Type Validation Logic:
- Target contains `@g.us` -> Routed as **Group Chat** (`chatType: "GROUP"`).
- Target contains `@c.us` -> Routed as **Personal Chat** (`chatType: "PERSONAL"`).
- Raw phone number -> Cleans non-digit characters (`+`, spaces, dashes), appends `@c.us` -> Routed as **Personal Chat** (`chatType: "PERSONAL"`).

#### cURL Examples:

##### Personal Text Message:
```bash
curl -X POST http://localhost:3000/send \
  -H "Content-Type: application/json" \
  -d '{
    "to": "628123456789@c.us",
    "message": "Hello from Docker!"
  }'
```

##### Group Text Message:
```bash
curl -X POST http://localhost:3000/send \
  -H "Content-Type: application/json" \
  -d '{
    "to": "120363024849645229@g.us",
    "message": "Announcement for the group!"
  }'
```

##### Send Image from Web URL:
```bash
curl -X POST http://localhost:3000/send \
  -H "Content-Type: application/json" \
  -d '{
    "to": "628123456789@c.us",
    "imageUrl": "https://example.com/banner.png",
    "message": "Check out this image!"
  }'
```

##### Base64 File / PDF Document Attachment:
```bash
curl -X POST http://localhost:3000/send \
  -H "Content-Type: application/json" \
  -d '{
    "to": "628123456789@c.us",
    "mediaBase64": "/9j/4AAQSkZJRgABAQE...",
    "mimetype": "application/pdf",
    "filename": "invoice.pdf",
    "message": "Attached invoice document"
  }'
```

#### JSON Response (`200 OK`):
```json
{
  "success": true,
  "chatType": "PERSONAL",
  "messageId": "false_628123456789@c.us_3EB0...",
  "to": "628123456789@c.us",
  "body": "Hello from Docker!"
}
```

---

### 4. Bulk Broadcast (`POST /broadcast`)

Send a bulk text or media message to multiple recipients (personal numbers or groups) with automatic inter-message delay.

- **URL:** `/broadcast`
- **Method:** `POST`
- **Headers:** `Content-Type: application/json`
- **Payload Parameters:**
  - `recipients` (Array, required): List of phone numbers or group IDs.
  - `message` / `caption` (String, optional): Message text.
  - `delayMs` (Number, optional): Inter-message delay in ms (default: `2000`, min: `500`).
  - Supports all media parameters (`imageUrl`, `filePath`, `mediaBase64`, `sendAsDocument`, `isVoice`, `latitude`/`longitude`).

- **cURL Example:**
  ```bash
  curl -X POST http://localhost:3000/broadcast \
    -H "Content-Type: application/json" \
    -d '{
      "recipients": ["628123456789", "628987654321@c.us", "120363024849645229@g.us"],
      "message": "📢 Important System Notification!",
      "delayMs": 2500
    }'
  ```

- **JSON Response (`200 OK`):**
  ```json
  {
    "success": true,
    "total": 3,
    "sentCount": 3,
    "failedCount": 0,
    "results": [
      { "to": "628123456789@c.us", "chatType": "PERSONAL", "status": "SUCCESS", "messageId": "..." },
      { "to": "628987654321@c.us", "chatType": "PERSONAL", "status": "SUCCESS", "messageId": "..." },
      { "to": "120363024849645229@g.us", "chatType": "GROUP", "status": "SUCCESS", "messageId": "..." }
    ]
  }
  ```

---

### 5. Fetch Joined Groups (`GET /groups`)

Fetch all WhatsApp group chats where the connected WhatsApp account is currently a participant.

- **URL:** `/groups`
- **Method:** `GET`
- **cURL Example:**
  ```bash
  curl -X GET http://localhost:3000/groups
  ```
- **JSON Response (`200 OK`):**
  ```json
  {
    "success": true,
    "groups": [
      {
        "id": "120363024849645229@g.us",
        "name": "DevOps Announcements"
      },
      {
        "id": "120363012345678901@g.us",
        "name": "Engineering Team"
      }
    ]
  }
  ```

---

### 6. Logout Session (`POST /logout`)

Terminate the current WhatsApp Web session and clear active credentials.

- **URL:** `/logout`
- **Method:** `POST`
- **cURL Example:**
  ```bash
  curl -X POST http://localhost:3000/logout
  ```
- **JSON Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Logged out successfully."
  }
  ```

---

### HTTP Status Codes & Responses

| Status Code | Meaning | Description |
| :--- | :--- | :--- |
| `200 OK` | Success | Message dispatched, group list retrieved, or status returned |
| `400 Bad Request` | Validation Error | Missing `to` parameter, missing `mimetype` with `mediaBase64`, or invalid file path |
| `503 Service Unavailable` | Client Not Ready | WhatsApp Web client is initializing or scanning QR code (`status != 'READY'`) |
| `500 Internal Error` | Server Error | Timeout fetching groups, Puppeteer error, or WebSocket disconnection |

---

## Interactive WhatsApp Bot Menu

The API includes an in-chat interactive bot. Anyone messaging your connected WhatsApp account can interact with the bot using the following commands:

| Command / Option | Action | Response |
| :--- | :--- | :--- |
| `/menu`, `menu`, `help` | Display Interactive Menu | Returns options 1, 2, 3 selection list |
| `1` or `index_js_flowchart` | Option 1 | Fetches and sends `index_js_flowchart.png` from GitHub |
| `2` or `index_js_function_flowchart` | Option 2 | Fetches and sends `index_js_function_flowchart.png` from GitHub |
| `3` or `sur` or `surya` | Option 3 | Sends special Surya greeting message |

---

## Python Client Helpers

### 1. Text Messages (`send_message.py`)
```python
import json, urllib.request

def send_message(to, message):
    req = urllib.request.Request(
        "http://localhost:3000/send",
        data=json.dumps({"to": to, "message": message}).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req) as res:
        print("[SUCCESS]", res.read().decode("utf-8"))

send_message("628123456789@c.us", "Hello!")
```

### 2. Send Image from Web URL (`send_image_url.py`)
```python
import json, urllib.request

def send_image_from_url(to, image_url, caption=""):
    payload = {"to": to, "imageUrl": image_url, "message": caption}
    req = urllib.request.Request(
        "http://localhost:3000/send",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req) as res:
        print("[SUCCESS]", res.read().decode("utf-8"))

send_image_from_url("628123456789@c.us", "https://example.com/image.png", "From URL!")
```

### 3. Local Files & Base64 Attachments (`send_image.py`)
```python
import base64, json, urllib.request

def send_file(to, file_path, caption=""):
    with open(file_path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("utf-8")

    payload = {
        "to": to,
        "mediaBase64": b64,
        "mimetype": "application/octet-stream",
        "message": caption
    }

    req = urllib.request.Request(
        "http://localhost:3000/send",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req) as res:
        print("[SUCCESS]", res.read().decode("utf-8"))

send_file("628123456789@c.us", "FLOW.md", "Sending file!")
```

### 4. Bulk Broadcast Messages (`broadcast.py`)
```python
import json, urllib.request

def send_broadcast(recipients, message, delay_ms=2000):
    payload = {
        "recipients": recipients,
        "message": message,
        "delayMs": delay_ms
    }
    req = urllib.request.Request(
        "http://localhost:3000/broadcast",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req) as res:
        print("[BROADCAST SUCCESS]", res.read().decode("utf-8"))

send_broadcast(
    recipients=["628123456789", "628987654321@c.us"],
    message="📢 Hello from Bulk Broadcast!",
    delay_ms=2000
)
```

---

## Session Persistence & Architecture Flow

- Session state is persisted in `./.wwebjs_auth` via `docker-compose.yml`.
- For complete system architecture diagrams, function references, and flowcharts, see [`FLOW.md`](docs/FLOW.md).
