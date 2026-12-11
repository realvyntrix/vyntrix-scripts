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

function formatSubscribers(value) {
  const count = Number(value || 0);
  if (!count) return siteConfig.stats.subscribers;
  if (count >= 1000000) return `${(count / 1000000).toFixed(count >= 10000000 ? 0 : 1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}K`;
  return count.toLocaleString();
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
      const feedVideos = entries.map((entry) => {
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
          scriptUrl: existing?.scriptUrl || ''
        };
      }).filter((video) => video.id && video.title);
      const feedById = new Map(feedVideos.map((video) => [video.id, video]));
      const newVideos = feedVideos.filter((video) => !videos.some((catalogVideo) => catalogVideo.id === video.id)).map((video) => ({ ...video, sortOrder: -1 }));
      return [...newVideos, ...videos.map((video) => feedById.has(video.id) ? { ...video, ...feedById.get(video.id), scriptUrl: video.scriptUrl, sortOrder: video.sortOrder } : video)];
    } catch {
      // Static hosts can block cross-origin XML; the editable catalog remains the fallback.
    }
  }
  return null;
}

function VideoCard({ video, index, session, gateScripts }) {
  const [playing, setPlaying] = useState(false);
  const [thumbnail, setThumbnail] = useState(`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`);
  const scriptHref = video.scriptUrl ? `/api/videos/${encodeURIComponent(video.id)}/script-click` : '#';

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
          <span className="video-stat"><Icon name="flame" size={13} /> {formatViews(video.views)} views</span>
        </div>
        <h3>{video.title}</h3>
        <p className="game-name"><span className="game-dot" /> {video.game} <span className="meta-separator">/</span> {video.publishedLabel}</p>
        <a className="script-button" href={gateScripts && !session ? `/login?next=${encodeURIComponent(scriptHref)}` : scriptHref} target={gateScripts && !session ? '_self' : '_blank'} rel={gateScripts && !session ? undefined : 'noreferrer'}>
          <span><Icon name={gateScripts && !session ? 'spark' : 'code'} size={16} /> {gateScripts && !session ? 'Sign in to get script' : 'Get Script'}</span>
          <Icon name="arrow" size={16} />
        </a>
      </div>
    </article>
  );
}

