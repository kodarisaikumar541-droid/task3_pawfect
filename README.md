# Pawfect — Find Your Forever Friend

A responsive pet adoption website built with semantic HTML, modern CSS, and vanilla JavaScript for ApexPlanet Web Development Internship Task 3.

## Run locally

Open `index.html` in a modern browser. The pet directory uses public APIs, so an internet connection is needed to load live breed profiles and photos.

## Features

- Responsive layouts for mobile, tablet, and desktop.
- Featured pet carousel with previous/next controls, slide indicators, autoplay, and pause/resume.
- Live dog breed names and photos from the [Dog CEO API](https://dog.ceo/dog-api/).
- Community cat photos and tags from [Cataas](https://cataas.com/).
- Category filters, breed/name search, alphabetical sorting, and keyboard-accessible pet detail dialogs.
- Loading states, partial-service handling, and an API connection error message with a refresh control.
- Adoption process, adopter testimonial, contact information, and responsive navigation.

## API notes

The Explore Pets directory shows breed profiles and community photos from public APIs rather than claiming the sample profiles are specific shelter animals. Profile data and images are fetched at runtime. Dogs and cats are currently supported by the selected public sources. The Other Pets filter is available and explains that those sources do not provide other-animal profiles. Update the sample contact email and social links to the organization's real details before publishing.

The APIs are external services and may be temporarily unavailable or rate-limited. If one service fails, profiles from the other service remain available; use **Refresh pets** to retry.
