const express = require('express');
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const QRCode = require('qrcode');
const qrcodeTerminal = require('qrcode-terminal');
const fs = require('fs');
const path = require('path');
const views = require('./views');

// Clean stale Chromium locks
function cleanChromiumLocks(dir) {
    if (!fs.existsSync(dir)) return;
    try {
        const files = fs.readdirSync(dir);
        for (const file of files) {
            const fullPath = path.join(dir, file);
            try {
                const stat = fs.lstatSync(fullPath);
                if (stat.isDirectory()) {
                    cleanChromiumLocks(fullPath);
                } else if (file === 'SingletonLock') {
                    console.log('Removing stale Chromium SingletonLock:', fullPath);
                    fs.unlinkSync(fullPath);
                }
            } catch (e) {
                // Ignore individual file errors
            }
        }
    } catch (e) {
        console.error('Error reading dir for locks cleanup:', e);
    }
}

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

let clientState = {
    status: 'INITIALIZING',
    qrCode: null,
    qrDataUrl: null,
    error: null
};

// Initialize WhatsApp Client Setup
const puppeteerArgs = [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-accelerated-2d-canvas',
    '--no-first-run',
    '--no-zygote',
    '--single-process',
    '--disable-gpu',
    // Match the User-Agent to the Docker OS (Linux) to prevent OS Fingerprint mismatches
    '--user-agent=Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    // Strip out the internal variables that tell websites the browser is automated
    '--disable-blink-features=AutomationControlled',
    // Match browser language to your Asia/Jakarta timezone to avoid locale mismatch flags
    '--accept-lang=id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7'
];

// Only apply the proxy if it is explicitly provided via environment variables (e.g., on the Prod server)
const proxyUrl = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy;

if (proxyUrl) {
    console.log(`[NETWORK] Using corporate proxy: ${proxyUrl}`);
    puppeteerArgs.push(`--proxy-server=${proxyUrl}`);
    puppeteerArgs.push('--force-webrtc-ip-handling-policy=disable_non_proxied_udp');
}

const client = new Client({
    authTimeoutMs: 0, // Disable timeout to allow heavy accounts plenty of time to sync after scanning
    qrMaxRetries: 5,  // Give the user more time to scan the QR code before giving up
    authStrategy: new LocalAuth({
        dataPath: './.wwebjs_auth'
    }),
    puppeteer: {
        headless: true,
        args: puppeteerArgs,
        ignoreDefaultArgs: ['--enable-automation'],
        executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined
    }
});

client.on('qr', async (qr) => {
    console.log('QR Code received. Scan it in the browser, endpoint, or terminal below:');
    qrcodeTerminal.generate(qr, { small: true });
    clientState.status = 'QR_READY';
    clientState.qrCode = qr;
    try {
        clientState.qrDataUrl = await QRCode.toDataURL(qr);
    } catch (err) {
        console.error('Error generating QR Data URL:', err);
    }
});

client.on('ready', async () => {
    console.log('WhatsApp Client is Ready!');
    clientState.status = 'READY';
    clientState.qrCode = null;
    clientState.qrDataUrl = null;
    clientState.error = null;

    try {
        await client.sendPresenceAvailable();
    } catch (err) {
        console.warn('Could not set presence to available:', err);
    }
});

async function handleSuryaGreeting(msg) {
    const currentDateTime = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });
    await msg.reply(`Surya sayang dhebyta selamanya (っ˶ ˘ ᵕ˘)ˆᵕ ˆ˶ς)
        
*Surya si power ranger merah*
*_${currentDateTime}_*`);
}

client.on('message_create', async msg => {
    const text = msg.body ? msg.body.trim().toLowerCase() : '';
    if (!text) return;

    // Interactive Menu command
    if (text === '/menu' || text === 'menu' || text === 'help') {
        const menuText = `📱 *WhatsApp Web API Interactive Menu*

Select an option by sending the number or keyword:

1️⃣ *Option 1* — Send Index.js Execution Flowchart
2️⃣ *Option 2* — Send Core Function Execution Flowchart
3️⃣ *Option 3* — Surya Special Greeting

_Type 1, 2, 3, or /menu anytime!_`;
        return await msg.reply(menuText);
    }

    // Option 1: Detailed Execution Flowchart
    if (text === '1' || text === 'index_js_flowchart' || text === '/flowchart1') {
        try {
            console.log(`Sending Option 1 Flowchart to ${msg.from}...`);
            await msg.reply('⏳ Fetching Execution Flowchart image...');
            const mediaUrl = 'https://github.com/rendranets/wa-api/blob/main/docs/assets/index_js_flowchart.png?raw=true';
            const media = await MessageMedia.fromUrl(mediaUrl, { unsafeMime: true });
            return await client.sendMessage(msg.from, media, { caption: '📊 *Index.js Detailed Execution Flowchart*' });
        } catch (err) {
            console.error('Error sending Option 1 image:', err);
            return await msg.reply('❌ Failed to load Option 1 flowchart image.');
        }
    }

    // Option 2: Core Function Flowchart
    if (text === '2' || text === 'index_js_function_flowchart' || text === '/flowchart2') {
        try {
            console.log(`Sending Option 2 Function Flowchart to ${msg.from}...`);
            await msg.reply('⏳ Fetching Function Flowchart image...');
            const mediaUrl = 'https://github.com/rendranets/wa-api/blob/main/docs/assets/index_js_function_flowchart.png?raw=true';
            const media = await MessageMedia.fromUrl(mediaUrl, { unsafeMime: true });
            return await client.sendMessage(msg.from, media, { caption: '⚙️ *Core Function Execution Flowchart*' });
        } catch (err) {
            console.error('Error sending Option 2 image:', err);
            return await msg.reply('❌ Failed to load Option 2 flowchart image.');
        }
    }

    // Option 3 / sur / surya command
    if (text === '3' || text === 'sur' || text === 'surya') {
        return await handleSuryaGreeting(msg);
    }
});

