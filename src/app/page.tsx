import { Suspense } from "react";
import { VideoPlayer } from "./video-player";

async function Content() {
  // Async server component — forces a dynamic render under `cacheComponents`,
  // which causes navigation back to re-resolve via Suspense.
  await new Promise((r) => setTimeout(r, 50));
  return (
    <div>
      <h1>Home</h1>
      <VideoPlayer src="https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4" />
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p>loading…</p>}>
      <Content />
    </Suspense>
  );
}
