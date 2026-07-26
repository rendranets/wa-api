# WhatsApp Web.js API on Docker

A containerized Node.js API that interfaces with WhatsApp Web using `whatsapp-web.js`. It features single-endpoint routing for personal/group chats, media and document file sending, and session persistence so you only scan the QR code once.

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
Use the automated build scripts to bump version in `package.json`, build the Docker image, tag it as `:latest`, and commit to GitHub.

**For Windows (PowerShell):**
```powershell
powershell.exe -ExecutionPolicy Bypass -File .\build.ps1
```

**For Linux / Mac:**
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

### 1. Check Status

Verify the connection state of the WhatsApp client.

- **URL:** `/status`
- **Method:** `GET`
- **Response:**
  ```json
  {
    "status": "READY",
    "error": null,
    "authenticated": true
  }
  ```

---

### 2. Send Message / Media / File Document

Send text messages, images, or documents (PDF, Excel, Word, ZIP, MP3, MP4, CSV) to a personal contact or group using **1 single unified endpoint**.

- **URL:** `/send`
- **Method:** `POST`
- **Headers:** `Content-Type: application/json`
- **Body Parameters:**
  - `to` (string, required): Recipient ID with suffix (`"628123456789@c.us"` for Personal Chat OR `"120363024849645229@g.us"` for Group Chat).
  - `message` / `caption` (string, optional): Text message or file caption.
  - `imageUrl` / `mediaUrl` (string, optional): Public web URL of the image/file to send.
  - `mediaBase64` (string, optional): Base64-encoded image or document file string.
  - `mimetype` (string, optional): MIME type (e.g. `image/jpeg`, `application/pdf`, `application/octet-stream`).
  - `filename` (string, optional): File name when sending attachments (defaults to `file`).
  - `filePath` / `localPath` (string, optional): File path to an image/file on the server.

#### cURL Examples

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

##### Base64 Image or File Document Attachment:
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

#### JSON Response:
```json
{
  "success": true,
  "chatType": "PERSONAL",
  "messageId": "SENT",
  "to": "628123456789@c.us",
  "body": "Hello from Docker!"
}
```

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

---

## Session Persistence

The `docker-compose.yml` mounts `./.wwebjs_auth` to persist your WhatsApp login session. Even if you restart or rebuild the container, your login session remains active.
