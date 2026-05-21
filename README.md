# `@videojs/react` `StoreError: DESTROYED` inside React `<Activity>` (Next.js `cacheComponents`)

Minimal reproduction of `StoreError: DESTROYED` thrown from `Provider`'s own `useEffect` (`store.attach({ media, container })`) when `Player.Provider` lives inside a [`<Activity>`](https://react.dev/reference/react/Activity) boundary that gets hidden and re-shown — which is what Next.js does to route subtrees under `cacheComponents: true`.

Same family of bug as [videojs/v10#689](https://github.com/videojs/v10/issues/689), but the fix that landed there ([#742](https://github.com/videojs/v10/pull/742) — `useDestroy` with `setTimeout(0)`) only covers React StrictMode's **synchronous** unmount/remount. An `<Activity>` hide → show cycle is **asynchronous**: the deferred destroy fires while `useState` still holds the destroyed store, so the next effect re-setup runs `attach()` on it.

## Environment

- `@videojs/react`: `10.0.0-beta.24`
- `next`: `16.2.6`
- `react` / `react-dom`: `19.2.6`

## Run

```bash
bun install   # or npm / pnpm
bun run dev
```

Open <http://localhost:3000>.

## Steps to reproduce

1. `/` loads — the player renders.
2. Click `/other` in the nav.
3. Click `/` to navigate back.
4. The React error overlay opens with `StoreError: DESTROYED` thrown from `createPlayer.Provider.useEffect → store.attach`.

Reproduces on every navigation back to `/`. Also fires on Fast Refresh after editing any file that participates in the async resolution of the page.
