FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install --no-audit --no-fund
COPY . .
RUN npm test && npm run build
FROM node:24-alpine
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/src/sqlite.mjs ./src/sqlite.mjs
COPY --from=build /app/package.json /app/server.mjs ./
ENV HOST=0.0.0.0 PORT=3000
RUN mkdir .data && chown node:node .data
USER node
EXPOSE 3000
CMD ["node","server.mjs"]
