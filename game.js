const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = 1024;
canvas.height = 576;

const scoreEl = document.getElementById('scoreEl');
const coinEl = document.getElementById('coinEl');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');

let score = 0;
let coins = 0;
let animationId;
let isPlaying = false;
let scrollOffset = 0;

const gravity = 0.6;

const keys = {
    right: { pressed: false },
    left: { pressed: false },
    up: { pressed: false }
};

window.addEventListener('keydown', (e) => {
    switch (e.key) {
        case 'a': case 'A': case 'ArrowLeft': keys.left.pressed = true; break;
        case 'd': case 'D': case 'ArrowRight': keys.right.pressed = true; break;
        case 'w': case 'W': case 'ArrowUp': case ' ':
            if (!keys.up.pressed) {
                // 바닥에 있거나 약간 떨어지는 초기에만 점프 허용
                if (Math.abs(player.velocity.y) < 2) {
                    player.velocity.y = -15;
                }
            }
            keys.up.pressed = true;
            break;
    }
});

window.addEventListener('keyup', (e) => {
    switch (e.key) {
        case 'a': case 'A': case 'ArrowLeft': keys.left.pressed = false; break;
        case 'd': case 'D': case 'ArrowRight': keys.right.pressed = false; break;
        case 'w': case 'W': case 'ArrowUp': case ' ': keys.up.pressed = false; break;
    }
});

class Player {
    constructor() {
        this.width = 40;
        this.height = 40;
        this.x = 100;
        this.y = 100;
        this.velocity = { x: 0, y: 0 };
        this.speed = 6;
    }
    
    draw() {
        ctx.fillStyle = '#e52521'; // 마리오 빨간색
        // 몸
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // 얼굴/모자 방향
        ctx.fillStyle = '#fce2c4';
        let faceOffset = 5;
        if(keys.right.pressed) faceOffset = 10;
        else if(keys.left.pressed) faceOffset = 0;
        
        ctx.fillRect(this.x + faceOffset, this.y + 5, 30, 20);
        ctx.fillStyle = '#e52521'; // 모자챙
        ctx.fillRect(this.x + faceOffset - 5, this.y - 5, 40, 10);
        
        // 눈
        ctx.fillStyle = 'black';
        ctx.fillRect(this.x + faceOffset + 15, this.y + 10, 5, 5);
    }
    
    update() {
        this.draw();
        this.x += this.velocity.x;
        this.y += this.velocity.y;
        
        if (this.y + this.height + this.velocity.y <= canvas.height * 2) { 
            this.velocity.y += gravity;
        }
    }
}

