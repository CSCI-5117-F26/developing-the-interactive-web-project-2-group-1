# Module 2 Group Assignment

CSCI 5117, Fall 2026, [assignment description](https://canvas.umn.edu/courses/579310/pages/project-2)

## App Info:

* Team Name: Yarakani
* App Name: TODO
* App Link: https://concert-journal-eosin.vercel.app/

### Students

* Ray Amberg, amber079@umn.edu
* Blake Gabriel, gabri354@umn.edu


## Key Features

**Describe the most challenging features you implemented
(one sentence per bullet, maximum 4 bullets):**

* ...

Which (if any) device integration(s) does your app support?

* ...

Which (if any) progressive web app feature(s) does your app support?

* ...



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

* ...



## Screenshots of Site (complete)

**[Add a screenshot of each key page](https://stackoverflow.com/questions/10189356/how-to-add-screenshot-to-readmes-in-github-repository)
along with a very brief caption:**

![](https://media.giphy.com/media/o0vwzuFwCGAFO/giphy.gif)



## External Dependencies

**Document integrations with 3rd Party code or services here.
Please do not document required libraries (e.g., VUE, Firebase, vuefire).**

* [Google Gemini API](https://ai.google.dev/) (`@google/genai`): reads the artist, venue, city and date off a photo of a ticket, wristband, screenshot or PDF. Uses `gemini-3.5-flash-lite`, and falls back to `gemini-3.6-flash` if it's busy or out of free requests. Needs `GEMINI_API_KEY`.
* [setlist.fm API](https://api.setlist.fm/docs/1.0/index.html): finds the show that matches the scanned ticket and pulls its setlist. Needs `SETLISTFM_API_KEY` (free key from setlist.fm, limited to about 2 requests a second).

**If there's anything else you would like to disclose about how your project
relied on external code, expertise, or anything else, please disclose that
here:**

...
