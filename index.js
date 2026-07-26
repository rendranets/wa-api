const express = require('express');
const { Client, LocalAuth, MessageMedia, Buttons, List } = require('whatsapp-web.js');
const QRCode = require('qrcode');
const qrcodeTerminal = require('qrcode-terminal');
const fs = require('fs');
const path = require('path');
const views = require('./views');
const db = require('./db');
const handoverHandler = require('./handoverHandler');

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

// Serve Dashboard Static Files
app.use('/dashboard', express.static(path.join(__dirname, 'public')));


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

async function sendUrlImage(msg, name, mediaUrl, caption) {
    try {
        console.log(`Sending ${name} to ${msg.from}...`);
        await msg.reply(`Fetching ${name} image...`);
        const media = await MessageMedia.fromUrl(mediaUrl, { unsafeMime: true });
        return await client.sendMessage(msg.from, media, { caption });
    } catch (err) {
        console.error(`Error sending ${name} image:`, err);
        return await msg.reply(`Failed to load ${name} image.`);
    }
}

client.on('message_create', async msg => {
    const text = msg.body ? msg.body.trim().toLowerCase() : '';
    if (!text) return;

    // Check Handover Bot Commands & Interactive Steps
    const handoverHandled = await handoverHandler.handleHandoverMessage(msg);
    if (handoverHandled !== false) return;

    // Interactive Menu command
    if (text === '/menu' || text === 'menu' || text === 'help') {
        const menuText = `*WhatsApp Web API Interactive Menu*

Select an option by sending the number or keyword:

1. Send Index.js Execution Flowchart
2. Send Core Function Execution Flowchart
3. Whisper of the Heart
4. Surya

_Type 4 for the best option_`;
        return await msg.reply(menuText);
    }

    // Option 1: Detailed Execution Flowchart
    if (text === '1' || text === 'index_js_flowchart' || text === '/flowchart1' || text.includes('1. index flowchart')) {
        return await sendUrlImage(
            msg,
            'Option 1 Flowchart',
            'https://github.com/rendranets/wa-api/blob/main/docs/assets/index_js_flowchart.png?raw=true',
            '*Index.js Detailed Execution Flowchart*'
        );
    }

    // Option 2: Core Function Flowchart
    if (text === '2' || text === 'index_js_function_flowchart' || text === '/flowchart2' || text.includes('2. function flowchart')) {
        return await sendUrlImage(
            msg,
            'Option 2 Function Flowchart',
            'https://github.com/rendranets/wa-api/blob/main/docs/assets/index_js_function_flowchart.png?raw=true',
            '*Core Function Execution Flowchart*'
        );
    }

    // Option 3 / sur / surya command
    if (text === '3' || text === 'sur' || text === '/whisper of heart' || text.includes('3. whisper of heart')) {
        return await handleSuryaGreeting(msg);
    }

    // Option 4: Whisper of the Heart
    if (text === '4' || text === 'Surya' || text === '/surya' || text.includes('4. Surya')) {
        return await sendUrlImage(
            msg,
            'Option 4 Surya selfie picture',
            'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQix15w88hkbmNpjOKAyw79t5WBbl6QZl67okK5lFvOlZsMBB2Alge-dww&s=10',
            '*Surya Pandu Winoto 2026 selfie picture*'
        );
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
    setTimeout(initClient, 10000);
});

function initClient() {
    cleanChromiumLocks('./.wwebjs_auth');
    client.initialize().catch(err => {
        console.error('Failed to initialize WhatsApp client:', err);
        clientState.status = 'ERROR';
        clientState.error = err.message;
    });
}

// Start WhatsApp Client
initClient();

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
    const raw = to.toString().trim();
    if (raw.endsWith('@g.us') || raw.endsWith('@c.us')) {
        return raw;
    }
    const cleanNum = raw.replace(/[+\s\-()]/g, '');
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
        const typingTime = Math.floor(Math.random() * 1500) + 800;
        await new Promise(resolve => setTimeout(resolve, typingTime));
        await chat.clearState();
    } catch (chatErr) {
        console.warn('Could not simulate typing (normal for brand new chats):', chatErr.message);
    }
}

