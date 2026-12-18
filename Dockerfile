FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1 SNAG_STANDALONE=1
ARG SNAG_PUBLIC_URL
RUN npm run build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--max-old-space-size=128 \
    SNAG_STATE_DIR=/tmp/snag DEMO_MODE=0 SNAG_PUBLIC_MODE=1 SNAG_DAILY_SEARCH_LIMIT=2 MONID_ALLOW_RESERVE=0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/data/sessions ./data/sessions
RUN mkdir -p /tmp/snag .next/cache && chown node:node /tmp/snag .next/cache
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=8s --start-period=45s CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1
# Keep the app, Docker health check, and Northflank service on the same port.
CMD ["sh", "-c", "PORT=3000 HOSTNAME=0.0.0.0 exec node server.js"]
