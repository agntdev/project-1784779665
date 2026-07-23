# Mama-Bhanja Story Bot — Bot specification

**Archetype:** content

**Voice:** warm and encouraging — write every user-facing message, button label, error, and empty state in this voice.

A Hindi-language Telegram bot delivering on-demand family-friendly Mama-Bhanja short stories with personalized repeat avoidance and admin story management. Stories are 200-400 words with optional morals, delivered through buttons and keywords with daily admin usage digests.

> This is the complete contract for the bot. Implement EVERY entry point, flow, feature, integration, and edge case below. The completeness review checks the bot against this document after each build pass.

## Primary audience

- Hindi-speaking parents
- grandparents
- children

## Success criteria

- Delivers unique story per request until pool exhausted
- Tracks user history to avoid repeats
- Admin receives daily story usage digest

## Entry points

Every feature must be reachable from the bot's command/button surface (button-first; only /start and /help are slash commands).

- **/start** (command, actor: user, command: /start) — Open main menu with greeting and story request instructions
- **नयी कहानी** (button, actor: user, callback: story:request) — Request new Mama-Bhanja story
  - inputs: user ID
  - outputs: story title, story body, moral (optional)
- **/admin** (command, actor: owner, command: /admin) — Admin interface for adding/listing stories
  - inputs: story title, story body, tags
  - outputs: story confirmation, story list

## Flows

### Story Request
_Trigger:_ user sends 'कहानी' or 'नयी कहानी' button

1. Check user history
2. Select unseen story
3. Send story with buttons: 'एक और', 'साझा करें', 'मुख्य मेनू'

_Data touched:_ User profile, Story, Request log

### Admin Management
_Trigger:_ /admin command

1. Verify admin credentials
2. Display story management interface
3. Process story addition/listing

_Data touched:_ Story

## Data entities

Durable data (must survive a restart) uses the toolkit's persistent store, never in-memory maps.

- **User Profile** _(retention: persistent)_ — Telegram user metadata and story history
  - fields: Telegram ID, display name, language, served stories list
- **Story** _(retention: persistent)_ — Mama-Bhanja story content and metadata
  - fields: title, body, tags, summary
- **Request Log** _(retention: persistent)_ — Record of story deliveries
  - fields: user ID, story ID, timestamp

## Integrations

- **Telegram** (required) — Bot API messaging and admin notifications
Call external APIs against their real contract (correct endpoints, ids, params); credentials from env. Do not fake responses.

## Owner controls

- Add/edit stories via /admin command
- View story list
- Receive daily digest of story activity

## Notifications

- Daily admin digest of new stories served

## Permissions & privacy

- Store user IDs and story preferences with opt-out implied by uninstall
- Filter explicit content in admin-submitted stories

## Edge cases

- All stories shown to user - implement repeat policy
- Admin story submission validation
- User requests story during system maintenance

## Required tests

- Verify story uniqueness per user
- Test daily digest delivery
- Validate admin command permissions

## Assumptions

- Seed with 50 pre-written stories
- Simple LIFO repeat policy when pool exhausted
- Family-friendly content filter enforced by admin
