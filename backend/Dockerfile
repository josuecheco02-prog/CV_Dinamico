FROM node:22-bookworm-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY scripts ./scripts
COPY database ./database
COPY public ./public

ENV NODE_ENV=production

# Ejecutar como usuario no-root para limitar el radio de acción
# en caso de vulnerabilidad en la aplicación o sus dependencias.
RUN addgroup --system appgroup && adduser --system --ingroup appgroup appuser \
    && chown -R appuser:appgroup /app
USER appuser

EXPOSE 3000

CMD ["npm", "start"]