// 3. Send message endpoint (supports text, server filePath, image URL, base64 media, and PDF documents)
app.post('/send', async (req, res) => {
    const {
        to, message, caption, filePath, localPath, imageUrl, mediaUrl,
        mediaBase64, mimetype, filename, sendAsDocument
    } = req.body;

    const textContent = message || caption || '';
    const fileInput = filePath || localPath;
    const urlInput = imageUrl || mediaUrl;

    if (!to || (!textContent && !fileInput && !urlInput && !mediaBase64)) {
        return res.status(400).json({ error: 'Parameter "to" and at least one of "filePath", "message", "imageUrl", or "mediaBase64" are required.' });
    }

    if (clientState.status !== 'READY') {
        return res.status(503).json({ error: `WhatsApp client is not ready yet. Current status: ${clientState.status}` });
    }

    try {
        const recipientId = formatRecipientId(to);
        const chatType = recipientId.endsWith('@g.us') ? 'GROUP' : 'PERSONAL';

        console.log(`Preparing to send ${chatType} message to ${recipientId}...`);

        const media = await resolveMediaPayload({ fileInput, urlInput, mediaBase64, mimetype, filename });

        await simulateTyping(client, recipientId);

        let response;
        if (media) {
            const options = {};
            if (textContent) options.caption = textContent;
            if (sendAsDocument) options.sendMediaAsDocument = true;

            const mediaLabel = sendAsDocument ? 'document' : 'media';
            console.log(`Sending ${mediaLabel} message to ${chatType} chat (${recipientId})...`);
            response = await client.sendMessage(recipientId, media, options);
        } else {
            console.log(`Sending text message to ${chatType} chat (${recipientId})...`);
            response = await client.sendMessage(recipientId, textContent, { linkPreview: false });
        }

        const messageId = response?.id?._serialized || response?.id?.id || 'SENT';
        const bodyContent = response?.body || textContent;

        res.json({
            success: true,
            chatType,
            messageId,
            to: recipientId,
            body: bodyContent
        });
    } catch (err) {
        console.error('Error sending message:', err);
        const statusCode = err.status || 500;
        res.status(statusCode).json({ success: false, error: err.message || err });
    }
});

// 4. Bulk Broadcast endpoint
app.post('/broadcast', async (req, res) => {
    const {
        recipients, message, caption, filePath, localPath, imageUrl, mediaUrl,
        mediaBase64, mimetype, filename, sendAsDocument, delayMs
    } = req.body;

    if (!Array.isArray(recipients) || recipients.length === 0) {
        return res.status(400).json({ error: 'Parameter "recipients" must be a non-empty array of phone numbers or group IDs.' });
    }

    if (clientState.status !== 'READY') {
        return res.status(503).json({ error: `WhatsApp client is not ready yet. Current status: ${clientState.status}` });
    }

    const interval = Math.max(Number(delayMs) || 1000, 300);
    console.log(`Starting bulk broadcast to ${recipients.length} recipients (Delay: ${interval}ms between messages)...`);

    const textContent = message || caption || '';
    const fileInput = filePath || localPath;
    const urlInput = imageUrl || mediaUrl;

    const results = [];
    let sentCount = 0;
    let failedCount = 0;

    for (let i = 0; i < recipients.length; i++) {
        const recipientRaw = recipients[i];
        try {
            const recipientId = formatRecipientId(recipientRaw);
            const chatType = recipientId.endsWith('@g.us') ? 'GROUP' : 'PERSONAL';

            const media = await resolveMediaPayload({ fileInput, urlInput, mediaBase64, mimetype, filename });

            let response;
            if (media) {
                const options = {};
                if (textContent) options.caption = textContent;
                if (sendAsDocument) options.sendMediaAsDocument = true;
                response = await client.sendMessage(recipientId, media, options);
            } else {
                response = await client.sendMessage(recipientId, textContent, { linkPreview: false });
            }

            const messageId = response?.id?._serialized || response?.id?.id || 'SENT';
            sentCount++;
            results.push({ to: recipientId, chatType, status: 'SUCCESS', messageId });

            if (i < recipients.length - 1) {
                await new Promise(r => setTimeout(r, interval));
            }
        } catch (err) {
            failedCount++;
            console.error(`Broadcast failure for recipient ${recipientRaw}:`, err.message || err);
            results.push({ to: recipientRaw, status: 'FAILED', error: err.message || err });
        }
    }

    res.json({
        success: true,
        total: recipients.length,
        sentCount,
        failedCount,
        results
    });
});

