# Subham & Smriti

Start with `npm ci` and `npm run dev`. Open /subham. The development server binds to loopback and automatically opens the owner editor for local browsers. Keep it private and do not expose this development server through a tunnel. On an HTTPS deployment, sign in once with SUBHAM_PASSWORD from .env.local. The browser remembers the editor for 90 days. Use the editor to add three memories, write a letter, edit the promises and proposal, record or upload a voice note, paste a YouTube link, choose three quiz answers and add three poses. Preview runs without sending quiz answers or strips. Save before leaving the editor.

## Connect Supabase

1. Run all of supabase/seed.sql in the project's SQL Editor, even if the previous version ran. The new function checks a hash of GIFT_DB_TOKEN. Keep the original token for this database.
2. In the editor, click Save gift and check for “Saved for Smriti in Supabase”. Development uses .gift-local when Supabase is unavailable. If a draft was saved locally, keep the editor open and save again after setup. Production needs Supabase. There is no automatic upload of local drafts.
3. On a Next.js server, configure SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUBHAM_PASSWORD and GIFT_DB_TOKEN from .env.local. Keep these server-side. Build with npm run build and start with npm start. Use HTTPS for microphone access away from localhost. Use Copy invitation in the deployed owner editor to share the gift privately. A localhost link works only on this computer.

## What happens at midnight

The root page unlocks at 2026-12-31 18:30 UTC (1 January 2027 at 00:00 IST) and stays open. The first tap starts the voice note, with manual audio controls available. The song card opens YouTube. The editor saves all six photos and the voice note within a single gift under 3.95 MB. Saved gifts replace the original album display. Without a saved gift, the server tries the older album and can display sample illustrations.

Anyone with the link after midnight can view the story and submit answers. Replies shows the last completed quiz when you sign in. There is no identity check for Smriti. The booth sends only the combined JPEG to the private newyear-strips bucket and provides a local download even if the upload fails. Limit sharing to the intended recipient and keep the repository private.

Run npm test to exercise the editor, simulated midnight and slideshow.

After printing the photo strip, Smriti can record or upload a voice reply, review it and choose Send to Subham. Preview disables sending. The Replies tab loads the most recent message on sign-in. Run the updated seed.sql to enable the voice slot. Anyone with the unlocked link can replace the last reply.

## Smriti’s gift and the calendar

Run the updated supabase/seed.sql to enable Smriti’s editor and one-time password creation. She opens the invitation, then chooses Make a gift after midnight to set her own password. The first person with the private invitation to complete setup claims that editor. Only a salted password hash is stored in Supabase. No SMRITI_PASSWORD variable is used. The regular gift link still opens without signing in, and does not grant setup access.

After midnight IST, Smriti can use Make a gift or /smriti. Her editor works like /subham. Saving shares the latest version immediately. Subham can open it from Replies → Open Smriti’s gift. Each author receives responses in their own Replies tab on the next sign-in. Smriti's return gift is available only to the two signed-in editors. The original gift at / stays accessible by link after midnight.

Use Calendar in either editor to write notes for any day of 2027. Save the gift to include them. Tap Our 2027 on any unlocked slide to read the calendar for that gift.

## Shared photo calendar

Run the Shared photo calendar section at the end of supabase/seed.sql once in the same project. Both editors have a Memories tab. Select a day, optionally type a shared caption, then use Add photos or Selfie. Review each caption and tap Yes, upload to share. Cancel discards the selection without uploading. Each confirmed photo is saved in a separate private database row. The gift and public calendar are unchanged. Use All photos, Surprise me, or the calendar thumbnails to revisit photos. The refresh button loads the other person's latest additions.

The Calendar button on the countdown and story slides and the standalone /calendar page are available at any time. Dates are public. Personal gift notes appear in the unlocked story. Photos require an editor session or Smriti’s private invitation. Before she creates her password, opening the calendar with that link gives an hour of photo access without unlocking either editor. Keep the invitation private. After setup she can sign in with her password. The uploader can remove their pictures. JPEG copies are resized to at most 1920 pixels on the longest side, with a separate 320-pixel thumbnail. Keep original files separately for full-resolution backups. The database storage quota applies.

## Sharing the surprise

Share the homepage for a bunny preview. Set `SITE_URL` to your public HTTPS origin if you use a custom domain. Otherwise the preview uses the Vercel production domain or the request host. The card is generated during the build and contains no personal media.

Pages ask search engines to skip indexing. Anyone with the link can still open the gift after midnight IST.
