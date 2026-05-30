# Sapora Inc. Apps Showcase

This repository contains the source code for the Sapora Inc. website, a static webpage that showcases all the Android applications developed by Sapora Inc. currently available on the Google Play Store.

## How It Works

The website is statically generated using a Node.js script (`build.js`). It utilizes the [`google-play-scraper`](https://www.npmjs.com/package/google-play-scraper) package to automatically fetch the latest app details (titles, descriptions, icons, screenshots, and Play Store links) directly from the Google Play Store using the developer ID.

The fetched data is then compiled into a responsive, modern HTML page (`index.html`) with interactive modals to view app details and screenshots.

## Prerequisites

- [Node.js](https://nodejs.org/) installed on your machine.

## Setup and Build

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Generate the website (`index.html`):**
   ```bash
   node build.js
   ```
   This script will connect to the Play Store, fetch all apps under the Sapora Inc. developer profile, and output the updated `index.html`.

## Project Structure

- `build.js`: The core script that fetches app data and generates the HTML.
- `index.html`: The generated static webpage (do not edit manually as it gets overwritten).
- `package.json`: Contains project metadata and dependencies.
- `css/`: Directory containing stylesheets (e.g., `modern-styles.css`) for the website's design.

## Committing and Publishing to GitHub

Since this repository serves as a GitHub Pages site, any updates to the files (like the generated `index.html`) need to be committed and pushed to the repository for the live website to update.

To check in your generated changes:

1. **Stage your changes:**
   ```bash
   git add index.html
   # If you modified CSS or other files, add them too: git add .
   ```

2. **Commit your changes:**
   ```bash
   git commit -m "Update app listings in index.html"
   ```

3. **Push to GitHub:**
   ```bash
   git push origin main
   ```
   *(Note: If your default branch is `master`, use `git push origin master` instead.)*

## License

ISC License
