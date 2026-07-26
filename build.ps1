# 0. Check Docker Login Status
Write-Host "`n[AUTH] Verifying Docker Hub login..." -ForegroundColor Cyan
$dockerConfig = "$env:USERPROFILE\.docker\config.json"
if (-not (Test-Path $dockerConfig)) {
    Write-Host "`n[WARNING] Docker configuration file not found. Ensure you are logged in using: docker login`n" -ForegroundColor Yellow
}

# 1. Read package.json
$pkgPath = ".\package.json"
$pkg = Get-Content $pkgPath | ConvertFrom-Json

# 2. Increment the patch version
$oldVersion = $pkg.version
$versionParts = $pkg.version.Split('.')
$versionParts[2] = [int]$versionParts[2] + 1
$newVersion = $versionParts -join "."
$pkg.version = $newVersion

# 3. Save the new version back to package.json
$pkg | ConvertTo-Json -Depth 10 | Set-Content $pkgPath
Write-Host "`n[VERSION] Bumped to v$newVersion" -ForegroundColor Green

$imageName = "rendrapratama/wa-api:$newVersion"
$imageLatest = "rendrapratama/wa-api:latest"

Write-Host "`n[BUILD] Building Docker image: $imageName...`n" -ForegroundColor Cyan

try {
    # 4. Run docker-compose build with the new version as an environment variable
    $env:IMAGE_TAG = $newVersion
    docker-compose build
    
    if ($LASTEXITCODE -ne 0) { throw "docker-compose build failed" }

    # 5. Also tag the newly built image as 'latest'
    Write-Host "`n[TAG] Tagging image as latest..." -ForegroundColor Cyan
    docker tag $imageName $imageLatest
    
    if ($LASTEXITCODE -ne 0) { throw "docker tag failed" }

    Write-Host "`n[SUCCESS] Image built and tagged successfully." -ForegroundColor Green
    Write-Host "`nTo push these images to Docker Hub, you can run:"
    Write-Host "docker push $imageName"
    Write-Host "docker push $imageLatest`n"

    # 6. Push to Git (GitHub)
    Write-Host "`n[GIT] Current Remote:" -ForegroundColor Cyan
    git remote -v

    $commitMessage = Read-Host "Enter your commit message (or press Enter to skip Git Push)"

    if (![string]::IsNullOrWhiteSpace($commitMessage)) {
        Write-Host "`n[GIT] Committing code..." -ForegroundColor Cyan
        git add .
        git commit -m "$commitMessage"
        Write-Host "`n[GIT] Pushing to GitHub..." -ForegroundColor Cyan
        git push
        if ($LASTEXITCODE -ne 0) {
            Write-Host "`n[ERROR] Git push failed!" -ForegroundColor Red
            Write-Host "[ROLLBACK] Undoing commit..." -ForegroundColor Yellow
            git reset HEAD~1 | Out-Null
            Write-Host "[ROLLBACK] Reverting package.json to v$oldVersion..." -ForegroundColor Yellow
            $pkg.version = $oldVersion
            $pkg | ConvertTo-Json -Depth 10 | Set-Content $pkgPath
            exit 1
        }
        Write-Host "`n[SUCCESS] Code pushed to GitHub successfully!`n" -ForegroundColor Green
    } else {
        Write-Host "`n[WARNING] Commit message is empty. Skipping Git Push.`n" -ForegroundColor Yellow
    }
} catch {
    Write-Host "`n[ERROR] Build failed: $_" -ForegroundColor Red
    exit 1
}
