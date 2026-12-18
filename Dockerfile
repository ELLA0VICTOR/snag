FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ARG SNAG_PUBLIC_URL
RUN npm run build && npm prune --omit=dev

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 SNAG_STATE_DIR=/var/lib/snag
RUN apk add --no-cache su-exec && mkdir -p /var/lib/snag
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/data/sessions ./data/sessions
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["sh", "-c", "mkdir -p \"$SNAG_STATE_DIR\" && chown node:node \"$SNAG_STATE_DIR\" && exec su-exec node node_modules/.bin/next start -H 0.0.0.0 -p \"$PORT\""]
