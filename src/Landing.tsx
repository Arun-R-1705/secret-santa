import "./Landing.css";

type Props = { onLogin: () => void; onJoin: () => void; onCreate: () => void };

export default function Landing({ onLogin, onJoin, onCreate }: Props) {
  const flakes = Array.from({ length: 30 }, (_, i) => i);
  return (
    <div className="hero">
      {flakes.map((i) => (
        <span
          key={i}
          className="flake"
          style={{
            left: `${(i * 37) % 100}%`,
            width: 4 + (i % 4) * 2,
            height: 4 + (i % 4) * 2,
            animationDelay: `${(i * 0.7) % 8}s`,
            animationDuration: `${6 + (i % 5) * 2}s`,
          }}
        />
      ))}

      <header className="nav">
        <div className="logo">My Santa</div>
        <div className="nav-btns">
          <button className="ghost" onClick={onLogin}>Log in</button>
          <button className="solid" onClick={onJoin}>Join</button>
        </div>
      </header>

      <h1 className="title">Secret Santa</h1>
      <div className="santa" role="img" aria-label="Santa">🎅</div>
      <div className="gift-badge">Gift ideas</div>

      <div className="side">
        <h2>Invite friends<br />and family</h2>
        <p>
          to join a fun and simple way to exchange gifts, making every
          celebration more joyful and memorable.
        </p>
        <button className="link" onClick={onJoin}>Invite friends</button>
      </div>

      <button className="cta" onClick={onCreate}>Create Secret Santa</button>
    </div>
  );
}