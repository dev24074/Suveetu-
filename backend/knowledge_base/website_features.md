# Suveetu — Website Features

## 1. Website Overview

Suveetu is a creator-brand website designed to showcase its identity, creators, entertainment content and creative journey.

The website provides visitors with ways to explore content, discover creators and interact with the Suveetu AI assistant.

## 2. Home Page

The Home page introduces the Suveetu brand and provides visitors with an overview of its content and identity.

It acts as the main entry point to the website.

## 3. Explore

The Explore page allows visitors to discover Suveetu's video content.

It helps users browse available content and explore different videos.

## 4. Creators

The Creators page showcases the creators associated with Suveetu.

It provides visitors with information about the people involved in creating content.

## 5. Cast

The Cast page presents the people featured on the Suveetu website.

Creator information may include:

- Name
- Designation
- Portrait
- Public Instagram profile

The cast information is managed through the administrative system.

## 6. Suveetu AI

The website includes an AI-powered chat assistant.

Its intended capabilities include:

- Answering general questions.
- Answering questions about Suveetu.
- Helping visitors discover relevant YouTube videos.
- Maintaining conversational context during a chat session.

The AI uses Google's Gemini API for response generation.

A retrieval-augmented generation (RAG) knowledge system is being developed to improve its answers about Suveetu.

## 7. About Page

The About page explains the story behind Suveetu, its beginnings, creative ambitions and philosophy.

It also includes a contact form through which visitors can send enquiries to the Suveetu team.

## 8. Contact Form

The Contact section allows visitors to send messages to the Suveetu team.

Supported enquiry categories:

- General
- Collaboration
- Business
- Other

The backend processes submissions and sends contact emails to the configured recipients.

## 9. Admin Dashboard

Suveetu has a protected administrative area.

Its existing management capabilities include:

- Administrator login.
- Administrator invitation and account acceptance.
- Cast member management.
- YouTube video synchronization.
- YouTube synchronization status monitoring.
- Reel management through backend APIs.

Administrative pages are separate from the public website navigation.

## 10. YouTube Integration

The backend connects to the YouTube Data API.

It can retrieve uploaded videos from the configured YouTube channel and synchronize video information with MySQL.

Stored video information includes:

- Video title
- Description
- Thumbnail URL
- Video URL
- Published date

Automatic synchronization is configured to run every five minutes.

## 11. Technology Stack

### Frontend
- React
- Vite
- React Router
- Axios
- Lucide React

### Backend
- Python
- FastAPI
- SQLAlchemy

### Database
- MySQL

### AI
- Google Gemini API

### External Integration
- YouTube Data API

## 12. Important Instructions for Suveetu AI

- Describe only features documented in this knowledge base or confirmed by live website data.
- Do not claim that planned features are already available.
- Do not expose administrative or private system information.
- Do not invent website routes, integrations or capabilities.
- If asked about a feature that is not documented, acknowledge that its availability is unknown.