import React from 'react';
import { FiCamera, FiFilm, FiGlobe, FiHeart, FiMail, FiMusic, FiShoppingBag, FiUsers } from 'react-icons/fi';
import './CreatorStage.css';

export const stageKeys = ['hero_art', 'photos', 'store', 'newsletter'];
export const creatorAccents = { emerald: '#59ef83', cyan: '#51b9ff', purple: '#bf9cff', amber: '#f3b657', rose: '#f07b99' };

export function publicLink(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

function ExternalLink({ to, children, className }) {
  return <a href={to} className={className} target="_blank" rel="noopener noreferrer">{children}</a>;
}

export default function CreatorStage({ page, music, video, community, preview = false }) {
  const links = page.social_links || {};
  const artwork = publicLink(links.hero_art);
  const support = publicLink(page.affiliate_link);
  const sections = [
    { label: 'Music', icon: FiMusic, target: music && '#stage-music' },
    { label: 'Videos', icon: FiFilm, target: video && '#stage-video' },
    { label: 'Photos', icon: FiCamera, external: publicLink(links.photos) },
    { label: 'Store', icon: FiShoppingBag, external: publicLink(links.store) },
    { label: 'Newsletter', icon: FiMail, external: publicLink(links.newsletter) },
    { label: 'Community', icon: FiUsers, target: community && '#stage-community' },
    { label: 'About', icon: FiHeart, target: page.description && '#stage-about' }
  ].filter(section => section.target || section.external);
  const quickLinks = Object.entries(links).filter(([key, url]) => !stageKeys.includes(key) && publicLink(url));
  const labels = { nft: 'NFT showcase', youtube: 'YouTube', tiktok: 'TikTok', soundcloud: 'SoundCloud', apple_music: 'Apple Music', amazon_music: 'Amazon Music' };
  const renderNav = (section, tile) => {
    const content = <>{tile && <section.icon aria-hidden="true" />}{section.label}</>;
    const className = tile ? 'creator-stage__tile' : undefined;
    return section.external
      ? <ExternalLink key={section.label} to={section.external} className={className}>{content}</ExternalLink>
      : <a key={section.label} href={section.target} className={className}>{content}</a>;
  };
  const Title = preview ? 'h2' : 'h1';

  return (
    <section className={`creator-stage${preview ? ' creator-stage--preview' : ''}`} style={{ '--stage-accent': creatorAccents[page.theme] || creatorAccents.emerald }}>
      <header className="creator-stage__nav">
        <a href="/" aria-label="SKYNZ home"><img src="/skynz-wordmark.webp" alt="SKYNZ" width="84" height="63" /></a>
        <nav aria-label="Creator sections">{sections.map(section => renderNav(section, false))}</nav>
      </header>
      <div className="creator-stage__content">
        <div className="creator-stage__top">
          <div className="creator-stage__hero">
            {artwork && <img className="creator-stage__art" src={artwork} alt="" referrerPolicy="no-referrer" />}
            <div className="creator-stage__intro">
              <Title>{page.title || 'Your creator name'}</Title>
              {page.handle && <p>@{page.handle}</p>}
              <div className="creator-stage__actions">
                {music && <a href="#stage-music"><FiMusic aria-hidden="true" /> Listen now</a>}
                {video && <a href="#stage-video"><FiFilm aria-hidden="true" /> Watch videos</a>}
              </div>
            </div>
          </div>
          {community && <section className="creator-stage__card creator-stage__community" id="stage-community">{community}</section>}
        </div>
        {sections.length > 0 && <nav className="creator-stage__tiles" aria-label="Explore creator page">{sections.map(section => renderNav(section, true))}</nav>}
        <div className="creator-stage__cards">
          {music && <section id="stage-music" className="creator-stage__card"><h2>Music</h2>{music}</section>}
          {video && <section id="stage-video" className="creator-stage__card"><h2>Featured video</h2>{video}</section>}
          {(quickLinks.length > 0 || support) && <section className="creator-stage__card"><h2>Quick links</h2>
            <div className="creator-stage__links">
              {quickLinks.map(([key, url]) => <ExternalLink key={key} to={publicLink(url)}><FiGlobe aria-hidden="true" />{labels[key] || key.replaceAll('_', ' ')}</ExternalLink>)}
              {support && <ExternalLink to={support}><FiHeart aria-hidden="true" />Support the creator</ExternalLink>}
            </div>
          </section>}
        </div>
        {page.description && <section className="creator-stage__card creator-stage__about" id="stage-about"><h2>About</h2><p>{page.description}</p></section>}
      </div>
    </section>
  );
}
