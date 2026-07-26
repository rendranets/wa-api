# WhatsApp Web API - System & Function Execution Flow

This document details the function execution workflow, helper functions, and `@g.us` vs `@c.us` routing logic for [`index.js`](index.js).

---

## 1. Core Functions Execution Flowchart

```mermaid
flowchart TD
    subgraph STARTUP ["Startup Phase"]
        F_LOCK["cleanChromiumLocks(dir)<br/><i>index.js#L10</i>"]
        F_LOCK -->|Delete stale SingletonLock| INIT_WA["client.initialize()<br/>Initialize WhatsApp & Puppeteer"]
    end

    subgraph POST_SEND ["POST /send Function Execution Pipeline"]
        REQ["HTTP POST /send"] --> CHK_READY{"clientState.status == 'READY'?"}
        CHK_READY -->|No| ERR_503["Return 503 Client Not Ready"]
        
        CHK_READY -->|Yes| F1
        
        subgraph F1_BOX ["1. formatRecipientId(to) — index.js#L194"]
            F1["formatRecipientId(to)"] --> CHK_G{"Contains '@g.us'?"}
            CHK_G -->|Yes| G_OUT["recipientId = id@g.us<br/>chatType = 'GROUP'"]
            CHK_G -->|No| CHK_C{"Contains '@c.us'?"}
            CHK_C -->|Yes| C_OUT["recipientId = id@c.us<br/>chatType = 'PERSONAL'"]
            CHK_C -->|No| DEF_OUT["Clean non-digits & append '@c.us'<br/>chatType = 'PERSONAL'"]
        end

        G_OUT --> F2
        C_OUT --> F2
        DEF_OUT --> F2

        subgraph F2_BOX ["2. resolveMediaPayload(options) — index.js#L222"]
            F2["resolveMediaPayload(options)"] --> CHK_FILE{"fileInput provided?"}
            CHK_FILE -->|Yes| M_FILE["MessageMedia.fromFilePath(resolvedPath)"]
            CHK_FILE -->|No| CHK_URL{"urlInput provided?"}
            CHK_URL -->|Yes| M_URL["MessageMedia.fromUrl(urlInput, {unsafeMime: true})"]
            CHK_URL -->|No| CHK_B64{"mediaBase64 provided?"}
            CHK_B64 -->|Yes| M_B64["new MessageMedia(mimetype, mediaBase64, filename)"]
            CHK_B64 -->|No| M_NULL["media = null (Text Only)"]
        end

        M_FILE --> F3
        M_URL --> F3
        M_B64 --> F3
        M_NULL --> F3

        subgraph F3_BOX ["3. simulateTyping(client, recipientId) — index.js#L255"]
            F3["simulateTyping(client, recipientId)"] --> TYP_ON["chat.sendStateTyping()"]
            TYP_ON --> TYP_WAIT["Random Delay: 1500ms - 3500ms"]
            TYP_WAIT --> TYP_OFF["chat.clearState()"]
        end

        TYP_OFF --> SEND_EXEC["client.sendMessage(recipientId, content, options)"]
        SEND_EXEC --> RET_200["Return 200 OK JSON<br/>{ success: true, chatType, messageId, to, body }"]
    end

    subgraph SHUTDOWN ["Shutdown Phase"]
        SIG["SIGINT / SIGTERM"] --> F_SHUT["handleShutdown(signal)<br/><i>index.js#L346</i>"]
        F_SHUT --> DESTROY["client.destroy()<br/>process.exit(0)"]
    end
```

## 2. Detailed System Architecture Workflow

