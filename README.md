# Inspection Report Automator (Illegal Gambling OSINT Tool)

This is a personal automation project I built to solve a real, high-friction problem at my job in digital auditing (detecting illegal online gambling and unauthorized influencers). 

Instead of doing manual screenshots, copying metadata by hand, and fighting with institutional Word templates for hours, I built this pipeline to handle the heavy lifting.

## How it works

The system connects three simple but effective parts:
1. The Browser Layer (Chrome Extension): Injects into the pages to grab social media metadata, profile info, and handle session-level screen captures[cite: 2].
2. The Local Backend (Flask + SQLite): A lightweight local Python server that acts as the coordinator, saving audit histories and structured telemetry into a local database.
3. The Document Generator (python-docx): Takes the SQL data and automatically formats it into the exact, rigid .docx layout required for legal reports.

## Repository Contents

This repo contains the browser-side code of the architecture:
* manifest.json: Extension permissions and script injection setup[cite: 2].
* background.js & content.js: Message passing pipeline to read and scrape dynamic social media views[cite: 2].
* popup.js & capture.js: The lightweight UI to trigger the extraction and talk with the local Python backend[cite: 2].

## Why I'm sharing this for AI Agents

I’m currently deep in the rabbit hole of autonomous agents (tinkering with local Hermes setups, prompt styling, and context handling). 

I didn't build this project specifically for an LLM, but I realized it serves as the perfect deterministic "Tool" for an agent. By exposing the Flask endpoints, an autonomous framework (like Hermes or OpenClaw) could easily use this extension to scrape context[cite: 2], log findings, and compile legal paperwork completely on its own.
