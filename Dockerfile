FROM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33

COPY --from=oven/bun:1-alpine /usr/local/bin/bun /usr/local/bin/bun

WORKDIR /usr/app

COPY . .

COPY public ./public
COPY package.json .
COPY bun.lock .

RUN bun install --frozen-lockfile --ignore-scripts && bun run build && rm -rf node_modules && bun install --frozen-lockfile --production --ignore-scripts

ENV NEXT_SHARP_PATH=./node_modules/sharp

EXPOSE 3000

CMD ["bun", "run", "start"]