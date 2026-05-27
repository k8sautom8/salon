# Salon app — Kubernetes

Go backend + React SPA. Image: `registry.ajlab.uk/sybadm/salon:v1.0`

## Build and push

```bash
chmod +x docker.sh
./docker.sh
```

## Deploy

```bash
kubectl apply -f k8s/
kubectl -n salon get pods,svc,ingress,pvc
```

### Persistent data

`k8s/pvc.yaml` provisions a **1Gi** Longhorn volume (`storageClassName: longhorn`) mounted at `/var/opt/memos` (SQLite DB and uploads). Without this PVC, data is lost when the pod restarts.

The HPA is capped at **1 replica** because the volume is `ReadWriteOnce` and the app uses SQLite.

To resize later (still within your cluster limits):

```bash
kubectl -n salon patch pvc salon-data -p '{"spec":{"resources":{"requests":{"storage":"1Gi"}}}}'
```

## Run locally

```bash
go run ./cmd/memos --port 8081
cd web && pnpm dev
```

Frontend: http://localhost:3001 — API proxied to :8081
