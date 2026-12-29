export function validLink(value) {
  try {
    const u = new URL(value);
    return ['https:', 'http:'].includes(u.protocol) ? u.href : '';
  } catch { return ''; }
}

export function mediaLink(value) {
  const safe = validLink(value);
  if (!safe) return '';
  const u = new URL(safe);
  if (u.hostname === 'open.spotify.com') {
    const match = u.pathname.match(/^\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|playlist|album|episode|artist|show)\/([A-Za-z0-9]+)\/?$/i);
    return match ? 'https://open.spotify.com/embed/' + match[1].toLowerCase() + '/' + match[2] : '';
  }
  const parts = u.pathname.split('/').filter(Boolean);
  let id = '';
  if (u.hostname === 'youtu.be') id = parts[0];
  if (['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(u.hostname)) {
    if (parts[0] === 'watch') id = u.searchParams.get('v');
    if (['embed','shorts','live'].includes(parts[0])) id = parts[1];
  }
  return /^[\w-]{11}$/.test(id || '') ? 'https://www.youtube-nocookie.com/embed/' + id : '';
}
