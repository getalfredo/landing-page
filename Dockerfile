FROM node:24-slim AS build
WORKDIR /app
# Assets in public/generated/ are prebuilt and committed; skip the Remotion
# render so the build never launches Chromium (node:24-slim lacks its shared
# libs). The plugin asserts the prebuilt outputs are present instead. Regenerate
# assets locally with `bun run assets:render`.
ENV SKIP_REMOTION_RENDER=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
# The deploy is this repo's only automated pipeline, so it is where the tests
# run (#107 left "nothing runs this in CI" on the table). A push to main builds
# this image, so a red suite stops the deploy instead of shipping.
#
# The order matters. src/routes/served-html.test.ts boots .output/server/index.mjs
# and reads real responses, and it skips itself when .output is absent. Run it
# before the build and the SSR half of the guard passes by doing nothing.
RUN npm run test

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV DATABASE_URL=/data/alfredo.db
RUN mkdir /data
COPY --from=build /app/.output ./.output
# Boot-time migrations (wayfinder #24): the drizzle-orm migrator reads these
# generated SQL files from ./drizzle at startup (see src/db/index.ts). drizzle-kit
# is a dev-only dependency and never runs in this image.
COPY --from=build /app/drizzle ./drizzle
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
