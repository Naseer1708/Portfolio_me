import "./cinematic-cliff.css";

export default function CinematicCliff() {
  return (
    <div className="cinematic-landscape" aria-hidden="true">
      {/* Distant sky, mountains and dim horizon */}
      <div className="landscape-background" />

      {/* Rocky foreground */}
      <div className="landscape-cliff" />
    </div>
  );
}