class Platform {
    constructor({x, y, width, height, type = 'ground'}) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.type = type; // ground, block, mystery
        this.bumpY = 0; // Hit animation
        this.bumpVel = 0;
    }
    
    draw() {
        // Handle hit bump animation
        if (this.bumpVel !== 0 || this.bumpY !== 0) {
            this.bumpY += this.bumpVel;
            this.bumpVel += 0.5; // gravity for bump
            if(this.bumpY > 0) {
                this.bumpY = 0;
                this.bumpVel = 0;
            }
        }

        const drawY = this.y + this.bumpY;

        if (this.type === 'ground') {
            ctx.fillStyle = '#4ea93b';
            ctx.fillRect(this.x, drawY, this.width, this.height);
            ctx.fillStyle = '#7a4e21';
            ctx.fillRect(this.x, drawY + 20, this.width, this.height - 20);
        } else if (this.type === 'block') {
            ctx.fillStyle = '#cc5604';
            ctx.fillRect(this.x, drawY, this.width, this.height);
            ctx.strokeStyle = 'black';
            ctx.lineWidth = 2;
            ctx.strokeRect(this.x, drawY, this.width, this.height);
        } else if (this.type === 'mystery') {
            ctx.fillStyle = '#fdbf00';
            ctx.fillRect(this.x, drawY, this.width, this.height);
            ctx.fillStyle = 'black';
            ctx.font = "24px 'Fredoka One'";
            ctx.fillText("?", this.x + 12, drawY + 28);
            ctx.strokeStyle = 'black';
            ctx.lineWidth = 2;
            ctx.strokeRect(this.x, drawY, this.width, this.height);
        } else if (this.type === 'empty') {
            ctx.fillStyle = '#8f4f2c';
            ctx.fillRect(this.x, drawY, this.width, this.height);
            ctx.strokeStyle = 'black';
            ctx.lineWidth = 2;
            ctx.strokeRect(this.x, drawY, this.width, this.height);
            ctx.fillStyle = 'black';
            ctx.fillRect(this.x + 4, drawY + 4, 4, 4);
            ctx.fillRect(this.x + this.width - 8, drawY + 4, 4, 4);
            ctx.fillRect(this.x + 4, drawY + this.height - 8, 4, 4);
            ctx.fillRect(this.x + this.width - 8, drawY + this.height - 8, 4, 4);
        } else if (this.type === 'pipe') {
            ctx.fillStyle = '#00aa00';
            ctx.fillRect(this.x, drawY, this.width, this.height);
            ctx.strokeStyle = 'black';
            ctx.strokeRect(this.x, drawY, this.width, this.height);
            // 윗부분
            ctx.fillRect(this.x - 5, drawY, this.width + 10, 20);
            ctx.strokeRect(this.x - 5, drawY, this.width + 10, 20);
        } else if (this.type === 'goal') {
            ctx.fillStyle = 'gray'; // 깃대
            ctx.fillRect(this.x, drawY, this.width, this.height);
            ctx.fillStyle = 'red'; // 깃발
            ctx.beginPath();
            ctx.moveTo(this.x + this.width, drawY + 20);
            ctx.lineTo(this.x + this.width + 40, drawY + 40);
            ctx.lineTo(this.x + this.width, drawY + 60);
            ctx.fill();
        }
    }

    hit() {
        if(this.type === 'mystery' || this.type === 'block') {
            this.bumpVel = -5;
        }
        if(this.type === 'mystery') {
            this.type = 'empty';
            coins++;
            score += 100;
            coinEl.innerHTML = coins;
            scoreEl.innerHTML = score;
            createCoinParticle(this.x + 20, this.y);
        } else if(this.type === 'block') {
            score += 10;
            scoreEl.innerHTML = score;
            createCoinParticle(this.x + 20, this.y);
        }
    }
}

class Enemy {
    constructor({x, y}) {
        this.x = x;
        this.y = y;
        this.width = 40;
        this.height = 40;
        this.velocity = { x: -2, y: 0 };
        this.isDead = false;
    }
    
    draw() {
        if (this.isDead) return;
        ctx.fillStyle = '#b64b1f';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        ctx.fillStyle = 'white';
        ctx.fillRect(this.x + 5, this.y + 10, 10, 15);
        ctx.fillRect(this.x + 25, this.y + 10, 10, 15);
        ctx.fillStyle = 'black';
        ctx.fillRect(this.x + 10, this.y + 15, 5, 5);
        ctx.fillRect(this.x + 25, this.y + 15, 5, 5);
    }
    
    update() {
        if (this.isDead) return;
        this.draw();
        this.x += this.velocity.x;
        this.y += this.velocity.y;
        this.velocity.y += gravity;
    }
}

class Particle {
    constructor({x, y, velocity, color}) {
        this.x = x;
        this.y = y;
        this.velocity = velocity;
        this.color = color;
        this.radius = Math.random() * 4 + 2;
        this.life = 1;
    }
    draw() {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.restore();
    }
    update() {
        this.draw();
        this.x += this.velocity.x;
        this.y += this.velocity.y;
        this.velocity.y += 0.2; 
        this.life -= 0.05;
    }
}

class Scenery {
    constructor({x, y, width, height, type}) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.type = type;
    }
    draw() {
        if (this.type === 'cloud') {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.height, 0, Math.PI*2);
            ctx.arc(this.x + 30, this.y - 10, this.height + 10, 0, Math.PI*2);
            ctx.arc(this.x + 60, this.y, this.height, 0, Math.PI*2);
            ctx.fill();
        } else if (this.type === 'hill') {
            ctx.fillStyle = '#3a8b28';
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(this.x + this.width/2, this.y - this.height);
            ctx.lineTo(this.x + this.width, this.y);
            ctx.fill();
            ctx.strokeStyle = 'black';
            ctx.stroke();
        }
    }
}