function App() {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const [catalogVideos, setCatalogVideos] = useState(videos);
  const [subscriberCount, setSubscriberCount] = useState(siteConfig.stats.subscribers);
  const [announcement, setAnnouncement] = useState({ enabled: false, text: '' });
  const [syncState, setSyncState] = useState('fallback');
  const [session, setSession] = useState(null);
  const [gateScripts, setGateScripts] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('vyntrix-theme') || 'dark');
  const [accent, setAccent] = useState(() => localStorage.getItem('vyntrix-accent') || '#16dcf5');
  const [refreshing, setRefreshing] = useState(false);
  const [refreshStatus, setRefreshStatus] = useState('');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.setProperty('--user-accent', accent);
    localStorage.setItem('vyntrix-theme', theme);
    localStorage.setItem('vyntrix-accent', accent);
  }, [theme, accent]);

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
    const load = () => fetch('/api/videos').then((response) => {
      if (!response.ok) throw new Error('catalog unavailable');
      return response.json();
    }).then((payload) => {
      if (!cancelled && payload.videos?.length) {
        setCatalogVideos(payload.videos);
        setGateScripts(Boolean(payload.settings?.gateScripts));
        setAnnouncement({ enabled: Boolean(payload.settings?.announcementEnabled), text: payload.settings?.announcementText || '' });
        setSyncState('database');
      }
    }).catch(() => loadChannelFeed().then((feedVideos) => {
      if (!cancelled && feedVideos?.length) { setCatalogVideos(feedVideos); setSyncState('live'); }
    }));
    fetch('/api/session').then((response) => response.json()).then((payload) => {
      if (!cancelled) { setSession(payload.user || null); setGateScripts(Boolean(payload.settings?.gateScripts)); setAnnouncement({ enabled: Boolean(payload.settings?.announcementEnabled), text: payload.settings?.announcementText || '' }); }
    }).catch(() => {});
    const loadSubscriberCount = () => fetch('/api/channel-stats').then((response) => response.ok ? response.json() : null).then((payload) => { if (!cancelled && payload?.subscribers) setSubscriberCount(formatSubscribers(payload.subscribers)); }).catch(() => {});
    loadSubscriberCount();
    const subscriberTimer = window.setInterval(loadSubscriberCount, 5 * 60 * 1000);
    load();
    const timer = window.setInterval(load, 45000);
    return () => { cancelled = true; window.clearInterval(timer); window.clearInterval(subscriberTimer); };
  }, []);

  const visibleVideos = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const result = catalogVideos.filter((video) => {
      const matchesSearch = !normalized || [video.title, video.game, video.category].join(' ').toLowerCase().includes(normalized);
      return matchesSearch;
    });
    return [...result].sort((a, b) => {
      if (sort === 'popular') {
        const viewDifference = (Number(b.views) || 0) - (Number(a.views) || 0);
        if (viewDifference) return viewDifference;
      }
      const dateDifference = new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime();
      if (dateDifference) return dateDifference;
      const orderDifference = (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999);
      return orderDifference || String(a.title || '').localeCompare(String(b.title || ''));
    });
  }, [catalogVideos, query, sort]);

  useReveal(visibleVideos.length);

  const refreshViews = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setRefreshStatus('');
    try {
      const endpoint = session?.role === 'owner' ? '/api/admin/refresh-stats' : '/api/videos/refresh-stats';
      const response = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setRefreshStatus(result.retryAfterSeconds ? `Try again in ${result.retryAfterSeconds}s` : 'Refresh unavailable');
        return;
      }
      const catalogResponse = await fetch('/api/videos');
      const payload = await catalogResponse.json();
      if (catalogResponse.ok && payload.videos?.length) { setCatalogVideos(payload.videos); setGateScripts(Boolean(payload.settings?.gateScripts)); setSyncState('database'); }
      setRefreshStatus(`Updated ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`);
    } catch { setRefreshStatus('Refresh unavailable'); }
    finally { setRefreshing(false); }
  };

  const scrollToLibrary = () => { setMenuOpen(false); document.querySelector('#library')?.scrollIntoView({ behavior: 'smooth' }); };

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
        <div className="header-actions"><button className="settings-toggle" onClick={() => { setSettingsOpen((current) => !current); setMenuOpen(false); }} aria-expanded={settingsOpen}><Icon name="spark" size={15} /> Settings</button><a className="header-cta subscribe-cta" href={siteConfig.channelUrl} target="_blank" rel="noreferrer"><Icon name="youtube" size={16} /> Subscribe <Icon name="arrow" size={15} /></a><button className={`menu-toggle ${menuOpen ? 'is-open' : ''}`} onClick={() => { setMenuOpen((current) => !current); setSettingsOpen(false); }} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}><i /><i /><i /></button></div>
      </header>
      {announcement.enabled && announcement.text && <div className="announcement-banner" role="status"><span className="announcement-pulse" /><div><span className="announcement-label">// announcement</span><p>{announcement.text}</p></div></div>}
      {settingsOpen && <aside className="appearance-panel" aria-label="Appearance settings"><div className="appearance-panel-head"><div><span className="section-kicker">// custom appearance</span><h2>Make it <em>yours.</em></h2></div><button className="drawer-close" onClick={() => setSettingsOpen(false)} aria-label="Close settings">×</button></div><div className="appearance-theme-card"><div><strong>Interface mood</strong><small>Switch the vibe of your workspace</small></div><div className="theme-switch"><button className={theme === 'dark' ? 'selected' : ''} onClick={() => setTheme('dark')}>Dark</button><button className={theme === 'light' ? 'selected' : ''} onClick={() => setTheme('light')}>Light</button></div></div><div className="appearance-color-card"><div className="appearance-color-heading"><div><strong>Accent glow</strong><small>Choose any color for the interface</small></div><code>{accent.toUpperCase()}</code></div><div className="accent-control-row"><label className="accent-input"><input type="color" value={accent} onChange={(event) => setAccent(event.target.value)} aria-label="Choose UI accent color" /><span style={{ background: accent }} /></label><div className="accent-presets" aria-label="Accent color presets">{['#16dcf5', '#9b6bff', '#ed4bcc', '#6dff9b', '#ff9f43'].map((preset) => <button type="button" key={preset} className={accent.toLowerCase() === preset ? 'selected' : ''} style={{ background: preset }} onClick={() => setAccent(preset)} aria-label={`Use ${preset} accent`} />)}</div></div></div></aside>}
      {menuOpen && <><button className="drawer-backdrop" onClick={() => setMenuOpen(false)} aria-label="Close menu" /><aside className="side-drawer" aria-label="Site menu"><div className="drawer-head"><div><span className="section-kicker">// quick controls</span><h2>Vyntrix <em>menu.</em></h2></div><button className="drawer-close" onClick={() => setMenuOpen(false)} aria-label="Close menu">×</button></div><button className="drawer-nav-item active" onClick={scrollToLibrary}><span><Icon name="grid" size={17} /> Scripts</span><small>Video showcases</small><Icon name="arrow" size={15} /></button><div className="drawer-section"><span className="drawer-label">Account</span>{session?.role === 'owner' ? <a className="drawer-nav-item" href="/admin"><span><Icon name="spark" size={17} /> Owner dashboard</span><Icon name="arrow" size={15} /></a> : <a className="drawer-nav-item" href="/login"><span><Icon name="code" size={17} /> Sign in / Sign up</span><Icon name="arrow" size={15} /></a>}</div></aside></>}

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
              <div><strong>{subscriberCount}+ script hunters</strong><small>Already in the Vyntrix loop · live YouTube count</small></div>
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

          <div className="library-toolbar reveal"><label className="search-field"><Icon name="search" size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search scripts, games, features..." aria-label="Search videos" />{query && <button onClick={() => setQuery('')} aria-label="Clear search">×</button>}</label><div className="toolbar-right"><span className="all-filter"><i /> All</span><div className="sort-buttons"><button className={`sort-chip ${sort === 'newest' ? 'active' : ''}`} onClick={() => setSort('newest')}><Icon name="clock" size={14} /> Newest</button><button className={`sort-chip ${sort === 'popular' ? 'active popular' : ''}`} onClick={() => setSort('popular')}><Icon name="flame" size={14} /> Most Popular</button></div><button className="refresh-button" onClick={refreshViews} disabled={refreshing}><Icon name="clock" size={14} /> {refreshing ? 'Refreshing…' : 'Refresh views'}</button><span className="refresh-status" aria-live="polite">{refreshStatus}</span></div></div>

          <div className="results-row reveal"><span><b>{visibleVideos.length}</b> {visibleVideos.length === 1 ? 'showcase' : 'showcases'} found</span><span className="catalog-status"><i /> {syncState === 'database' ? `saved catalog · ${siteConfig.handle}` : syncState === 'live' ? `live feed · ${siteConfig.handle}` : `editable catalog · ${siteConfig.handle}`}</span></div>
          <div className="video-grid">
            {visibleVideos.map((video, index) => <VideoCard key={video.id} video={video} index={index} session={session} gateScripts={gateScripts} />)}
          </div>
          {visibleVideos.length === 0 && <div className="empty-state"><span><Icon name="search" size={22} /></span><h3>No scripts in this dimension.</h3><p>Try a different search or clear the search to see the full archive.</p><button className="text-link" onClick={() => setQuery('')}>Reset library <Icon name="arrow" size={15} /></button></div>}
        </section>

        <section className="about-section reveal" id="about">
          <div className="about-orb"><span>V</span><i /></div>
          <div className="about-copy"><span className="section-kicker">// the vyntrix signal</span><h2>Less hunting.<br /><em>More playing.</em></h2><p>Vyntrix turns the latest Roblox discoveries into fast, working showcases. Every drop is built to get you from curiosity to controller in a few clicks.</p><a className="text-link" href={siteConfig.discordUrl} target="_blank" rel="noreferrer">Join the Discord <Icon name="arrow" size={15} /></a></div>
          <div className="about-stats"><div><strong>{subscriberCount}</strong><span>subscribers</span></div><div><strong>{siteConfig.stats.uploads}</strong><span>uploads live</span></div><div><strong>24/7</strong><span>community energy</span></div></div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-top"><a className="brand" href="#top"><BrandMark /><span>VYNTRIX <b>SCRIPTS</b></span></a><p>Roblox scripting, unlocked.</p><div className="footer-links"><a href={siteConfig.channelUrl} target="_blank" rel="noreferrer"><Icon name="youtube" size={16} /> YouTube</a><a href={siteConfig.discordUrl} target="_blank" rel="noreferrer"><Icon name="discord" size={16} /> Discord</a><a href={siteConfig.websiteUrl} target="_blank" rel="noreferrer"><Icon name="external" size={15} /> Script hub</a></div></div>
        <div className="footer-bottom"><span>© 2026 Vyntrix Scripts</span><span>Built for the next drop <i>✦</i></span></div>
      </footer>
    </div>
  );
}

function AuthShell({ children, title = 'Enter the Vyntrix loop.' }) {
  return <div className="admin-shell auth-shell"><header className="admin-header"><a className="brand" href="/"><BrandMark /><span>VYNTRIX <b>ACCESS</b></span></a><a className="admin-back" href="/">← Back to site</a></header><main className="auth-main"><div className="admin-login-mark"><BrandMark /></div><span className="section-kicker">// secure community access</span><h1>{title}</h1>{children}</main></div>;
}

function LoginApp() {
  const params = new URLSearchParams(window.location.search);
  const [mode, setMode] = useState(params.get('reset') ? 'reset' : 'login');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState(params.get('reset') || '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    const endpoint = mode === 'signup' ? '/api/auth/signup' : mode === 'reset' ? '/api/auth/reset-password' : mode === 'forgot' ? '/api/auth/forgot-password' : '/api/auth/login';
    const body = mode === 'signup' ? { email, name, password } : mode === 'reset' ? { token, password } : mode === 'forgot' ? { email } : { identifier, password };
    const response = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const payload = await response.json().catch(() => ({})); setBusy(false);
    if (!response.ok) return setError(payload.error || 'Something went wrong.');
    if (mode === 'forgot') return setMessage(payload.message || 'Check your email for the reset link.');
    window.location.href = payload.user?.role === 'owner' ? '/admin' : '/';
  };
  const title = mode === 'signup' ? 'Create Your Account' : mode === 'forgot' ? 'Reset your access.' : mode === 'reset' ? 'Choose a new password.' : 'Welcome Back!';
  return <AuthShell title={title}><div className="auth-card"><div className="auth-tabs"><button className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>Sign In</button><button className={mode === 'signup' ? 'active' : ''} onClick={() => { setMode('signup'); setError(''); }}>Sign Up</button></div><form onSubmit={submit}>{mode === 'signup' && <label className="auth-field"><span>Display name</span><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your handle" required /></label>}{mode === 'login' && <label className="auth-field"><span>Username or email</span><input value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder="you@example.com" required /> </label>}{(mode === 'signup' || mode === 'forgot') && <label className="auth-field"><span>Email</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>}{mode !== 'forgot' && <label className="auth-field"><span>{mode === 'reset' ? 'New password' : 'Password'}</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" minLength="8" required /></label>}{mode === 'reset' && <label className="auth-field"><span>Reset token</span><input value={token} onChange={(event) => setToken(event.target.value)} placeholder="Paste the reset token" required /></label>}{error && <div className="admin-alert">{error}</div>}{message && <div className="admin-success">{message}</div>}<button className="primary-button auth-submit" disabled={busy}><span>{busy ? 'Working…' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Request reset' : mode === 'reset' ? 'Save password' : 'Sign In'}</span><Icon name="arrow" size={17} /></button></form>{mode === 'login' && <div className="auth-links"><button onClick={() => setMode('forgot')}>Forgot password?</button></div>}{mode === 'forgot' && <button className="text-link" onClick={() => setMode('login')}>← Back to sign in</button>}{mode === 'reset' && <button className="text-link" onClick={() => setMode('login')}>← Back to sign in</button>}</div><p className="auth-note">Members sign in with their email. The owner uses this same secure form; only the owner account can unlock the dashboard.</p></AuthShell>;
}

function AdminApp() {
  const [status, setStatus] = useState('loading');
  const [videos, setVideos] = useState([]);
  const [links, setLinks] = useState({});
  const [modes, setModes] = useState({});
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('overview');
  const [settings, setSettings] = useState({ gateScripts: false, keywordPattern: 'SCRIPT HERE,GET SCRIPT,SCRIPT', announcementEnabled: false, announcementText: '', lastSyncSummary: {} });
  const [members, setMembers] = useState([]);
  const [analytics, setAnalytics] = useState({ totalClicks: 0, uniqueVisitors: 0, videos: [] });
  const [saving, setSaving] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState(new URLSearchParams(window.location.search).get('error'));
  const [notice, setNotice] = useState('');
  const load = async () => { const me = await fetch('/api/me'); const identity = await me.json().catch(() => ({})); if (!me.ok || identity.user?.role !== 'owner') throw new Error(identity.error || 'owner_login_required'); const [videoResponse, settingsResponse, memberResponse, analyticsResponse] = await Promise.all([fetch('/api/videos'), fetch('/api/admin/settings'), fetch('/api/admin/members'), fetch('/api/admin/analytics')]); const videoPayload = await videoResponse.json(); setVideos(videoPayload.videos || []); setLinks(Object.fromEntries((videoPayload.videos || []).map((video) => [video.id, video.scriptUrl]))); setModes(Object.fromEntries((videoPayload.videos || []).map((video) => [video.id, video.autoSyncEnabled]))); setSettings(await settingsResponse.json()); setMembers((await memberResponse.json()).members || []); setAnalytics(await analyticsResponse.json()); setStatus('ready'); };
  useEffect(() => { load().catch((reason) => { setError((current) => current || reason.message); setStatus('logged-out'); }); }, []);
  const runAction = async (endpoint, options = {}) => { setBusy(endpoint); setError(''); setNotice(''); const response = await fetch(endpoint, { ...options, headers: { 'content-type': 'application/json', ...(options.headers || {}) } }); const payload = await response.json().catch(() => ({})); setBusy(''); if (!response.ok) throw new Error(payload.error || 'Action failed.'); return payload; };
  const saveLink = async (video) => { setSaving(video.id); try { await runAction(`/api/admin/videos/${encodeURIComponent(video.id)}`, { method: 'PUT', body: JSON.stringify({ autoSyncEnabled: false, scriptUrl: links[video.id] }) }); setModes((current) => ({ ...current, [video.id]: false })); setNotice('Manual override saved.'); } catch (reason) { setError(reason.message); } setSaving(''); };
  const toggleMode = async (video) => { const next = !modes[video.id]; try { await runAction(`/api/admin/videos/${encodeURIComponent(video.id)}`, { method: 'PUT', body: JSON.stringify({ autoSyncEnabled: next, scriptUrl: links[video.id] }) }); setModes((current) => ({ ...current, [video.id]: next })); setNotice(next ? 'Description sync enabled.' : 'Manual mode enabled.'); } catch (reason) { setError(reason.message); } };
  const sync = async (endpoint) => { try { const payload = await runAction(endpoint, { method: 'POST', body: '{}' }); setNotice(`${payload.synced || 0} videos checked · ${payload.missing || 0} missing script links.`); await load(); } catch (reason) { setError(reason.message); } };
  const saveSettings = async (event) => { event.preventDefault(); try { const next = await runAction('/api/admin/settings', { method: 'PUT', body: JSON.stringify(settings) }); setSettings(next); setNotice('Settings saved.'); } catch (reason) { setError(reason.message); } };
  const visibleVideos = videos.filter((video) => [video.title, video.game, video.id].join(' ').toLowerCase().includes(query.toLowerCase()));
  if (status === 'loading') return <div className="admin-shell"><div className="admin-loading">Loading owner controls…</div></div>;
  if (status === 'logged-out') return <AuthShell title="Control your sync room."><p className="auth-intro">This dashboard is owner-only. Use the secure sign-in form to manage sync, analytics, members, and every script destination.</p><a className="primary-button" href="/login"><span>Sign in to owner dashboard</span><Icon name="arrow" size={17} /></a><a className="text-link" href="/login">Member sign in <Icon name="arrow" size={15} /></a></AuthShell>;
  const missing = videos.filter((video) => video.missingScript);
  return <div className="admin-shell"><header className="admin-header"><a className="brand" href="/"><BrandMark /><span>VYNTRIX <b>OWNER</b></span></a><div className="admin-header-actions"><span className="owner-badge"><i /> Owner mode</span><button className="admin-back" onClick={() => fetch('/api/logout', { method: 'POST' }).then(() => { window.location.href = '/'; })}>Log out</button></div></header><main className="admin-main"><div className="admin-heading"><div><span className="section-kicker">// owner control room</span><h1>Keep the signal <em>moving.</em></h1><p>Auto-check YouTube descriptions every 5 minutes, track Get Script clicks, refresh cached stats, and manage who can enter the library.</p></div><a className="admin-back" href="/">← View public site</a></div>{error && <div className="admin-alert">{error}</div>}{notice && <div className="admin-success">{notice}</div>}<div className="admin-tabs">{[['overview','Overview'],['analytics','Analytics'],['videos','Video sync'],['members','Members'],['settings','Settings']].map(([value, label]) => <button key={value} className={tab === value ? 'active' : ''} onClick={() => setTab(value)}>{label}</button>)}</div>{tab === 'overview' && <div className="admin-overview-grid"><div className="metric-card"><span>Catalog</span><strong>{videos.length}</strong><small>videos indexed</small></div><div className="metric-card"><span>Needs attention</span><strong className={missing.length ? 'warning-number' : ''}>{missing.length}</strong><small>missing script links</small></div><div className="metric-card"><span>Get Script clicks</span><strong>{analytics.totalClicks.toLocaleString()}</strong><small>tracked redirect events</small></div><div className="metric-card"><span>Members</span><strong>{members.length}</strong><small>registered accounts</small></div><div className="admin-surface admin-command-surface"><div><span className="section-kicker">// fast controls</span><h2>Run the next <em>drop.</em></h2><p>{settings.lastSyncSummary?.completedAt ? `Last sync ${new Date(settings.lastSyncSummary.completedAt).toLocaleString()}. Automatic description checks run every 5 minutes while the server is online.` : 'Automatic description checks run every 5 minutes while the server is online.'}</p></div><div className="admin-command-row"><button className="primary-button" onClick={() => sync('/api/admin/sync')} disabled={Boolean(busy)}><span>{busy === '/api/admin/sync' ? 'Syncing…' : 'Sync latest uploads + descriptions'}</span><Icon name="arrow" size={17} /></button><button className="secondary-button" onClick={() => sync('/api/admin/refresh-stats')} disabled={Boolean(busy)}>{busy === '/api/admin/refresh-stats' ? 'Refreshing…' : 'Refresh stats'}</button></div></div>{missing.length > 0 && <div className="admin-surface warning-surface"><span className="section-kicker">// fix queue</span><h2>Descriptions without <em>links.</em></h2><p>These auto-sync videos need a matching URL in the YouTube description or a manual override.</p><div className="warning-list">{missing.slice(0, 8).map((video) => <button key={video.id} onClick={() => { setTab('videos'); setQuery(video.title); }}>{video.title}<span>→</span></button>)}</div></div>}</div>}{tab === 'analytics' && <div className="admin-surface admin-panel"><div className="panel-heading"><div><span className="section-kicker">// destination analytics</span><h2>Track every <em>click.</em></h2><p className="admin-panel-copy">Counts are recorded server-side when a Get Script redirect succeeds. Signed-in users and anonymous visitors are counted separately.</p></div><span className="owner-badge"><i /> {analytics.uniqueVisitors.toLocaleString()} unique visitors</span></div><div className="analytics-summary"><div className="metric-card"><span>Total clicks</span><strong>{analytics.totalClicks.toLocaleString()}</strong><small>all tracked script redirects</small></div><div className="metric-card"><span>Unique visitors</span><strong>{analytics.uniqueVisitors.toLocaleString()}</strong><small>account or browser identities</small></div></div><div className="analytics-list">{analytics.videos.map((item) => <div className="analytics-row" key={item.videoId}><div><strong>{item.title}</strong><span>{item.uniqueVisitors.toLocaleString()} unique visitors</span></div><b>{item.clicks.toLocaleString()} <small>clicks</small></b></div>)}</div></div>}{tab === 'videos' && <div className="admin-surface"><div className="admin-surface-top"><div><strong>{videos.length}</strong><span>videos in catalog</span></div><label className="search-field"><Icon name="search" size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a video to edit..." aria-label="Find a video" /></label></div><div className="admin-video-list">{visibleVideos.map((video) => <div className="admin-video-row" key={video.id}><img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" /><div className="admin-video-info"><strong>{video.title}</strong><span>{video.game} · {video.views.toLocaleString()} views</span></div><div className="admin-link-editor"><div className="mode-line"><label><input type="checkbox" checked={Boolean(modes[video.id])} onChange={() => toggleMode(video)} /> Auto-sync description</label>{video.missingScript && <span className="warning-badge">missing link</span>}</div><input value={links[video.id] || ''} onChange={(event) => setLinks((current) => ({ ...current, [video.id]: event.target.value }))} placeholder={modes[video.id] ? 'Auto-sync is on' : 'https://destination.example'} aria-label={`Script link for ${video.title}`} disabled={Boolean(modes[video.id])} /><button onClick={() => saveLink(video)} disabled={saving === video.id || Boolean(modes[video.id])}>{saving === video.id ? 'Saving…' : 'Save override'}</button></div></div>)}</div></div>}{tab === 'members' && <div className="admin-surface admin-panel"><div className="panel-heading"><div><span className="section-kicker">// access list</span><h2>Manage <em>members.</em></h2></div><span className="owner-badge"><i /> {members.length} active records</span></div><div className="member-list">{members.length ? members.map((member) => <div className="member-row" key={member.id}><div><strong>{member.name}</strong><span>{member.email}</span></div><button className="secondary-button" onClick={async () => { try { const payload = await runAction(`/api/admin/members/${member.id}`, { method: 'PUT', body: JSON.stringify({ active: !member.active }) }); setMembers((current) => current.map((item) => item.id === member.id ? { ...item, active: payload.member.active } : item)); } catch (reason) { setError(reason.message); } }}>{member.active ? 'Disable' : 'Enable'}</button><button className="text-link" onClick={async () => { try { const payload = await runAction(`/api/admin/members/${member.id}/reset`, { method: 'POST', body: '{}' }); await navigator.clipboard?.writeText(payload.resetUrl); setNotice('Reset link copied to clipboard.'); } catch (reason) { setError(reason.message); } }}>Reset link</button></div>) : <div className="empty-admin">No members yet. Share `/login` to let the community create accounts.</div>}</div></div>}{tab === 'settings' && <div className="admin-surface admin-panel"><div className="panel-heading"><div><span className="section-kicker">// automation settings</span><h2>Shape the <em>rules.</em></h2></div></div><form className="settings-form" onSubmit={saveSettings}><label className="toggle-row"><span><strong>Gate Get Script links</strong><small>Visitors must sign in as a member or owner before opening a script destination.</small></span><input type="checkbox" checked={settings.gateScripts} onChange={(event) => setSettings((current) => ({ ...current, gateScripts: event.target.checked }))} /></label><label className="auth-field"><span>Description keyword pattern</span><input value={settings.keywordPattern} onChange={(event) => setSettings((current) => ({ ...current, keywordPattern: event.target.value }))} placeholder="SCRIPT HERE, GET SCRIPT, SCRIPT" /><small>Comma, pipe, or newline separated. Matching is case-insensitive and accepts flexible punctuation before the URL.</small></label><div className="announcement-editor"><div className="announcement-editor-heading"><div><strong>Public announcement</strong><small>Show a temporary message to everyone on the homepage.</small></div><label className="announcement-toggle"><input type="checkbox" checked={Boolean(settings.announcementEnabled)} onChange={(event) => setSettings((current) => ({ ...current, announcementEnabled: event.target.checked }))} /><span>{settings.announcementEnabled ? 'Live' : 'Off'}</span></label></div><textarea value={settings.announcementText || ''} onChange={(event) => setSettings((current) => ({ ...current, announcementText: event.target.value }))} maxLength="500" placeholder="Example: New script showcase just dropped — check the latest upload." /><small className="announcement-hint">Turn it off or clear the text whenever you want to remove it.</small></div><button className="primary-button" disabled={Boolean(busy)}><span>{busy === '/api/admin/settings' ? 'Saving…' : 'Save settings'}</span><Icon name="arrow" size={17} /></button></form></div>}</main></div>;
}

createRoot(document.getElementById('root')).render(window.location.pathname === '/admin' ? <AdminApp /> : window.location.pathname === '/login' ? <LoginApp /> : <App />);
