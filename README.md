# Module 2 Group Assignment

CSCI 5117, Fall 2026, [assignment description](https://canvas.umn.edu/courses/579310/pages/project-2)

## App Info:

* Team Name: Yarakani
* App Name: Stubd
* App Link: https://concert-journal-eosin.vercel.app/

### Students

* Ray Amberg, amber079@umn.edu
* Blake Gabriel, gabri354@umn.edu
* Yassir Abdalla, abdal167@umn.edu
* Nipun Bhatnagar, bhatn058@umn.edu
* Kane Stirling, stirl027@umn.edu


## Key Features

**Describe the most challenging features you implemented
(one sentence per bullet, maximum 4 bullets):**

* Scanning a ticket, wristband or screenshot reads the artist, venue and date off it and finds the matching show and setlist on setlist.fm.
* Turning a concert into an Instagram story image in the browser, with six styles and text that resizes to fit any artist name or setlist.
* Discover finds real upcoming concerts in any city and recommends the ones by artists or at venues already in your journal.

Which (if any) device integration(s) does your app support?

* Camera: the scan page opens the phone or laptop camera in the page so you can take a picture of your ticket. You can also upload a photo or screenshot instead.
* Share menu: on phones, the share page opens the phone's own share menu so the image can go straight to Instagram, Messages or any other app.

Which (if any) progressive web app feature(s) does your app support?

* Installable: on a phone you can add Stubd to your home screen (Share > Add to Home Screen on iPhone, Install app on Android Chrome). It gets its own icon and opens full screen without the browser bar, using a web app manifest.
* Responsive: every page works on phones, tablets and laptops. Phones get a bottom tab bar and laptops get a top nav bar with two-column pages.
* Served over HTTPS (Vercel), which the camera and the phone share menu both need.
* App-like on phones: full-screen pages, a bottom tab bar, a slide-up menu for adding a concert, and the phone's own share menu.
* Fast first load: concert pages and Discover open right away and fill in slower parts (artist pictures, concert search) when they arrive.



## Mockup images

**[Add images/photos that show your mockup](https://stackoverflow.com/questions/10189356/how-to-add-screenshot-to-readmes-in-github-repository) along with a very brief caption:**

### 1. Splash screen

![Splash screen mockup](docs/mockups/1-splash-screen.jpg)

*Splash screen shown when the app opens*

### 2. Home

![Home mockup](docs/mockups/2-home.png)

*Main page showing all of the user's concert entries*

### 3. Scan ticket

![Scan ticket mockup](docs/mockups/3-scan-ticket.jpg)

*Screen with camera passthrough where the user will take a photo of their ticket and the app extracts the concert information from it*

### 4. Search

![Search mockup](docs/mockups/4-search.png)

*Search page where the user can manually input concert info*

### 5. Confirm show

![Confirm show mockup](docs/mockups/5-confirm-show.png)

*After scanning, the app suggests which concert the ticket might be for and the user confirms the correct one*

### 6. Concert page

![Concert page mockup](docs/mockups/6-concert-page.png)

*Page where all concert information exists. Includes images the user has uploaded, concert info, setlist extracted from setlist.fm, etc. Press edit to edit concert details*

### 7. Edit Concert

![Concert page mockup](docs/mockups/7-edit-concert.png)

*Edit details of an existing concert.*


## Testing Notes

**Is there anything special we need to know in order to effectively test your app? (optional):**

* "Recommended for you" on Discover only shows up if a concert in your journal has the same artist or venue as an upcoming show nearby. For Minneapolis, try adding a concert at the Dakota.



## Screenshots of Site (complete)

**[Add a screenshot of each key page](https://stackoverflow.com/questions/10189356/how-to-add-screenshot-to-readmes-in-github-repository)
along with a very brief caption:**

### Concerts

<img src="docs/screenshots/concerts-list.jpg" alt="Concerts list grouped by year with artist pictures" width="300">

*Your concerts by year, each with your own photo or a picture of the artist*

### Concert page

<img src="docs/screenshots/concert-page.jpg" alt="Wallows concert page with Listen and Share buttons and the setlist" width="300">

*Concert details, setlist from setlist.fm, your photos and ticket, plus Listen and Share*

### Scan ticket

<img src="docs/screenshots/scan-page.png" alt="Scan page with the camera view and a box to fit the ticket in" width="300">

*Take a picture of your ticket or upload one*

### Search

<img src="docs/screenshots/search-page.jpg" alt="Find a concert form with artist, date, venue and city" width="300">

*Add a concert without a ticket by searching for it*

### Discover

<img src="docs/screenshots/discover-page.jpg" alt="Discover page with recommended concerts in Minneapolis" width="300">

*Upcoming concerts in your city, with recommendations based on the concerts you've been to (shown with a sample journal)*

### Share page

<img src="docs/screenshots/share-page.jpg" alt="Share page with the style picker, photos and story image" width="300">

*Pick a style, add artist pictures, crop your photos, then save or share the image (shown with a sample concert)*

### Share image styles

![The same concert in all six share image styles](docs/screenshots/share-styles.jpg)

*Scrapbook, ticket stub, riso poster, vinyl, film strip and Y2K zine*




## External Dependencies

**Document integrations with 3rd Party code or services here.
Please do not document required libraries (e.g., VUE, Firebase, vuefire).**

* [Google Gemini API](https://ai.google.dev/) (`@google/genai`): reads the artist, venue, city and date off a photo of a ticket, wristband, screenshot or PDF. Uses `gemini-3.5-flash-lite`, and falls back to `gemini-3.6-flash` if it's busy or out of free requests. Needs `GEMINI_API_KEY`.
* [setlist.fm API](https://api.setlist.fm/docs/1.0/index.html): finds the show that matches the scanned ticket and pulls its setlist. Needs `SETLISTFM_API_KEY` (free key from setlist.fm, limited to about 2 requests a second).
* [fanart.tv API](https://fanart.tv/): artist photos for the share page. Needs `FANART_KEY`, but the app still works without it.
* [SerpAPI](https://serpapi.com/) (Google Events): finds upcoming concerts in a city for the Discover page. Results are saved for 36 hours because the free plan only has 250 searches a month. Needs `SERPAPI_API_KEY`, but the rest of the app still works without it.
* [Deezer API](https://developers.deezer.com/api): more artist photos, plus album covers if there aren't enough photos. No key needed.
* [TuneMyMusic API](https://www.tunemymusic.com/): the Listen button turns a setlist into a playlist you can open in your music app. Needs `TMM_API_KEY`, and without it Listen opens the TuneMyMusic website instead.

**If there's anything else you would like to disclose about how your project
relied on external code, expertise, or anything else, please disclose that
here:**

* ...
