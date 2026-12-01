FROM node:24-alpine
WORKDIR /app
COPY package.json ./
COPY *.js ./
COPY public ./public
ENV PORT=10000
EXPOSE 10000
CMD ["node", "start.js"]
