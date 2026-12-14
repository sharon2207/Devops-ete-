# Task 3: Git, GitHub Actions, Docker Hub & Docker Compose (Node.js + MongoDB)

Everything for **Task 3** is inside this folder (`3/`):
- `server.js`, `package.json`, `test.js` — Node.js + Express + MongoDB Notes app
- `.github/workflows/ci.yml` — GitHub Actions CI workflow (triggers on push/PR, runs `npm install`, `npm run build`, `npm test`)
- `Dockerfile` — Containerizes the Node.js application
- `docker-compose.yml` — Runs the Node.js app + MongoDB (`mongo:7`) with custom bridge network (`app_network`) and persistent volume (`mongo_data`)

---

## Step 1: Configure Git Locally & Connect to GitHub
Run from inside `3/`:

```powershell
git config --global user.name "Your Name"
git config --global user.email "your-email@example.com"

git init
git branch -M main
git add .
git commit -m "Initial commit: Node.js MongoDB app, Dockerfile, Compose, and CI"

# Create a new empty repository on GitHub first, then connect and push:
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

---

## Step 2: Create a Feature Branch, Make a Change & Merge via Pull Request
```powershell
git checkout -b feature/update-banner
```
Make a small edit in `server.js` (for example, change `APP_BANNER` from `'Task 3: Node.js + MongoDB App'` to `'Task 3: Node.js + MongoDB App (PR Updated)'`), then:
```powershell
git add server.js
git commit -m "Update application banner on feature branch"
git push -u origin feature/update-banner
```
1. Open your repository on GitHub -> click **Compare & pull request** -> create a Pull Request into `main`.
2. Wait for the **Node.js CI Workflow** check to pass, then click **Merge pull request**.
3. Pull the merged `main` locally and check the **Actions** tab on GitHub to take a **screenshot of the successful GitHub Actions workflow**:
   ```powershell
   git checkout main
   git pull origin main
   ```

---

## Step 3: Build, Tag & Push Docker Image to Docker Hub
Replace `<DOCKERHUB_USER>` with your Docker Hub username:
```powershell
docker login
docker build -t <DOCKERHUB_USER>/node-mongo-task3:v1 .
docker push <DOCKERHUB_USER>/node-mongo-task3:v1
```
Save the Docker Hub image URL (`https://hub.docker.com/r/<DOCKERHUB_USER>/node-mongo-task3`) for submission.

---

## Step 4: Run Node.js + MongoDB with Docker Compose & Verify
```powershell
# Start app + MongoDB containers with network & persistent volume
docker compose up -d --build

# Verify running containers (capture screenshot for submission)
docker compose ps
docker network ls
docker volume ls
```
1. Open **http://localhost:3006** in your browser.
2. Verify **MongoDB Status** shows **`connected`**, add a note (e.g., `"Hello Docker Compose"`), and submit.
3. Optional persistence test: run `docker compose down` followed by `docker compose up -d`, refresh http://localhost:3006, and confirm your saved note is still there!
