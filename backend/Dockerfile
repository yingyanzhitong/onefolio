FROM node:24-alpine@sha256:8a32c8cf649a49915a66e81e7a609223c708d0adabf288ee3f4077d765542f85
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY --chown=node:node .tmp/node/ ./.tmp/node/
COPY --chown=node:node migrations-postgres/ ./migrations-postgres/
COPY --chown=node:node scripts/migrate-postgres.mjs scripts/import-legacy-postgres.mjs scripts/import-transient.mjs scripts/feedback.mjs scripts/storage-expansion.mjs scripts/sync-public-examples.mjs scripts/provision.mjs ./scripts/
USER node
EXPOSE 3000
CMD ["node", "--enable-source-maps", ".tmp/node/server.mjs"]
