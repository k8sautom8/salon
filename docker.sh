#!/usr/bin/env bash
set -euo pipefail

# Build and push the salon app (Go API + React web in scripts/Dockerfile).
# Usage: ./docker.sh
# Override: VERSION=v1.1 ./docker.sh

VERSION="${VERSION:-v1.0}"
IMAGE="sybadm/salon:${VERSION}"
REGISTRY_IMAGE="registry.ajlab.uk/sybadm/salon:${VERSION}"

cd "$(dirname "$0")"

echo "Building frontend..."
(cd web && pnpm install && pnpm release)

echo "Building Docker image..."
docker build --platform linux/amd64 --no-cache \
  -f scripts/Dockerfile \
  --build-arg VERSION="${VERSION#v}" \
  -t "${IMAGE}" .

docker tag "${IMAGE}" "${REGISTRY_IMAGE}"
docker push "${REGISTRY_IMAGE}"

echo "Pushed ${REGISTRY_IMAGE}"
