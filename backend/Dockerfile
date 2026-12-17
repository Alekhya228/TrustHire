FROM node:22-alpine AS builder
WORKDIR /app

COPY database/package*.json ./database/
COPY backend/package*.json ./backend/
RUN cd database && npm ci && cd ../backend && npm ci

COPY database ./database
COPY backend ./backend
RUN cd database && npx prisma generate --schema=./prisma/schema.prisma && npm run build
RUN cd backend && npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/database ./database
COPY --from=builder /app/backend/dist ./backend/dist
COPY --from=builder /app/backend/package*.json ./backend/
COPY --from=builder /app/backend/node_modules ./backend/node_modules

EXPOSE 4000
CMD ["node", "backend/dist/server.js"]
