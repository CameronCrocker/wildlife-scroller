# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv@1.7.1 create --template minimal --types ts --add prettier --install npm wildlife-scroller
```

## Adding features

Add features to your project with `sv add`:

```sh
npx sv add
```

For example, to add Tailwind CSS:

```sh
npx sv add tailwindcss
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build in the Cloudflare Workers runtime with:

```sh
npm run preview
```

## Deploying to Cloudflare Workers

The project uses SvelteKit's Cloudflare adapter and the settings in `wrangler.jsonc`.
To deploy manually, build and then deploy the Worker:

```sh
npm run build
npm run deploy
```

For automatic deployments, connect this GitHub repository from **Workers & Pages** in
the Cloudflare dashboard. Set the build command to `npm run build`, the deploy command
to `npm run deploy`, use `wildlife-scroller` as the Worker name to match `wrangler.jsonc`,
and select the production branch. Cloudflare will deploy pushes to that branch and
create previews for other branches. A custom domain is optional; the Worker can be
reached through its `workers.dev` address.

Successful feed pages and API responses are edge-cached for two minutes, with a
stale-while-revalidate window of ten minutes. Failed upstream requests are not cached.

## Media credits

- “Crumpled olive green paper” by Photos Public Domain, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Crumpled_olive_green_paper.jpg), released into the public domain.
