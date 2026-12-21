# Subscriber Kingdom — Privacy Policy

Subscriber Kingdom is an automated tool run by the owner of the YouTube channel
[@Subscriber_Kingdom](https://www.youtube.com/@Subscriber_Kingdom). It uses YouTube API Services.

**What it accesses.** The owner's own channel: the public subscriber count (YouTube Data API), the
channel's subscriber gains and losses (YouTube Analytics API, aggregated numbers only), the permission
to upload the channel's daily video, and the **public comments** posted on the channel's videos.

**Commenters' names.** When you comment on a Subscriber Kingdom video, your public YouTube display
name (without the "@") may be given to one villager and shown in later videos. Only the display name
and the public channel ID are stored (the ID makes sure each person names one villager only). The
comment text is read once to spot a job request ("can I work at the tavern?") or a chosen name ("call me
Violet"), or a note that you could not find your villager ("I can't see myself", so you are shown in the
next video), and is then discarded: only the resulting job, name and the day of that note are stored, never the text.
The day you last commented is stored too, and when your villager stands trial in the video, the number of likes on your
comment (a number YouTube shows with every public comment) is kept until the verdict the next day. The direction you ask the Explorers to walk ("!north", "!east", "!south" or "!west") is kept with the public channel ID, and nothing else of the comment; it counts until the next discovery. While a timed event lasts (a caravan, a bandit camp), that you wrote its command ("!trade" or "!fight") is kept with the public channel ID; it counts until the event is over. Names that are offensive are skipped. To have your name removed, reply to any
video asking for it or contact the channel: it is added to a block list and disappears from the next
video (the repository's copies of the days before stay as they are, unless you ask for those too). From time to time the owner also reads the public comments of a video, as any viewer can, sometimes with the help
of an AI assistant (Anthropic's Claude), to decide what to build next and to find comments the tool misread; nothing from
them is stored. No other data about viewers or subscribers is accessed or stored.

**What it stores.** The daily subscriber number, the simulated kingdom state of every day (including the names,
public channel IDs, directions and commands above; the copies of past days stay in the repository, which is public) and the IDs of uploaded videos, in the project repository. OAuth credentials are kept only in the owner's local `.env` file
and in encrypted GitHub Actions secrets; they are never shared with anyone.

**Third parties.** Data is sent only to Google/YouTube through YouTube API Services; the text of public comments the owner
reads with the AI assistant (see above) is processed by Anthropic for that reading only. By using this
service you are also bound by the [YouTube Terms of Service](https://www.youtube.com/t/terms) and the
[Google Privacy Policy](https://policies.google.com/privacy).

**Revoking access.** Access can be revoked at any time at
[Google security settings](https://security.google.com/settings/security/permissions).

**Contact.** Through the YouTube channel [@Subscriber_Kingdom](https://www.youtube.com/@Subscriber_Kingdom).

Last updated: 2026-12-20.
