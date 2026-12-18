FROM node:22-alpine AS build
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
ENV USERS_API_BASE=http://users-service:8081 \
    FORUM_API_BASE=http://forum-service:8082 \
    MODERATION_API_BASE=http://moderation-service:8083
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/foro/browser /usr/share/nginx/html
EXPOSE 80
