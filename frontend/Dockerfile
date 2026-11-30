FROM node:20-alpine AS builder

WORKDIR /frontend

COPY package*.json ./

RUN npm i 

COPY . .

RUN npm run build

FROM node:20-alpine AS production

WORKDIR /frontend

COPY --from=builder /frontend/package*.json ./

RUN npm i --omit=dev

COPY --from=builder /frontend/dist ./dist/

CMD ["sh", "-c", "mkdir -p /dist && cp -a /frontend/dist/. /dist/"]