// 5. Fetch groups endpoint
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

// Handover REST API Endpoints for Web Dashboard

// GET /api/handovers - List handovers (filtered by date if provided, default today)
app.get('/api/handovers', async (req, res) => {
    try {
        const dateParam = req.query.date || new Date().toISOString().split('T')[0];
        const [rows] = await db.query('SELECT * FROM handovers WHERE handover_date = ? ORDER BY id ASC', [dateParam]);
        res.json({ success: true, date: dateParam, data: rows });
    } catch (err) {
        console.error('API Error (GET /api/handovers):', err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// GET /api/handovers/:id - Get single handover
app.get('/api/handovers/:id', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM handovers WHERE id = ?', [req.params.id]);
        if (rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Handover not found' });
        }
        res.json({ success: true, data: rows[0] });
    } catch (err) {
        console.error('API Error (GET /api/handovers/:id):', err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// POST /api/handovers - Create handover
app.post('/api/handovers', async (req, res) => {
    try {
        const {
            handover_date,
            category,
            name,
            sop_mop_link,
            activity_link,
            environment,
            pic_phone,
            description,
            teams_link,
            shift,
            status
        } = req.body;

        const normalizedPic = handoverHandler.normalizePicPhone(pic_phone);

        const insertSQL = `
            INSERT INTO handovers 
            (handover_date, category, name, sop_mop_link, activity_link, environment, pic_phone, description, teams_link, shift, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const [result] = await db.query(insertSQL, [
            handover_date,
            category,
            name,
            sop_mop_link || null,
            activity_link || null,
            environment || null,
            normalizedPic,
            description,
            teams_link || null,
            shift,
            status || 'pending'
        ]);

        res.json({ success: true, message: 'Handover created', id: result.insertId });
    } catch (err) {
        console.error('API Error (POST /api/handovers):', err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// PUT /api/handovers/:id - Update handover
app.put('/api/handovers/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const body = req.body;

        const [existing] = await db.query('SELECT * FROM handovers WHERE id = ?', [id]);
        if (existing.length === 0) {
            return res.status(404).json({ success: false, error: 'Handover not found' });
        }

        const current = existing[0];
        const updatedDate = body.handover_date || current.handover_date;
        const updatedCategory = body.category || current.category;
        const updatedName = body.name || current.name;
        const updatedSop = body.sop_mop_link !== undefined ? body.sop_mop_link : current.sop_mop_link;
        const updatedActivity = body.activity_link !== undefined ? body.activity_link : current.activity_link;
        const updatedEnv = body.environment !== undefined ? body.environment : current.environment;
        const updatedPic = body.pic_phone ? handoverHandler.normalizePicPhone(body.pic_phone) : current.pic_phone;
        const updatedDesc = body.description || current.description;
        const updatedTeams = body.teams_link !== undefined ? body.teams_link : current.teams_link;
        const updatedShift = body.shift || current.shift;
        const updatedStatus = body.status || current.status;

        const updateSQL = `
            UPDATE handovers SET
            handover_date = ?, category = ?, name = ?, sop_mop_link = ?, activity_link = ?,
            environment = ?, pic_phone = ?, description = ?, teams_link = ?, shift = ?, status = ?
            WHERE id = ?
        `;

        await db.query(updateSQL, [
            updatedDate, updatedCategory, updatedName, updatedSop, updatedActivity,
            updatedEnv, updatedPic, updatedDesc, updatedTeams, updatedShift, updatedStatus, id
        ]);

        res.json({ success: true, message: 'Handover updated successfully' });
    } catch (err) {
        console.error('API Error (PUT /api/handovers/:id):', err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// DELETE /api/handovers/:id - Delete handover
app.delete('/api/handovers/:id', async (req, res) => {
    try {
        const [result] = await db.query('DELETE FROM handovers WHERE id = ?', [req.params.id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, error: 'Handover not found' });
        }
        res.json({ success: true, message: 'Handover deleted successfully' });
    } catch (err) {
        console.error('API Error (DELETE /api/handovers/:id):', err);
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
