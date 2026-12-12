FROM node:22-alpine
WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci

COPY . .
RUN npx prisma generate
RUN npx tsc
RUN ls -la /app/dist/server.js

ENV PORT=4000
EXPOSE 4000
CMD ["node", "dist/server.js"]