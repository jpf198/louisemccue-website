# Louise McCue

A static author website for Louise McCue.

- `index.html` — homepage
- `about.html` — about Louise
- `book.html` — debut book updates
- `newsletter.html` — mailing list signup
- `contact.html` — contact form
- `messages.html` — private contact-message inbox
- `styles.css` — shared responsive styles

To preview locally, run `python3 -m http.server` from this directory and open `http://localhost:8000`.

The homepage and newsletter page use the same Kit form and are styled by `styles.css`. Keep both
HTML embeds in sync when changing fields. Manage subscription settings in Kit; its JavaScript
enhances the inline signup experience.

## Paperback preorders: not ready to publish

The preorder pages are drafts; do not merge or accept payments until all of these are complete:

1. Set up the SumUp Online Store and a paperback product at the confirmed price. Replace the
   preorder-page placeholder with the verified product or store URL. Confirm the checkout takes
   payment immediately and enforces a maximum of five copies per order; do not rely on website
   wording to enforce the limit. Confirm SumUp supports preorders and the planned dispatch window.
2. Verify packed dimensions and weight for five books, and verify Royal Mail prices, destination
   availability, surcharges, customs arrangements and compensation for the full order value.
   The table is indicative online pricing for a 500 g parcel as of December 2026, not a live quote.
   Configure each delivery zone and fee in SumUp and verify them for representative destinations,
   multiple quantities, and collection. Confirm a suitable collection location.
3. Finalise and publish the seller's legally required details, cancellation/return costs and
   address, model cancellation form, and full privacy notice. Obtain appropriate legal advice,
   including for international sales. Link these details from both the website and SumUp checkout.
4. Perform a real end-to-end test of the checkout, payment, confirmation, cancellation/refund,
   addresses, collection, and shipping rates before offering paid preorders.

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

Hidden pages at `/readers/vote.html` and `/readers/comments.html` are reached via the QR code/link
printed in the book. They are not linked from the site, are `noindex`, and are disallowed in `robots.txt`.
There is no per-visitor code: anyone with the link can view.

- Visitors see a cookie prompt. If they decline, they can only see the vote counts and approved comments.
- If they accept, a random `reader_id` cookie (1 year) is stored. It identifies them for voting (one vote each,
  changeable) and commenting, and they are not asked again.

Setup:
1. Create a free Supabase project and run `supabase/schema.sql` in the SQL editor.
2. Put the project URL and anon key in `readers/js/config.js` (both are public values).
3. Optionally run `supabase/seed.sql` for sample votes/comments (delete queries are in the file).
4. Moderate comments in the Table Editor: new comments have `approved = false`; set to `true` to publish.

RLS is enabled with no policies, so the browser can only use the functions in the schema. The cookie id
is client-generated, so this is deterrence against casual repeat voting, not strong protection.
