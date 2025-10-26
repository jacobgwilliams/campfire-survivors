// PhotonJS Integration for Campfire Survivors
class PhotonManager {
    constructor(game) {
        this.game = game;
        this.photon = null;
        this.room = null;
        this.isConnected = false;
        this.isHost = false;
        this.playerId = null;
        this.roomName = 'campfire-survivors';
    }

    async initialize() {
        try {
            // Check if PhotonJS is available
            if (typeof Photon !== 'undefined') {
                this.photon = new Photon.Client({
                    appId: 'your-photon-app-id', // Replace with actual App ID
                    version: '1.0.0'
                });

                // Set up event listeners
                this.setupEventListeners();
                
                // Connect to Photon
                await this.photon.connect();
                this.isConnected = true;
                
                // Join or create room
                await this.joinRoom();
                
                console.log('PhotonJS connected successfully');
                return true;
            } else {
                console.log('PhotonJS not available, using mock implementation');
                this.setupMockPhoton();
                return true;
            }
        } catch (error) {
            console.error('Failed to initialize PhotonJS:', error);
            this.setupMockPhoton();
            return false;
        }
    }

    setupMockPhoton() {
        this.photon = {
            send: (event, data) => {
                console.log('Mock Photon - Sending:', event, data);
            },
            on: (event, callback) => {
                console.log('Mock Photon - Listening for:', event);
            },
            joinRoom: (roomName) => {
                this.room = { name: roomName };
                this.isHost = true;
                this.playerId = 'player_' + Math.random().toString(36).substr(2, 9);
                return Promise.resolve();
            }
        };
        this.isConnected = true;
        this.isHost = true;
        this.playerId = 'player_' + Math.random().toString(36).substr(2, 9);
    }

    setupEventListeners() {
        if (!this.photon) return;

        // Player joined room
        this.photon.on('playerJoined', (data) => {
            console.log('Player joined:', data);
            this.game.players.set(data.playerId, {
                x: data.x,
                y: data.y,
                width: 20,
                height: 20,
                health: 100
            });
        });

        // Player left room
        this.photon.on('playerLeft', (data) => {
            console.log('Player left:', data);
            this.game.players.delete(data.playerId);
        });

        // Player movement
        this.photon.on('playerMove', (data) => {
            if (data.playerId !== this.playerId) {
                const player = this.game.players.get(data.playerId);
                if (player) {
                    player.x = data.x;
                    player.y = data.y;
                }
            }
        });

        // Game state synchronization
        this.photon.on('gameState', (data) => {
            if (!this.isHost) {
                this.game.enemies = data.enemies || [];
                this.game.collectibles = data.collectibles || [];
                this.game.score = data.score || 0;
                this.game.level = data.level || 1;
            }
        });

        // Enemy spawn
        this.photon.on('enemySpawned', (data) => {
            if (!this.isHost) {
                this.game.enemies.push(data.enemy);
                this.game.enemyCount++;
            }
        });

        // Bullet fired
        this.photon.on('bulletFired', (data) => {
            if (data.playerId !== this.playerId) {
                this.game.bullets.push(data.bullet);
            }
        });

        // Score update
        this.photon.on('scoreUpdate', (data) => {
            if (data.playerId !== this.playerId) {
                // Update other player's score display if needed
            }
        });
    }

    async joinRoom() {
        try {
            // Try to join existing room first
            const rooms = await this.photon.getRooms();
            const existingRoom = rooms.find(room => room.name === this.roomName);
            
            if (existingRoom) {
                await this.photon.joinRoom(existingRoom.id);
                this.isHost = false;
            } else {
                // Create new room
                await this.photon.createRoom({
                    name: this.roomName,
                    maxPlayers: 4,
                    isVisible: true
                });
                this.isHost = true;
            }
            
            this.room = await this.photon.getCurrentRoom();
            this.playerId = this.photon.getPlayerId();
            
            // Send initial player data
            this.sendPlayerData();
            
        } catch (error) {
            console.error('Failed to join room:', error);
            throw error;
        }
    }

    sendPlayerData() {
        if (!this.photon || !this.game.player) return;
        
        this.photon.send('playerJoined', {
            playerId: this.playerId,
            x: this.game.player.x,
            y: this.game.player.y,
            health: this.game.player.health
        });
    }

    sendPlayerMove(x, y) {
        if (!this.photon) return;
        
        this.photon.send('playerMove', {
            playerId: this.playerId,
            x: x,
            y: y
        });
    }

    sendBulletFired(bullet) {
        if (!this.photon) return;
        
        this.photon.send('bulletFired', {
            playerId: this.playerId,
            bullet: bullet
        });
    }

    sendEnemySpawned(enemy) {
        if (!this.photon || !this.isHost) return;
        
        this.photon.send('enemySpawned', {
            enemy: enemy
        });
    }

    sendGameState() {
        if (!this.photon || !this.isHost) return;
        
        this.photon.send('gameState', {
            enemies: this.game.enemies,
            collectibles: this.game.collectibles,
            score: this.game.score,
            level: this.game.level
        });
    }

    sendScoreUpdate(score) {
        if (!this.photon) return;
        
        this.photon.send('scoreUpdate', {
            playerId: this.playerId,
            score: score
        });
    }

    disconnect() {
        if (this.photon && this.isConnected) {
            this.photon.disconnect();
            this.isConnected = false;
        }
    }
}

// Export for use in main game
window.PhotonManager = PhotonManager;