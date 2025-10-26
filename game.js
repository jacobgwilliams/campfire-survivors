class CampfireSurvivors {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        // Game state
        this.gameRunning = false;
        this.score = 0;
        this.level = 1;
        this.enemyCount = 0;
        this.lastEnemySpawn = 0;
        this.lastLevelUp = 0;
        
        // Game objects
        this.player = null;
        this.players = new Map(); // For multiplayer
        this.enemies = [];
        this.bullets = [];
        this.collectibles = [];
        this.campfire = null;
        
        // Input handling
        this.keys = {};
        this.mousePos = { x: 0, y: 0 };
        
        // Game settings
        this.enemySpawnRate = 2000; // milliseconds
        this.enemySpeed = 1;
        this.bulletSpeed = 5;
        this.playerSpeed = 3;
        
        // PhotonJS setup
        this.photonManager = null;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.createPlayer();
        this.createCampfire();
        this.initPhoton();
        this.gameLoop();
    }
    
    async initPhoton() {
        try {
            this.photonManager = new PhotonManager(this);
            await this.photonManager.initialize();
            console.log('PhotonJS initialized');
        } catch (error) {
            console.log('PhotonJS not available, running in single-player mode');
        }
    }
    
    setupEventListeners() {
        // Keyboard input
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        // Mouse input
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mousePos.x = e.clientX - rect.left;
            this.mousePos.y = e.clientY - rect.top;
        });
        
        this.canvas.addEventListener('click', (e) => {
            this.gameRunning = true;
        });
    }
    
    createPlayer() {
        this.player = {
            x: this.width / 2,
            y: this.height / 2,
            width: 20,
            height: 20,
            health: 100,
            maxHealth: 100,
            speed: this.playerSpeed,
            lastAttack: 0,
            attackCooldown: 500 // milliseconds
        };
    }
    
    createCampfire() {
        this.campfire = {
            x: this.width / 2,
            y: this.height / 2,
            width: 40,
            height: 40,
            radius: 20
        };
    }
    
    updatePlayer() {
        if (!this.player) return;
        
        // Movement
        let dx = 0;
        let dy = 0;
        
        if (this.keys['w'] || this.keys['arrowup']) dy -= 1;
        if (this.keys['s'] || this.keys['arrowdown']) dy += 1;
        if (this.keys['a'] || this.keys['arrowleft']) dx -= 1;
        if (this.keys['d'] || this.keys['arrowright']) dx += 1;
        
        // Normalize diagonal movement
        if (dx !== 0 && dy !== 0) {
            dx *= 0.707;
            dy *= 0.707;
        }
        
        // Update position
        this.player.x += dx * this.player.speed;
        this.player.y += dy * this.player.speed;
        
        // Keep player in bounds
        this.player.x = Math.max(0, Math.min(this.width - this.player.width, this.player.x));
        this.player.y = Math.max(0, Math.min(this.height - this.player.height, this.player.y));
        
        // Send player position to other players
        if (this.photonManager && (dx !== 0 || dy !== 0)) {
            this.photonManager.sendPlayerMove(this.player.x, this.player.y);
        }
        
        // Auto-attack
        this.handleAutoAttack();
    }
    
    handleAutoAttack() {
        const now = Date.now();
        if (now - this.player.lastAttack < this.player.attackCooldown) return;
        
        // Find nearest enemy
        let nearestEnemy = null;
        let nearestDistance = Infinity;
        
        for (let enemy of this.enemies) {
            const dx = enemy.x - this.player.x;
            const dy = enemy.y - this.player.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < nearestDistance && distance < 200) { // Attack range
                nearestDistance = distance;
                nearestEnemy = enemy;
            }
        }
        
        if (nearestEnemy) {
            this.shootBullet(nearestEnemy);
            this.player.lastAttack = now;
        }
    }
    
    shootBullet(target) {
        const dx = target.x - this.player.x;
        const dy = target.y - this.player.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        const bullet = {
            x: this.player.x + this.player.width / 2,
            y: this.player.y + this.player.height / 2,
            width: 6,
            height: 6,
            vx: (dx / distance) * this.bulletSpeed,
            vy: (dy / distance) * this.bulletSpeed,
            life: 120 // frames
        };
        
        this.bullets.push(bullet);
        
        // Send bullet to other players
        if (this.photonManager) {
            this.photonManager.sendBulletFired(bullet);
        }
    }
    
    updateBullets() {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            
            // Update position
            bullet.x += bullet.vx;
            bullet.y += bullet.vy;
            bullet.life--;
            
            // Remove if out of bounds or expired
            if (bullet.x < 0 || bullet.x > this.width || 
                bullet.y < 0 || bullet.y > this.height || 
                bullet.life <= 0) {
                this.bullets.splice(i, 1);
                continue;
            }
            
            // Check collision with enemies
            for (let j = this.enemies.length - 1; j >= 0; j--) {
                const enemy = this.enemies[j];
                if (this.checkCollision(bullet, enemy)) {
                    this.enemies.splice(j, 1);
                    this.bullets.splice(i, 1);
                    this.score += 10;
                    this.enemyCount--;
                    
                    // Chance to drop collectible
                    if (Math.random() < 0.3) {
                        this.createCollectible(enemy.x, enemy.y);
                    }
                    break;
                }
            }
        }
    }
    
    spawnEnemy() {
        const now = Date.now();
        if (now - this.lastEnemySpawn < this.enemySpawnRate) return;
        
        // Spawn from edges
        const side = Math.floor(Math.random() * 4);
        let x, y;
        
        switch (side) {
            case 0: // Top
                x = Math.random() * this.width;
                y = -20;
                break;
            case 1: // Right
                x = this.width + 20;
                y = Math.random() * this.height;
                break;
            case 2: // Bottom
                x = Math.random() * this.width;
                y = this.height + 20;
                break;
            case 3: // Left
                x = -20;
                y = Math.random() * this.height;
                break;
        }
        
        const enemy = {
            x: x,
            y: y,
            width: 16 + Math.random() * 8, // Vary size
            height: 16 + Math.random() * 8,
            speed: this.enemySpeed + Math.random() * 0.5,
            health: 1,
            maxHealth: 1
        };
        
        this.enemies.push(enemy);
        this.enemyCount++;
        this.lastEnemySpawn = now;
        
        // Send enemy spawn to other players
        if (this.photonManager) {
            this.photonManager.sendEnemySpawned(enemy);
        }
    }
    
    updateEnemies() {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            
            // Move towards player
            const dx = this.player.x - enemy.x;
            const dy = this.player.y - enemy.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 0) {
                enemy.x += (dx / distance) * enemy.speed;
                enemy.y += (dy / distance) * enemy.speed;
            }
            
            // Check collision with player
            if (this.checkCollision(enemy, this.player)) {
                this.player.health -= 1;
                this.enemies.splice(i, 1);
                this.enemyCount--;
                
                if (this.player.health <= 0) {
                    this.gameOver();
                }
            }
            
            // Remove if too far from player
            if (distance > 1000) {
                this.enemies.splice(i, 1);
                this.enemyCount--;
            }
        }
    }
    
    createCollectible(x, y) {
        const collectible = {
            x: x,
            y: y,
            width: 12,
            height: 12,
            type: Math.random() < 0.5 ? 'health' : 'score',
            value: Math.random() < 0.5 ? 5 : 20
        };
        
        this.collectibles.push(collectible);
    }
    
    updateCollectibles() {
        for (let i = this.collectibles.length - 1; i >= 0; i--) {
            const collectible = this.collectibles[i];
            
            // Check collision with player
            if (this.checkCollision(collectible, this.player)) {
                if (collectible.type === 'health') {
                    this.player.health = Math.min(this.player.maxHealth, this.player.health + collectible.value);
                } else {
                    this.score += collectible.value;
                }
                
                this.collectibles.splice(i, 1);
            }
        }
    }
    
    checkCollision(obj1, obj2) {
        return obj1.x < obj2.x + obj2.width &&
               obj1.x + obj1.width > obj2.x &&
               obj1.y < obj2.y + obj2.height &&
               obj1.y + obj1.height > obj2.y;
    }
    
    updateLevel() {
        const now = Date.now();
        if (now - this.lastLevelUp > 30000) { // Level up every 30 seconds
            this.level++;
            this.enemySpawnRate = Math.max(500, this.enemySpawnRate - 100);
            this.enemySpeed += 0.2;
            this.lastLevelUp = now;
        }
    }
    
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('level').textContent = this.level;
        document.getElementById('enemy-count').textContent = this.enemyCount;
        
        const healthPercent = (this.player.health / this.player.maxHealth) * 100;
        document.getElementById('health-fill').style.width = healthPercent + '%';
        document.getElementById('health-text').textContent = `${this.player.health}/${this.player.maxHealth}`;
    }
    
    gameOver() {
        this.gameRunning = false;
        alert(`Game Over! Final Score: ${this.score}`);
        this.reset();
    }
    
    reset() {
        this.score = 0;
        this.level = 1;
        this.enemyCount = 0;
        this.enemies = [];
        this.bullets = [];
        this.collectibles = [];
        this.enemySpawnRate = 2000;
        this.enemySpeed = 1;
        this.createPlayer();
    }
    
    render() {
        // Clear canvas
        this.ctx.fillStyle = '#228b22';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Draw campfire with animation
        if (this.campfire) {
            const time = Date.now() * 0.005;
            const flicker = Math.sin(time) * 0.1 + 0.9;
            
            // Outer glow
            this.ctx.fillStyle = `rgba(255, 69, 0, ${0.3 * flicker})`;
            this.ctx.beginPath();
            this.ctx.arc(this.campfire.x, this.campfire.y, this.campfire.radius * 1.5, 0, Math.PI * 2);
            this.ctx.fill();
            
            // Main fire
            this.ctx.fillStyle = `rgba(255, 69, 0, ${flicker})`;
            this.ctx.beginPath();
            this.ctx.arc(this.campfire.x, this.campfire.y, this.campfire.radius, 0, Math.PI * 2);
            this.ctx.fill();
            
            // Inner core
            this.ctx.fillStyle = `rgba(255, 255, 0, ${flicker * 0.8})`;
            this.ctx.beginPath();
            this.ctx.arc(this.campfire.x, this.campfire.y, this.campfire.radius * 0.6, 0, Math.PI * 2);
            this.ctx.fill();
            
            this.ctx.strokeStyle = '#8b0000';
            this.ctx.lineWidth = 3;
            this.ctx.stroke();
        }
        
        // Draw collectibles with glow effect
        for (let collectible of this.collectibles) {
            const time = Date.now() * 0.01;
            const glow = Math.sin(time + collectible.x * 0.01) * 0.3 + 0.7;
            
            // Glow effect
            this.ctx.fillStyle = `rgba(255, 215, 0, ${0.3 * glow})`;
            this.ctx.fillRect(collectible.x - 2, collectible.y - 2, collectible.width + 4, collectible.height + 4);
            
            // Main collectible
            this.ctx.fillStyle = `rgba(255, 215, 0, ${glow})`;
            this.ctx.fillRect(collectible.x, collectible.y, collectible.width, collectible.height);
        }
        
        // Draw enemies
        this.ctx.fillStyle = '#dc143c';
        for (let enemy of this.enemies) {
            this.ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
        }
        
        // Draw bullets
        this.ctx.fillStyle = '#ffff00';
        for (let bullet of this.bullets) {
            this.ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
        }
        
        // Draw all players
        this.ctx.fillStyle = '#4169e1';
        if (this.player) {
            this.ctx.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);
        }
        
        // Draw other players
        for (let [playerId, player] of this.players) {
            if (playerId !== this.photonManager?.playerId) {
                this.ctx.fillStyle = '#32cd32';
                this.ctx.fillRect(player.x, player.y, player.width, player.height);
            }
        }
        
        // Draw start message
        if (!this.gameRunning) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            this.ctx.fillRect(0, 0, this.width, this.height);
            
            this.ctx.fillStyle = '#ffd700';
            this.ctx.font = '48px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('Campfire Survivors', this.width / 2, this.height / 2 - 50);
            
            this.ctx.font = '24px Arial';
            this.ctx.fillText('Click to Start!', this.width / 2, this.height / 2 + 20);
            
            if (this.photonManager) {
                this.ctx.font = '16px Arial';
                this.ctx.fillText('Multiplayer Ready!', this.width / 2, this.height / 2 + 60);
            }
        }
    }
    
    gameLoop() {
        if (this.gameRunning) {
            this.updatePlayer();
            this.updateBullets();
            this.spawnEnemy();
            this.updateEnemies();
            this.updateCollectibles();
            this.updateLevel();
            
            // Send game state to other players periodically
            if (this.photonManager && this.photonManager.isHost) {
                this.photonManager.sendGameState();
            }
        }
        
        this.updateUI();
        this.render();
        
        requestAnimationFrame(() => this.gameLoop());
    }
}

// Initialize game when page loads
window.addEventListener('load', () => {
    new CampfireSurvivors();
});