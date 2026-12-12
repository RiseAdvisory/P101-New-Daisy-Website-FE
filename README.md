This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Branches and releases

| Branch    | Deploys to                                                                                                                                                       | Shows                                                                   |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `develop` | Staging: [p101-new-daisy-website-fe-git-develop-rise-advisory.vercel.app](https://p101-new-daisy-website-fe-git-develop-rise-advisory.vercel.app) (Vercel login) | Everything. Content that isn't released carries a "Not released" label. |
| `main`    | Production: [jointhedaisy.com](https://www.jointhedaisy.com)                                                                                                     | Only content whose switch is on in `src/lib/release/releases.ts`.       |

- **Work goes to `develop`.** Branch from `develop` and open the PR against it.
- **A release is a PR from `develop` to `main`.** Once it merges, production deploys in about three minutes.
- **The switch table decides what the public sees.** Unfinished content can ride along in a release as long as its switch is off. To release it, turn the switch on in `develop` and release.
- **Urgent fixes** go on a `hotfix/*` branch with a PR straight to `main`. The `Sync develop with main` workflow then merges `main` back into `develop`, as it does after every push to `main`.

## Getting Started

Use Node 24.x, the version production runs on Vercel (`package.json` `engines` and `.nvmrc` say the same). With nvm, `nvm use` picks it up. Then install with `npm ci`.

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/basic-features/font-optimization) to automatically optimize and load Inter, a custom Google Font.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.
