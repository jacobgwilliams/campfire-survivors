# Campfire Survivors

A fully functional vampire survivors clone built with HTML5 Canvas and PhotonJS for multiplayer support. The game features a camp theme with players surviving waves of enemies around a campfire.

## Features

### Core Gameplay
- **Player Movement**: Use WASD or Arrow Keys to move around the camp
- **Auto-Attack System**: Automatically targets and shoots the nearest enemies
- **Enemy Spawning**: Enemies spawn from the edges and gradually increase in difficulty
- **Collectibles**: Health and score items drop from defeated enemies
- **Progressive Difficulty**: Game gets harder over time with faster spawning and stronger enemies
- **Score System**: Track your survival score and current level

### Multiplayer Support
- **PhotonJS Integration**: Real-time multiplayer networking
- **Room System**: Join or create game rooms
- **Synchronized Game State**: All players see the same enemies and collectibles
- **Player Position Sync**: See other players moving in real-time

### Visual Features
- **Camp Theme**: Forest background with animated campfire
- **Visual Effects**: Glowing collectibles and flickering campfire
- **Health Bar**: Visual health indicator
- **Score Display**: Real-time score, level, and enemy count

## How to Play

1. Open `index.html` in a web browser
2. Click to start the game
3. Use WASD or Arrow Keys to move your character (blue square)
4. Your character will automatically attack the nearest enemies (red squares)
5. Collect golden items for health and score
6. Survive as long as possible!

## Controls

- **WASD** or **Arrow Keys**: Move player
- **Mouse Click**: Start game
- **Auto-Attack**: Automatically targets nearest enemies

## Technical Details

### Files Structure
- `index.html` - Main HTML file with game canvas and UI
- `styles.css` - Camp-themed styling and visual effects
- `game.js` - Core game logic and mechanics
- `photon-integration.js` - PhotonJS multiplayer networking

### Game Mechanics
- **Player**: Blue square that moves with keyboard input
- **Enemies**: Red squares that spawn from edges and chase the player
- **Bullets**: Yellow squares that automatically target nearest enemies
- **Collectibles**: Golden squares that provide health or score
- **Campfire**: Animated fire in the center of the map

### Multiplayer Architecture
- Uses PhotonJS for real-time networking
- Host-client architecture where the host manages game state
- Synchronized events: player movement, enemy spawning, bullet firing
- Room-based matchmaking system

## Development

### Prerequisites
- Modern web browser with HTML5 Canvas support
- PhotonJS account (for full multiplayer functionality)

### Setup
1. Clone or download the project files
2. Open `index.html` in a web browser
3. For multiplayer, configure PhotonJS with your App ID in `photon-integration.js`

### Customization
- Modify game settings in the constructor of `CampfireSurvivors` class
- Adjust visual themes in `styles.css`
- Add new enemy types or collectibles in the respective methods
- Extend multiplayer features in `photon-integration.js`

## Future Enhancements

- Sprite graphics instead of colored blocks
- Sound effects and background music
- Power-ups and weapon upgrades
- Different enemy types with unique behaviors
- Boss enemies
- Save/load high scores
- Mobile touch controls
- More detailed camp theming (tents, trees, etc.)

## Browser Compatibility

- Chrome (recommended)
- Firefox
- Safari
- Edge

Requires modern JavaScript features and HTML5 Canvas support.