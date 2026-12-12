FROM node:22-alpine
WORKDIR /app

RUN apk add --no-cache openssl

COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci

COPY . .
RUN npx prisma generate
RUN npx tsc
RUN test -f /app/dist/src/server.js

ENV PORT=4000
EXPOSE 4000
CMD ["node", "/app/dist/src/server.js"]