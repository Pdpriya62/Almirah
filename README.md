# Almari (working title)

Android-first wardrobe and stylist app for Indian users: outfits from your own clothes, with the reason each one works, including sarees and kurtas.

- Product and design docs: [`docs/`](docs/) (start with [prd.md](docs/prd.md))
- Task checklist: [docs/todo.md](docs/todo.md)

## Develop

Requires Node 24.

```sh
npm install
npm start            # Expo dev server
npm run lint
npm run typecheck
```

Native ML modules will need a development build (`npx expo run:android`), not Expo Go.
