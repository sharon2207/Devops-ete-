FROM node:20-alpine

WORKDIR /app

COPY package.json server.js test.js ./

ARG APP_VERSION=v1.0
ENV APP_VERSION=${APP_VERSION}
ENV PORT=5000

EXPOSE 5000

CMD ["node", "server.js"]
