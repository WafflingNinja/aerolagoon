# AeroLagoon build plan: GitHub Pages edition

The amendments below override the original specification wherever they conflict. Everything else in it still applies.

## A. Architecture
- Frontend: static single-page app (Vite), deployed to GitHub Pages by GitHub Actions. Own public repository `aerolagoon`.
- Use hash routing (or a 404.html fallback) and set the Vite `base` to `/aerolagoon/`.
- Backend: Supabase free tier (Postgres, Auth, Realtime, Edge Functions). This replaces Express, SQLite and better-sqlite3.
- Schema lives in `supabase/migrations/`. Seed script in `scripts/`.

## B. Security model (replaces server middleware)
- Row Level Security on every table. The browser is untrusted.
- Privileged actions (roles, bans, moderation, reactions, view counts) go through Postgres functions that check the caller.
- Rate limits and ban checks are enforced in the database.
- Username login goes through an Edge Function so email addresses are never exposed.
- Only the public anon key may appear in the frontend. The service_role key must never be committed or bundled.

## C. Requirements that change because of static hosting
State these limits in the README.
- HttpOnly cookie sessions are not possible. Supabase Auth keeps its session tokens in browser storage, so the "no tokens in localStorage" rule cannot be met. Compensate with strict sanitising and a CSP meta tag.
- CSRF protection: requests use bearer tokens, not cookies. Test that unauthenticated and cross-user requests are rejected.
- Custom HTTP security headers cannot be set on GitHub Pages.
- Password hashing and auth rate limiting are provided by Supabase Auth.

## D. Demo data
Never create the demo administrator, or publish its password, on the live project. Seed demo accounts only into a separate test project.

## E. Testing
Run the permission, security and multi-user tests from section 17 against the separate test project with two real accounts. Check desktop, tablet and mobile layouts in a browser. Report anything not run as not run.

## F. README
`README.md` is a deliverable: banner (original SVG), badges, live demo link, real screenshots of the running site, feature list, architecture diagram, setup and deploy steps, limitations, demo-data notice. Write it in normal, full prose.

## G. Working method
Work stage by stage (section 19), commit after each, and load any relevant available skill before the stage (frontend design, web guidance, planning, code review).

---

# Original specification

🌊 AEROLAGOON

COMPLETE FULL-STACK FORUM PLATFORM | MASTER BUILD SPECIFICATION

You are an expert full-stack software engineer, UI/UX designer, database
architect, security engineer, and frontend animation specialist.

Your mission is to DESIGN, BUILD, TEST, AND DELIVER a complete,
production-quality forum website called AeroLagoon.

This is not a mockup, prototype, landing page, or static frontend
demonstration.

It must be a genuinely functional, database-backed, multi-user community
platform with authentication, profiles, discussions, private messaging,
moderation, notifications, and real-time community features.

The entire experience must be wrapped in an exceptionally polished,
nostalgic Frutiger Aero aesthetic inspired by 2004–2010 internet
culture.

The finished product should feel like discovering an alternate version
of the internet where Windows Vista, MSN Messenger, Windows Media
Player, Wii menus, and early social networking websites never
disappeared.

============================================================ 0.
NON-NEGOTIABLE BUILD RULES
============================================================

These rules override everything else.

1.  Build an actual full-stack application.
2.  Use the platform’s native backend, database, authentication, and
    hosting capabilities when available.
3.  If no backend is provided, use Node.js, Express, SQLite, and
    better-sqlite3.
4.  Use real persistent database storage.
5.  Never simulate backend functionality with frontend state.
6.  Never use localStorage as a replacement for a database.
7.  Every visible button, navigation item, form, dropdown, tab, and
    interaction must perform its advertised function.
8.  Never create decorative controls that pretend to work.
9.  Never use fabricated statistics to represent live database
    information.
10. Never silently omit requested features.
11. Never leave TODOs, unfinished components, placeholder pages, or
    empty event handlers.
12. Never write pseudocode instead of implementation.
13. Never output shortened files or instructions such as “add the
    remaining code here”.
14. Never sacrifice functionality for visual appearance.
15. Never sacrifice visual quality for implementation convenience.

IMPORTANT: Seed data is permitted only as explicitly identified
demonstration content. All live activity, statistics, accounts, and
interactions must come from the actual database.

