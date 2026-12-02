# Build stage - install dependencies
FROM node:24.22.2-alpine3.24 AS dependencies

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

# Final stage
FROM node:24.22.2-alpine3.24

WORKDIR /app

# Set node to production mode
ENV NODE_ENV=production
# Give dependencies to the node user
COPY --from=dependencies --chown=node:node /app/node_modules ./node_modules

# Give the application files to the node user.
COPY --chown=node:node . .

# Give the working directory to the node user too
RUN chown node:node /app

# Run the backend without root permissions
USER node

EXPOSE 5000

CMD [ "node" , "server.js" ]