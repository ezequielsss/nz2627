# NZ Family Holidays · Family Edition v1.2
27 days: 22 December 2026 to 17 January 2027. Four tabs, Spanish default, English optional. 106 distinct optional places, 159 day-place suggestions. No accounts, analytics, backend or credentials.

## Replace an existing GitHub Pages deployment (recommended)
Keep the existing repository and URL. No need to delete the repository.
1. Download and extract this ZIP. Copy its contents (including hidden .github/, .gitignore, .nojekyll) into the root of your existing repository. If using GitHub Desktop, open the existing repository folder, delete its old site files/folders but **never delete .git**, and copy the new files in.
2. Commit and push to main. In GitHub repository Settings → Pages → Build and deployment, set Source to **GitHub Actions**. In Actions choose "Publish family road trip" → Run workflow → main if no run started automatically.
3. Wait for the green check. Open the same Pages URL. Under Actions → latest run → build → Generate public road routes and build, check "Routing coverage" (all road legs should be calculated if the routing server is available). 
4. Refresh the family devices; close and reopen the installed home-screen app. The service worker updates to v1.2 and caches the new itinerary and route geometry. Old v1.1 files are no longer served from the new deployment.
5. Do not upload the original private v4.2 planner, the ZIP itself, or any unrelated files.

For a NEW GitHub Pages site: create a public repo, use the same process; the URL is https://YOUR-USERNAME.github.io/REPOSITORY/.
Official: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages

### Simple branch publishing (fallback)
If you cannot upload .github, upload the visible files to the repository root, keep Pages Source = Deploy from a branch → main → /(root). The site works, but the route lines remain indicative dashed lines, not road-network-calculated geometry. Use the workflow for the improved route data.

### GitHub web uploader
If .github is hidden by your file manager, enable hidden files or use GitHub Desktop. Upload the full extracted directory contents, not a wrapper folder. For a browser-only upload, create .github/workflows/pages.yml and .github/scripts/build_site.py in the repository with Add file → Create new file and paste the contents from the ZIP.

## Route data
The workflow makes a one-time request per road leg to FOSSGIS OSRM using only public town centres or public visitor access areas. It is rate-limited (one request at most per second), stops on service denial or repeated failure, and stores the resulting OSM route geometry in the static published build, not the visitor's browser network. No API key. Road distances and times are estimates, not live traffic. If a service call fails, its line is marked indicative. Ferry and flight legs remain dashed indicative crossings. Public named Google Maps navigation destinations are used on tap. Local preview before GitHub build has indicative routes. Google Maps and OSRM may choose different roads, particularly during closures; use NZTA and Google Maps on the travel day. Data © OpenStreetMap contributors (ODbL); routing OSRM, FOSSGIS. https://www.openstreetmap.org/copyright and https://routing.openstreetmap.de/about.html

## Attraction guide
Three optional recommendations on Hoy, full day catalogue in Explorar, filtered by category or low exertion. The source link is a regional or individual information source, not a guarantee of current opening, parking fees or safety. Estimated visit durations are editorial; route/detour categories are qualitative. Check access and holiday hours. No requirement to do every activity. Favourites are saved locally; print itinerary under Información útil.

## Privacy & security
No names, personal addresses, accommodation names or exact lodging coordinates, financial or booking details, credentials or personal group assignments. Public city centres or standard attraction access targets only. Public dates and regional destinations remain inherently identifying to someone who already knows the trip. GitHub account/commit identity can also link it to you. Noindex is advisory, not authentication. GPS is requested only on tap and switches to local mode; enabling street mode clears GPS. OSM tiles sent only for the viewed area, never based on device GPS, and neither tiles nor location are stored by the app. External Google Maps links use public place search targets. The CSP permits self-hosted code and OSM tile images only. Service worker caches fixed public assets under its own scoped cache. Local storage holds language and saved attractions, not identity/location. Static review does not guarantee absence of security issues.