```mermaid
flowchart TD
    subgraph LAYER1 [Layer 1: External Client & Application Interface]
        CLI1[HTTP Client / App] -->|POST /send| END1[POST /send - Send Message / Media / Document]
        CLI1 -->|GET /status| END2[GET /status - Connection State Check]
        CLI1 -->|GET /qr| END3[GET /qr - QR Code Scanning Web View]
        CLI1 -->|POST /logout| END4[POST /logout - Terminate Session]
    end

    subgraph LAYER2 [Layer 2: Express.js API Container Layer]
        END1 --> PARSER[express.json limit: 50mb]
        PARSER --> AUTH_CHK{Client READY Check}
        
        AUTH_CHK -->|State != READY| ERR503[Return 503 Service Unavailable]
        AUTH_CHK -->|State == READY| F_ROUTER[formatRecipientId to]
        
        subgraph ROUTING [Routing & Validation Helper]
            F_ROUTER --> S_CHK{"Contains @g.us?"}
            S_CHK -->|Yes| R_GRP[Route to Group Chat @g.us]
            S_CHK -->|No| S_CHK2{"Contains @c.us?"}
            S_CHK2 -->|Yes| R_PRIV[Route to Personal Chat @c.us]
            S_CHK2 -->|No| R_DEF[Clean digits & append @c.us]
        end
        
        R_GRP --> F_MEDIA[resolveMediaPayload options]
        R_PRIV --> F_MEDIA
        R_DEF --> F_MEDIA
        
        subgraph MEDIA [Media & Document Resolver Helper]
            F_MEDIA -->|filePath| M_FILE[MessageMedia.fromFilePath]
            F_MEDIA -->|imageUrl| M_URL[MessageMedia.fromUrl]
            F_MEDIA -->|mediaBase64| M_B64[new MessageMedia base64, mimetype, filename]
            F_MEDIA -->|Text Only| M_NULL[media = null]
        end
        
        M_FILE --> F_TYPE[simulateTyping client, recipientId]
        M_URL --> F_TYPE
        M_B64 --> F_TYPE
        M_NULL --> F_TYPE
        
        F_TYPE --> T_WAIT[chat.sendStateTyping & Random Delay 1.5s-3.5s]
    end

    subgraph LAYER3 [Layer 3: WhatsApp Engine & Session Persistence]
        T_WAIT --> WA_CLIENT[whatsapp-web.js Client Instance]
        WA_CLIENT --- AUTH_STORE["/.wwebjs_auth - LocalAuth Directory"]
        WA_CLIENT --- LOCK_MGR[cleanChromiumLocks - Removes Stale SingletonLock]
        WA_CLIENT --> PUPPETEER[Puppeteer Headless Chromium Engine]
    end

    subgraph LAYER4 [Layer 4: Network & WhatsApp Web Infrastructure]
        PUPPETEER --- WEBSOCKETS[Secure WebSockets / TLS Network Traffic]
        WEBSOCKETS --- WA_SERVERS[WhatsApp Web Cloud Servers]
    end

    WA_CLIENT -->|Message Sent Confirmation| RESP[Return 200 OK JSON success: true, chatType, messageId]
    RESP --> CLI1
```

---

## 3. System Architecture & Execution Flow Diagrams

### Core Function Execution Flowchart
![Core Function Execution Flowchart](./index_js_function_flowchart.png)

### 4-Layer System Architecture Flow
![System Architecture Overview](./system_architecture_flowchart.png)

### Index.js Detailed Execution Flow
![Index.js Execution Flowchart](./index_js_flowchart.png)

---

## 4. Function Reference & Execution Table

| Layer | Function Name | Location | Description |
| :--- | :--- | :--- | :--- |
| **Startup** | `cleanChromiumLocks(dir)` | [`index.js#L10`](index.js#L10) | Removes stale Chromium `SingletonLock` files before browser initialization |
| **Routing** | `formatRecipientId(to)` | [`index.js#L194`](index.js#L194) | Auto-routes recipient to `@c.us` (Personal) or `@g.us` (Group) |
| **Payload** | `resolveMediaPayload(options)` | [`index.js#L222`](index.js#L222) | Resolves server files, URLs, or Base64 into WhatsApp `MessageMedia` |
| **UX** | `simulateTyping(client, recipientId)` | [`index.js#L255`](index.js#L255) | Simulates human typing delay (1.5s–3.5s) before message dispatch |
| **Lifecycle** | `handleShutdown(signal)` | [`index.js#L346`](index.js#L346) | Destroys browser process safely on container shutdown |

---

## 5. Sequence Diagram (`POST /send` Detailed Execution)

```mermaid
sequenceDiagram
    autonumber
    actor Client as HTTP Client / User App
    participant Express as Express.js Server (/send)
    participant Router as formatRecipientId()
    participant Media as resolveMediaPayload()
    participant Typer as simulateTyping()
    participant Engine as whatsapp-web.js (Puppeteer Chromium)
    participant Cloud as WhatsApp Web Cloud

    Client->>Express: POST /send { to, message, mediaBase64 / imageUrl / filePath }
    alt Client Status != 'READY'
        Express-->>Client: 503 WhatsApp Client Not Ready
    else Client Status == 'READY'
        Express->>Router: formatRecipientId(to)
        Router-->>Express: recipientId & chatType ("PERSONAL" vs "GROUP")
        
        Express->>Media: resolveMediaPayload(...)
        Media-->>Express: MessageMedia Object (or null)
        
        Express->>Typer: simulateTyping(client, recipientId)
        Typer->>Engine: sendStateTyping() & Wait 1.5s-3.5s
        Typer-->>Express: Done Typing
        
        Express->>Engine: client.sendMessage(recipientId, content)
        Engine->>Cloud: WebSocket Encrypted Message Protocol
        Cloud-->>Engine: Message Delivery Ack (messageId)
        Engine-->>Express: Message Object
        
        Express-->>Client: 200 OK { success: true, chatType, messageId, to }
    end
```
