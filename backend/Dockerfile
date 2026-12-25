# The backend as it runs on Railway (service root directory: /backend).
FROM node:22-alpine

# ffmpeg + ffprobe: converts gallery videos (src/gallery.js).
RUN apk add --no-cache ffmpeg

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY . .

EXPOSE 4000
# node directly, not npm: it then receives Railway's stop signal itself.
CMD ["node", "src/start.js"]
