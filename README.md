# TuneTracker 🎵

[Try TuneTracker Now](https://stihilus.github.io/tuneTracker/) - Just click play and discover new music!

![TuneTracker](https://i.ibb.co/yycZrYw/share-Image.png)

## About

TuneTracker is a minimalist web radio player designed for music discovery. Unlike traditional radio apps that require you to choose a station first, TuneTracker lets you start listening immediately with just one click.

## Features

### 🎲 Random Play
- **Just Press Play**: Click the play button and start listening to a random station instantly
- **Explore More**: Next finds a new random station, Previous takes you back to the one you heard before
- **Smart Selection**: Prioritizes your favorites while mixing in new discoveries
- **No Dead Air**: Streams that fail to connect are skipped automatically

### 📊 Visualizer
- Winamp-style spectrum analyser in the now playing display
- Click it to switch between spectrum, oscilloscope and off
- Uses real audio data when the station allows it (CORS), a generated animation otherwise

### 🎯 Easy Navigation
- **Keyboard Controls**:
  - `Space`: Play/Pause
  - `→`: Next station
  - `←`: Previous station
  - `↑` / `↓`: Volume
  - `M`: Mute
  - `F`: Favorite the current station
  - `/`: Search
  - `Esc`: Clear search / back to genres
- Genres have their own URL (`#rock`), so the browser back button works
- Lock screen and media key controls (Media Session)

### 📻 Station Categories
- Metal & Rock
- Electronic & Techno
- Jazz & Classical
- Hip-Hop & Blues
- And many more!

### ❤️ Favorites
- Mark stations you love
- 30% chance to play from your favorites
- Persistent across sessions

## How to Use

1. **Quick Listen**:
   - Visit [TuneTracker](https://stihilus.github.io/tuneTracker/)
   - Click Play ▶️
   - Enjoy random music!

2. **Discover More**:
   - Click Forward ⏭️ to try another random station
   - Like what you hear? Click the heart ❤️ to save it

3. **Browse Categories**:
   - Click any category to see its stations
   - Select specific stations you want to hear

## Why TuneTracker?

- **Effortless Discovery**: No need to choose - just press play
- **Clean Interface**: Minimal design focuses on the music
- **Smart Randomization**: Balance between favorites and new discoveries
- **No Account Needed**: Just open and listen

## Technical Details

- Built with vanilla JavaScript
- Uses Radio Browser API for stations
- Responsive design works on all devices
- Local storage for favorites

## Contributing

Feel free to contribute to TuneTracker! Whether it's bug fixes, new features, or improvements to the documentation, all contributions are welcome.

## License

MIT License - feel free to use and modify!
