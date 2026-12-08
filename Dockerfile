# The DuoM MCP server (stdio), as published on npm: for MCP directories that build servers from a Dockerfile (Glama).
FROM node:22-alpine
RUN npm install -g @duom/cli@1
ENTRYPOINT ["duom", "mcp"]
