"use client";

import "@videojs/react/video/skin.css";

import { createPlayer } from "@videojs/react";
import { videoFeatures, VideoSkin, Video } from "@videojs/react/video";

const Player = createPlayer({ features: videoFeatures });

export function VideoPlayer({ src }: { src: string }) {
  return (
    <Player.Provider>
      <Player.Container
        style={{ width: 480, aspectRatio: "16 / 9", borderRadius: 8 }}
      >
        <VideoSkin>
          <Video src={src} playsInline />
        </VideoSkin>
      </Player.Container>
    </Player.Provider>
  );
}
