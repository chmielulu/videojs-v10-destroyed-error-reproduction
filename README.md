# `@videojs/react` `StoreError: DESTROYED` on Next.js 16 route transition

Minimal reproduction of `StoreError: DESTROYED` thrown from `Provider.useEffect → store.attach()` after a client-side route transition in Next.js 16 with `cacheComponents: true`.

## Environment

- `@videojs/react`: `10.0.0-beta.24`
- `next`: `^16` (16.2.6 reproduces)
- `react` / `react-dom`: `^19`
- Node 22 / Bun

## Setup

```bash
bun install   # or npm install / pnpm install
bun run dev   # or next dev
```

Open <http://localhost:3000>.

## Steps to reproduce

1. Open `/` — video player renders fine.
2. Click `/other` in the nav.
3. Click `/` in the nav (back to home).
4. Observe the React error overlay:

```
StoreError: DESTROYED
    at throwDestroyedError (@videojs/store/.../errors.ts)
    at Object.attach    (@videojs/store/.../store.ts)
    at createPlayer.Provider.useEffect (@videojs/react/.../create-player.tsx)
```

The bug reproduces reliably on every navigation back to `/`. It also fires on Fast Refresh rebuilds that include a `cacheComponents`-driven re-resolve of `Content`.

## Root cause (analysis)

`@videojs/react`'s `Provider` defers `store.destroy()` via `setTimeout(0)` in `useDestroy` to survive React StrictMode's synchronous unmount→remount (PR #742 / issue #689). That fix assumes the cleanup → re-setup gap is shorter than one macrotask.

Next.js 16's `cacheComponents` puts the route subtree into an Activity-like preservation: client component **state is preserved**, but **effects are torn down and re-run** when the route goes off-screen and comes back. The off-screen gap is *longer* than one macrotask (route transition + async server-component re-resolve).

Timeline of a single navigation away + back:

1. `/` mounted: `useState(() => createStore()(...))` creates store `S1` (`destroyed = false`).
2. `attach` effect runs once media element mounts — `S1.attach()` succeeds.
3. Navigate to `/other` → `/` goes off-screen → `useDestroy` cleanup schedules `setTimeout(() => S1.destroy(), 0)`. `attach` effect cleanup runs `detach()` on `S1`.
4. Macrotask fires while still off-screen → `S1.destroy()` → `S1.destroyed = true`.
5. Navigate back to `/` → server `Content` re-resolves → effects re-run on the *same fiber*, so `useState` still returns `S1`.
6. `useDestroy` re-setup: `pendingRef.current` is the *already-fired* timeout id → `clearTimeout` is a no-op → `setupRef` skipped.
7. `attach` effect re-runs with `S1` → `S1.attach()` → `if (destroyed) throwDestroyedError()` → **boom**.

## Why the current `useDestroy` doesn't cover this

The synchronous-StrictMode fix relies on the re-mount cancelling the deferred destroy before its `setTimeout(0)` ever fires. That works only because StrictMode's mount → cleanup → re-mount cycle is synchronous (sub-millisecond). In an Activity-like off-screen cycle, the gap is in the tens-to-hundreds of milliseconds — plenty of time for the destroy macrotask to run before the re-setup gets a chance to cancel it.

Result: the *same destroyed `store` reference* is then handed back to `attach()` by the preserved `useState`, which is the explicit pre-condition for `throwDestroyedError()`.

## Suggested fix

The pattern originally suggested in #689 (recreate the store on render if it's been destroyed) does cover this case, because the render phase runs *before* effects on every visibility change:

```ts
function Provider({ children }) {
  const storeRef = useRef<Store | null>(null);
  if (!storeRef.current || storeRef.current.destroyed) {
    storeRef.current = createStore()(combine(...config.features));
  }
  const store = storeRef.current;
  // … rest unchanged
}
```

## Workaround in user code

If you can't patch the library, you can detect a long cleanup → setup gap from a wrapper and bump a `key` on `Player.Provider`, which forces a real remount with a fresh `useState`-backed store:

```tsx
const [providerKey, setProviderKey] = useState(0);
const lastCleanupAt = useRef<number | null>(null);
useLayoutEffect(() => {
  if (lastCleanupAt.current !== null && performance.now() - lastCleanupAt.current > 50) {
    setProviderKey((k) => k + 1);
  }
  return () => { lastCleanupAt.current = performance.now(); };
}, []);
return <Player.Provider key={providerKey}>{/* … */}</Player.Provider>;
```

The `useLayoutEffect` bump happens *before* Provider's `useEffect` runs `attach`, so the destroyed `Provider` is unmounted and replaced with a fresh one in the same commit.
