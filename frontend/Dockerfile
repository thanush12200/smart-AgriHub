FROM node:20-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
# Without the address of the server the build becomes the browser version.
ARG VITE_API_URL
ARG VITE_SOCKET_URL
RUN npm run build
RUN npm install -g serve

EXPOSE 4173
CMD ["serve", "-s", "dist", "-l", "4173"]
