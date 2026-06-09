# Weather App

A beautiful weather application with glassmorphism UI design. 
The background image changes automatically based on current 
weather conditions and time of day.

## Features

- Real-time weather data for any city worldwide
- Search cities in any language (including Cyrillic)
- Automatic location detection via Geolocation API
- Dynamic background that changes based on weather and time of day
- Rain animation effect on rainy weather
- Air quality index (AQI)
- Local time for any city in the world

## Technologies

- HTML5
- CSS3 (Glassmorphism, Canvas animations)
- Vanilla JavaScript
- Git / GitHub Pages

## APIs

- [OpenWeatherMap](https://openweathermap.org/api) — weather data and air quality
- [Nominatim OpenStreetMap](https://nominatim.openstreetmap.org) — geocoding
- Browser Geolocation API — automatic location detection

## Getting Started

1. Clone the repository
   git clone https://github.com/your-username/weather-app.git

2. Open script.js and add your OpenWeatherMap API key
   const API_KEY = 'your_api_key_here'

3. Open index.html in your browser


## Backgrounds

Background images change automatically:
- Sunrise — around sunrise time
- Sunny day — daytime, clear weather
- Sunset — around sunset time
- Night — nighttime, clear weather
- Cloudy — daytime, cloudy or rainy + rain animation
- Night rain — nighttime, rainy + rain animation