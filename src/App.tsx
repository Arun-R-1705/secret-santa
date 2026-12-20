import { useEffect, useState } from "react";
import "./App.css";
import type { User, Group } from "./store";
import { getSession, login, logout, register, createGroup, joinGroup, myGroups, startDraw, getUserByEmail, saveWishlist, saveWishlistImage, saveWishlistLink, getMySantaDetails, updateEventDate } from "./store";
import Landing from "./Landing";


function Auth({ onDone, initialMode, onBack }: {
  onDone: (u: User) => void;
  initialMode: "login" | "register";
  onBack: () => void;
}) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");

    if (mode === "register") {
      const err = await register(name, email, password);
      if (err) return setError(err);
    }

    const res = await login(email, password);
    if (!res.user) return setError(res.error ?? "Login failed");

    onDone(res.user);
  };

  return (
    <div className="christmas-auth">
      <div className="auth-snow">❄</div>

      <button className="auth-home" onClick={onBack}>
        ← Home
      </button>

      <div className="auth-card">
        <div className="auth-icon">🎅</div>

        <p className="auth-welcome">WELCOME TO CHRISTMAS</p>

        <h2>
          {mode === "login" ? "Welcome Back!" : "Join the Celebration"}
        </h2>

        <p className="auth-description">
          {mode === "login"
            ? "Sign in and discover your Secret Santa."
            : "Create your account and spread Christmas joy."}
        </p>

        {mode === "register" && (
          <input
            placeholder="Your Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}

        <input
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p className="auth-error">{error}</p>}

        <button className="auth-submit" onClick={submit}>
          {mode === "login" ? "Login →" : "Create Account →"}
        </button>

        <p className="auth-switch">
          {mode === "login"
            ? "New here? "
            : "Already have an account? "}

          <span
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError("");
            }}
          >
            {mode === "login" ? "Register" : "Login"}
          </span>
        </p>

        <div className="auth-footer">✨ Merry Christmas ✨</div>
      </div>
    </div>
  );
}




