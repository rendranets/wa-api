# WhatsApp Web.js API on Docker

A simple, containerized Node.js API that interfaces with WhatsApp Web using `whatsapp-web.js`. It features session persistence, so you only scan the QR code once.

## Getting Started

### Prerequisites

- [Docker](https://www.docker.com/)
- [Docker Compose](https://docs.docker.com/compose/)

### Running the API

1. Clone or copy these files into your workspace directory.
2. Start the container (this will pull the pre-built image from Nexus if it's not already local):
   ```bash
   docker-compose up -d
   ```
3. Once the container is starting, it will spin up a headless Chromium browser and initialize WhatsApp Web.

## Development Workflow

### 1. Local Testing (Experimenting)
If you are modifying the source code and just want to test your changes locally, use Docker Compose directly. This builds the image locally without bumping the version or pushing to Git:
```bash
docker-compose up -d --build
```
*This is perfectly safe for endless local trial and error.*

### 2. Deploying & Releasing (Continuous Integration)
When you are happy with your local tests and are ready to release a new version to the team, use the automated build scripts. These scripts act as your CI/CD trigger: they permanently bump your version in `package.json`, build the official Docker image, tag it as `:latest`, and automatically commit and push your final code to Bitbucket.

**For Windows (PowerShell):**
```powershell
powershell.exe -ExecutionPolicy Bypass -File .\build.ps1
```

**For Linux / Mac / CI Pipelines:**
```bash
chmod +x build.sh
./build.sh
```

*(Note: The scripts will prompt you for a commit message and automatically run `git add .`, `git commit`, and `git push` for you.)*

After the script finishes, you can push the built images to the Nexus registry:
```bash
docker push new-nexus.bri.co.id/bto/base/lno-wa-api:latest
# You can also push the specific version tag shown in the script output
```
### Troubleshooting

1. Bring down the container and destroy the broken volume
   ```bash
   docker-compose down -v
   ```
2. Start the container fresh:
   ```bash
   docker-compose up -d
   ```
3. Check the logs
   ```bash
   docker logs -f wa-api
   ```

### Authenticating (Scan QR Code)

1. Open your browser and navigate to:
   ```
   http://localhost:3000/qr
   ```
2. The page will display the WhatsApp Web QR code and dynamically refresh when the client state changes.
3. Open WhatsApp on your phone:
   - Tap **Settings** (iOS) or **Menu** (Android, three dots).
   - Tap **Linked Devices**.
   - Tap **Link a Device** and scan the QR code displayed on the screen.
4. Once scanned, the web page will automatically update to confirm that you are connected.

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

### 2. Send Message

Send a text message, image (from local server path, URL, or Base64), or both to a contact or group.

- **URL:** `/send`
- **Method:** `POST`
- **Headers:** `Content-Type: application/json`
- **Body Parameters:**
  - `to` (string, required): Phone number or group ID.
  - `message` / `caption` (string, optional if image is provided): Text message or image caption.
  - `filePath` / `localPath` (string, optional): File path to an image on the local server/container.
  - `imageUrl` / `mediaUrl` (string, optional): Public web URL of the image to send.
  - `mediaBase64` (string, optional): Base64-encoded image string.
  - `mimetype` (string, optional): MIME type (e.g. `image/jpeg`, `image/png`). Required when using `mediaBase64`.
  - `filename` (string, optional): File name when using `mediaBase64` (defaults to `image.jpg`).
  - `isGroup` (boolean, optional): Set to `true` if sending to a group.

- **Formatting Examples:**
  - **1. Text-Only Message:**
    ```bash
    curl -X POST -H "Content-Type: application/json" \
      -d '{"to": "628123456789", "message": "Hello from Docker!"}' \
      http://localhost:3000/send
    ```

  - **2. Local Server Image (with Caption):**
    ```bash
    curl -X POST -H "Content-Type: application/json" \
      -d '{
        "to": "628123456789",
        "filePath": "./images/sample.jpg",
        "message": "Here is an image from the server!"
      }' \
      http://localhost:3000/send
    ```

  - **3. Image from Web URL:**
    ```bash
    curl -X POST -H "Content-Type: application/json" \
      -d '{
        "to": "628123456789",
        "imageUrl": "https://example.com/banner.png",
        "message": "Check out this image!"
      }' \
      http://localhost:3000/send
    ```

  - **4. Image from Base64 Data:**
    ```bash
    curl -X POST -H "Content-Type: application/json" \
      -d '{
        "to": "628123456789",
        "mediaBase64": "/9j/4AAQSkZJRgABAQE...",
        "mimetype": "image/jpeg",
        "message": "Base64 image caption"
      }' \
      http://localhost:3000/send
    ```

  - **5. Group Message (Using `isGroup` flag or `@g.us`):**
    ```bash
    curl -X POST -H "Content-Type: application/json" \
      -d '{"to": "120363024849645229", "isGroup": true, "filePath": "./images/announcement.png", "message": "Announcement for the group!"}' \
      http://localhost:3000/send
    ```

- **Response (Success):**
  ```json
  {
    "success": true,
    "messageId": "ABC123XYZ...",
    "to": "628123456789@c.us",
    "body": "Here is an image from the server!"
  }
  ```

### 3. Logout

Disconnect the client and clear the active session. This forces a new QR code to be generated.

- **URL:** `/logout`
- **Method:** `POST`
- **Response:**
  ```json
  {
    "success": true,
    "message": "Logged out successfully."
  }
  ```

## Session Persistence

The `docker-compose.yml` mounts a local directory `./.wwebjs_auth` to the container. This folder stores your WhatsApp authentication token. Even if you restart or rebuild the container, your login session will remain active.

## Network Configuration (Proxy)

This project dynamically adapts its network settings based on standard OS-level proxy variables (`HTTPS_PROXY`, `HTTP_PROXY`, etc.). This allows you to easily separate local development from your production environment:

1. **Local Development (No Proxy):** By default, when running on your local machine, the container will bypass all proxies and connect to WhatsApp directly. This prevents local proxy blocking (e.g., `403 Forbidden` errors).
2. **Production Server (Corporate Proxy):** When deployed to your Linux production server, simply export the standard proxy variable in your environment before starting the container:
   ```bash
   export HTTPS_PROXY="http://proxy2.bri.co.id:1707"
   docker-compose up -d
   ```
   Docker Compose will securely pass this variable to the Node API. The application will detect it and automatically configure Chromium and WebRTC to strictly route all WhatsApp Web traffic through the corporate proxy.

*Note: You can verify which mode is active by checking the startup logs for the `[NETWORK] Proxy Configuration:` status.*
