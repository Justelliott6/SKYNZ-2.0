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

Keep the existing local Creator Control Center as the signed-in workspace. Use the published page renderer for the follower preview so both use the same public layout, themes, and content. The public page receives published content. Editing controls, analytics, stream credentials, and private Lippy conversations stay in the creator workspace.

New pages start as private drafts. Creators publish explicitly. Preserve the existing public handle and URL when a creator upgrades or redesigns. Enforce verified customization permissions on the server.

## Account data

Email is the only personal account information SKYNZ may retain. Use email-based sign-in and keep password hashes, legal names, phone numbers, profile metadata, visitor analytics, and chat history out of persistent account storage. Use internal identifiers for authorization. A creator's chosen public handle, artwork, links, and page content are the content they ask SKYNZ to host. Treat these as creator content and keep drafts private. Keep provider-side data handling explicit when selecting hosting and authentication services.

The current build still uses password hashes, account names and handles, and persistent chat. The email-only rule is a launch requirement and is not implemented in this build.

## Release status

This file records the approved design. The existing release branch includes private drafts, public creator routes, and NFT showcase links. The visual template, free palette changes, verified tier, follower-facing Lippy, and wallet connection require implementation and deployment.
