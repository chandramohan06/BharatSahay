FROM node:20-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./
COPY packages/ packages/
COPY apps/web/ apps/web/

RUN npm install
RUN npm run build --workspace=packages/shared
RUN npm run build --workspace=packages/config
RUN npm run build --workspace=packages/validation
RUN npm run build --workspace=apps/web

FROM nginx:alpine AS runner

COPY --from=builder /usr/src/app/apps/web/dist /usr/share/nginx/html
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
