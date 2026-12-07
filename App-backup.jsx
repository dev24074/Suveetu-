import { useState, useEffect } from "react";
import axios from "axios";
import {
  ArrowDownRight,
  ArrowUpRight,
  Play,
  Heart,
  Search,
  Menu,
  X,
  Camera,
  Sparkles,
  Plus,
} from "lucide-react";
import "./App.css";


const categories = ["All", "Lifestyle", "Travel", "Aesthetic"];

function App() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [liked, setLiked] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reels, setReels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

useEffect(() => {
  const fetchReels = async () => {
    try {
      const response = await axios.get(
        "http://127.0.0.1:8000/api/reels"
      );
      setReels(response.data);
    } catch (err) {
      console.error("Failed to fetch Suveetu reels:", err);
      setError("Couldn't load the feed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  fetchReels();
}, []);
  const visibleReels = reels.filter((reel) => {
    const matchesCategory =
      activeCategory === "All" || reel.category === activeCategory;
    const matchesSearch =
      `${reel.title} ${reel.category} ${reel.creator}`
        .toLowerCase()
        .includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  const toggleLike = (id) => {
    setLiked((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  return (
    <main className="site-shell">
      <div className="announcement">
        <span className="announcement-dot" />
        YOUR DAILY DOSE OF SOMETHING DIFFERENT
        <ArrowUpRight size={13} />
      </div>

      <header className="navbar">
        <a href="#home" className="brand" aria-label="Suveetu home">
          suveetu<span className="brand-dot">.</span>
        </a>

        <nav className={menuOpen ? "nav-links nav-open" : "nav-links"}>
          <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
          <a href="#explore" onClick={() => setMenuOpen(false)}>Explore</a>
          <a href="#about" onClick={() => setMenuOpen(false)}>Our story</a>
        </nav>

        <div className="nav-actions">
          <a
            className="instagram-link"
            href="https://www.instagram.com/"
            target="_blank"
            rel="noreferrer"
            aria-label="Visit Instagram"
          >
            <Camera size={17} />
          </a>
          <a className="nav-cta" href="#explore">
            Discover <ArrowUpRight size={15} />
          </a>
        </div>

        <button
          className="mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

      <section className="hero" id="home">
        <div className="hero-copy">
          <div className="eyebrow">
            <Sparkles size={14} />
            A LITTLE WORLD OF OUR OWN
          </div>

          <h1>
            Life looks
            <br />
            better in <span>frames.</span>
          </h1>

          <p className="hero-description">
            Stories worth stopping for. Places worth dreaming about.
            Little moments that stay with you long after the scroll.
          </p>

          <div className="hero-actions">
            <a href="#explore" className="button-primary">
              Explore the feed <ArrowDownRight size={17} />
            </a>
            <span className="hero-note">
              <span className="live-dot" /> MADE TO BE FELT
            </span>
          </div>

          <div className="hero-stats">
            <div>
              <strong>01<span>/</span>∞</strong>
              <small>Stories to discover</small>
            </div>
            <div className="stats-divider" />
            <div>
              <strong>100<span>%</span></strong>
              <small>Good energy only</small>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-image-wrap">
            <img
              src="https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1200&q=90"
              alt="Golden sunlight over a peaceful landscape"
              className="hero-image"
            />
            <div className="image-grain" />
            <div className="hero-image-top">
              <span>SUVEETU JOURNAL</span>
              <span>NO. 001</span>
            </div>
            <div className="hero-image-bottom">
              <span>Somewhere between here and a dream.</span>
              <span className="round-arrow"><ArrowUpRight size={20} /></span>
            </div>
          </div>
          <div className="floating-label">
            <span className="floating-sparkle">✳</span>
            <span>STAY A LITTLE<br />LONGER.</span>
          </div>
          <div className="vertical-caption">COLLECT MOMENTS, NOT THINGS — EST. 2026</div>
        </div>

        <div className="hero-index">SCROLL TO FEEL SOMETHING <span>↓</span></div>
      </section>

      <section className="feed-section" id="explore">
        <div className="section-topline">
          <span>THE GOOD STUFF, ALL IN ONE PLACE</span>
          <span>VOL. 01 — 2026</span>
        </div>

        <div className="feed-heading">
          <div>
            <span className="eyebrow section-eyebrow">YOUR NEXT FAVOURITE THING</span>
            <h2>Made for the <em>scroll.</em></h2>
          </div>
          <p>
            Curated moments, creative minds, and little
            corners of the internet worth finding.
          </p>
        </div>

        <div className="feed-controls">
          <div className="category-tabs">
            {categories.map((category) => (
              <button
                key={category}
                className={activeCategory === category ? "category active" : "category"}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <label className="search-box">
            <Search size={16} />
            <input
              type="search"
              placeholder="Find your vibe..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>

        {loading && <p>Loading the Suveetu feed...</p>}
        
        {error && <p role="alert">{error}</p>}
        <div className="reels-grid">
          {visibleReels.map((reel, index) => (
            <article
              className={`reel-card ${reel.tall ? "reel-tall" : ""}`}
              key={reel.id}
              style={{ "--card-index": index }}
            >
              <div className="reel-image-wrap">
                <img
                src={reel.image_url}
                alt={reel.title}
                loading="lazy"
                />
                <div className="reel-overlay" />
                <span className="reel-category">{reel.category}</span>
                <button
                  className={`like-button ${liked.includes(reel.id) ? "is-liked" : ""}`}
                  onClick={() => toggleLike(reel.id)}
                  aria-label={liked.includes(reel.id) ? "Unlike reel" : "Like reel"}
                >
                  <Heart size={18} fill={liked.includes(reel.id) ? "currentColor" : "none"} />
                </button>
                <div className="reel-card-bottom">
                  <span className="reel-creator">{reel.creator}</span>
                  <h3>{reel.title}</h3>
                  <div className="reel-meta">
                    <span><Play size={12} fill="currentColor" /> {reel.views.toLocaleString()} views</span>
                    <span className="reel-arrow"><ArrowUpRight size={17} /></span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        {visibleReels.length === 0 && (
          <div className="empty-state">
            <Search size={25} />
            <h3>No moments found.</h3>
            <p>Try another search or explore a different category.</p>
            <button
              className="button-primary"
              onClick={() => {
                setSearch("");
                setActiveCategory("All");
              }}
            >
              Reset filters
            </button>
          </div>
        )}

        <div className="feed-footer">
          <span>THAT'S A LITTLE TASTE OF SUVEETU.</span>
          <a href="#about">THERE'S MORE TO COME <ArrowUpRight size={14} /></a>
        </div>
      </section>

      <section className="manifesto" id="about">
        <span className="eyebrow"><Plus size={14} /> A NOTE FROM US</span>
        <h2>
          Less noise.
          <br />
          More <em>feeling.</em>
        </h2>
        <p>
          The internet is a big place. We're here to make your little
          corner of it feel a bit more inspiring, a bit more human,
          and a whole lot more you.
        </p>
        <a href="#explore" className="manifesto-link">
          STICK AROUND <ArrowUpRight size={16} />
        </a>
        <span className="manifesto-symbol">s.</span>
      </section>

      <footer className="footer">
        <a href="#home" className="brand">suveetu<span className="brand-dot">.</span></a>
        <span>MADE WITH FEELING. © 2026 SUVEETU.</span>
        <a href="#home" className="back-top">BACK TO TOP ↑</a>
      </footer>
    </main>
  );
}

export default App;