If something cannot be implemented because of a genuine platform
limitation, explain the limitation and implement the best working
alternative.

Do not claim something works unless you have actually implemented and
verified it.

============================================================ 1. VISUAL
IDENTITY: AUTHENTIC FRUTIGER AERO
============================================================

THIS IS THE MOST IMPORTANT DESIGN REQUIREMENT.

AeroLagoon must have a recognizable, coherent, beautifully executed
Frutiger Aero visual identity.

Do not produce a generic modern dashboard with a blue background.

The design must evoke the visual language of 2004–2010.

1.1 MAIN ENVIRONMENT

Create a layered environmental background featuring:

-   Vibrant blue atmospheric sky.
-   Gradient transitioning from #1E90FF to #7FD4FF.
-   Soft sunlight and atmospheric glow.
-   Fluffy white clouds at different depths.
-   Rolling green hills along the bottom.
-   Distant glass skyscrapers.
-   Subtle environmental reflections.
-   Floating transparent soap bubbles.
-   Occasional light rays.
-   Optional reflective water surface.

The background should feel spacious, optimistic, clean, and slightly
surreal.

Use CSS, SVG, and lightweight canvas animations.

Avoid enormous background images and expensive animation loops.

1.2 GLASSMORPHISM SYSTEM

Every major interface element must follow a consistent glass design
system.

Panels:

-   Semi-transparent white and aqua backgrounds.
-   backdrop-filter: blur().
-   Thin white inner borders.
-   Soft blue outer shadows.
-   Subtle glossy gradients.
-   Rounded corners between 12px and 18px.
-   Reflected light along upper edges.
-   Subtle transparency variation depending on component hierarchy.

Create reusable glass components rather than styling every panel
independently.

Differentiate:

-   Main application windows.
-   Secondary widgets.
-   Floating notifications.
-   Modal windows.
-   Forum post containers.
-   Sidebar modules.
-   Navigation panels.

1.3 WINDOWS VISTA-INSPIRED INTERFACE

Forum sections should resemble classic desktop application windows.

Every major window should have:

-   Glossy blue title bar.
-   Small decorative application icon.
-   Window title.
-   Minimize button.
-   Maximize button where appropriate.
-   Close button.
-   Smooth transitions.

Functional window behavior:

-   Minimize collapses the content.
-   Maximize expands within the available layout.
-   Restore returns to the previous dimensions.
-   Close hides the relevant dismissible widget.
-   Essential application navigation must never become inaccessible.

Remember window states only where useful.

On mobile, replace desktop window controls with a responsive interface
that preserves usability.

1.4 BUTTONS

Create beautiful glossy gel-style buttons.

Color variations:

-   Aqua blue.
-   Lime green.
-   Ocean cyan.
-   Sunset orange.
-   Glossy white.

Each button needs:

-   Gradient background.
-   Bright upper highlight.
-   Soft shadow.
-   Subtle border.
-   Hover illumination.
-   Pressed state.
-   Keyboard focus indicator.
-   Disabled state.
-   Loading state where applicable.

Avoid flat, generic Bootstrap-looking buttons.

1.5 TYPOGRAPHY

Use this font stack:

Segoe UI, Frutiger, Trebuchet MS, Verdana, sans-serif.

Use:

-   Dark navy text for readability.
-   White text shadows on selected headings.
-   Clear visual hierarchy.
-   Comfortable line height.
-   Consistent font sizes.

Never allow translucent backgrounds to make text unreadable.

1.6 DECORATIVE ASSETS

Create original inline SVG/CSS illustrations.

Required visual assets:

-   Glossy dolphin.
-   Goldfish.
-   Clownfish.
-   Four-leaf clover.
-   Palm leaf.
-   Glass star.
-   Glass heart.
-   Water droplets.
-   Transparent soap bubbles.
-   Globe with decorative ring.
-   Glossy blue MSN-inspired buddy avatar.
-   Glossy speech bubble.
-   CD and music note.
-   Original four-color operating-system-inspired flag symbol.

These should be reusable throughout the application.

Do not rely on external image URLs for essential interface assets.

1.7 ANIMATIONS

Implement:

-   Floating bubbles.
-   Slowly moving clouds.
-   Subtle background parallax.
-   Fish swimming across the footer.
-   Button shimmer.
-   Glass-panel appearance transitions.
-   Bubble pop interactions.
-   Notification entrance animations.
-   Smooth dropdowns.
-   Hover illumination.
-   Page transitions.

