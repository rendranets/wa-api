FROM node:18-slim

# Install Chromium and fonts
RUN apt-get update && apt-get install -y \
    chromium \
    fonts-ipafont-gothic \
    fonts-wqy-zenhei \
    fonts-thai-tlwg \
    fonts-kacst \
    fonts-freefont-ttf \
    libxss1 \
    --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

# Environment variables for Puppeteer and Chromium
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
ENV HOME=/home/wauser
ENV XDG_CONFIG_HOME=/tmp/.chromium
ENV XDG_CACHE_HOME=/tmp/.chromium

# Create a non-root user with home directory for security
RUN groupadd -r wauser && useradd -m -r -g wauser -G audio,video wauser \
    && mkdir -p /usr/src/app/.wwebjs_auth \
    && chown -R wauser:wauser /usr/src/app

WORKDIR /usr/src/app

# Copy package files and install dependencies
COPY --chown=wauser:wauser package*.json ./
RUN npm install

# Copy application code
COPY --chown=wauser:wauser . .

# Switch to non-root user
USER wauser

EXPOSE 3000

CMD ["node", "index.js"]
