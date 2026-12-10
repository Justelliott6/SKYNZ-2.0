import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import CreatorStage, { creatorAccents, stageKeys } from '../components/CreatorStage';

const api = process.env.REACT_APP_API_URL || (process.env.NODE_ENV === 'production' ? window.location.origin : 'http://localhost:3000');

const validLink = (v) => { try { const u=new URL(v); return ['https:','http:'].includes(u.protocol)?u.href:''; } catch { return ''; } };
const mediaLink = (v) => { try {
  const u=new URL(v);
  if(u.hostname==='youtu.be') return 'https://www.youtube-nocookie.com/embed/'+encodeURIComponent(u.pathname.slice(1));
  if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)&&u.pathname==='/watch') return 'https://www.youtube-nocookie.com/embed/'+encodeURIComponent(u.searchParams.get('v')||'');
  if(['youtube.com','www.youtube.com','www.youtube-nocookie.com'].includes(u.hostname)&&u.pathname.startsWith('/embed/')) return validLink(v);
  if(u.hostname==='open.spotify.com'&&/^\/(track|playlist|album|episode)\//.test(u.pathname))return 'https://open.spotify.com/embed'+u.pathname;
  return '';
} catch {return '';} };

function CreatorPlayer({ source, number }) {
  const [playing, setPlaying] = useState(false);
  const provider = new URL(source).hostname === 'open.spotify.com' ? 'Spotify' : 'YouTube';
  return (
    <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-900">
      {playing ? (
        <iframe title={`Creator player ${number} on ${provider}`} src={source} width="100%" height="300"
          referrerPolicy="no-referrer" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} className="w-full px-6 py-5 text-left hover:bg-slate-800">
          Load {provider} player {number}
        </button>
      )}
    </div>
  );
}

const PublicCreatorPage = () => {
  const { handle } = useParams();
  const [page, setPage] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [username, setUsername] = useState('');
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let connection;
    setPage(null);
    setMessages([]);
    setSocket(null);
    setIsLoading(true);

    async function loadPage() {
      try {
        const response = await fetch(`${api}/api/pages/${encodeURIComponent(handle)}`, { signal: controller.signal });
        if (!response.ok) return;
        const data = await response.json();
        if (controller.signal.aborted) return;
        setPage(data);
        connection = io(api);
        connection.on('connect', () => connection.emit('join_page', handle));
        connection.on('new_message', message => setMessages(current => [...current.slice(-99), message]));
        setSocket(connection);
        if (data.count_page_views) {
          fetch(`${api}/api/analytics/view`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pageId: data.id }),
            signal: controller.signal
          }).catch(() => {});
        }
      } catch {
        // The error state also covers an unreachable public page.
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    loadPage();
    return () => {
      controller.abort();
      connection?.disconnect();
    };
  }, [handle]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !username.trim()) return;

    if (!socket) return;
    socket.emit('send_message', {
      pageHandle: handle,
      username: username,
      message: newMessage
    });

    setNewMessage('');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black via-purple-900 to-black flex items-center justify-center">
        <p className="text-gray-400">Loading page...</p>
      </div>
    );
  }

  if (!page || page.handle !== handle) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black via-purple-900 to-black flex items-center justify-center">
        <p className="text-gray-400">Page not found</p>
      </div>
    );
  }

  const nftShowcase = validLink(page.social_links?.nft);
  const socialLinks = Object.entries(page.social_links || {}).filter(([name, url]) => name !== 'nft' && !stageKeys.includes(name) && validLink(url));

  const community = (
    <div className="bg-gradient-to-br from-slate-900 to-black border border-slate-700 rounded-xl p-6 flex flex-col h-fit">
            <h3 className="text-white text-lg font-bold mb-4">Live Chat</h3>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto mb-4 space-y-3 max-h-96">
              {messages.length === 0 ? (
                <p className="text-gray-400 text-sm">No messages yet. Be the first!</p>
              ) : (
                messages.map((msg, idx) => (
                  <div key={idx} className="bg-black/50 rounded-lg p-3">
                    <p className="text-cyan-400 text-sm font-semibold">{msg.username}</p>
                    <p className="text-gray-300 text-sm">{msg.message}</p>
                  </div>
                ))
              )}
            </div>

            {/* Message Input */}
            <form onSubmit={handleSendMessage} className="space-y-2">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                aria-label="Chat display name"
                maxLength={100}
                placeholder="Your name"
                className="w-full bg-black/50 border border-purple-500/30 rounded-lg px-3 py-2 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-cyan-400 transition"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  aria-label="Chat message"
                  maxLength={1000}
                  placeholder="Say something..."
                  className="flex-1 bg-black/50 border border-purple-500/30 rounded-lg px-3 py-2 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-cyan-400 transition"
                />
                <button
                  type="submit"
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition font-semibold text-sm"
                >
                  Send
                </button>
              </div>
            </form>
          </div>
  );

  if (page.use_custom_layout) {
    const sources = [page.embed_url, page.second_embed_url].map(mediaLink).filter(Boolean);
    const players = (spotify) => sources
      .filter(source => (new URL(source).hostname === 'open.spotify.com') === spotify)
      .map((source, index) => <CreatorPlayer key={`${page.id}-${index}-${source}`} source={source} number={index + 1} />);
    const music = players(true);
    const video = players(false);
    return <CreatorStage page={page} music={music.length ? music : null} video={video.length ? video : null} community={community} />;
  }

  return (
    <div className="min-h-screen bg-[#080e14] text-white p-4 md:p-8" style={{borderTop:`6px solid ${creatorAccents[page.theme]||creatorAccents.emerald}`}}>
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header */}
            <div className="bg-gradient-to-br from-slate-900 to-black border border-slate-700 rounded-xl p-6">
              <h1 className="text-white text-3xl font-bold mb-2">{page.title}</h1>
              <p className="text-gray-400 mb-4">@{page.handle}</p>
              <p className="text-gray-300">{page.description}</p>
            </div>

            {/* Supported media players */}
            {[page.embed_url, page.second_embed_url].map((url, index) => {
              const source = mediaLink(url);
              return source && <CreatorPlayer key={`${page.id}-${index}-${source}`} source={source} number={index + 1} />;
            })}
            {socialLinks.length > 0 && (
              <div className="rounded-xl border border-slate-700 bg-slate-900 p-6">
                <h3 className="font-bold mb-4">Find me online</h3>
                <div className="flex flex-wrap gap-3">{socialLinks.map(([name,url])=>(
                  <a key={name} href={validLink(url)} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-slate-600 px-4 py-2 capitalize hover:border-emerald-400">{name}</a>
                ))}</div>
              </div>
            )}

            {nftShowcase && (
              <section className="rounded-xl border border-slate-700 bg-slate-900 p-6">
                <h2 className="font-bold mb-4">NFT showcase</h2>
                <a href={nftShowcase} target="_blank" rel="noopener noreferrer" className="inline-block rounded-lg border border-slate-600 px-4 py-2 hover:border-emerald-400">
                  View NFT showcase
                </a>
              </section>
            )}

            {/* Support Link */}
            {validLink(page.affiliate_link) && (
              <a
                href={validLink(page.affiliate_link)}
                target="_blank"
                rel="noopener noreferrer"
                className="block bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold py-4 rounded-lg text-center transition"
              >
                Support the Creator
              </a>
            )}
          </div>

          {community}
        </div>
      </div>
    </div>
  );
};

export default PublicCreatorPage;
