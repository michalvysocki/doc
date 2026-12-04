# Exact versions, each with the digest of its multi-platform index: a moved or
# replaced tag cannot change what is built. Update both on purpose.
FROM node:24.19.0@sha256:4196d66a565c6f195728d9952f161f4adfe2ad753052a08b7ec7f1c5a6bda42b

WORKDIR /app

COPY . .

# ci: exactly the lockfile, with its integrity hashes checked.
RUN npm ci

CMD ["npm", "run", "dev", "--", "--host"]