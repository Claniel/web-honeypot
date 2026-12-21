# Self-hosted web-honeypot: Node.js + SQLite, no dependencies.
FROM node:24-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY rules ./rules
COPY public ./public
COPY selfhost ./selfhost
ENV NODE_ENV=production \
    PORT=8080 \
    DB_FILE=/data/honeypot.sqlite \
    DASHBOARD_PATH=/_dashboard
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME ["/data"]
EXPOSE 8080
HEALTHCHECK --interval=60s --timeout=5s CMD wget -q -O /dev/null "http://127.0.0.1:8080${DASHBOARD_PATH}/api/rules" || exit 1
CMD ["node", "--disable-warning=ExperimentalWarning", "selfhost/server.mjs"]
