# NEXA

A learning project for a real estate agency website. The local Next.js app includes a searchable homepage and individual detail pages for fictional Adelaide listings.

## Run it in VS Code

Open this folder in VS Code and use **Terminal → New Terminal**. On Windows, `npm.cmd` runs npm from PowerShell.

```powershell
npm.cmd ci
npm.cmd run dev
```

Run `npm.cmd ci` on a fresh checkout to install the versions recorded in `package-lock.json`. Open [http://127.0.0.1:3000](http://127.0.0.1:3000) while the development server is running. Next.js updates the page when you save source changes. Use `Ctrl+C` in the terminal to stop the server.

## Follow the setup

1. **Install the tools.** `package.json` lists Next.js, React, TypeScript, Tailwind CSS and ESLint. It also defines the commands you run in the terminal. The lockfile records the resolved versions so another machine can reproduce the install.
2. **Create the route.** `src/app/page.tsx` is the file Next.js serves at `/`. This is the App Router convention. `src/app/layout.tsx` provides the HTML document, metadata, header and footer around the page. When a future route is added, it will use the same root layout.
3. **Shape the listings.** `src/lib/properties.ts` defines the `Property` type and three sample objects. For example, `bedrooms` is a number, and listing `type` can be `buy` or `rent`. TypeScript flags incompatible values while you edit or build.
4. **Turn a listing into UI.** `src/components/property-card.tsx` is a React component. It receives one listing through its `property` prop and uses JSX to display the address, photo, price and features. The homepage calls `.map()` on the results to give each matching listing its own card. The stable `id` serves as the React key.
5. **Style the page.** `src/app/globals.css` imports Tailwind and defines the colours, typography and responsive layout. It loads the bundled Manrope font and applies it across the site. Media queries change the property grid from three columns on a wide screen to one on a phone. `public/properties/` contains the local JPEG assets. Next.js’s `Image` component serves sizes suited to the viewport.
6. **Play the homepage video.** `src/components/hero-banner.tsx` uses a native video element with a matching still frame. After the page loads, React asks the browser to play the silent loop unless the visitor prefers reduced motion. The playback button uses the video's play and pause events to update its label. The search form sits above the video and submits its filters as usual.
7. **Arrange the homepage.** `src/components/property-discovery.tsx` places the video and search above the introduction, service cards, latest listings, appraisal cards, property guides and contact banner. The listings use each property's sample listing date to show the newest first. The contact link opens a demo form that processes sample details in the browser.

## Trace one search

Try **Rent**, **Bowden** and **2+ bedrooms**. The browser submits an ordinary GET request and shows `/?type=rent&suburb=Bowden&beds=2#listings` in the address bar. `#listings` scrolls to the results section, while `type`, `suburb` and `beds` go to the server as query parameters.

1. `page.tsx` waits for `searchParams` and validates the listing type and bedroom count. It trims and limits suburb text to 60 characters.
2. `filterProperties()` in `properties.ts` checks each listing against all three conditions. An empty field leaves that condition open. Suburb matching ignores case and accepts partial names.
3. The page displays the one matching card. Try **Buy** with **Bowden** to see the empty state. Since the selected values are in the URL, refreshing or sharing it preserves the search.

To see the data flow while editing, change the price of the Bowden apartment in `properties.ts`, save the file, then check the card in the browser. To see a TypeScript check, temporarily put quotation marks around the `bedrooms` number and run the type check. Restore the number afterward.

## Open a property page

Click **18 Wattle Lane** in the listings. The link uses the property's `id` to open `/properties/norwood-villa`. In `src/app/properties/[id]/page.tsx`, the folder name `[id]` tells Next.js to pass `norwood-villa` to the page as a route parameter.

The page finds that ID in `properties.ts` and displays its photo, price, description and features. The card and detail page both read the same record. Try changing the price again and checking both pages. During a production build, `generateStaticParams()` tells Next.js which property pages it can prepare in advance.

## Public demo

The GitHub Pages workflow builds a static copy of NEXA on pushes to `master`. When a Supabase backend is configured, the browser loads published listings, the homepage banner, navigation, and custom pages from Supabase. Publishing those records takes effect on the next page load without building the site again.

## Verify changes

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
```

ESLint checks the source against code and Next.js rules. TypeScript checks values and component contracts. The build compiles the application for production.

The public site uses sample listings and an appraisal preview until you connect a backend. The local server binds to `127.0.0.1`, the demo pages request exclusion from search indexing, and Git ignores local `.env` files.

## Backend and staff accounts

The frontend can stay on GitHub Pages. Supabase handles sign-in, stores listings and appraisal requests, and checks permissions for each request.

| Role | Listings | Appraisals | Staff accounts | Transactions | Website content |
| --- | --- | --- | --- | --- | --- |
| Visitor | View published listings | Submit a request | | | View published content |
| Editor | Add, edit, publish, and delete listings | View requests | | | View published content |
| Admin | Add, edit, publish, and delete listings | View requests, update status, and delete | Create editors | Track sales and leases | Manage the banner, navigation, and pages |

The CRM overview uses live counts from Supabase. Search and filter the listings, appraisal inbox, and transaction register in their own workspaces. In **Transactions**, an admin can record a sale or lease, update its status, and review the client, property, agent and amount.

### Edit the public website

- In **Listings**, add or edit a property, set its headline and land area, and choose the assigned agent. Add a cover photo and select up to 24 gallery photos in one batch. You can reorder the gallery and add up to four floor plans. Select **Publish on the website** when the listing is ready. A sale listing can pre-fill the calculator using the public calculator price or a single numeric display price.
- Invite an agent through **Staff accounts**. They can sign in, open **My agent profile**, add their photo and work contact details, and select **Show this profile on assigned listings**. Admins can manage all profiles under **Agents**. Public listing pages show contact details once both the profile and the listing are published.
- In **Homepage banner**, edit the headline and description and choose a photo or an MP4 video. A video can have a still image that displays before playback. **Publish banner** applies the change to the homepage.
- In **Pages**, create or edit an informational page. Use blank lines between paragraphs. Leave **Publish on the website** unchecked to save a draft. Published pages have a shareable address like `/content/?page=selling-with-nexa`.
- In **Navigation**, use **Header menu** or **Footer menu** to manage the links shown on the site. Link to a page from the CRM, a built-in site path such as `/contact`, or an external HTTPS URL. Lower display order numbers appear first. Links to draft pages are hidden. Remove a page's menu links before deleting it.

The browser resizes and compresses new photo uploads before sending them to Supabase. Full-size listing photos are capped at 1,920 pixels on the longest side and 475 KiB. Their previews are capped at 720 pixels and 125 KiB. Photo cards and gallery thumbnails use the smaller variant. The gallery loads additional full-size photos as the visitor opens them. Image floor plans get a higher limit of 2,560 pixels and 768 KiB to preserve labels. Photos go into the WebP-only `nexa-photos` bucket, while PDF floor plans and MP4 videos go into `nexa-media`. Use media intended for public viewing because uploaded file URLs are public, including when the listing is a draft.

The public listing page has separate **Photos** and **Floor plans** tabs. Its **Similar properties** section uses up to three published listings of the same sale or rental type, prioritising the same suburb, property type, and a nearby bedroom count.

The loan calculator runs in the visitor's browser. It models a principal-and-interest loan at a constant rate, with compounding on the selected repayment schedule. The estimates exclude lender fees and purchase costs. [Moneysmart mortgage calculator assumptions](https://moneysmart.gov.au/home-loans/mortgage-calculator)

### Temporary local backend

On Node.js 24, run these commands in one terminal and keep it open. Run `npm.cmd run dev` in a second terminal if the site is off.

```powershell
npm.cmd ci --prefix supabase/local
npm.cmd start --prefix supabase/local
```

The local process prints the path to the temporary admin's credentials file. Sign in at [127.0.0.1:3000/staff](http://127.0.0.1:3000/staff). Use an initial password when creating a local editor. This test backend stores accounts, data and uploads in local app data, and it applies the same content permissions as the hosted migrations. Run `npm.cmd run verify --prefix supabase/local` while the backend is running to test both roles with sample records.

### Hosted backend

1. Create or link a Supabase project using the [Supabase CLI](https://supabase.com/docs/guides/local-development). Apply the migration with `supabase db push`, and deploy the `create-editor` function with `supabase functions deploy create-editor`. The function checks the caller's role before using the server-side Auth administration API.
2. Disable public sign-up in the project's Auth settings. Add the intended site's `/staff/` address to the allowed Auth redirect URLs and configure SMTP if staff will set or reset passwords by email.
3. Create the first Auth user in the Supabase dashboard with a password chosen privately. In the project's SQL editor, replace the example email with that user's email and assign the admin role.

   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
     || jsonb_build_object('nexa_role', 'admin')
   where lower(email) = lower('admin@example.com')
   returning email;
   ```

4. Copy `.env.example` to `.env.local` and enter the project URL and its `sb_publishable_` key. For the public GitHub Pages build, set those same names as repository Actions variables and run the Pages workflow. Keep the secret and service role keys in Supabase.
5. Open `/staff/` and sign in. Use **Staff accounts** to create an editor. An editor can use an initial password you provide privately, or set their own password through their email. Listings start as drafts unless **Publish on the website** is selected.

## Demo imagery

The homepage banner uses an edited clip and still frame from [Modern House Interior by Abdullah | 4K on Pexels](https://www.pexels.com/video/modern-house-interior-5744424/). The files are in `public/hero/`.

The built-in image generation tool created three editorial photos for `public/services/`. The prompts called for a buyer approaching a renovated Adelaide sandstone bungalow, a property manager and owner talking in a contemporary townhouse courtyard, and two friends unpacking in a sunlit South Australian apartment. The scenes use natural light and contain no signage.

The built-in image generation tool produced these fictional scenes. The final JPEGs are in `public/properties/`.

- `hero.jpg` — Photorealistic architectural editorial photograph for a premium Adelaide real estate homepage, very wide landscape composition around 2:1. Across the center and right is a low single-storey contemporary Australian home in sandstone with timber soffit, tall warmly lit windows and interior glow, refined straight rooflines, gum tree canopy and native grasses, photographed from its courtyard at early dusk. Left side about 40 percent is naturally dimmer with soft dark foliage, suitable for a white headline overlay. Natural light and texture, warm amber and cool sage, restrained luxury, clean framing, no people, no lettering, no signage, no watermark.
- `norwood.jpg` — Photorealistic landscape architectural real estate photograph, 3:2. Fictional restored sandstone frontage heritage villa in Norwood Adelaide Australia, pitched charcoal roof, small veranda, modern timber detailing and tidy native garden, premium editorial property photography, warm afternoon sunlight, clearly show the main home, natural colours. No people, writing, signage or watermark.
- `henley.jpg` — Photorealistic landscape architectural real estate photograph, 3:2. Fictional contemporary two-storey pale limestone and timber coastal house in Henley Beach, South Australia, large windows, soft dune grasses and muted blue sky, photographed from the street at golden hour, premium editorial property photography, natural colours. No people, writing, signage or watermark.
- `bowden.jpg` — Photorealistic landscape architectural real estate photograph, 3:2. Fictional contemporary brick apartment exterior in Bowden Adelaide Australia, landscaped pocket garden, warm brickwork, generous steel-framed windows, a few balcony plants, leafy street, daylight with soft shadows, premium editorial real estate photography, no people, no writing, no signage, no watermark.