function Dashboard({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [refresh, setRefresh] = useState(0);
  const [gName, setGName] = useState("");
  const [budget, setBudget] = useState(500);
  const [eventDate, setEventDate] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [revealedGroups, setRevealedGroups] = useState<string[]>([]);
  const [openingGroups, setOpeningGroups] = useState<string[]>([]);

useEffect(() => {
  const timer = setInterval(() => {
    setCurrentTime(Date.now());
  }, 1000);

  return () => clearInterval(timer);
}, []);
  const [wishlistText, setWishlistText] = useState("");
  const [wishlistImages, setWishlistImages] = useState<string[]>([]);
  const [wishlistLink, setWishlistLink] = useState("");
  const [selectedGroupCode, setSelectedGroupCode] = useState("");
  

  
const [groups, setGroups] = useState<Group[]>([]);
const [santaDetails, setSantaDetails] = useState<
  Record<string, Awaited<ReturnType<typeof getMySantaDetails>>>
>({});

useEffect(() => {
  let active = true;

  myGroups(user.email)
    .then((data) => {
      if (active) setGroups(data);
    })
    .catch((error) => {
      console.error("Groups loading error:", error);
    });

  return () => {
    active = false;
  };
}, [user.email, refresh]);
useEffect(() => {
  let active = true;

  const loadSantaDetails = async () => {
    const results = await Promise.all(
      groups.map(async (g) => [
        g.code,
        await getMySantaDetails(g.code, user.email)
      ] as const)
    );

    if (active) {
      setSantaDetails(Object.fromEntries(results));
    }
  };

  if (groups.length > 0) {
    loadSantaDetails();
  } else {
    setSantaDetails({});
  }

  return () => {
    active = false;
  };
}, [groups, user.email]);

  const totalMembers = groups.reduce((sum, g) => sum + g.members.length, 0);
  const totalBudget = groups.reduce((sum, g) => sum + g.budget, 0);
  const completedDraws = groups.filter((g) => g.assignments).length;
  const pendingDraws = groups.length - completedDraws;
  const drawPercentage =
  groups.length === 0
    ? 0
    : Math.round((completedDraws / groups.length) * 100);
  const getCountdown = (date: string) => {
  const [year, month, day] = date.split("-").map(Number);
  const target = new Date(year, month - 1, day).getTime();
  const diff = target - currentTime;

  if (diff <= 0) return null;

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
};

  
const create = async () => {
  if (!gName.trim()) return setMsg("Group பெயர் கொடுங்கள்");
  if (budget <= 0) return setMsg("சரியான Budget கொடுங்கள்");
  if (!eventDate) return setMsg("Event Date தேர்வு செய்யுங்கள்");

  try {
    const g = await createGroup(
      gName.trim(),
      budget,
      user.email,
user.name,
eventDate
    );

    setGName("");
    setBudget(500);
    setEventDate("");

    setMsg(`Group உருவாகிவிட்டது! Code: ${g.code}`);

    setRefresh((n) => n + 1);
    setActiveTab("My Groups");
  } catch (error) {
    console.error(error);
    setMsg("Group உருவாக்க முடியவில்லை. Firebase Rules சரிபார்க்கவும்.");
  }
};

  
const join = async () => {
  if (!code.trim()) return setMsg("Group Code கொடுங்கள்");

  const err = await joinGroup(
  code.trim(),
  user.email,
  user.name
);

  setMsg(err ?? "Group-ல் Join ஆகிவிட்டீர்கள்!");

  if (!err) {
    setCode("");
    setRefresh((n) => n + 1);
    setActiveTab("My Groups");
  }
};

 const draw = async (groupCode: string) => {
  const err = await startDraw(groupCode, user.email);

  setMsg(err ?? "🎉 Secret Santa Draw completed!");

  setRefresh((n) => n + 1);
};

  const menuItems = [
    { name: "Dashboard", icon: "⌂" },
    { name: "Analytics", icon: "📊" },
    { name: "My Groups", icon: "🎁" },
    { name: "My Wishlist", icon: "💝" },
    { name: "My Secret Santa", icon: "🎅" },
    { name: "Create Group", icon: "+" },
    { name: "Join Group", icon: "↗" },
  ];

  return (
    <div className="santa-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-icon">🎅</span>
          <div>
            <h2>Secret Santa</h2>
            <small>Christmas Celebration</small>
          </div>
        </div>

        <p className="sidebar-label">MENU</p>

        <nav className="sidebar-nav">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={`sidebar-link ${activeTab === item.name ? "active" : ""}`}
              onClick={() => {
                setActiveTab(item.name);
                setMsg("");
              }}
            >
              <span className="sidebar-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="user-info">
              <b>{user.name}</b>
              <small>Member</small>
            </div>
          </div>

          <button className="sidebar-logout" onClick={onLogout}>
            ↪ Logout
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="topbar">
          <div>
            <p className="topbar-label">SECRET SANTA / {activeTab.toUpperCase()}</p>
            <h2>{activeTab}</h2>
          </div>
          <div className="topbar-right">
            <span>🎄</span>
            <span className="topbar-greeting">Merry Christmas!</span>
          </div>
        </header>

        {msg && <div className="dashboard-message">{msg}</div>}

       {activeTab === "Dashboard" && ( 
          <>
            <section className="welcome-banner">
              <div>
                <p>YOUR CHRISTMAS CELEBRATION</p>
                <h1>Welcome back, {user.name}! 🎅</h1>
                <span>Make memories, share gifts and spread happiness.</span>
              </div>
              <div className="welcome-decoration">🎁</div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <span>🎄</span>
                <p>Total Groups</p>
                <h2>{groups.length}</h2>
              </div>
              <div className="stat-card">
                <span>👥</span>
                <p>Total Members</p>
                <h2>{totalMembers}</h2>
              </div>
              <div className="stat-card">
                <span>💰</span>
                <p>Total Group Budget</p>
                <h2>₹{totalBudget}</h2>
              </div>
              
            </section>
          <section className="countdown-section">
  <h2>🎄 Christmas Countdown 🎁</h2>
<p className="countdown-subtitle">
  ✨ The magic of Christmas is getting closer!
</p>

  <div className="countdown-grid">
    {groups.map((group) => {
      if (!group.eventDate) return null;

      const time = getCountdown(group.eventDate);

      return (
        <div className="countdown-card" key={group.code}>
          <h3>{group.name}</h3>

          {time ? (
            <div className="countdown-timer">
              <div><strong>{time.days}</strong><span>Days</span></div>
              <div><strong>{time.hours}</strong><span>Hours</span></div>
              <div><strong>{time.minutes}</strong><span>Minutes</span></div>
              <div><strong>{time.seconds}</strong><span>Seconds</span></div>
            </div>
          ) : (
            <p>🎉 Event day reached!</p>
          )}
        </div>
      );
    })}
  </div>
</section>
            <section className="quick-actions">
              <div className="section-heading">
                <h3>Quick Actions</h3>
                <p>Start your Secret Santa celebration</p>
              </div>

              <div className="action-grid">
                <button
                  className="action-card"
                  onClick={() => { setActiveTab("Create Group"); setMsg(""); }}
                >
                  <span>🎁</span>
                  <h3>Create a Group</h3>
                  <p>Start a new gift exchange</p>
                  <b>Get Started →</b>
                </button>

                <button
                  className="action-card"
                  onClick={() => { setActiveTab("Join Group"); setMsg(""); }}
                >
                  <span>🎄</span>
                  <h3>Join a Group</h3>
                  <p>Enter your invitation code</p>
                  <b>Join Now →</b>
                </button>
              </div>
            </section>

            <section className="groups-section">
              <div className="section-heading">
                <h3>Recent Groups</h3>
                <button onClick={() => setActiveTab("My Groups")}>View All →</button>
              </div>

              {groups.length === 0 ? (
                <p className="empty-groups">
                  No groups yet. Create your first Secret Santa group!
                </p>
              ) : (
                <div className="group-list">
                  {groups.slice(0, 3).map((g) => (
                    <div className="group-item" key={g.code}>
                      <h4>🎁 {g.name}</h4>
                      <p>Budget: ₹{g.budget}</p>
                      <p>Code: <b>{g.code}</b></p>
                      <p>Members: {g.members.length}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
        {activeTab === "Analytics" && (
  <section className="analytics-section">
    <h2>📊 Group Analytics</h2>
    <p>Overview of your Secret Santa activities</p>

    <div className="stats-grid">
      <div className="stat-card">
        <span>🎄</span>
        <p>Total Groups</p>
        <h2>{groups.length}</h2>
      </div>

      <div className="stat-card">
        <span>👥</span>
        <p>Total Members</p>
        <h2>{totalMembers}</h2>
      </div>

      <div className="stat-card">
        <span>💰</span>
        <p>Total Budget</p>
        <h2>₹{totalBudget}</h2>
      </div>

      <div className="stat-card">
        <span>✅</span>
        <p>Completed Draws</p>
        <h2>{completedDraws}</h2>
      </div>

      <div className="stat-card">
        <span>⏳</span>
        <p>Pending Draws</p>
        <h2>{pendingDraws}</h2>
      </div>
      <div className="stat-card">
        <span>📈</span>
        <p>Draw Completion</p>
        <h2>{drawPercentage}%</h2>
        <div className="progress-bar">
  <div
    className="progress-fill"
    style={{ width: `${drawPercentage}%` }}
  />
</div>
        </div>
        <div className="budget-breakdown">
  <h3>💰 Group Budget Breakdown</h3>

  {groups.length === 0 ? (
    <p>No groups available</p>
  ) : (
    groups.map((group) => (
      <div className="budget-item" key={group.code}>
        <div className="budget-info">
          <span>{group.name}</span>
          <strong>₹{group.budget}</strong>
        </div>

        <div className="budget-track">
          <div
            className="budget-fill"
            style={{
              width: `${totalBudget > 0 ? (group.budget / totalBudget) * 100 : 0}%`
            }}
          />
        </div>
      </div>
    ))
  )}
</div>
    <div className="members-overview">
  <h3>👥 Group Members Overview</h3>

  {groups.length === 0 ? (
    <p>No groups available</p>
  ) : (
    <div className="pie-layout">
      <div
  className="pie-chart"
  style={{
    background: `conic-gradient(${groups.reduce((acc, group, index) => {
      const colors = ["#d6b66b", "#ecfa55", "#61ec57", "#398b70", "#3d4bc9"];
      const percentage = totalMembers > 0
        ? (group.members.length / totalMembers) * 100
        : 0;
      const start = acc.total;
      const end = start + percentage;
      acc.parts.push(`${colors[index % colors.length]} ${start}% ${end}%`);
      acc.total = end;
      return acc;
    }, { total: 0, parts: [] as string[] }).parts.join(", ")})`,
  }}
>
  <div className="pie-center">
    <strong>
      {selectedGroup
        ? groups.find((g) => g.code === selectedGroup)?.members.length
        : totalMembers}
    </strong>
    <span>
      {selectedGroup
        ? groups.find((g) => g.code === selectedGroup)?.name
        : "Total Members"}
    </span>
  </div>
</div>

      <div className="pie-legend">
        {groups.map((group, index) => {
          const colors = ["#d6b66b", "#ecfa55", "#61ec57", "#398b70", "#3d4bc9"];
          const percentage = totalMembers > 0
            ? Math.round((group.members.length / totalMembers) * 100)
            : 0;

          return (
            <div
            className="pie-legend-item"
            key={group.code}
            onMouseEnter={() => setSelectedGroup(group.code)}
            onMouseLeave={() => setSelectedGroup(null)}
            >
              <span
                className="pie-dot"
                style={{ background: colors[index % colors.length] }}
              />
              <span>{group.name}</span>
              <strong>{group.members.length} ({percentage}%)</strong>
            </div>
          );
        })}
      </div>
    </div>
  )}
</div>
</div>
  </section>
)}
       {activeTab === "My Groups" && (
  <section className="groups-section">
    <div className="section-heading">
      <div>
        <h3>My Groups 🎁</h3>
        <p>All your Secret Santa groups</p>
      </div>
      <button onClick={() => setActiveTab("Create Group")}>
        + Create Group
      </button>
    </div>

    {groups.length === 0 ? (
      <p className="empty-groups">
        No groups yet. Create your first group!
      </p>
    ) : (
      <div className="group-list">
        {groups.map((g) => (
          <div className="group-item" key={g.code}>
            <h4>🎁 {g.name}</h4>
            <p>Budget: ₹{g.budget}</p>
            <p>Group Code: <b>{g.code}</b></p>
            <p>Members: {g.members.length}</p>

            {g.admin === user.email && (
              <span>👑 Group Admin</span>
            )}

            {g.admin === user.email && !g.assignments && (
              <button onClick={() => draw(g.code)}>
                🎁 Start Secret Santa Draw
              </button>
            )}

            {g.assignments && g.assignments[user.email] && (
              <div className="draw-result">
                <h4>🎉 Your Secret Santa</h4>
                <p>You are giving a gift to:</p>
                <h2>
                  🎁 {getUserByEmail(g.assignments[user.email])?.name ?? "Member"}
                </h2>
                <p>Gift Budget: ₹{g.budget}</p>
                <span>✨ Draw Completed</span>
              </div>
            )}
          </div>
        ))}
      </div>
    )}
  </section>
)}
        {activeTab === "Create Group" && (
          <section className="form-panel">
            <span className="form-emoji">🎁</span>
            <h2>Create New Group</h2>
            <p>Invite your friends and family for a fun gift exchange.</p>

            <label>Group Name</label>
            <input
              placeholder="Example: College Friends"
              value={gName}
              onChange={(e) => setGName(e.target.value)}
            />

            <label>Gift Budget (₹)</label>
            <label>Christmas Event Date</label>
<input
  type="date"
  value={eventDate}
  min={new Date().toISOString().split("T")[0]}
  onChange={(e) => setEventDate(e.target.value)}
/>
            <input
              type="number"
              min="1"
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
            />

            <button onClick={create}>+ Create Group</button>
          </section>
        )}
        {activeTab === "My Wishlist" && (
  <section className="form-panel">
    <span className="form-emoji">💝</span>
    <h2>My Wishlist</h2>
    <p>Tell your Secret Santa what gifts you would love!</p>

    <label>Select Group</label>
    <select
      value={selectedGroupCode}
      onChange={(e) => {
  setSelectedGroupCode(e.target.value);
  const group = groups.find((g) => g.code === e.target.value);

  setWishlistText(group?.wishlists?.[user.email] ?? "");
  setWishlistImages(group?.wishlistImages?.[user.email] ?? []);
  setWishlistLink(group?.wishlistLinks?.[user.email] ?? "");
}}
    >
      <option value="">Choose a Group</option>
      {groups.map((g) => (
        <option key={g.code} value={g.code}>
          {g.name}
        </option>
      ))}
    </select>

    <label>Your Gift Preferences</label>
    <label>Upload Gift Images (Maximum 5)</label>

<input
  type="file"
  accept="image/*"
  multiple
  onChange={async (e) => {
    const files = Array.from(e.target.files ?? []).slice(0, 5);

    const images = await Promise.all(
      files.map(
        (file) =>
          new Promise<string>((resolve) => {
            const reader = new FileReader();

            reader.onload = () => {
              resolve(reader.result as string);
            };

            reader.readAsDataURL(file);
          })
      )
    );

    setWishlistImages(images);
  }}
/>



<div className="wishlist-image-preview">
  {wishlistImages.map((image, index) => (
    <div className="wishlist-image-item" key={index}>
      <img src={image} alt={`Gift ${index + 1}`} />

      <button
        type="button"
        className="remove-image-btn"
        onClick={() => {
          setWishlistImages((prev) =>
            prev.filter((_, i) => i !== index)
          );
        }}
      >
        ✕
      </button>
    </div>
  ))}
</div>
    <textarea
      placeholder="Example: Books, headphones, chocolates..."
      value={wishlistText}
      onChange={(e) => setWishlistText(e.target.value)}
      rows={5}
    />
    <label>🔗 Gift Product Link</label>
<input
  type="url"
  placeholder="Paste Amazon / Flipkart product link"
  value={wishlistLink}
  onChange={(e) => setWishlistLink(e.target.value)}
/>

    <button
  onClick={async () => {
    if (!selectedGroupCode) {
      setMsg("Please select a group");
      return;
    }

    setMsg("Saving wishlist...");

    const err = await saveWishlist(
      selectedGroupCode,
      user.email,
      wishlistText
    );

    if (err) {
      setMsg(err);
      return;
    }

    const imageErr = await saveWishlistImage(
      selectedGroupCode,
      user.email,
      wishlistImages
    );

    if (imageErr) {
      setMsg(imageErr);
      return;
    }

    const linkErr = await saveWishlistLink(
      selectedGroupCode,
      user.email,
      wishlistLink
    );

    if (linkErr) {
      setMsg(linkErr);
      return;
    }

    setMsg("💝 Wishlist saved successfully!");
    setRefresh((n) => n + 1);
  }}
>
  💾 Save Wishlist
</button>
  </section>
)}
{activeTab === "My Secret Santa" && (
  <section className="groups-section">
    <div className="section-heading">
      <div>
        <h3>🎅 My Secret Santa</h3>
        <p>Discover who you are giving a gift to!</p>
      </div>
    </div>

    {groups.length === 0 ? (
      <p className="empty-groups">Join a group first!</p>
    ) : (
      <div className="group-list">
        {groups.map((g) => {
          const santa = santaDetails[g.code];

          return (
            <div className="group-item" key={g.code}>
              <h3>🎁 {g.name}</h3>

             {santa === undefined ? (
  <p>Loading...</p>
) : !santa ? (
  <p>Draw இன்னும் தொடங்கவில்லை.</p>
) : (
                <div className="draw-result">
                  {!revealedGroups.includes(g.code) ? (
                    <div className={`gift-reveal ${openingGroups.includes(g.code) ? "opening" : ""}`}>
                      <div
  className="gift-box"
  onClick={() => {
    if (!openingGroups.includes(g.code)) {
      setOpeningGroups((prev) => [...prev, g.code]);

      setTimeout(() => {
        setRevealedGroups((prev) => [...prev, g.code]);
      }, 1000);
    }
  }}
>
  <div className="gift-lid"></div>
  <div className="gift-ribbon"></div>
  <div className="gift-body">🎁</div>
  <div className="gift-sparkles">✨ ✨ ✨</div>
</div>

                      <h3>Your Secret Santa Surprise!</h3>
                      <p>A special gift is waiting for you.</p>

                      <button
                        className="reveal-btn"
                        onClick={() => {
  if (!openingGroups.includes(g.code)) {
    setOpeningGroups((prev) => [...prev, g.code]);

    setTimeout(() => {
      setRevealedGroups((prev) => [...prev, g.code]);
    }, 1000);
  }
}}
                      >
                        🎁 Click to Reveal
                      </button>
                    </div>
                  ) : (
                    <div className="reveal-message">
                      <h2>🎉 Surprise!</h2>
                      <h4>You are Secret Santa for</h4>
                      <h2>🎅 {santa.recipientName}</h2>

                      <p>Gift Budget: ₹{santa.budget}</p>

                      <h4>💝 Their Wishlist</h4>
<p>{santa.wishlist}</p>
{santa.wishlistLink && (
  <a
    href={santa.wishlistLink}
    target="_blank"
    rel="noopener noreferrer"
    className="wishlist-product-link"
  >
    🔗 View Gift Product
  </a>
)}

{santa.wishlistImages.length > 0 && (
  <div className="wishlist-image-preview">
    {santa.wishlistImages.map((image, index) => (
      <img
        key={index}
        src={image}
        alt={`Wishlist gift ${index + 1}`}
      />
    ))}
  </div>
)}

                      <span>✨ Draw Completed</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    )}
  </section>
)}
        {activeTab === "Join Group" && (
          <section className="form-panel">
            <span className="form-emoji">🎄</span>
            <h2>Join a Group</h2>
            <p>Enter the invitation code shared by your friend.</p>

            <label>Invitation Code</label>
            <input
              placeholder="Enter Group Code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />

            <button onClick={join}>Join Group →</button>
          </section>
        )}
      </main>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(getSession());
  const [view, setView] = useState<"home" | "login" | "register">("home");

  if (!user && view === "home") {
    return (
      <Landing
        onLogin={() => setView("login")}
        onJoin={() => setView("register")}
        onCreate={() => setView("register")}
      />
    );
  }

  return (
  <main className="app-page">
    <div className="auth-container">
      <h1 className="app-heading">Secret Santa 🎁</h1>
      {user ? (
        <Dashboard user={user} onLogout={() => { logout(); setUser(null); setView("home"); }} />
      ) : (
        <Auth
          key={view}
          initialMode={view === "register" ? "register" : "login"}
          onBack={() => setView("home")}
          onDone={(u) => { setUser(u); setView("home"); }}
        />
      )}
    </div>
  </main>
);
}