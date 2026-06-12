# Legal Compliance & Inspection Report Automator 🕵️‍♂️🔍

An enterprise-grade automation system designed for digital auditing, web scraping, and legally compliant report generation. This multi-tier system was engineered to streamline the monitoring of illegal online gambling operations, transforming unstructured digital evidence into standardized, official legal documents.

## 🛠️ System Architecture & Stack

The project integrates a browser-level capture environment with a robust local backend infrastructure:

*   **Frontend (Chrome Extension):** Injects directly into targeted web pages to extract social metadata, tracking elements, and execute system-level session captures.
*   **Backend (Flask Server):** A local lightweight Python server that acts as the central orchestrator, handling secure API requests and processing raw data streams.
*   **Database (SQLite):** Manages historical tracking, audit logs, and persistent storage of metadata for compliance and verification.
*   **Document Engine (python-docx):** A dynamic generation pipeline that maps structured database outputs into official Microsoft Word (.docx) templates, strictly adhering to formal legal report layouts.

## 📁 Repository Structure & Core Components

This repository contains the full browser-level extension architecture:

*   **`manifest.json`**: Mandates extension permissions, background service workers, and content script injection.
*   **`background.js`**: Manages operational state and coordinates the message-passing pipeline between the DOM and the Flask server.
*   **`content.js`**: Intercepts and extracts real-time metadata from dynamic, script-heavy social web layouts.
*   **`capture.js` & `popup.js`**: Client-side interfaces to trigger visual evidence capture, session management, and backend communication.

## 🧠 Relevance to Agentic AI Systems

Autonomous AI Agents (such as Hermes or OpenClaw) require deterministic tools to interact with the world effectively. This project demonstrates a practical implementation of **Tool Building**. 

By exposing this system’s endpoints, an LLM framework can autonomously navigate the web, use the Chrome Extension to scrape context, log the telemetry into the SQLite database, and compile finalized .docx reports without human intervention.