client.on('authenticated', () => {
    console.log('WhatsApp Client Authenticated.');
    clientState.status = 'AUTHENTICATED';
});

client.on('auth_failure', (msg) => {
    console.error('Authentication Failure:', msg);
    clientState.status = 'AUTH_FAILURE';
    clientState.error = msg;
});

client.on('disconnected', async (reason) => {
    console.log('Client was logged out:', reason);
    clientState.status = 'DISCONNECTED';
    try {
        console.log('Destroying client browser process...');
        await client.destroy();
    } catch (err) {
        console.error('Error destroying client on disconnect:', err);
    }
    // Re-initialize client if disconnected with a 10s delay to avoid spamming the connection
    console.log('Waiting 10 seconds before re-initializing client...');
    setTimeout(() => {
        cleanChromiumLocks('./.wwebjs_auth');
        client.initialize().catch(err => {
            console.error('Failed to initialize client after disconnect:', err);
            clientState.status = 'ERROR';
            clientState.error = err.message;
        });
    }, 10000);
});

// Start WhatsApp Client
cleanChromiumLocks('./.wwebjs_auth');
client.initialize().catch(err => {
    console.error('Failed to initialize client:', err);
    clientState.status = 'ERROR';
    clientState.error = err.message;
});

// HTTP Routes

// 1. Status endpoint
app.get('/status', (req, res) => {
    res.json({
        status: clientState.status,
        error: clientState.error,
        authenticated: clientState.status === 'READY' || clientState.status === 'AUTHENTICATED',
        qrCode: clientState.qrCode
    });
});

// 2. QR code page endpoint (HTML)
app.get('/qr', (req, res) => {
    if (clientState.status === 'READY' || clientState.status === 'AUTHENTICATED') {
        return res.send(views.connectedView());
    }

    if (clientState.status === 'INITIALIZING') {
        return res.send(views.initializingView());
    }

    if (!clientState.qrDataUrl) {
        return res.send(views.waitingQrView());
    }

    res.send(views.scanQrView(clientState.qrDataUrl, clientState.qrCode));
});

// Helper functions for /send endpoint

function formatRecipientId(to) {
    let recipientId = to.toString().trim();

    // 1. If 'to' contains or ends with @g.us -> Group Message
    if (recipientId.includes('@g.us')) {
        return recipientId.endsWith('@g.us') ? recipientId : `${recipientId}@g.us`;
    }

    // 2. If 'to' contains or ends with @c.us -> Personal Message
    if (recipientId.includes('@c.us')) {
        return recipientId.endsWith('@c.us') ? recipientId : `${recipientId}@c.us`;
    }

    // 3. Default (raw phone number without suffix) -> Clean phone number and append @c.us (Personal Message)
    const cleanNum = recipientId.replace(/[+\s\-()]/g, '');
    return `${cleanNum}@c.us`;
}

async function resolveMediaPayload({ fileInput, urlInput, mediaBase64, mimetype, filename }) {
    if (fileInput) {
        const resolvedPath = path.resolve(fileInput);
        if (!fs.existsSync(resolvedPath)) {
            throw { status: 400, message: `Local file not found on server at: ${resolvedPath}` };
        }
        console.log(`Loading image from local server file path: ${resolvedPath}`);
        return MessageMedia.fromFilePath(resolvedPath);
    }

    if (urlInput) {
        try {
            console.log(`Downloading image from URL: ${urlInput}`);
            return await MessageMedia.fromUrl(urlInput, { unsafeMime: true });
        } catch (err) {
            throw { status: 400, message: `Failed to download image from URL: ${err.message}` };
        }
    }

    if (mediaBase64) {
        if (!mimetype) {
            throw { status: 400, message: 'Parameter "mimetype" (e.g., "image/jpeg", "image/png") is required when providing "mediaBase64".' };
        }
        return new MessageMedia(mimetype, mediaBase64, filename || 'image.jpg');
    }

    return null;
}

