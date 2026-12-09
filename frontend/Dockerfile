FROM node:22-bookworm-slim AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build -- --configuration production,docker

FROM nginx:alpine

COPY --from=build /app/dist/frontend/browser/ /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Nginx no-root: el usuario 'nginx' no puede crear directorios de sistema
# ni escuchar en puertos privilegiados (<1024).
# Damos permisos sobre todos los directorios que Nginx necesita en runtime,
# y exponemos el puerto 8080 (no-privilegiado) en lugar del 80.
RUN chown -R nginx:nginx \
        /usr/share/nginx/html \
        /var/cache/nginx \
        /var/log/nginx \
        /etc/nginx/conf.d \
    && touch /var/run/nginx.pid \
    && chown nginx:nginx /var/run/nginx.pid

USER nginx

EXPOSE 8080
