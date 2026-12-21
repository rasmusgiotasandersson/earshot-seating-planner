# Publish as a web page, with saving to a file

Scope: project

## What it is about

Rasmus, 2026-12-21: people should not have to build the app to use it. Earshot is a static web app that keeps its data in the browser, so it can be published as a public web page; because browser data is easy to lose, the page needs a way to save events to a file and load them back.

## What will change

- Save all events to a file, and open events from a file, on the home screen (a JSON file; arrangements included, results from other app versions dropped on load as now).
- A workflow that builds the Rust engine and the app and publishes it to GitHub Pages, drafted now. It runs once the repository is public and Pages is switched on; pushing it needs the GitHub sign-in to have the `workflow` permission.
- The app is built to work at any path, so it can sit on a project page address.
- A guide page in the published site: how to use it, and how to keep your events safe.

## How it is checked

Tests for the file format (round trip, wrong file refused); typecheck; a production build opened from a path other than `/`.
