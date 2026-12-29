import {mediaLink} from './media';

test.each(['track','artist','show','playlist','episode','album'])('Spotify %s in both editor and public page',type=>{
  const embed='https://open.spotify.com/embed/'+type+'/abc123';
  for (const prefix of ['','embed/','intl-de/']) {
    expect(mediaLink('https://open.spotify.com/'+prefix+type+'/abc123?si=example')).toBe(embed);
  }
});
test('normalizes YouTube links and ignores unrelated media',()=>{
  const expected='https://www.youtube-nocookie.com/embed/abcdefghijk';
  for(const u of ['https://youtu.be/abcdefghijk','https://www.youtube.com/watch?v=abcdefghijk','https://youtube.com/shorts/abcdefghijk',expected])
    expect(mediaLink(u)).toBe(expected);
  expect(mediaLink('https://example.invalid/artist/abc123')).toBe('');
});