let player = new Player();
let platforms = [];
let enemies = [];
let sceneryObjs = [];
let particles = [];
let cameraX = 0;

function createLevel() {
    platforms = [];
    enemies = [];
    sceneryObjs = [];
    
    // 풍경 배치 (구름/언덕)
    for(let i=0; i<15; i++) {
        sceneryObjs.push(new Scenery({x: Math.random() * 5000, y: Math.random() * 200 + 50, height: 20 + Math.random()*20, type: 'cloud'}));
        sceneryObjs.push(new Scenery({x: Math.random() * 5000, y: 536, width: 100 + Math.random()*150, height: Math.random()*100 + 80, type: 'hill'}));
    }

    // 메인 그라운드
    platforms.push(new Platform({x: -500, y: 536, width: 2500, height: 80, type: 'ground'})); // 시작섬
    platforms.push(new Platform({x: 2150, y: 536, width: 800, height: 80, type: 'ground'})); // 이어진 절벽
    platforms.push(new Platform({x: 3100, y: 536, width: 2000, height: 80, type: 'ground'})); // 골인 지점까지
    
    // 블록 (Block & Mystery)
    platforms.push(new Platform({x: 400, y: 400, width: 40, height: 40, type: 'mystery'}));
    platforms.push(new Platform({x: 600, y: 400, width: 40, height: 40, type: 'block'}));
    platforms.push(new Platform({x: 640, y: 400, width: 40, height: 40, type: 'mystery'}));
    platforms.push(new Platform({x: 680, y: 400, width: 40, height: 40, type: 'block'}));
    platforms.push(new Platform({x: 640, y: 250, width: 40, height: 40, type: 'mystery'})); 
    
    platforms.push(new Platform({x: 1200, y: 400, width: 40, height: 40, type: 'block'}));
    platforms.push(new Platform({x: 1240, y: 400, width: 40, height: 40, type: 'mystery'}));
    
    // 파이프 (Pipe)
    platforms.push(new Platform({x: 900, y: 446, width: 60, height: 90, type: 'pipe'}));
    platforms.push(new Platform({x: 1600, y: 386, width: 60, height: 150, type: 'pipe'}));
    
    // 계단
    for(let i=0; i<5; i++) {
        platforms.push(new Platform({x: 2400 + i*40, y: 536 - 40 - i*40, width: 40, height: 40 + i*40, type: 'block'}));
    }
    
    // 깃대 (Goal)
    platforms.push(new Platform({x: 3900, y: 150, width: 10, height: 386, type: 'goal'}));
    // 골 지점 단상
    platforms.push(new Platform({x: 3850, y: 496, width: 100, height: 40, type: 'block'}));

    // 적 (Goomba style)
    enemies.push(new Enemy({x: 700, y: 100}));
    enemies.push(new Enemy({x: 1050, y: 100}));
    enemies.push(new Enemy({x: 1400, y: 100}));
    enemies.push(new Enemy({x: 1900, y: 100})); // 이 친구는 구덩이에 빠지거나 파이프에 부딪힐듯
    enemies.push(new Enemy({x: 2700, y: 100}));
    enemies.push(new Enemy({x: 2800, y: 100}));
}

function init() {
    player = new Player();
    score = 0;
    coins = 0;
    scoreEl.innerHTML = score;
    coinEl.innerHTML = coins;
    cameraX = 0;
    keys.right.pressed = false;
    keys.left.pressed = false;
    keys.up.pressed = false;
    createLevel();
}

function createGoombaExplosion(x, y) {
    for(let i=0; i<15; i++) {
        particles.push(new Particle({
            x, y,
            velocity: { x: (Math.random()-0.5)*10, y: (Math.random()-0.5)*10 },
            color: '#b64b1f'
        }));
    }
}

function createCoinParticle(x, y) {
    for(let i=0; i<5; i++) {
        particles.push(new Particle({
            x, y,
            velocity: { x: (Math.random()-0.5)*5, y: -Math.random()*8 },
            color: '#fdbf00'
        }));
    }
}