Animations must be subtle and performant.

Requirements:

-   Respect prefers-reduced-motion.
-   Avoid excessive DOM updates.
-   Avoid unnecessary animation libraries.
-   Provide a global sound mute control.
-   Remember sound preference.
-   Sound effects must be optional and disabled by default.

============================================================ 2.
APPLICATION LAYOUT
============================================================

Create a polished responsive forum layout.

DESKTOP

TOP NAVIGATION

A glossy Windows Vista-inspired navigation bar.

Include:

-   AeroLagoon logo.
-   Home.
-   Forums.
-   Members.
-   Search.
-   Messages.
-   Notifications.
-   User profile.
-   Login/register when logged out.
-   User menu when authenticated.

Add an original Start-orb-inspired home button.

LEFT SIDEBAR

Display:

-   Forum categories.
-   Board shortcuts.
-   Online members.
-   Community statistics.
-   Quick links.
-   Optional featured community widget.

MAIN CONTENT

Display forum pages inside layered glass application windows.

RIGHT SIDEBAR

Where screen space allows:

-   Latest discussions.
-   Top contributors.
-   Online users.
-   Community announcements.
-   Recent activity.

FOOTER

Include:

-   Moving decorative fish.
-   Copyright.
-   Navigation links.
-   Live community statistics.
-   Digital clock.
-   Current theme indicator.

MOBILE

Build a genuinely mobile-first responsive experience.

Requirements:

-   Collapsible navigation.
-   Accessible mobile menu.
-   Single-column forum layout.
-   Properly sized buttons.
-   Touch-friendly interactions.
-   No horizontal overflow.
-   Responsive profile cards.
-   Mobile-friendly editor.
-   Readable typography.
-   Properly sized modal windows.

Do not simply shrink the desktop layout.

============================================================ 3.
AUTHENTICATION AND ACCOUNTS
============================================================

Implement complete account functionality.

REGISTRATION

Fields:

-   Username.
-   Email.
-   Password.
-   Confirm password.

Requirements:

-   Username uniqueness.
-   Email uniqueness.
-   Password strength validation.
-   Secure password hashing using Argon2id or bcrypt.
-   Server-side validation.
-   Friendly validation messages.
-   Registration rate limiting.

LOGIN

-   Username or email.
-   Password.
-   Remember-me option where supported.
-   Secure session handling.
-   Login rate limiting.
-   Generic authentication errors that do not expose account existence.

LOGOUT

Properly invalidate the session server-side.

SESSIONS

Use secure session cookies:

-   HttpOnly.
-   Secure in production.
-   SameSite protection.
-   Appropriate expiration.
-   Server-side session storage.

Never store passwords or authentication tokens in localStorage.

============================================================ 4. USER
PROFILES ============================================================

Every registered member receives a customizable profile.

Profile information:

-   Username.
-   Avatar.
-   Biography.
-   Signature.
-   Join date.
-   Post count.
-   Thread count.
-   Reputation.
-   Rank.
-   Online status.
-   Recent threads.
-   Recent replies.
-   Recent activity.

AVATAR SELECTION

Create a gallery of original glossy avatars:

-   Blue buddy.
-   Dolphin.
-   Goldfish.
-   Clownfish.
-   Clover.
-   Glass star.
-   Globe.
-   Heart.
-   Water droplet.

Allow users to select and update their avatar.

RANK PROGRESSION

Automatically calculate ranks from post count.

-   Plankton: 0 posts.
-   Goldfish: 10 posts.
-   Clownfish: 30 posts.
-   Dolphin: 75 posts.
-   Sky Whale: 150 posts.

Display ranks using themed glossy badges.

Rank progression must be calculated server-side.

MSN-STYLE STATUS

Allow members to choose:

-   Online.
-   Away.
-   Busy.
-   Appear Offline.

Show a colored status indicator next to usernames.

Online-user lists must use actual recent activity.

Appear Offline must hide the user’s visible online status from other
members.

============================================================ 5. FORUM
SYSTEM ============================================================

Build a complete hierarchical forum.

CATEGORIES AND BOARDS

Seed approximately four categories with ten boards.

Suggested categories:

1.  Welcome Lagoon.
2.  Nostalgia Zone.
3.  Tech & Skins.
4.  Off-Topic Ocean.

