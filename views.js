module.exports = {
    connectedView: () => `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>WhatsApp API - Connected</title>
            <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600&display=swap">
            <style>
                body {
                    font-family: 'Outfit', sans-serif;
                    background: radial-gradient(circle at top left, #121b22, #0b141a);
                    color: #e9edef;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    height: 100vh;
                    margin: 0;
                }
                .card {
                    background: rgba(32, 44, 51, 0.6);
                    backdrop-filter: blur(10px);
                    border: 1px solid rgba(255, 255, 255, 0.05);
                    padding: 40px;
                    border-radius: 20px;
                    box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37);
                    text-align: center;
                    max-width: 400px;
                    width: 100%;
                }
                .icon {
                    font-size: 64px;
                    color: #00a884;
                    margin-bottom: 20px;
                    animation: pulse 2s infinite;
                }
                h1 {
                    font-size: 24px;
                    margin-bottom: 10px;
                    font-weight: 600;
                }
                p {
                    color: #8696a0;
                    font-size: 14px;
                    line-height: 1.5;
                }
                @keyframes pulse {
                    0% { transform: scale(1); }
                    50% { transform: scale(1.05); }
                    100% { transform: scale(1); }
                }
            </style>
        </head>
        <body>
            <div class="card">
                <div class="icon">✓</div>
                <h1>WhatsApp Connected!</h1>
                <p>The client is authenticated and ready to send/receive messages.</p>
            </div>
        </body>
        </html>
    `,

    initializingView: () => `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>WhatsApp API - Initializing</title>
            <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600&display=swap">
            <style>
                body {
                    font-family: 'Outfit', sans-serif;
                    background: radial-gradient(circle at top left, #121b22, #0b141a);
                    color: #e9edef;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    height: 100vh;
                    margin: 0;
                }
                .card {
                    background: rgba(32, 44, 51, 0.6);
                    backdrop-filter: blur(10px);
                    border: 1px solid rgba(255, 255, 255, 0.05);
                    padding: 40px;
                    border-radius: 20px;
                    box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37);
                    text-align: center;
                    max-width: 400px;
                    width: 100%;
                }
                .spinner {
                    border: 4px solid rgba(255, 255, 255, 0.1);
                    width: 50px;
                    height: 50px;
                    border-radius: 50%;
                    border-left-color: #00a884;
                    margin: 0 auto 20px;
                    animation: spin 1s linear infinite;
                }
                h1 {
                    font-size: 24px;
                    margin-bottom: 10px;
                    font-weight: 600;
                }
                p {
                    color: #8696a0;
                    font-size: 14px;
                }
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            </style>
            <script>
                // Poll status every 2 seconds
                setInterval(async () => {
                    try {
                        const res = await fetch('/status');
                        const data = await res.json();
                        if (data.status !== 'INITIALIZING') {
                            window.location.reload();
                        }
                    } catch (e) {}
                }, 2000);
            </script>
        </head>
        <body>
            <div class="card">
                <div class="spinner"></div>
                <h1>Initializing Client...</h1>
                <p>Starting headless browser and loading WhatsApp Web. Please wait.</p>
            </div>
        </body>
        </html>
    `,

    waitingQrView: () => `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>WhatsApp API - Waiting for QR</title>
            <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600&display=swap">
            <style>
                body {
                    font-family: 'Outfit', sans-serif;
                    background: radial-gradient(circle at top left, #121b22, #0b141a);
                    color: #e9edef;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    height: 100vh;
                    margin: 0;
                }
                .card {
                    background: rgba(32, 44, 51, 0.6);
                    backdrop-filter: blur(10px);
                    border: 1px solid rgba(255, 255, 255, 0.05);
                    padding: 40px;
                    border-radius: 20px;
                    box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37);
                    text-align: center;
                    max-width: 400px;
                    width: 100%;
                }
                h1 {
                    font-size: 24px;
                    margin-bottom: 10px;
                    font-weight: 600;
                }
                p {
                    color: #8696a0;
                    font-size: 14px;
                }
            </style>
            <script>
                setInterval(async () => {
                    try {
                        const res = await fetch('/status');
                        const data = await res.json();
                        if (data.status === 'QR_READY') {
                            window.location.reload();
                        }
                    } catch (e) {}
                }, 2000);
            </script>
        </head>
        <body>
            <div class="card">
                <h1>Generating QR Code...</h1>
                <p>Connecting to WhatsApp Web services. The QR code will load momentarily.</p>
            </div>
        </body>
        </html>
    `,

    scanQrView: (qrDataUrl, qrCode) => `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>WhatsApp API - Scan QR</title>
            <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600&display=swap">
            <style>
                body {
                    font-family: 'Outfit', sans-serif;
                    background: radial-gradient(circle at top left, #121b22, #0b141a);
                    color: #e9edef;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    height: 100vh;
                    margin: 0;
                }
                .card {
                    background: rgba(32, 44, 51, 0.6);
                    backdrop-filter: blur(10px);
                    border: 1px solid rgba(255, 255, 255, 0.05);
                    padding: 45px;
                    border-radius: 24px;
                    box-shadow: 0 12px 40px 0 rgba(0, 0, 0, 0.4);
                    text-align: center;
                    max-width: 440px;
                    width: 100%;
                }
                h1 {
                    font-size: 26px;
                    margin-bottom: 8px;
                    font-weight: 600;
                    background: linear-gradient(135deg, #00a884, #00e676);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                }
                p.subtitle {
                    color: #8696a0;
                    font-size: 14px;
                    margin-bottom: 30px;
                }
                .qr-container {
                    background: #ffffff;
                    padding: 20px;
                    border-radius: 16px;
                    display: inline-block;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                    margin-bottom: 25px;
                }
                .qr-container img {
                    display: block;
                    width: 250px;
                    height: 250px;
                }
                .status-badge {
                    display: inline-flex;
                    align-items: center;
                    background: rgba(0, 168, 132, 0.1);
                    color: #00a884;
                    padding: 6px 12px;
                    border-radius: 20px;
                    font-size: 12px;
                    font-weight: 600;
                    letter-spacing: 0.5px;
                }
                .status-dot {
                    width: 8px;
                    height: 8px;
                    background-color: #00a884;
                    border-radius: 50%;
                    margin-right: 8px;
                    animation: blink 1.5s infinite;
                }
                @keyframes blink {
                    0% { opacity: 0.3; }
                    50% { opacity: 1; }
                    100% { opacity: 0.3; }
                }
            </style>
            <script>
                // Periodically check connection status. If ready or QR changes, refresh.
                let lastStatus = 'QR_READY';
                let lastQr = '${qrCode}';
                setInterval(async () => {
                    try {
                        const res = await fetch('/status');
                        const data = await res.json();
                        if (data.status !== lastStatus || (data.status === 'QR_READY' && data.qrCode !== lastQr)) {
                            window.location.reload();
                        }
                    } catch (e) {}
                }, 2000);
            </script>
        </head>
        <body>
            <div class="card">
                <h1>Link with your phone</h1>
                <p class="subtitle">Open WhatsApp on your phone, tap Menu or Settings, select Linked Devices, and scan the QR code.</p>
                <div class="qr-container">
                    <img src="${qrDataUrl}" alt="WhatsApp QR Code">
                </div>
                <div>
                    <div class="status-badge">
                        <div class="status-dot"></div>
                        AWAITING SCAN
                    </div>
                </div>
            </div>
        </body>
        </html>
    `
};
