export default function VideoPlayer({ url, close }: { url: string; close: () => void }) {
  return (
    <section>
      <header>
        <h2>Video player</h2>
        <button onClick={close}>Close</button>
      </header>
      <iframe
        title="Video player"
        src={url}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        style={{ width: "100%", aspectRatio: "16/9", border: 0 }}
      />
    </section>
  );
}
