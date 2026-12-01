FROM node:20-alpine AS builder

WORKDIR /backend

COPY package*.json ./

RUN npm i 

COPY . .

RUN npm run build


FROM node:20-alpine as production

WORKDIR /backend

COPY --from=builder /backend/package*.json ./

RUN npm i --omit=dev

COPY --from=builder /backend/dist ./dist/
COPY --from=builder /backend/public ./public
COPY --from=builder /backend/test/*.sql /db-init/

EXPOSE 3000
CMD [ "node", "dist/main.js" ]
