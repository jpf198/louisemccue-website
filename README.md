# Louise McCue

A static author website for Louise McCue.

- `index.html` — homepage
- `about.html` — about Louise
- `book.html` — debut book updates
- `stay-in-touch.html` — contact form and mailing list signup
- `messages.html` — private contact-message inbox
- `styles.css` — shared responsive styles

To preview locally, run `python3 -m http.server` from this directory and open `http://localhost:8000`.

The homepage and stay-in-touch page use the same Kit form and are styled by `styles.css`. Keep both
HTML embeds in sync when changing fields. Manage subscription settings in Kit; its JavaScript
enhances the inline signup experience.

The stay-in-touch page and footer list TikTok, Instagram and Facebook as coming soon. Add links
when Lou's profile URLs are available, keeping the footer consistent across pages.

## Contact messages (Supabase)

Before publishing the contact page, complete this setup in the existing Supabase project:

1. Run `supabase/contact.sql` in the SQL editor. This creates a private inbox and two functions:
   one accepts submissions, and the other only returns messages to explicitly authorised accounts.
2. In Authentication > Users, create Louise's email/password user. Louise should set a strong
   password privately; do not put passwords or service-role keys in this repository. Ensure email
   sign-in is enabled and restrict public signup if it is not needed.
3. Copy that user's UUID from Authentication > Users. In the SQL editor, grant inbox access by
   running `insert into public.contact_inbox_users (user_id) values ('USER_UUID');`, replacing
   `USER_UUID` with the UUID. Never grant the browser direct access to either contact table.
4. Open `/messages.html` and sign in as Louise. Test the contact form and confirm the message
   appears in the inbox. Also confirm an unauthorised account cannot read messages.

Messages are stored in Supabase; no email notifications are sent. The inbox requires sign-in each
time the page is opened. Supabase Auth rate limits apply to sign-in; the public contact form has
no CAPTCHA or application-level spam protection.

## Readers' vote & comments (Supabase)

The hidden readers' room at `/readers/vote.html` is reached via the QR code/link printed in the book.
It is not linked from the site, is `noindex`, and is disallowed in `robots.txt`. The old
`/readers/comments.html` URL redirects to the conversation. There is no per-visitor code: anyone
with the link can view.

- Visitors can read the vote counts and full comment history without accepting cookies. They must accept
  to vote, and must have voted to post a comment or reply. Votes can be changed.
- If they accept, a random `reader_id` cookie (1 year) is stored and they are not asked again.
- Comments and replies appear immediately, newest first; replies are nested under their parent comment.
- A reader's first posting name is locked for subsequent comments while their cookie is retained.
  For existing readers who used different names, their earliest comment determines the name.

Setup:
1. Create a free Supabase project and run `supabase/schema.sql` in the SQL editor.
2. Put the project URL and anon key in `readers/js/config.js` (both are public values).
3. Optionally run `supabase/seed.sql` for sample votes/comments (delete queries are in the file).

For an existing Supabase project, run `supabase/readers-chat-migration.sql`,
`supabase/readers-chat-live-comments-migration.sql`, and `supabase/readers-chat-name-migration.sql`
in that order. The second migration removes the old approval field, makes all existing comments
visible, and returns the complete thread history. The third locks each reader's posting name.
Do not re-run `schema.sql` on an existing project.

RLS is enabled with no policies, so the browser can only use the functions in the schema. The cookie id
is client-generated, so this is deterrence against casual repeat voting, not strong protection.
