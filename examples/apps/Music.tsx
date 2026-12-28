import { useState, useRef } from "react";
import {
  Button,
  ToggleAction,
  ContentTransition,
  useSwipeNavigation,
  pagerState,
  useSelection,
  CollectionView,
  AsyncBoundary,
  DockGroup,
  ActionBar,
  Slider,
  LayoutGroup,
  TransitionImage,
  RadioGroup,
} from "@davekilljoy/plyui/react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat1,
  Heart,
  Shuffle,
  Volume2,
  VolumeX,
  AudioLines,
  Headphones,
} from "lucide-react";
import tracks from "./tracks.json";
import "./music.css";
const images = tracks.map((t) => ({
  src: "assets/" + t.id + ".svg",
  alt: t.album + " cover",
}));
const time = (n: number) => "0:" + String(Math.floor(n)).padStart(2, "0");
export default function Music() {
  const [index, select] = useState(0),
    [playing, play] = useState(false),
    [pos, seek] = useState(10),
    [volume, level] = useState(72),
    [repeat, loop] = useState(false),
    [shuffle, mix] = useState(false),
    [view, filter] = useState("Queue"),
    favorites = useSelection(
      tracks.map((_, i) => i),
      { initial: [0, 3] },
    ),
    [error, fail] = useState(false);
  const ref = useRef<HTMLAudioElement>(null);
  const t = tracks[index];
  const attempt = useRef(0);
  const start = () => {
    const token = ++attempt.current;
    fail(false);
    ref.current!.play().catch((e) => {
      if (attempt.current === token && e.name !== "AbortError") fail(true);
    });
  };
  const load = (i: number) => {
    const a = ref.current!;
    select(i);
    seek(0);
    a.src = "assets/" + tracks[i].id + ".wav";
    start();
  };
  const skip = (d: number) =>
    load(
      pagerState(index, tracks.length, true).next(
        d *
          (shuffle
            ? 1 + Math.floor(Math.random() * Math.max(1, tracks.length - 1))
            : 1),
      ),
    );
  const sleeve = useSwipeNavigation<HTMLDivElement>(skip);
  const adjust = (v: number) => {
    level(v);
    ref.current!.volume = v / 100;
  };
  const list = tracks
    .map((_, i) => i)
    .filter((i) => view === "Queue" || favorites.has(i));
  return (
    <main className="still">
      <audio
        ref={ref}
        src={"assets/" + t.id + ".wav"}
        onLoadedMetadata={(e) => {
          e.currentTarget.volume = volume / 100;
          if (pos) e.currentTarget.currentTime = pos;
        }}
        onTimeUpdate={(e) => seek(e.currentTarget.currentTime)}
        onPlay={() => play(true)}
        onPause={() => play(false)}
        onEnded={() => (repeat ? load(index) : skip(1))}
        onError={() => fail(true)}
      />
      <header className="line">
        <div className="line grow">
          <AudioLines />
          Still
        </div>
        <div className="line muted">
          <Headphones /> <span>Local previews</span>
        </div>
      </header>
      <section className="deck">
        <div ref={sleeve} className="sleeve">
          <TransitionImage images={images} index={index} effect="flute" />
          <div className="line muted">
            <span className="grow">
              {t.album} &nbsp; / &nbsp; {t.artist}
            </span>
            0{index + 1} &nbsp; — &nbsp; 05
          </div>
        </div>
        <div className="transport">
          <div className="line">
            <ContentTransition
              className="grow"
              contentKey={t.id}
              preset="crossfade"
            >
              <div className="cap">{playing ? "Now playing" : "On deck"}</div>
              <h1>{t.title}</h1>
              <p>{t.artist}</p>
            </ContentTransition>
            <ToggleAction
              pressed={favorites.has(index)}
              aria-label="Favorite track"
              onChange={() => favorites.toggle(index)}
            >
              <Heart fill={favorites.has(index) ? "currentColor" : "none"} />
            </ToggleAction>
          </div>
          <div className="seek num">
            <Slider
              label="Seek in seconds"
              value={Math.floor(pos)}
              max={t.seconds}
              onChange={(v) => {
                ref.current!.currentTime = v;
                seek(v);
              }}
            />
            <div className="line muted">
              <span className="grow">{time(pos)}</span>
              {time(t.seconds)}
            </div>
          </div>
          <DockGroup label="Playback controls" className="line controls">
            <Button
              kind="quiet"
              data-icon
              aria-label="Shuffle"
              aria-pressed={shuffle}
              onClick={() => mix(!shuffle)}
            >
              <Shuffle />
            </Button>
            <ActionBar label="Transport" className="transport-keys">
              <Button
                kind="quiet"
                data-icon
                aria-label="Previous track"
                onClick={() => skip(-1)}
              >
                <SkipBack fill="currentColor" />
              </Button>
              <Button
                kind="solid"
                size="lg"
                data-icon
                className="play"
                effect="silk"
                aria-label={playing ? "Pause" : "Play"}
                onClick={() => (playing ? ref.current!.pause() : start())}
              >
                {playing ? (
                  <Pause fill="currentColor" />
                ) : (
                  <Play fill="currentColor" />
                )}
              </Button>
              <Button
                kind="quiet"
                data-icon
                aria-label="Next track"
                onClick={() => skip(1)}
              >
                <SkipForward fill="currentColor" />
              </Button>
            </ActionBar>
            <Button
              kind="quiet"
              data-icon
              aria-pressed={repeat}
              aria-label="Repeat track"
              onClick={() => loop(!repeat)}
            >
              <Repeat1 />
            </Button>
          </DockGroup>
          <AsyncBoundary
            error={error && "Audio unavailable."}
            retry={() => load(index)}
          />
          <div className="line queue">
            <RadioGroup
              size="sm"
              segmented
              label="Tracks"
              options={["Queue", "Favorites"]}
              value={view}
              onChange={filter}
            />
            <div className="line volume">
              <Button
                data-icon
                kind="quiet"
                aria-label={volume ? "Mute" : "Unmute"}
                onClick={() => adjust(volume ? 0 : 72)}
              >
                {volume ? <Volume2 /> : <VolumeX />}
              </Button>
              <Slider label="Volume" value={volume} onChange={adjust} />
            </div>
          </div>
          <LayoutGroup>
            <div>
              <CollectionView
                count={list.length}
                empty="Tap a heart to save a track."
                emptyAction={
                  <Button onClick={() => filter("Queue")}>Browse queue</Button>
                }
              >
                {list.map((i) => (
                  <button
                    className="line song"
                    data-ply-layout={"track-" + i}
                    key={i}
                    aria-current={index === i}
                    onClick={() => load(i)}
                  >
                    <span className="num">
                      {index === i ? <AudioLines /> : "0" + (i + 1)}
                    </span>
                    <img alt="" src={images[i].src} />
                    <span className="grow">
                      {tracks[i].title}
                      <small>{tracks[i].artist}</small>
                    </span>
                    <small className="num">{time(tracks[i].seconds)}</small>
                  </button>
                ))}
              </CollectionView>
            </div>
          </LayoutGroup>
        </div>
      </section>
      <footer className="muted">
        Album art and titles for illustration. Listen to original synth sketches
        by Ply.
      </footer>
    </main>
  );
}