function AABB(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

function checkCollisions(entity) {
    let grounded = false;
    
    // Top collision (landing)
    platforms.forEach(platform => {
        if (entity.y + entity.height <= platform.y &&
            entity.y + entity.height + entity.velocity.y >= platform.y &&
            entity.x + entity.width > platform.x &&
            entity.x < platform.x + platform.width) {
            
            entity.velocity.y = 0;
            entity.y = platform.y - entity.height;
            grounded = true;
        }
    });

    // Bottom collision (hitting head) / Sides
    platforms.forEach(platform => {
        // Hitting head
        if (entity.y >= platform.y + platform.height &&
            entity.y + entity.velocity.y <= platform.y + platform.height &&
            entity.x + entity.width > platform.x &&
            entity.x < platform.x + platform.width) {
            
            entity.velocity.y = 0;
            entity.y = platform.y + platform.height;
            
            // Player specific actions when hitting ceiling
            if (entity === player) {
                platform.hit();
            }
        }
        
        // Horizontal
        if (AABB({x: entity.x + entity.velocity.x, y: entity.y, width: entity.width, height: entity.height}, platform)) {
            entity.velocity.x = 0;
            // Enemy turns around
            if (entity instanceof Enemy && !entity.isDead) {
                entity.velocity.x = (entity.velocity.x === 0) ? 2 : -entity.velocity.x; // Force turn
            }
        }
    });
    
    return grounded;
}

function gameLoop() {
    if (!isPlaying) return;
    animationId = requestAnimationFrame(gameLoop);
    
    // Clear & draw sky
    ctx.fillStyle = '#6fb1fc';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.save();
    ctx.translate(-cameraX, 0);
    
    // Scenery
    sceneryObjs.forEach(scenery => scenery.draw());
    
    // Particles
    particles.forEach((p, i) => {
        if(p.life <= 0) particles.splice(i, 1);
        else p.update();
    });
    
    // Platforms & Player Col
    platforms.forEach(platform => platform.draw());
    
    checkCollisions(player);
    
    // Enemies
    enemies.forEach((enemy, i) => {
        enemy.update();
        if(!enemy.isDead) {
            checkCollisions(enemy);
            
            // Enemy change direction logic at edges (not implemented here for simplicity, they will fall)
            
            if (AABB(player, enemy)) {
                // Was player falling on enemy?
                if (player.velocity.y > 0 && player.y + player.height - player.velocity.y <= enemy.y + 15) {
                    enemy.isDead = true;
                    player.velocity.y = -10; // Bounce
                    score += 200;
                    scoreEl.innerHTML = score;
                    createGoombaExplosion(enemy.x + 20, enemy.y + 20);
                    setTimeout(() => { enemies.splice(i, 1); }, 10);
                } else {
                    endGame();
                }
            }
        }
    });

    player.update();
    ctx.restore();
    
    // Movement Logic
    if (keys.right.pressed) {
        player.velocity.x = player.speed;
    } else if (keys.left.pressed && player.x > 0) {
        player.velocity.x = -player.speed;
    } else {
        player.velocity.x = 0;
    }
    
    // Camera Logic
    // If player approaches middle of screen, push camera
    const playerScreenX = player.x - cameraX;
    if (keys.right.pressed && playerScreenX > canvas.width * 0.4 && player.x < 3700) {
        cameraX += player.speed;
    } else if (keys.left.pressed && playerScreenX < canvas.width * 0.2 && cameraX > 0) {
        cameraX -= player.speed;
    }
    
    // Death pit condition
    if (player.y > canvas.height + 200) {
        endGame();
    }
    
    // Goal Logic
    if (player.x > 3900) {
        winGame();
    }
}

function startGame() {
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    init();
    isPlaying = true;
    gameLoop();
}

function endGame() {
    isPlaying = false;
    cancelAnimationFrame(animationId);
    document.getElementById('finalScoreEl').innerText = score;
    gameOverScreen.querySelector('h1').innerText = "GAME OVER";
    gameOverScreen.classList.remove('hidden');
}

function winGame() {
    isPlaying = false;
    cancelAnimationFrame(animationId);
    document.getElementById('finalScoreEl').innerText = score;
    gameOverScreen.querySelector('h1').innerText = "LEVEL CLEARED!";
    gameOverScreen.classList.remove('hidden');
}

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

// Draw static initial screen
ctx.fillStyle = '#6fb1fc';
ctx.fillRect(0, 0, canvas.width, canvas.height);
