FROM node:22-bookworm-slim AS build
WORKDIR /web
COPY client/package*.json ./
RUN npm ci
COPY client .
RUN npm run build
FROM nginx:alpine
COPY docker/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /web/dist /usr/share/nginx/html
