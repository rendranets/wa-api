#!/bin/bash

echo -e "\n[DEPLOY] Starting Continuous Deployment process...\n"

echo -e "[1/4] Pulling latest code from Git..."
git pull
if [ $? -ne 0 ]; then
    echo -e "\n[ERROR] Git pull failed. Aborting deployment."
    exit 1
fi

echo -e "\n[2/4] Pulling latest Docker image from Nexus..."
# Note: Ensure you are logged into Docker (docker login new-nexus.bri.co.id)
docker compose pull
if [ $? -ne 0 ]; then
    echo -e "\n[ERROR] Docker pull failed. Check your Nexus login or network."
    exit 1
fi

echo -e "\n[3/4] Stopping current containers and removing old volumes..."
docker compose down -v

echo -e "\n[4/4] Starting updated containers in detached mode..."
docker compose up -d

echo -e "\n[SUCCESS] Deployment complete! You can check the logs with: docker logs -f wa-api\n"
