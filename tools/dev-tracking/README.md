# Developer email – tracked links and landing pages

Branch `developer-landing`. Nothing here is live until a director approves and the steps below are done.

## How it works

1. In the team tracker (`app.dimensure.co.uk/samples/tracker/developers/`) a director types the person's first name, surname and company and presses **Make email**. This adds a row to `sample_links` with `pack = 'developers'` and an 8-letter code.
2. The page gives the developer email (Gian's design) with their first name filled in and every service link carrying `?r=<code>`. **Copy email** pastes it into a new email; **Download email** saves the HTML.
3. Each service button opens its own page on dimensure.co.uk:

   | Email button | Page |
   |---|---|
   | Dimensure Design Audit – Learn more / View sample reports | `developers-design-audit.html` (`#model`) |
   | Plot & road scans – Learn more / View sample reports | `developers-plot-road-scans.html` (`#reports`) |
   | Condition Survey – Learn more / View sample reports | `developers-condition-survey.html` (`#model`) |
   | QC Plot Records – Learn more | `developers-qc-plot-records.html` |
   | SHE Site – Learn more | `developers-she-site.html` |
   | Schedule a call / Try a Trial Check | `contact.html` |

   Every page has an **Other services** bar along the top (and "All services" = `developers.html`). The code and the visit are carried from page to page, so one visit shows every page they looked at.
4. `assets/dev-track.js` posts events to `dev-track.php` (site root), which relays them to the `sample-track` function with `pack = 'developers'`: pages viewed, 3D model opened, example reports read (to which page) and downloaded, and clicks on Schedule a call / Trial Check. Directors get a portal notification the first time a person opens it (at most once an hour per person).
5. All developer pages are `noindex`, not in the sitemap, `llms.txt` or the site menus.

## Test setup (current)

Nothing is on the live website. Everything runs on test:

- Pages: `https://app-test.dimensure.co.uk/developers-preview/` (the developer pages built by `build_dev.py` into `site/`, plus `tools/dev-tracking/preview/`: `.htaccess`, a test `dev-track.php` that relays to the **Dimensure Test** Supabase project, and `shot.php`). Images, other pages and the example reports load from the live site and the sample pack.
- Tracker: `https://app-test.dimensure.co.uk/samples/tracker/developers/` (sign in to the test portal first). On test it makes links to the preview pages.
- Tracking: `sample-track` on the Dimensure Test project runs `tools/dev-tracking/sample-track.index.ts`.
- App screenshots with site and company names replaced are made from the originals plus `app-shot-patches.json` (by `build_dev.py` for the site, and by `shot.php` on test).

## Go-live steps (after director approval)

1. Fill the placeholders (search for `MODEL:` / `REPORT:` comments and `data-pending`): the 14-gully Design Audit model and report, and the anonymised condition model and report.
2. Add Gian's email images to `images/email/` (the source images are in his preview email file) (logo.png, header-image.jpg, icon-*.png, footer-banner.jpg – names as in the email).
3. Deploy `tools/dev-tracking/sample-track.index.ts` as the new version of the `sample-track` edge function (dimensure-portal). The sample pack keeps working exactly as now.
4. Copy `developers-tracker.html` to `public_html/app.dimensure.co.uk/samples/tracker/developers/index.html` and `developer-email.template.html` next to it.
5. Merge to `main`, run `python3 build.py && python3 build_dev.py` (the developer pages are built by `build_dev.py` from `src/dev/`), push, and pull/deploy in cPanel.
6. Make a test email to yourself, open each link, and check the visit appears in the tracker.
