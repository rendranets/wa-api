#!/bin/bash

# 0. Check Docker Login Status
echo -e "\n[AUTH] Verifying Nexus registry login..."
if ! grep -q "new-nexus.bri.co.id" ~/.docker/config.json 2>/dev/null; then
    echo -e "\n[ERROR] You are not logged into the Nexus registry."
    echo -e "Please run: docker login new-nexus.bri.co.id\n"
    exit 1
fi

# 1. Read package.json version
# Using basic string manipulation to avoid requiring 'jq' dependency
VERSION=$(grep -m1 '"version"' package.json | awk -F: '{ print $2 }' | tr -d '", \r')

if [ -z "$VERSION" ]; then
  echo "[ERROR] Could not read version from package.json"
  exit 1
fi

# 2. Increment patch version
MAJOR=$(echo "$VERSION" | cut -d. -f1)
MINOR=$(echo "$VERSION" | cut -d. -f2)
PATCH=$(echo "$VERSION" | cut -d. -f3)

PATCH=$((PATCH + 1))
NEW_VERSION="$MAJOR.$MINOR.$PATCH"

# 3. Save new version back to package.json
# Create a backup temporarily for cross-platform sed compatibility, then remove it
sed -i.bak -e "s/\"version\"[[:space:]]*:[[:space:]]*\"$VERSION\"/\"version\": \"$NEW_VERSION\"/" package.json
rm -f package.json.bak

echo -e "\n [VERSION] Bumped to v$NEW_VERSION"

IMAGE_NAME="new-nexus.bri.co.id/bto/base/lno-wa-api:$NEW_VERSION"
IMAGE_LATEST="new-nexus.bri.co.id/bto/base/lno-wa-api:latest"

echo -e "\n [BUILD] Building Docker image: $IMAGE_NAME... \n"

# 4. Run docker-compose build with the new version as an environment variable
export IMAGE_TAG="$NEW_VERSION"
if ! docker-compose build; then
    echo -e "\n [ERROR] docker-compose build failed"
    exit 1
fi

# 5. Also tag the newly built image as 'latest'
echo -e "\n[TAG] Tagging image as latest..."
if ! docker tag "$IMAGE_NAME" "$IMAGE_LATEST"; then
    echo -e "\n[ERROR] docker tag failed"
    exit 1
fi

echo -e "\n [SUCCESS] Image built and tagged successfully."
echo -e "\n To push these images to Nexus, you can run:"
echo "docker push $IMAGE_NAME"
echo -e "docker push $IMAGE_LATEST \n"

# 6. Push to Git (Bitbucket)
echo -e "\n[GIT] Current Remote:"
git remote -v

read -p "Enter your commit message (or press Enter to skip Git Push): " COMMIT_MESSAGE

if [ -n "$COMMIT_MESSAGE" ]; then
    echo -e "\n[GIT] Committing code..."
    git add .
    git commit -m "$COMMIT_MESSAGE"
    echo -e "\n[GIT] Pushing to Bitbucket..."
    if ! git push; then
        echo -e "\n[ERROR] Git push failed!"
        echo -e "[ROLLBACK] Undoing commit..."
        git reset HEAD~1 > /dev/null
        echo -e "[ROLLBACK] Reverting package.json to v$VERSION..."
        sed -i.bak -e "s/\"version\"[[:space:]]*:[[:space:]]*\"$NEW_VERSION\"/\"version\": \"$VERSION\"/" package.json
        rm -f package.json.bak
        exit 1
    fi
    echo -e "\n[SUCCESS] Code pushed to Bitbucket successfully!\n"
else
    echo -e "\n[WARNING] Commit message is empty. Skipping Git Push.\n"
fi