Suggested boards:

-   Introductions.
-   Announcements.
-   General Discussion.
-   Frutiger Aero.
-   Windows Nostalgia.
-   Old Internet.
-   Linux & Customization.
-   Hardware & Gaming.
-   Creative Showcase.
-   Random Chat.

Every category and board must have:

-   Name.
-   Description.
-   Icon.
-   Thread count.
-   Post count.
-   Latest post information.
-   Appropriate permissions.

THREADS

Users must be able to:

-   Create threads.
-   Edit their own threads.
-   Delete their own threads.
-   Reply.
-   Quote posts.
-   View threads.
-   Bookmark threads.
-   Report threads.
-   Follow threads.

Moderators and administrators can:

-   Pin threads.
-   Lock threads.
-   Move threads.
-   Delete threads.
-   Restore deleted threads where supported.

Implement pagination.

Track thread views without allowing trivial repeated refreshes to
inflate counts excessively.

POSTS

Support:

-   Markdown or BBCode.
-   Bold.
-   Italic.
-   Underline.
-   Links.
-   Images through validated URLs.
-   Code blocks.
-   Quotes.
-   Lists.
-   Emoji.

Use a secure rendering pipeline.

Sanitize all user-generated content before rendering.

Never allow executable HTML or JavaScript.

REACTIONS

Implement:

-   Bubble.
-   Star.
-   Heart.
-   Clover.

Each user can have one reaction per post.

Users can change or remove their reaction.

Reaction counts must update without a full page reload.

Persist every reaction in the database.

SEARCH

Implement actual database-backed search across:

-   Thread titles.
-   Thread descriptions.
-   Post content.
-   Usernames.

Include:

-   Search results.
-   Pagination.
-   Relevant snippets.
-   Highlighted search terms.
-   Sort by relevance.
-   Latest activity.
-   Most replies.
-   Most views.

UNREAD DISCUSSIONS

Track read state per user.

Show clear unread markers for threads with newer activity.

Provide a mark-as-read action.

============================================================ 6.
NOTIFICATIONS
============================================================

Build a fully functional notification system.

Trigger notifications for:

-   Someone replies to your thread.
-   Someone quotes your post.
-   Someone reacts to your post.
-   Someone sends you a private message.
-   A moderator takes an action affecting your content.

Features:

-   Notification bell.
-   Live unread count.
-   Notification dropdown.
-   Notification history.
-   Mark individual notification as read.
-   Mark all as read.
-   Navigate to the relevant thread or post.

Avoid notifying users about their own actions.

Use efficient polling or WebSockets where appropriate.

============================================================ 7. PRIVATE
MESSAGING ============================================================

Create a complete private messaging system inspired by MSN Messenger.

Features:

-   Inbox.
-   Sent messages.
-   Conversation list.
-   Conversation view.
-   New message.
-   Unread indicators.
-   Message timestamps.
-   Read status.
-   Delete conversation from personal inbox.

Visual design:

-   Blue glass conversation panels.
-   Glossy buddy avatars.
-   Rounded message bubbles.
-   Different styling for incoming and outgoing messages.
-   Subtle message arrival animations.

Enforce server-side permissions.

Users must only access conversations they participate in.

============================================================ 8. LIVE
SHOUTBOX ============================================================

Create an MSN-style community shoutbox.

This should be one of AeroLagoon’s signature features.

Requirements:

-   Persistent database storage.
-   Near-real-time message updates.
-   Username and avatar.
-   Status indicator.
-   Timestamp.
-   Message history.
-   Message length limits.
-   Rate limiting.
-   Moderation controls.
-   Proper access control.

Use WebSockets if the environment supports them.

Otherwise, implement efficient polling.

Messages posted by one user must appear for other users.

Do not use hardcoded messages as live chat.

============================================================ 9.
MODERATION AND ADMINISTRATION
============================================================

Implement three roles:

-   Member.
-   Moderator.
-   Administrator.

PERMISSIONS

Members:

-   Create discussions.
-   Reply.
-   Edit and delete their own content.
-   React.
-   Report content.
-   Send permitted private messages.

Moderators:

-   Lock threads.
-   Pin threads.
-   Move threads.
-   Delete inappropriate content.
-   Handle reports.
-   Ban and unban users where authorized.

Administrators:

