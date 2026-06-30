# Use official lightweight Node.js 20 image
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies
RUN npm ci

# Copy the rest of the application code
COPY . .

# Build the frontend and backend bundle
RUN npm run build

# Remove development dependencies to keep the image small
RUN npm prune --production



# Start the application
CMD ["npm", "start"]
