# Task 2: CI/CD Pipeline & Prometheus/Grafana Monitoring (`2.a` & `2.b`)

Everything for **Task 2** is inside this folder:
- `2a-cicd/` — Self-contained app (`app/`), K8s deployment (`k8s/deployment.yaml`), GitHub Actions workflow (`.github/workflows/ci-cd.yml`), and `Jenkinsfile`
- `2b-monitoring/` — Docker Compose stack with Prometheus, Alertmanager, Blackbox Exporter, and auto-provisioned Grafana dashboard

---

## Task 2.a — Automated CI/CD Pipeline (GitHub Actions)

1. **Create a GitHub Repository** and push the contents of `2/2a-cicd/` as the repository root (so `.github/workflows/ci-cd.yml` is at the top level of the repo):
   ```powershell
   cd 2a-cicd
   git init
   git branch -M main
   git add .
   git commit -m "Initial Cats vs Dogs CI/CD setup"
   git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
   git push -u origin main
   ```
2. **Enable Kubernetes Deployment Stage (Optional / For Live Cluster Deploy):**
   - In GitHub Repo -> **Settings -> Secrets and variables -> Actions -> New repository secret**:
     - Name: `KUBE_CONFIG`
     - Value: Base64-encoded kubeconfig (`[Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\.kube\config"))`)
   - Note: For a local Kind/Docker Desktop cluster, either expose it via a tunnel or change `runs-on: ubuntu-latest` to a local GitHub Actions **self-hosted runner**.
   - Even without `KUBE_CONFIG`, Stages 1–5 (Trigger -> Automated `npm test` -> Docker build -> Push to `ghcr.io`) run automatically and turn green!
3. **Make a quick code change & push** to trigger the pipeline automatically:
   - Edit `WELCOME_MESSAGE` in `app/server.js`, commit, and `git push`.
   - Open the **Actions** tab on GitHub to capture your **Pipeline execution screenshot** and **Docker image & tag** (`ghcr.io/<username>/cats-vs-dogs:v<run_number>`).
   - Verify K8s update (if cluster connected, or manually pull the built tag):
     ```powershell
     kubectl get deployments
     kubectl get pods -l app=cats-vs-dogs
     ```

*(Alternative: `2a-cicd/Jenkinsfile` is also included if using Jenkins.)*

---

## Task 2.b — Monitoring with Prometheus, Alertmanager & Grafana

### 1. Start the Complete Monitoring Stack
Run from inside `2/2b-monitoring/`:
```powershell
docker compose up -d --build
```
Access the UIs immediately (using conflict-free ports):
- **Cats vs Dogs App:** http://localhost:5050 (and `/metrics`, `/healthz`)
- **Prometheus:** http://localhost:9095 (Status -> Targets, Alerts)
- **Alertmanager:** http://localhost:9096
- **Grafana:** http://localhost:3005 (Login: `admin` / `admin` -> Dashboards -> **Cats vs Dogs Monitoring Dashboard** is already pre-loaded!)

### 2. Generate Normal Traffic
Vote a few times in http://localhost:5050 or run:
```powershell
1..10 | ForEach-Object { Invoke-RestMethod -Method Post "http://localhost:5050/api/vote?animal=cats" }
```

### 3. Simulate Resource Spike & Failure to Trigger Alerts
```powershell
# Spike CPU, Memory (>60 MiB), and Request Rate
1..15 | ForEach-Object { Invoke-RestMethod -Method Post "http://localhost:5050/simulate-load" }

# Simulate application failure (makes /healthz return 500 and app_up=0)
Invoke-RestMethod -Method Post "http://localhost:5050/simulate-failure"
```
Wait **15–20 seconds**, then check:
1. **Prometheus Alerts** (`http://localhost:9095/alerts`) -> `CatsVsDogsAppDown` (and `CatsVsDogsHighMemory` / `CatsVsDogsHighTraffic`) changes from `PENDING` to **`FIRING`** (red).
2. **Alertmanager** (`http://localhost:9096`) -> Shows the active firing alert.
3. **Notification Evidence** -> Check webhook delivery in container logs:
   ```powershell
   docker compose logs cats-vs-dogs | Select-String "ALERTMANAGER"
   ```
4. **Grafana Dashboard** (`http://localhost:3005`) -> Capture screenshot showing Availability drop to `DOWN`, Request Rate / CPU / Memory spikes!

### 4. Recover the Application
```powershell
Invoke-RestMethod -Method Post "http://localhost:5050/simulate-recover"
```
Wait ~20 seconds and verify the alert resolves (`send_resolved: true`) and Availability returns to `UP`.
