FROM node:22-bookworm-slim AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install --include=dev --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM node:22-bookworm-slim AS backend
WORKDIR /app
ENV NODE_ENV=production SERVE_FRONTEND=true
COPY backend/package*.json ./backend/
RUN npm --prefix backend install --omit=dev --no-audit --no-fund
COPY backend/ ./backend/
COPY --from=frontend-build /app/frontend/build ./frontend/build
USER node
CMD ["sh", "-c", "node backend/initialize-hosted-db.js && exec node backend/server.js"]
