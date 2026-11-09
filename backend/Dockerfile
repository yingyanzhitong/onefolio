FROM node:24-alpine@sha256:8a32c8cf649a49915a66e81e7a609223c708d0adabf288ee3f4077d765542f85
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY --chown=node:node .tmp/node/server.mjs ./server.mjs
COPY --chown=node:node .tmp/node/server.mjs.map ./server.mjs.map
USER node
EXPOSE 3000
CMD ["node", "--enable-source-maps", "server.mjs"]
