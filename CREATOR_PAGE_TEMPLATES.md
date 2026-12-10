# SKYNZ creator page templates

Approved design direction, December 10, 2026.

## Free creator pages

Use one recognizable SKYNZ layout with creator-selected highlights in **purple, blue, or green**. Keep the same layout across all three colors. Creators can change their banner, bio, media, links, and a small set of page-scoped styling values. Provide accessible focus states and readable contrast across all three accents.

## Verified creator pages

Use the supplied Elliott Palmer SKYNZ reference image (`image(5).webp`, 1536 × 1024) as the visual target for the follower-facing custom template. Its distinguishing features are dark artwork, vivid green highlights on Elliott's page, a wide artist hero, a right-side feature panel, navigation tiles, and a lower row with release, video, and quick links. Green is Elliott's reference theme. Verified creators can choose their own colors, artwork, typography, and arrangement.

- Build the hero from the creator's actual name, artwork, description, and published links.
- Populate music, videos, photos, store, community, and about from real creator content. Show the applicable navigation and sections.
- Use real playable media and creator-owned links for release, featured video, and social cards. Load third-party players on visitor action.
- Offer a Lippy panel when a follower-facing Lippy integration is available. Keep private creator chats out of public pages.
- Offer wallet connection only when a real wallet integration is available. Display saved NFT showcase links where configured.
- On smaller screens, stack the hero, feature panel, and content in reading order. Use keyboard-accessible controls and visible focus.
- Render real HTML controls and content from published settings. The approved image guides the composition and styling.

## Creator workspace and publishing

Keep the existing local Creator Control Center as the signed-in workspace. The custom preview and follower view share the template renderer. The public page receives published content. Editing controls, analytics, stream credentials, and private Lippy conversations stay in the creator workspace.

New pages start as private drafts. Creators publish explicitly. Preserve the existing public handle and URL when a creator upgrades or redesigns. Enforce verified customization permissions on the server.

## Account data and age eligibility

SKYNZ accounts are for adults age 18 and older. Require a name and email at signup and verify 18+ eligibility before activating the account. Retain the name, email, and 18+ verification result. Keep the verification result, account name, and email private. A creator can choose a separate public display name.

Use email-based sign-in and internal identifiers for authentication and authorization. Retain the 18+ result without storing birth dates, identity document images or numbers, selfies, phone numbers, visitor analytics, or chat history in SKYNZ. Choose an age-verification method that can return an eligibility result and document any data it handles. A creator's chosen public handle, artwork, links, and page content are the content they ask SKYNZ to host. Keep drafts private.

Hosted signup uses one-time email codes and Stripe Identity. Hosted chat is relayed without storing messages, and hosted visitor analytics are disabled. Existing local installations can still use their original login. The hosted providers and delivery domain need configuration and live verification before launch.

## Brand assets

Reuse the approved SKYNZ logos and rabbit artwork. Use Elliott Palmer’s supplied purple rabbit with raised arms inside the glowing ring for the Easter egg. The web asset is bundled as `frontend/public/skynz-rabbit.webp`. Use it alongside normal navigation and accessible controls.

## Release status

The release branch includes private drafts, free page highlights, and the custom follower layout. Set `SKYNZ_VERIFIED_CREATOR_EMAILS` on the server to a comma-separated list of approved account addresses to grant access to the custom layout. The account address is never returned by the public page route. Creator-supplied links can connect the page to a photo gallery, store, newsletter, supported media, or NFT showcase. Remote hero artwork is fetched from the creator-selected source by the visitor’s browser.

Follower-facing Lippy, wallet connection, and production deployment are pending.
