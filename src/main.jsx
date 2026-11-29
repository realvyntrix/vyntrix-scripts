import { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { siteConfig, videos } from './config';
import './styles.css';

function Icon({ name, size = 18, strokeWidth = 1.8 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  const icons = {
    arrow: <><path d="M5 12h13" /><path d="m13 6 6 6-6 6" /></>,
    arrowUp: <><path d="M5 12h13" /><path d="m13 6 6 6-6 6" /></>,
    search: <><circle cx="11" cy="11" r="6.8" /><path d="m16.2 16.2 4.2 4.2" /></>,
    play: <path d="m9 6 9 6-9 6V6Z" fill="currentColor" stroke="none" />,
    chevron: <path d="m7 9 5 5 5-5" />,
    external: <><path d="M14 4h6v6" /><path d="m20 4-9 9" /><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" /></>,
    spark: <><path d="m12 2 1.4 6.6L20 10l-6.6 1.4L12 18l-1.4-6.6L4 10l6.6-1.4L12 2Z" /><path d="m19 16 .6 2.4L22 19l-2.4.6L19 22l-.6-2.4L16 19l2.4-.6L19 16Z" /></>,
    grid: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></>,
    clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.2 2" /></>,
    flame: <><path d="M12.2 21c4 0 6.8-2.8 6.8-6.5 0-3-1.7-5.1-3.8-7.7-.5 2.2-1.6 3.5-2.8 4.2.1-3.8-1.3-6.2-3.1-8C9.3 7 5 9.8 5 14.4 5 18.1 8 21 12.2 21Z" /></>,
    youtube: <><path d="M21 8.3a2.7 2.7 0 0 0-1.9-1.9C17.4 6 12 6 12 6s-5.4 0-7.1.4A2.7 2.7 0 0 0 3 8.3 28 28 0 0 0 2.6 12 28 28 0 0 0 3 15.7a2.7 2.7 0 0 0 1.9 1.9c1.7.4 7.1.4 7.1.4s5.4 0 7.1-.4a2.7 2.7 0 0 0 1.9-1.9 28 28 0 0 0 .4-3.7 28 28 0 0 0-.4-3.7Z" /><path d="m10 9 5 3-5 3V9Z" /></>,
    discord: <><path d="M18.9 5.6A16.8 16.8 0 0 0 15 4.4l-.5 1a15.5 15.5 0 0 0-5 0l-.5-1c-1.4.2-2.7.6-3.9 1.2C2.6 9.4 1.9 13.1 2.2 16.7a16.2 16.2 0 0 0 4.8 2.4l1.2-1.6a10.3 10.3 0 0 1-1.9-.9l.5-.4c3.7 1.7 7.7 1.7 11.4 0l.5.4c-.6.4-1.3.7-2 .9l1.2 1.6a16.3 16.3 0 0 0 4.8-2.4c.4-4.2-.7-7.8-3.8-11.1Z" /><path d="M8.8 13.2h.1M15.1 13.2h.1" strokeWidth="2.5" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    code: <><path d="m8 9-3 3 3 3" /><path d="m16 9 3 3-3 3" /><path d="m14 5-4 14" /></>,
  };
  return <svg {...common}>{icons[name] || icons.spark}</svg>;
}

function BrandMark() {
  return <div className="brand-mark" aria-hidden="true"><span>V</span><i /></div>;
}

function useReveal(dependency = 0) {
  useEffect(() => {
    const nodes = document.querySelectorAll('.reveal');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [dependency]);
}

function formatViews(views) {
  if (views >= 1000) return `${(views / 1000).toFixed(views >= 10000 ? 0 : 1)}K`;
  return views.toLocaleString();
}

function relativeDate(dateString) {
  const days = Math.max(0, Math.floor((Date.now() - new Date(dateString).getTime()) / 86400000));
  if (days === 0) return 'today';
  if (days === 1) return '1 day ago';
  if (days < 7) return `${days} days ago`;
  if (days < 14) return '1 week ago';
  return `${Math.floor(days / 7)} weeks ago`;
}

function categoryForTitle(title) {
  const normalized = title.toLowerCase();
  if (normalized.includes('build a boat') || normalized.includes('build')) return 'Build & Create';
  if (normalized.includes('simulator') || normalized.includes('tap')) return 'Simulator';
  return 'Auto Farm';
}

function textFromEntry(entry, tagName) {
  return entry.getElementsByTagName(tagName)[0]?.textContent || '';
}

async function loadChannelFeed() {
  const feedSources = [
    `https://api.allorigins.win/raw?url=${encodeURIComponent(siteConfig.feedUrl)}`,
    siteConfig.feedUrl
  ];
  for (const source of feedSources) {
    try {
      const response = await fetch(source);
      if (!response.ok) continue;
      const xml = new DOMParser().parseFromString(await response.text(), 'text/xml');
      const entries = Array.from(xml.getElementsByTagName('entry'));
      if (!entries.length) continue;
      return entries.map((entry) => {
        const id = textFromEntry(entry, 'yt:videoId') || textFromEntry(entry, 'videoId');
        const title = textFromEntry(entry, 'title');
        const publishedAt = textFromEntry(entry, 'published') || textFromEntry(entry, 'updated');
        const existing = videos.find((video) => video.id === id);
        return {
          id,
          title,
          game: existing?.game || title.split('|')[0].replace(/^BEST\s+/i, '').trim(),
          category: existing?.category || categoryForTitle(title),
          views: existing?.views || 0,
          publishedAt,
          publishedLabel: existing?.publishedLabel || relativeDate(publishedAt),
          duration: existing?.duration || 'watch',
          scriptUrl: existing?.scriptUrl || siteConfig.defaultScriptUrl
        };
      }).filter((video) => video.id && video.title);
    } catch {
      // Static hosts can block cross-origin XML; the editable catalog remains the fallback.
    }
  }
  return null;
}

function VideoCard({ video, index }) {
  const [playing, setPlaying] = useState(false);
  const [thumbnail, setThumbnail] = useState(`https://i.ytimg.com/vi/${video.id}/maxresdefault.jpg`);

  return (
    <article className="video-card reveal" style={{ '--card-delay': `${Math.min(index * 70, 350)}ms` }}>
      <div className={`video-thumb ${playing ? 'is-playing' : ''}`}>
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0&modestbranding=1`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <>
            <img src={thumbnail} alt="" loading="lazy" onError={() => setThumbnail(`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`)} />
            <div className="thumb-scrim" />
            <button className="play-button" onClick={() => setPlaying(true)} aria-label={`Play ${video.title}`}>
              <Icon name="play" size={22} strokeWidth={1.5} />
            </button>
            <span className="duration-chip">{video.duration}</span>
          </>
        )}
      </div>
      <div className="video-card-body">
        <div className="video-meta-row">
          <span className="category-pill">{video.category}</span>
          <span className="video-stat"><Icon name="flame" size={13} /> {formatViews(video.views)} views</span>
        </div>
        <h3>{video.title}</h3>
        <p className="game-name"><span className="game-dot" /> {video.game} <span className="meta-separator">/</span> {video.publishedLabel}</p>
        <a className="script-button" href={video.scriptUrl} target="_blank" rel="noreferrer">
          <span><Icon name="code" size={16} /> Get Script</span>
          <Icon name="arrow" size={16} />
        </a>
      </div>
    </article>
  );
}

function App() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('newest');
  const [sortOpen, setSortOpen] = useState(false);
  const [catalogVideos, setCatalogVideos] = useState(videos);
  const [syncState, setSyncState] = useState('fallback');

  const particles = useMemo(() => Array.from({ length: 22 }, (_, index) => ({
    id: index,
    left: `${(index * 37) % 100}%`,
    top: `${(index * 61) % 100}%`,
    size: `${2 + (index % 3)}px`,
    delay: `${(index % 7) * 0.8}s`,
    duration: `${7 + (index % 5)}s`
  })), []);

  useEffect(() => {
    let cancelled = false;
    loadChannelFeed().then((feedVideos) => {
      if (cancelled) return;
      if (feedVideos?.length) {
        setCatalogVideos(feedVideos);
        setSyncState('live');
      }
    });
    return () => { cancelled = true; };
  }, []);

  const filterCategories = useMemo(() => ['All', ...new Set(catalogVideos.map((video) => video.category))], [catalogVideos]);

  const visibleVideos = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const result = catalogVideos.filter((video) => {
      const matchesCategory = category === 'All' || video.category === category;
      const matchesSearch = !normalized || [video.title, video.game, video.category].join(' ').toLowerCase().includes(normalized);
      return matchesCategory && matchesSearch;
    });
    return result.sort((a, b) => sort === 'popular' ? b.views - a.views : new Date(b.publishedAt) - new Date(a.publishedAt));
  }, [catalogVideos, category, query, sort]);

  useReveal(visibleVideos.length);

  const scrollToLibrary = () => document.querySelector('#library')?.scrollIntoView({ behavior: 'smooth' });

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="ambient ambient-three" />
      <div className="particle-field" aria-hidden="true">
        {particles.map((particle) => <span key={particle.id} style={{ left: particle.left, top: particle.top, width: particle.size, height: particle.size, '--particle-delay': particle.delay, '--particle-duration': particle.duration }} />)}
      </div>

      <header className="site-header">
        <a className="brand" href="#top" aria-label="Vyntrix Scripts home"><BrandMark /><span>VYNTRIX <b>SCRIPTS</b></span></a>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#library">Script library <span>↘</span></a>
          <a href="#about">About the channel</a>
        </nav>
        <a className="header-cta" href={siteConfig.channelUrl} target="_blank" rel="noreferrer"><Icon name="youtube" size={16} /> Subscribe <Icon name="arrow" size={15} /></a>
      </header>

      <main id="top">
        <section className="hero-section">
          <div className="hero-grid" aria-hidden="true" />
          <div className="hero-content">
            <div className="eyebrow reveal"><span className="eyebrow-dot" /> {siteConfig.eyebrow}</div>
            <h1 className="hero-title reveal"><span>Roblox scripts</span><br />that hit <em>different.</em></h1>
            <p className="hero-copy reveal">{siteConfig.intro}</p>
            <div className="hero-actions reveal">
              <button className="primary-button" onClick={scrollToLibrary}><span>Explore the library</span><Icon name="arrow" size={17} /></button>
              <a className="text-link" href={siteConfig.channelUrl} target="_blank" rel="noreferrer">Watch on YouTube <Icon name="external" size={15} /></a>
            </div>
            <div className="hero-proof reveal">
              <div className="avatar-stack" aria-hidden="true"><span>V</span><span>✦</span><span>R</span></div>
              <div><strong>15.9K+ script hunters</strong><small>Already in the Vyntrix loop</small></div>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
            <div className="art-core"><div className="core-glow" /><span>V</span></div>
            <div className="art-label label-top"><Icon name="spark" size={14} /> clean scripts</div>
            <div className="art-label label-bottom">new drops <span>↗</span></div>
            <div className="art-code-line line-one">loadstring(game:HttpGet(<b>url</b>))()</div>
            <div className="art-code-line line-two"><span>--</span> vyntrix verified</div>
          </div>
          <div className="scroll-cue"><span /> scroll to explore</div>
        </section>

        <section className="signal-strip reveal" aria-label="Channel highlights">
          <div className="signal-item"><span className="signal-icon"><Icon name="youtube" size={16} /></span><span><b>{siteConfig.stats.uploads}</b> script showcases</span></div>
          <div className="signal-line" />
          <div className="signal-item"><span className="signal-icon"><Icon name="spark" size={16} /></span><span><b>{siteConfig.stats.focus}</b> content</span></div>
          <div className="signal-line" />
          <div className="signal-item"><span className="signal-icon"><Icon name="discord" size={16} /></span><span><b>1 community</b> always online</span></div>
        </section>

        <section className="library-section" id="library">
          <div className="section-heading reveal">
            <div><span className="section-kicker">// latest drops</span><h2>Pick your <em>power-up.</em></h2></div>
            <p>Search the archive, find your game, and grab the matching script. New uploads land here first.</p>
          </div>

          <div className="library-toolbar reveal">
            <label className="search-field"><Icon name="search" size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search scripts, games, features..." aria-label="Search videos" />{query && <button onClick={() => setQuery('')} aria-label="Clear search">×</button>}</label>
            <div className="toolbar-right">
              <div className="category-tabs" role="tablist" aria-label="Filter videos by category">
                {filterCategories.map((item) => <button key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)} role="tab" aria-selected={category === item}>{item}</button>)}
              </div>
              <div className="sort-wrap">
                <button className="sort-button" onClick={() => setSortOpen(!sortOpen)} aria-expanded={sortOpen}><span><Icon name={sort === 'newest' ? 'clock' : 'flame'} size={15} /> {sort === 'newest' ? 'Newest' : 'Most popular'}</span><Icon name="chevron" size={15} /></button>
                {sortOpen && <div className="sort-menu"><button className={sort === 'newest' ? 'selected' : ''} onClick={() => { setSort('newest'); setSortOpen(false); }}>Newest first {sort === 'newest' && <Icon name="check" size={14} />}</button><button className={sort === 'popular' ? 'selected' : ''} onClick={() => { setSort('popular'); setSortOpen(false); }}>Most popular {sort === 'popular' && <Icon name="check" size={14} />}</button></div>}
              </div>
            </div>
          </div>

          <div className="results-row reveal"><span><b>{visibleVideos.length}</b> {visibleVideos.length === 1 ? 'showcase' : 'showcases'} found</span><span className="catalog-status"><i /> {syncState === 'live' ? `live feed · ${siteConfig.handle}` : `editable catalog · ${siteConfig.handle}`}</span></div>
          <div className="video-grid">
            {visibleVideos.map((video, index) => <VideoCard key={video.id} video={video} index={index} />)}
          </div>
          {visibleVideos.length === 0 && <div className="empty-state"><span><Icon name="search" size={22} /></span><h3>No scripts in this dimension.</h3><p>Try a different search or clear the filter to see the full archive.</p><button className="text-link" onClick={() => { setQuery(''); setCategory('All'); }}>Reset library <Icon name="arrow" size={15} /></button></div>}
        </section>

        <section className="about-section reveal" id="about">
          <div className="about-orb"><span>V</span><i /></div>
          <div className="about-copy"><span className="section-kicker">// the vyntrix signal</span><h2>Less hunting.<br /><em>More playing.</em></h2><p>Vyntrix turns the latest Roblox discoveries into fast, working showcases. Every drop is built to get you from curiosity to controller in a few clicks.</p><a className="text-link" href={siteConfig.discordUrl} target="_blank" rel="noreferrer">Join the Discord <Icon name="arrow" size={15} /></a></div>
          <div className="about-stats"><div><strong>{siteConfig.stats.subscribers}</strong><span>subscribers</span></div><div><strong>{siteConfig.stats.uploads}</strong><span>uploads live</span></div><div><strong>24/7</strong><span>community energy</span></div></div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-top"><a className="brand" href="#top"><BrandMark /><span>VYNTRIX <b>SCRIPTS</b></span></a><p>Roblox scripting, unlocked.</p><div className="footer-links"><a href={siteConfig.channelUrl} target="_blank" rel="noreferrer"><Icon name="youtube" size={16} /> YouTube</a><a href={siteConfig.discordUrl} target="_blank" rel="noreferrer"><Icon name="discord" size={16} /> Discord</a><a href={siteConfig.websiteUrl} target="_blank" rel="noreferrer"><Icon name="external" size={15} /> Script hub</a></div></div>
        <div className="footer-bottom"><span>© 2026 Vyntrix Scripts</span><span>Built for the next drop <i>✦</i></span></div>
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
