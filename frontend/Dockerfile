FROM node:20-alpine

WORKDIR /app

# Copy package files and install dependencies
COPY package.json package-lock.json* ./
RUN npm install

# Copy source code
COPY . .

# Default command
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
