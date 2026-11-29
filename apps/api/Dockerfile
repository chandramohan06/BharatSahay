FROM node:20-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./
COPY packages/ packages/
COPY apps/api/ apps/api/

RUN npm install
RUN npm run build --workspace=packages/shared
RUN npm run build --workspace=packages/config
RUN npm run build --workspace=packages/validation
RUN npm run build --workspace=apps/api

FROM node:20-alpine AS runner

WORKDIR /usr/src/app

COPY package*.json ./
COPY packages/ packages/
COPY apps/api/package.json apps/api/package.json
COPY --from=builder /usr/src/app/packages/shared/dist packages/shared/dist
COPY --from=builder /usr/src/app/packages/config/dist packages/config/dist
COPY --from=builder /usr/src/app/packages/validation/dist packages/validation/dist
COPY --from=builder /usr/src/app/apps/api/dist apps/api/dist

RUN npm install --only=production

EXPOSE 5000

ENV NODE_ENV=production

CMD ["node", "apps/api/dist/server.js"]
