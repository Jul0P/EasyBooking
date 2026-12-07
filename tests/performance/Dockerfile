FROM grafana/k6:2.4.0 AS k6
FROM node:24-bookworm-slim

WORKDIR /app
COPY --from=k6 /usr/bin/k6 /usr/local/bin/k6
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN npm install -g "$(node -p 'require("./package.json").packageManager')" \
    && CYPRESS_INSTALL_BINARY=0 pnpm install --frozen-lockfile

COPY . .
RUN pnpm --filter @easybooking/api... build
ENTRYPOINT ["node", "tests/performance/run.mjs"]