async function simulateTyping(client, recipientId) {
    try {
        const chat = await client.getChatById(recipientId);
        await chat.sendStateTyping();
        const typingTime = Math.floor(Math.random() * 2000) + 1500;
        await new Promise(resolve => setTimeout(resolve, typingTime));
        await chat.clearState();
    } catch (chatErr) {
        console.warn('Could not simulate typing (normal for brand new chats):', chatErr.message);
    }
}

// 3. Send message endpoint (supports text, local server filePath, image URL, and base64 media)
app.post('/send', async (req, res) => {
    let { to, message, caption, filePath, localPath, imageUrl, mediaUrl, mediaBase64, mimetype, filename } = req.body;

    const textContent = message || caption || '';
    const fileInput = filePath || localPath;
    const urlInput = imageUrl || mediaUrl;

    if (!to || (!textContent && !fileInput && !urlInput && !mediaBase64)) {
        return res.status(400).json({ error: 'Parameter "to" and at least one of "filePath", "message", "imageUrl", or "mediaBase64" are required.' });
    }

    if (clientState.status !== 'READY') {
        return res.status(503).json({ error: 'WhatsApp client is not ready yet. Current status: ' + clientState.status });
    }

    try {
        const recipientId = formatRecipientId(to);
        const isGroupChat = recipientId.endsWith('@g.us');
        const chatType = isGroupChat ? 'GROUP' : 'PERSONAL';

        console.log(`Preparing to send ${chatType} message to ${recipientId}...`);

        const media = await resolveMediaPayload({ fileInput, urlInput, mediaBase64, mimetype, filename });

        await simulateTyping(client, recipientId);

        let response;
        if (media) {
            console.log(`Sending image/media message to ${chatType} chat (${recipientId})...`);
            response = await client.sendMessage(recipientId, media, { caption: textContent });
        } else {
            console.log(`Sending text message to ${chatType} chat (${recipientId})...`);
            response = await client.sendMessage(recipientId, textContent, { linkPreview: false });
        }

        const messageId = response?.id?._serialized || response?.id?.id || 'SENT';
        const bodyContent = response?.body || textContent;

        res.json({
            success: true,
            chatType: chatType,
            messageId: messageId,
            to: recipientId,
            body: bodyContent
        });
    } catch (err) {
        console.error('Error sending message:', err);
        const statusCode = err.status || 500;
        res.status(statusCode).json({ success: false, error: err.message || err });
    }
});

// 4. Fetch groups endpoint
app.get('/groups', async (req, res) => {
    if (clientState.status !== 'READY') {
        return res.status(503).json({ error: 'WhatsApp client is not ready. Current status: ' + clientState.status });
    }
    try {
        console.log('Fetching chats for /groups endpoint...');
        const timeoutMs = 30000;
        const chats = await Promise.race([
            client.getChats(),
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Timed out fetching chats after 30s')), timeoutMs)
            )
        ]);
        const groups = chats
            .filter(chat => chat.isGroup)
            .map(chat => ({
                id: chat.id._serialized,
                name: chat.name
            }));
        console.log(`Found ${groups.length} groups.`);
        res.json({ success: true, groups });
    } catch (err) {
        console.error('Error fetching groups:', err.message);
        res.status(500).json({ success: false, error: err.message });
    }
});

// 5. Logout endpoint
app.post('/logout', async (req, res) => {
    if (clientState.status !== 'READY' && clientState.status !== 'AUTHENTICATED') {
        return res.status(400).json({ error: 'Client is not logged in.' });
    }
    try {
        await client.logout();
        res.json({ success: true, message: 'Logged out successfully.' });
    } catch (err) {
        console.error('Error logging out:', err);
        res.status(500).json({ success: false, error: err.message });
    }
});

app.listen(port, '0.0.0.0', () => {
    console.log(`Express server running on http://0.0.0.0:${port}`);
    if (proxyUrl) {
        console.log(`[NETWORK] Proxy Configuration: USING PROXY -> ${proxyUrl}`);
    } else {
        console.log(`[NETWORK] Proxy Configuration: DIRECT CONNECTION (No Proxy)`);
    }
});

// Graceful shutdown handlers
const handleShutdown = async (signal) => {
    console.log(`Received ${signal}. Shutting down cleanly...`);
    try {
        if (client) {
            console.log('Destroying WhatsApp client...');
            await client.destroy();
        }
    } catch (err) {
        console.error('Error during graceful shutdown:', err);
    }
    process.exit(0);
};

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));
