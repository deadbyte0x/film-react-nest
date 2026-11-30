FROM node:20-alpine AS builder

WORKDIR /frontend

COPY package*.json ./
RUN npm i

COPY . .

ARG VITE_API_URL
ARG VITE_CDN_URL

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_CDN_URL=$VITE_CDN_URL

RUN npm run build

FROM node:20-alpine AS production

WORKDIR /frontend

COPY --from=builder /frontend/package*.json ./
RUN npm i --omit=dev

COPY --from=builder /frontend/dist ./dist/

CMD ["sh", "-c", "mkdir -p /dist && rm -rf /dist/* && cp -a /frontend/dist/. /dist/"]
