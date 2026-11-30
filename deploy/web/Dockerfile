# syntax=docker/dockerfile:1
# Contexto de build: raiz do repositório.

FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY angular.json tsconfig.json tsconfig.app.json ./
COPY src ./src
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.28-alpine
USER root
# openssl gera o certificado autoassinado no primeiro start (ambiente local).
RUN apk add --no-cache openssl \
 && mkdir -p /etc/nginx/certs \
 && chown nginx:nginx /etc/nginx/certs \
 && rm -f /etc/nginx/conf.d/default.conf
COPY --chmod=755 deploy/web/10-self-signed-cert.sh /docker-entrypoint.d/
COPY deploy/web/nginx.conf /etc/nginx/conf.d/course-manager.conf
COPY deploy/web/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist/course-manager/browser /usr/share/nginx/html
USER nginx
EXPOSE 8080 8443
