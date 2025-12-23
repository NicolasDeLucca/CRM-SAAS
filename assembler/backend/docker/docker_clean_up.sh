#!/bin/bash

export $(grep -v '^#' .env | xargs)

echo "Stopping, removing containers, volumes (data), and images for the project..."

docker compose down -v --rmi local --remove-orphans

echo "Application services cleanup complete."

echo "Pruning unused/dangling resources from the entire Docker system..."

echo "   > Removing dangling containers..."
docker container prune -f

echo "   > Removing dangling images..."
docker image prune -f

echo "   > Removing dangling volumes..."
docker volume prune -f

echo "   > Removing dangling networks..."
docker network prune -f

docker system prune
docker builder prune

echo "System cleanup complete."