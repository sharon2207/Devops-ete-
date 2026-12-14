# Task 1: Kubernetes Deployment, Configs, Jobs & Helm (`1.a` & `1.b`)

Everything for **Task 1** is inside this folder:
- `app/` — Lightweight Cats vs Dogs Node.js web app (`server.js`, `test.js`, `Dockerfile`)
- `1a-kubernetes/` — `deployment.yaml` (2 replicas, resource requests/limits, RollingUpdate) & `service.yaml` (NodePort `30180`)
- `1b-jobs-config-helm/` — `job.yaml`, `cronjob.yaml`, `configmap.yaml`, `secret.yaml` (redacted template), `deployment-with-config.yaml`, and `cats-vs-dogs-chart/` (Helm chart)

---

## Step 0: Build the App Images (`v1` and `v2`)
Run from inside `1/`:

```powershell
# Build v1 and v2 images locally
docker build --build-arg APP_VERSION=v1.0 -t cats-vs-dogs:v1 ./app
docker build --build-arg APP_VERSION=v2.0 -t cats-vs-dogs:v2 ./app
```

> **If using `kind` instead of Docker Desktop Kubernetes:**
> ```powershell
> kind create cluster --name devops-lab
> kind load docker-image cats-vs-dogs:v1 --name devops-lab
> kind load docker-image cats-vs-dogs:v2 --name devops-lab
> ```

---

## Task 1.a — Kubernetes Deployment, Scaling & Rolling Update

```powershell
# 1 & 2 & 3. Deploy (2 replicas + CPU/memory requests & limits) and expose Service
kubectl apply -f ./1a-kubernetes/deployment.yaml
kubectl apply -f ./1a-kubernetes/service.yaml

# Check initial pods & deployments (capture output for submission)
kubectl get deployments
kubectl get pods -l app=cats-vs-dogs

# 4. Scale from 2 to 4 replicas (capture output)
kubectl scale deployment/cats-vs-dogs-deployment --replicas=4
kubectl get deployments
kubectl get pods -l app=cats-vs-dogs

# 5. Perform rolling update to v2 (capture output)
kubectl set image deployment/cats-vs-dogs-deployment cats-vs-dogs=cats-vs-dogs:v2
kubectl rollout status deployment/cats-vs-dogs-deployment
kubectl rollout history deployment/cats-vs-dogs-deployment

# 6. Verify accessibility (keep this running in a terminal, then open browser)
kubectl port-forward svc/cats-vs-dogs-service 8080:80
```
Open `http://localhost:8080` in your browser and take a screenshot showing **Version: v2.0** (or hit `http://localhost:30180` directly if using Docker Desktop Kubernetes).

---

## Task 1.b — Jobs, CronJobs, ConfigMaps, Secrets & Helm

### 1. Apply ConfigMap & Create Secret Securely
```powershell
# Apply non-sensitive ConfigMap
kubectl apply -f ./1b-jobs-config-helm/configmap.yaml

# Create Secret without putting real credentials in YAML
kubectl create secret generic cats-vs-dogs-secret `
  --from-literal=DB_USER=labuser `
  --from-literal=DB_PASSWORD=StrongLabPass123

# Update Deployment to inject ConfigMap + Secret
kubectl apply -f ./1b-jobs-config-helm/deployment-with-config.yaml
kubectl rollout status deployment/cats-vs-dogs-deployment
```
Refresh `http://localhost:8080` (with `port-forward` active) to see the ConfigMap values and `Secret DB User: labuser | Password Loaded: Yes (hidden)`.

### 2. Run Job & CronJob
```powershell
kubectl apply -f ./1b-jobs-config-helm/job.yaml
kubectl apply -f ./1b-jobs-config-helm/cronjob.yaml

# Wait ~2 minutes for CronJob's first run, then capture output for submission:
kubectl get jobs
kubectl get cronjobs
kubectl logs job/cats-vs-dogs-init-job
```

### 3. Deploy & Upgrade Using Helm Chart
First clean up the plain manifests so the Helm release owns the resources cleanly:
```powershell
kubectl delete -f ./1a-kubernetes/
```
Now install and upgrade using the Helm chart:
```powershell
# Install release v1
helm install cats-release ./1b-jobs-config-helm/cats-vs-dogs-chart `
  --set secret.dbUser=labuser `
  --set secret.dbPassword=StrongLabPass123

# Upgrade release after modifying configuration value (e.g., welcomeMessage + replicaCount + v2)
helm upgrade cats-release ./1b-jobs-config-helm/cats-vs-dogs-chart `
  --set replicaCount=3 `
  --set image.tag=v2 `
  --set config.appVersion=v2.0 `
  --set config.welcomeMessage="Upgraded via Helm!" `
  --set secret.dbUser=labuser `
  --set secret.dbPassword=StrongLabPass123

# Capture output for submission:
helm list
helm history cats-release
```