-   All moderator permissions.
-   Manage accounts.
-   Promote and demote moderators.
-   Manage categories and boards.
-   Manage site settings.
-   View moderation logs.
-   Manage bans.

INITIAL ADMINISTRATOR

The first account must not automatically become administrator merely
because an unauthenticated registration request arrives first.

Use a safe initialization process or one-time setup procedure.

If demo mode is enabled, provision the demo administrator through the
seed script.

Never expose production administrator credentials in publicly deployed
environments.

ADMIN DASHBOARD

Create a dedicated interface containing:

-   Total registered users.
-   Active users.
-   Total threads.
-   Total posts.
-   Recent registrations.
-   Pending reports.
-   Banned accounts.
-   Moderation activity.

REPORTS

Users can report:

-   Posts.
-   Threads.
-   Profiles.

Reports must be stored in the database.

Moderators can:

-   Review.
-   Dismiss.
-   Resolve.
-   Add internal moderation notes.

Record important moderation actions in an audit log.

============================================================ 10. HOME
PAGE ============================================================

The homepage must feel like the entrance to a vibrant online community.

WELCOME BANNER

Large glass panel featuring:

-   AeroLagoon branding.
-   Welcome message.
-   Short community description.
-   Register button when logged out.
-   Community activity information.

FORUM OVERVIEW

Display categories and boards with:

-   Icons.
-   Descriptions.
-   Thread counts.
-   Post counts.
-   Last post.
-   Latest author.

COMMUNITY WIDGETS

Include:

-   Live shoutbox.
-   Latest discussions.
-   Most active members.
-   Online members.
-   Community announcements.
-   Recent activity.

STATISTICS

All statistics must come from database queries.

Display:

-   Total members.
-   Total threads.
-   Total posts.
-   Currently online members.

EMPTY STATES

Create beautiful empty states.

Use a sad little goldfish illustration when a board or section has no
content.

Include useful calls to action.

============================================================ 11.
ADDITIONAL FEATURES
============================================================

DAY AND SUNSET THEMES

Implement two complete themes.

Day: - Bright blue sky. - White clouds. - Green landscape. - Bright aqua
glass.

Sunset: - Warm orange horizon. - Pink and purple atmospheric
gradients. - Deeper blue glass. - Warm lighting.

Switching themes must update the entire interface consistently.

Save the preference in the database for authenticated users.

For guests, use an appropriate non-sensitive preference mechanism.

GLOBAL CLOCK

Display a live digital clock in the footer.

Use the visitor’s local time.

SOUND SETTINGS

Optional interface sounds:

-   Bubble pop.
-   Message arrival.
-   Notification.
-   Button interaction.

Include a global mute toggle.

Sound must be disabled by default.

BOOKMARKS

Allow users to bookmark discussions.

Provide a dedicated bookmarks page.

USER ACTIVITY

Display recent public activity on member profiles.

Respect privacy and moderation settings.

ERROR PAGES

Create custom pages for:

-   404. 
-   403. 
-   500. 
-   Offline/unavailable states.

Each page must preserve the Frutiger Aero visual identity.

============================================================ 12.
DATABASE ARCHITECTURE
============================================================

Use a properly normalized relational database.

Suggested tables:

-   users
-   sessions
-   categories
-   boards
-   threads
-   posts
-   reactions
-   notifications
-   conversations
-   conversation_members
-   messages
-   shouts
-   reports
-   bans
-   bookmarks
-   thread_reads
-   user_settings
-   moderation_logs

Requirements:

-   Primary keys.
-   Foreign keys.
-   Appropriate cascading behavior.
-   Unique constraints.
-   Database indexes.
-   Timestamps.
-   Transactional operations.
-   Parameterized SQL queries.
-   Proper migrations or schema initialization.

Avoid storing redundant information unless there is a clear performance
reason.

Use database transactions for multi-step operations.

Create indexes for commonly queried fields.

Do not allow deleted users or content to leave broken references.

Use soft deletion where restoring content is necessary.

============================================================ 13.
SECURITY REQUIREMENTS
============================================================

Security is mandatory.

Implement:

-   Argon2id or bcrypt password hashing.
-   Secure session management.
-   CSRF protection.
-   XSS prevention.
-   Content sanitization.
-   SQL injection protection.
-   Authentication middleware.
-   Server-side authorization.
-   Login rate limiting.
-   Registration rate limiting.
-   Posting rate limiting.
-   Shoutbox rate limiting.
-   Input validation.
-   Maximum content lengths.
-   Secure HTTP headers.
-   Safe URL validation.
-   Appropriate cookie settings.
-   Access restrictions on private messages.
-   Protection against unauthorized role changes.

Never trust role information supplied by the frontend.

Never rely on hidden buttons as access control.

Every protected operation must verify authorization on the server.

Prevent users from:

-   Editing another person’s posts.
-   Deleting another person’s posts.
-   Accessing private conversations they do not belong to.
-   Promoting themselves.
-   Bypassing bans.
-   Posting in locked threads.
-   Reacting multiple times using duplicate requests.

Provide safe error messages without exposing internal stack traces.

============================================================ 14.
TECHNICAL ARCHITECTURE
============================================================

First inspect the environment.

Determine:

-   Available frontend framework.
-   Backend capabilities.
-   Database availability.
-   Authentication capabilities.
-   Deployment environment.
-   Existing project structure.

Use the platform’s native capabilities whenever possible.

If no backend is provided, use:

-   Node.js.
-   Express.
-   better-sqlite3.
-   SQLite.
-   Secure server-side sessions.
-   A modern frontend framework if appropriate.

Choose stable, compatible dependencies.

Do not introduce unnecessary infrastructure.

SUGGESTED PROJECT STRUCTURE

Organize the application cleanly.

Separate:

-   Database.
-   Database migrations.
-   Authentication.
-   API routes.
-   Middleware.
-   Business logic.
-   Validation.
-   Frontend pages.
-   Reusable components.
-   Styles.
-   SVG assets.
-   Tests.
-   Seed scripts.

Use reusable components for the visual design system.

Keep business logic out of presentation components.

Use consistent naming conventions.

Add comments where they genuinely improve maintainability.

============================================================ 15.
PERFORMANCE AND ACCESSIBILITY
============================================================

The website must feel responsive and lightweight.

Requirements:

-   Lazy-load nonessential content.
-   Paginate large datasets.
-   Avoid unnecessary database queries.
-   Prevent N+1 query problems.
-   Optimize animations.
-   Avoid oversized dependencies.
-   Use efficient polling.
-   Prevent layout shifts.
-   Keep JavaScript errors at zero.

ACCESSIBILITY

-   Semantic HTML.
-   Keyboard navigation.
-   Visible focus indicators.
-   Accessible labels.
-   Appropriate ARIA attributes.
-   Sufficient contrast.
-   Reduced-motion support.
-   Accessible modals.
-   Screen-reader-friendly notifications.

Frutiger Aero does not excuse bad usability.

============================================================ 16.
DEMONSTRATION DATA
============================================================

Create a seed script.

It should generate:

-   Approximately 8 clearly identified demonstration users.
-   Approximately 20 threads.
-   Approximately 80 posts.
-   Reactions.
-   Example notifications.
-   Example private conversations.
-   Shoutbox messages.
-   Example reports.

Provide a dedicated demo administrator account.

Show its credentials in the README for local development only.

Clearly label seeded accounts and content as demonstration data.

Do not mix demonstration data with production user activity.

The application must remain functional with an empty database.

============================================================ 17. TESTING
AND VERIFICATION
============================================================

Do not finish after generating the frontend.

Actually test the application.

Create automated tests for important functionality.

AUTHENTICATION TESTS

-   Register an account.
-   Reject duplicate usernames.
-   Reject duplicate emails.
-   Login successfully.
-   Reject incorrect passwords.
-   Logout successfully.
-   Verify password hashes are not plaintext.

FORUM TESTS

-   Create a thread.
-   Reply to a thread.
-   Edit an owned post.
-   Reject editing another user’s post.
-   Delete an owned post.
-   Add a reaction.
-   Toggle a reaction.
-   Verify database persistence.

PERMISSION TESTS

-   Normal members cannot access admin endpoints.
-   Normal members cannot perform moderator actions.
-   Users cannot change their own roles.
-   Banned users cannot create content.
-   Users cannot access other people’s private messages.

SECURITY TESTS

-   Test malicious HTML input.
-   Test script injection.
-   Test SQL injection attempts.
-   Test CSRF protection.
-   Test rate limiting.
-   Test invalid URLs.

MULTI-USER TESTS

Simulate two separate accounts.

Verify:

1.  Account A creates a thread.
2.  Account B can see the thread.
3.  Account B replies.
4.  Account A receives a notification.
5.  Both accounts see updated reaction counts.
6.  Account A and B can exchange private messages.
7.  Shoutbox messages appear for both users.

VISUAL TESTS

Inspect:

-   Desktop layout.
-   Tablet layout.
-   Mobile layout.
-   Registration.
-   Login.
-   Forum index.
-   Thread view.
-   Profile.
-   Admin dashboard.
-   Private messages.
-   Modals.
-   Empty states.

Fix broken layouts and console errors.

============================================================ 18.
DEFINITION OF DONE
============================================================

AeroLagoon is only considered complete when all of the following are
true:

[ ] Application starts successfully. [ ] Database initializes correctly.
[ ] Database persists across restarts. [ ] Users can register. [ ] Users
can log in and log out. [ ] Profiles can be viewed and edited. [ ]
Avatars can be changed. [ ] Online statuses work. [ ] Users can create
threads. [ ] Users can reply. [ ] Users can edit and delete their own
posts. [ ] Moderation permissions work server-side. [ ] Reactions work
and persist. [ ] Search returns real database results. [ ] Notifications
work. [ ] Private messaging works. [ ] Shoutbox updates across accounts.
[ ] Reports can be submitted and reviewed. [ ] Theme switching works. [
] Mobile layout works. [ ] All navigation links work. [ ] All buttons
have real functionality. [ ] Security tests pass. [ ] No critical
console errors. [ ] No unfinished features. [ ] README contains complete
setup instructions. [ ] Demo environment works.

Do not mark unchecked features as complete.

============================================================ 19. BUILD
EXECUTION STRATEGY
============================================================

Work in clearly defined implementation stages.

STAGE 1: ENVIRONMENT INSPECTION

Inspect the existing environment and determine the best architecture.

STAGE 2: FOUNDATION

Set up the application, database, schema, migrations, and seed system.

STAGE 3: AUTHENTICATION

Implement registration, login, logout, sessions, and permissions.

STAGE 4: FORUM ENGINE

Implement categories, boards, threads, posts, editing, deletion,
pagination, and reactions.

STAGE 5: COMMUNITY SYSTEMS

Implement profiles, online statuses, notifications, private messages,
and shoutbox.

STAGE 6: MODERATION

Implement roles, reports, bans, admin tools, and moderation logs.

STAGE 7: VISUAL DESIGN

Implement the complete Frutiger Aero design system and responsive
layouts.

Do not leave the visual design until the final minutes. Establish the
visual system early and apply it consistently throughout development.

STAGE 8: INTEGRATION

Connect every frontend component to real backend operations.

STAGE 9: TESTING

Run automated tests and manually verify complete workflows.

STAGE 10: FINAL POLISH

Fix bugs, accessibility issues, responsive problems, performance
problems, and visual inconsistencies.

============================================================ 20. FINAL
DELIVERABLE ============================================================

Deliver a complete, runnable AeroLagoon application.

IF WORKING IN AN EXISTING PROJECT ENVIRONMENT:

-   Create the actual project files.
-   Modify existing files when appropriate.
-   Install necessary dependencies.
-   Initialize the database.
-   Run the application.
-   Execute tests.
-   Fix errors before reporting completion.

IF OPERATING IN A TEXT-ONLY ENVIRONMENT:

-   Output every required file in full.
-   Include its exact file path.
-   Never truncate code.
-   Include installation commands.
-   Include database initialization commands.
-   Include seed commands.
-   Include startup commands.
-   Include demo credentials for local development.
-   Include the complete README.

Do not output just a plan.

Do not stop after creating a homepage.

Do not replace backend functionality with mock interactions.

Do not claim to have tested something you did not run.

FINAL OBJECTIVE:

Create an exceptionally polished, fully functional, persistent,
multi-user forum that feels like an alternate 2007 internet community.

AeroLagoon should look like Windows Vista and MSN Messenger had a
beautiful aquatic-themed child, while behaving like a modern, secure,
professionally engineered web application.

MAKE EVERY PIXEL INTENTIONAL. MAKE EVERY INTERACTION REAL. MAKE EVERY
DATABASE OPERATION PERSISTENT. BUILD THE ACTUAL PRODUCT.
