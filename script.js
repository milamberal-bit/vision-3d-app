const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const startBtn = document.getElementById('startBtn');
const colorModeSel = document.getElementById('colorMode');
const gameSel = document.getElementById('gameSelector');
const legendEl = document.getElementById('keyLegend');
const overlay = document.getElementById('overlay');
const speedRange = document.getElementById('speedRange');
const speedValDisplay = document.getElementById('speedVal');
const pauseMenu = document.getElementById('pauseMenu');
const resumeBtn = document.getElementById('resumeBtn');
const restartPauseBtn = document.getElementById('restartPauseBtn');

// --- TRADUCTIONS ---
const translations = {
    fr: {
        subtitle: "Entraînement à la convergence dichoptique",
        glasses: "Lunettes",
        color_rc: "Rouge / Cyan (Bleu)",
        color_rg: "Rouge / Vert",
        color_gr: "Vert / Rouge",
        color_br: "Bleu / Rouge",
        game: "Jeu",
        speed: "Vitesse",
        start: "DÉMARRER",
        press_start: "Appuyez sur Démarrer",
        pause: "PAUSE",
        resume: "Reprendre",
        restart: "Recommencer",
        score: "Score",
        legend_tetris: "<span><span class='key'>←</span><span class='key'>→</span> Bouger</span> <span><span class='key'>↑</span> Rotation</span> <span><span class='key'>↓</span> Bas</span>",
        legend_snake: "<span><span class='key'>Flèches</span> Diriger</span>",
        legend_breakout: "<span><span class='key'>←</span><span class='key'>→</span> Raquette</span>",
        legend_flappy: "<span><span class='key'>Espace</span> ou <span class='key'>↑</span> pour démarrer et voler</span>",
        legend_invaders: "<span><span class='key'>←</span><span class='key'>→</span> Bouger</span> <span><span class='key'>Espace</span> Tirer</span>",
        legend_mole: "<span><span class='key'>Souris</span> Cliquer sur les cibles</span>",
        legend_pause: "<span style='margin-left:auto; color:#888'><span class='key'>Echap</span> Pause</span>"
    },
    en: {
        subtitle: "Dichoptic Convergence Training",
        glasses: "Glasses",
        color_rc: "Red / Cyan (Blue)",
        color_rg: "Red / Green",
        color_gr: "Green / Red",
        color_br: "Blue / Red",
        game: "Game",
        speed: "Speed",
        start: "START",
        press_start: "Press Start",
        pause: "PAUSED",
        resume: "Resume",
        restart: "Restart",
        score: "Score",
        legend_tetris: "<span><span class='key'>←</span><span class='key'>→</span> Move</span> <span><span class='key'>↑</span> Rotate</span> <span><span class='key'>↓</span> Drop</span>",
        legend_snake: "<span><span class='key'>Arrows</span> Steer</span>",
        legend_breakout: "<span><span class='key'>←</span><span class='key'>→</span> Paddle</span>",
        legend_flappy: "<span><span class='key'>Space</span> or <span class='key'>↑</span> to start & fly</span>",
        legend_invaders: "<span><span class='key'>←</span><span class='key'>→</span> Move</span> <span><span class='key'>Space</span> Shoot</span>",
        legend_mole: "<span><span class='key'>Mouse</span> Click targets</span>",
        legend_pause: "<span style='margin-left:auto; color:#888'><span class='key'>Esc</span> Pause</span>"
    }
};

let currentLang = 'fr';

function setLanguage(lang) {
    currentLang = lang;
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[lang][key]) el.innerText = translations[lang][key];
    });
    document.getElementById('btn-fr').classList.toggle('active', lang === 'fr');
    document.getElementById('btn-en').classList.toggle('active', lang === 'en');
    if (activeGame) updateLegend(gameSel.value);
}

document.getElementById('btn-fr').addEventListener('click', () => setLanguage('fr'));
document.getElementById('btn-en').addEventListener('click', () => setLanguage('en'));

// --- GLOBAL SETTINGS ---
const COLORS = {
    'red-cyan': { p1: '#FF0000', p2: '#00FFFF' },
    'red-green': { p1: '#FF0000', p2: '#00FF00' },
    'green-red': { p1: '#00FF00', p2: '#FF0000' },
    'blue-red': { p1: '#0000FF', p2: '#FF0000' }
};

let activeGame = null;
let currentColors = COLORS['red-cyan'];
let keyState = {}; 

window.addEventListener('keydown', (e) => {
    keyState[e.key] = true;
    if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight", " "].includes(e.key)) e.preventDefault();
    if (e.key === 'Escape') togglePause();
});
window.addEventListener('keyup', (e) => keyState[e.key] = false);

// CORRECTION CLICK SOURIS (Whack-a-Mole)
canvas.addEventListener('mousedown', (e) => {
    if (activeGame && activeGame.handleMouse) {
        // Cette méthode assure que les coordonnées sont correctes peu importe la taille de l'écran ou le CSS
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        
        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;
        
        activeGame.handleMouse(x, y);
    }
});

speedRange.addEventListener('input', (e) => {
    speedValDisplay.innerText = e.target.value;
    if (activeGame && activeGame.updateSpeed) activeGame.updateSpeed(parseInt(e.target.value));
});

function cleanup() {
    if (activeGame && typeof activeGame.stop === 'function') activeGame.stop();
    activeGame = null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    keyState = {};
}

function initGame() {
    cleanup();
    overlay.style.opacity = 0;
    pauseMenu.classList.add('hidden');
    
    currentColors = COLORS[colorModeSel.value];
    const game = gameSel.value;
    const speed = parseInt(speedRange.value);

    updateLegend(game);

    if (game === 'tetris') activeGame = new TetrisGame();
    else if (game === 'snake') activeGame = new SnakeGame(speed);
    else if (game === 'breakout') activeGame = new BreakoutGame(speed);
    else if (game === 'flappy') activeGame = new FlappyGame(speed);
    else if (game === 'invaders') activeGame = new InvadersGame(speed);
    else if (game === 'mole') activeGame = new MoleGame(speed);
    
    activeGame.start();
}

function togglePause() {
    if (!activeGame || !activeGame.running) return;
    activeGame.paused = !activeGame.paused;
    pauseMenu.classList.toggle('hidden', !activeGame.paused);
}

resumeBtn.addEventListener('click', togglePause);
restartPauseBtn.addEventListener('click', () => { togglePause(); initGame(); });
startBtn.addEventListener('click', initGame);
gameSel.addEventListener('change', () => updateLegend(gameSel.value));

function updateLegend(gameType) {
    const t = translations[currentLang];
    let specific = t['legend_' + gameType] || ""; 
    legendEl.innerHTML = `${specific} ${t.legend_pause}`;
}

// --- GRAPHICS HELPER ---
function drawRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.shadowBlur = 10; ctx.shadowColor = color;
    ctx.fillRect(x, y, w, h);
    ctx.shadowBlur = 0;
}

function drawCircle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.shadowBlur = 10; ctx.shadowColor = color;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill();
    ctx.shadowBlur = 0;
}

// ================= JEUX =================

// --- 1. TETRIS ---
class TetrisGame {
    constructor() {
        this.cols=12; this.rows=20; this.blockSize=25;
        this.board=Array.from({length:this.rows},()=>Array(this.cols).fill(0));
        this.pieces=[null,[[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],[[2,2],[2,2]],[[0,3,0],[3,3,3],[0,0,0]],[[0,0,4],[4,4,4],[0,0,0]],[[5,0,0],[5,5,5],[0,0,0]],[[0,6,6],[6,6,0],[0,0,0]],[[7,7,0],[0,7,7],[0,0,0]]];
        this.player={pos:{x:0,y:0},matrix:null};
        this.running=false; this.paused=false; this.dropCounter=0; this.dropInterval=1000; this.lastKeys={};
    }
    start() {
        this.running=true; canvas.width=this.cols*this.blockSize; canvas.height=this.rows*this.blockSize;
        this.resetPlayer(); this.score=0; scoreEl.innerText=0; this.loop();
    }
    stop() { this.running=false; cancelAnimationFrame(this.animId); }
    handleInput() {
        if(keyState['ArrowLeft'] && !this.lastKeys['ArrowLeft']) this.move(-1);
        if(keyState['ArrowRight'] && !this.lastKeys['ArrowRight']) this.move(1);
        if(keyState['ArrowUp'] && !this.lastKeys['ArrowUp']) this.rotate(1);
        if(keyState['ArrowDown']) this.drop();
        this.lastKeys = {...keyState};
    }
    loop(time=0) {
        if(!this.running) return;
        this.animId=requestAnimationFrame((t)=>this.loop(t));
        if(this.paused) { this.lastTime=time; return; }
        this.handleInput();
        const dt=time-this.lastTime; this.lastTime=time; this.dropCounter+=dt;
        if(this.dropCounter>this.dropInterval) this.drop();
        this.draw();
    }
    move(dir) { this.player.pos.x+=dir; if(this.collide()) this.player.pos.x-=dir; }
    drop() {
        this.player.pos.y++;
        if(this.collide()) { this.player.pos.y--; this.merge(); this.resetPlayer(); this.sweep(); }
        this.dropCounter=0;
    }
    rotate(dir) {
        const pos=this.player.pos.x; const orig=this.player.matrix;
        this.player.matrix=this._rot(this.player.matrix, dir);
        for(let off of [0,1,-1,2,-2]) { this.player.pos.x=pos+off; if(!this.collide()) return; }
        this.player.pos.x=pos; this.player.matrix=orig;
    }
    _rot(m, dir) { const N=m.length; const nm=m.map(r=>[...r]); if(dir>0) { for(let y=0;y<N;y++) for(let x=0;x<N;x++) nm[y][x]=m[N-1-x][y]; } return nm; }
    resetPlayer() {
        this.player.matrix=JSON.parse(JSON.stringify(this.pieces[(Math.random()*7|0)+1]));
        this.player.pos.y=0; this.player.pos.x=(this.cols/2|0)-(this.player.matrix[0].length/2|0);
        if(this.collide()) { this.board.forEach(r=>r.fill(0)); this.score=0; scoreEl.innerText="0"; }
    }
    collide() { const [m,o]=[this.player.matrix,this.player.pos]; for(let y=0;y<m.length;++y)for(let x=0;x<m[y].length;++x) if(m[y][x]!==0 && (this.board[y+o.y]&&this.board[y+o.y][x+o.x])!==0) return true; return false; }
    merge() { this.player.matrix.forEach((r,y)=>r.forEach((v,x)=>{ if(v) this.board[y+this.player.pos.y][x+this.player.pos.x]=v; })); }
    sweep() { let rc=1; outer:for(let y=this.rows-1;y>0;--y){ for(let x=0;x<this.cols;++x)if(this.board[y][x]===0)continue outer; this.board.unshift(this.board.splice(y,1)[0].fill(0)); ++y; this.score+=rc*10; scoreEl.innerText=this.score; rc*=2; } }
    draw() {
        ctx.clearRect(0,0,canvas.width,canvas.height);
        this.board.forEach((r,y)=>r.forEach((v,x)=>{ if(v) drawRect(x*this.blockSize,y*this.blockSize,this.blockSize-1,this.blockSize-1,currentColors.p1); }));
        this.player.matrix.forEach((r,y)=>r.forEach((v,x)=>{ if(v) drawRect((x+this.player.pos.x)*this.blockSize,(y+this.player.pos.y)*this.blockSize,this.blockSize-1,this.blockSize-1,currentColors.p2); }));
    }
}

// --- 2. SNAKE ---
class SnakeGame {
    constructor(speedVal) {
        this.grid=20; this.snake={x:160,y:160,dx:20,dy:0,cells:[]}; this.apple={x:320,y:320};
        this.score=0; this.maxCells=4; this.running=false; this.updateSpeed(speedVal); this.acc=0; this.hasTurned=false;
    }
    updateSpeed(val) { this.step=300-((val-1)*28); }
    start() { this.running=true; canvas.width=400; canvas.height=400; this.score=0; scoreEl.innerText=0; this.loop(); }
    stop() { this.running=false; cancelAnimationFrame(this.animId); }
    handleInput() {
        if(this.hasTurned) return;
        if(keyState['ArrowLeft']&&this.snake.dx===0) {this.snake.dx=-this.grid;this.snake.dy=0;this.hasTurned=true;}
        else if(keyState['ArrowUp']&&this.snake.dy===0) {this.snake.dy=-this.grid;this.snake.dx=0;this.hasTurned=true;}
        else if(keyState['ArrowRight']&&this.snake.dx===0) {this.snake.dx=this.grid;this.snake.dy=0;this.hasTurned=true;}
        else if(keyState['ArrowDown']&&this.snake.dy===0) {this.snake.dy=this.grid;this.snake.dx=0;this.hasTurned=true;}
    }
    loop(time=0) {
        if(!this.running) return;
        this.animId=requestAnimationFrame((t)=>this.loop(t));
        if(this.paused) { this.lastTime=time; return; }
        this.handleInput();
        const dt=time-(this.lastTime||time); this.lastTime=time; this.acc+=dt;
        if(this.acc>this.step) { this.update(); this.acc=0; this.hasTurned=false; }
        this.draw();
    }
    update() {
        this.snake.x+=this.snake.dx; this.snake.y+=this.snake.dy;
        if(this.snake.x<0) this.snake.x=canvas.width-this.grid; else if(this.snake.x>=canvas.width) this.snake.x=0;
        if(this.snake.y<0) this.snake.y=canvas.height-this.grid; else if(this.snake.y>=canvas.height) this.snake.y=0;
        this.snake.cells.unshift({x:this.snake.x, y:this.snake.y});
        if(this.snake.cells.length>this.maxCells) this.snake.cells.pop();
        if(this.snake.x===this.apple.x && this.snake.y===this.apple.y) {
            this.maxCells++; this.score+=10; scoreEl.innerText=this.score;
            this.apple.x=Math.floor(Math.random()*20)*this.grid; this.apple.y=Math.floor(Math.random()*20)*this.grid;
        }
        for(let i=1;i<this.snake.cells.length;i++) if(this.snake.cells[0].x===this.snake.cells[i].x && this.snake.cells[0].y===this.snake.cells[i].y) this.reset();
    }
    draw() {
        ctx.clearRect(0,0,400,400);
        drawRect(this.apple.x+1, this.apple.y+1, this.grid-2, this.grid-2, currentColors.p1);
        this.snake.cells.forEach(c=>drawRect(c.x+1, c.y+1, this.grid-2, this.grid-2, currentColors.p2));
    }
    reset() { this.snake.x=160;this.snake.y=160;this.snake.cells=[];this.maxCells=4;this.snake.dx=this.grid;this.snake.dy=0;this.score=0;scoreEl.innerText=0; }
}

// --- 3. CASSE-BRIQUES ---
class BreakoutGame {
    constructor(speedVal) {
        this.width=400; this.height=500; this.paddle={x:175,y:460,w:80,h:10,dx:0,s:7};
        this.ball={x:200,y:250,r:6,dx:4,dy:-4}; this.updateSpeed(speedVal);
    }
    updateSpeed(val) { const s=3+(val*0.6); const a=Math.atan2(this.ball.dy,this.ball.dx); this.ball.dx=Math.cos(a)*s; this.ball.dy=Math.sin(a)*s; }
    start() { this.running=true; canvas.width=this.width; canvas.height=this.height; this.score=0; scoreEl.innerText=0; this.initBricks(); this.loop(); }
    stop() { this.running=false; cancelAnimationFrame(this.animId); }
    initBricks() { this.bricks=[]; const rows=5, cols=6, gap=10, w=(this.width-(cols+1)*gap)/cols; for(let r=0;r<rows;r++) for(let c=0;c<cols;c++) this.bricks.push({x:gap+c*(w+gap),y:gap+r*(20+gap)+30,w:w,h:20,act:true}); }
    loop() {
        if(!this.running) return;
        this.animId=requestAnimationFrame(()=>this.loop());
        if(this.paused) return;
        if(keyState['ArrowLeft']) this.paddle.dx=-this.paddle.s; else if(keyState['ArrowRight']) this.paddle.dx=this.paddle.s; else this.paddle.dx=0;
        this.update(); this.draw();
    }
    update() {
        this.paddle.x+=this.paddle.dx;
        if(this.paddle.x<0) this.paddle.x=0; if(this.paddle.x+this.paddle.w>this.width) this.paddle.x=this.width-this.paddle.w;
        this.ball.x+=this.ball.dx; this.ball.y+=this.ball.dy;
        if(this.ball.x+this.ball.r>this.width||this.ball.x-this.ball.r<0) this.ball.dx*=-1;
        if(this.ball.y-this.ball.r<0) this.ball.dy*=-1;
        if(this.ball.y+this.ball.r>this.paddle.y && this.ball.x>this.paddle.x && this.ball.x<this.paddle.x+this.paddle.w) {
            this.ball.dy=-Math.abs(this.ball.dy); this.ball.dx=(this.ball.x-(this.paddle.x+this.paddle.w/2))*0.2;
        }
        if(this.ball.y>this.height) { this.score=0; scoreEl.innerText="RATE"; this.ball.x=this.width/2; this.ball.y=this.height/2; this.ball.dy=-4; }
        this.bricks.forEach(b=>{ if(b.act && this.ball.x>b.x && this.ball.x<b.x+b.w && this.ball.y>b.y && this.ball.y<b.y+b.h) { this.ball.dy*=-1; b.act=false; this.score+=10; scoreEl.innerText=this.score; } });
        if(this.bricks.every(b=>!b.act)) this.initBricks();
    }
    draw() {
        ctx.clearRect(0,0,this.width,this.height);
        this.bricks.forEach(b=>{ if(b.act) drawRect(b.x, b.y, b.w, b.h, currentColors.p1); });
        drawCircle(this.ball.x, this.ball.y, this.ball.r, currentColors.p1);
        drawRect(this.paddle.x, this.paddle.y, this.paddle.w, this.paddle.h, currentColors.p2);
    }
}

// --- 4. FLAPPY FUSION (CORRIGÉ : WAIT STATE + PHYSIQUE) ---
class FlappyGame {
    constructor(speedVal) {
        this.width=400; this.height=500;
        // Gravité réduite (0.15) et saut plus faible (-3.5) pour faciliter le début
        this.bird={x:50,y:250,v:0,g:0.15,j:-3.5,s:20}; 
        this.pipes=[]; this.pipeW=50; this.pipeGap=150; this.frame=0; 
        this.updateSpeed(speedVal);
        this.lastJump=false;
        this.gameStarted = false; // Nouvel état "Waiting"
    }
    updateSpeed(val) { this.speed = 1.0 + (val * 0.3); } // Vitesse base réduite
    start() {
        this.running=true; canvas.width=this.width; canvas.height=this.height; this.score=0; scoreEl.innerText=0;
        this.pipes=[]; this.bird.y=250; this.bird.v=0; this.frame=0; this.gameStarted=false;
        this.loop();
    }
    stop() { this.running=false; cancelAnimationFrame(this.animId); }
    loop() {
        if(!this.running) return;
        this.animId=requestAnimationFrame(()=>this.loop());
        if(this.paused) return;

        const jumpPressed = keyState[' '] || keyState['ArrowUp'];
        
        // Démarrage au premier saut
        if(!this.gameStarted && jumpPressed) {
            this.gameStarted = true;
            this.bird.v = this.bird.j;
        } else if (this.gameStarted && jumpPressed && !this.lastJump) {
            this.bird.v = this.bird.j;
        }
        this.lastJump = jumpPressed;

        this.update(); this.draw();
    }
    update() {
        // Mode Attente (l'oiseau plane)
        if(!this.gameStarted) {
            this.bird.y = 250 + Math.sin(Date.now() / 300) * 10;
            return; 
        }

        // Physique Jeu
        this.bird.v+=this.bird.g; this.bird.y+=this.bird.v;
        if(this.frame%Math.floor(220/this.speed)===0) {
            const h=Math.floor(Math.random()*(this.height-this.pipeGap-100)+50);
            this.pipes.push({x:this.width, h:h, passed:false});
        }
        
        const hitbox=4; 
        for(let i=0; i<this.pipes.length; i++) {
            let p=this.pipes[i]; p.x-=this.speed;
            if(this.bird.y+this.bird.s > this.height || this.bird.y < 0) this.reset();
            if(this.bird.x+this.bird.s-hitbox > p.x && this.bird.x+hitbox < p.x+this.pipeW) {
                if(this.bird.y+hitbox < p.h || this.bird.y+this.bird.s-hitbox > p.h+this.pipeGap) this.reset();
            }
            if(p.x+this.pipeW<this.bird.x && !p.passed) { this.score++; scoreEl.innerText=this.score; p.passed=true; }
            if(p.x+this.pipeW<0) { this.pipes.shift(); i--; }
        }
        this.frame++;
    }
    draw() {
        ctx.clearRect(0,0,this.width,this.height);
        drawCircle(this.bird.x+this.bird.s/2, this.bird.y+this.bird.s/2, this.bird.s/2, currentColors.p1);
        if(!this.gameStarted) {
            ctx.fillStyle = "#FFF"; ctx.font = "16px Inter"; ctx.fillText("Appuyez pour voler", 130, 350);
        }
        this.pipes.forEach(p => {
            drawRect(p.x, 0, this.pipeW, p.h, currentColors.p2);
            drawRect(p.x, p.h+this.pipeGap, this.pipeW, this.height-(p.h+this.pipeGap), currentColors.p2);
        });
    }
    reset() { 
        this.bird.y=250; this.bird.v=0; this.pipes=[]; this.score=0; scoreEl.innerText=0; 
        this.gameStarted = false; // Retour état attente
    }
}

// --- 5. SPACE INVADERS ---
class InvadersGame {
    constructor(speedVal) {
        this.width=400; this.height=500; this.player={x:180,w:30,h:10,speed:5};
        this.bullets=[]; this.enemies=[]; this.dir=1; this.lastShot=0; this.updateSpeed(speedVal);
    }
    updateSpeed(val) { this.enemySpeed=0.5+(val*0.2); }
    start() { this.running=true; canvas.width=this.width; canvas.height=this.height; this.score=0; scoreEl.innerText=0; this.initEnemies(); this.loop(); }
    stop() { this.running=false; cancelAnimationFrame(this.animId); }
    initEnemies() { this.enemies=[]; for(let r=0;r<4;r++)for(let c=0;c<6;c++) this.enemies.push({x:30+c*50,y:30+r*40,w:30,h:20,active:true}); }
    loop(time=0) {
        if(!this.running) return;
        this.animId=requestAnimationFrame((t)=>this.loop(t));
        if(this.paused) return;
        if(keyState['ArrowLeft']) this.player.x=Math.max(0,this.player.x-5);
        if(keyState['ArrowRight']) this.player.x=Math.min(this.width-this.player.w,this.player.x+5);
        if(keyState[' '] && time-this.lastShot>300) { this.bullets.push({x:this.player.x+13,y:450}); this.lastShot=time; }
        this.update(); this.draw();
    }
    update() {
        let edge=false;
        this.enemies.forEach(e=>{ if(!e.active) return; if((e.x+e.w>=this.width&&this.dir>0)||(e.x<=0&&this.dir<0)) edge=true; });
        if(edge) { this.dir*=-1; this.enemies.forEach(e=>e.y+=10); } else { this.enemies.forEach(e=>e.x+=this.enemySpeed*this.dir); }
        for(let i=this.bullets.length-1;i>=0;i--) {
            let b=this.bullets[i]; b.y-=7; if(b.y<0) { this.bullets.splice(i,1); continue; }
            let hit=false;
            for(let e of this.enemies) { if(e.active&&b.x>e.x&&b.x<e.x+e.w&&b.y>e.y&&b.y<e.y+e.h) { e.active=false; this.score+=20; scoreEl.innerText=this.score; hit=true; break; } }
            if(hit) this.bullets.splice(i,1);
        }
        if(this.enemies.some(e=>e.active&&e.y>450)) { this.score=0; scoreEl.innerText="GAME OVER"; this.initEnemies(); }
        if(this.enemies.every(e=>!e.active)) this.initEnemies();
    }
    draw() {
        ctx.clearRect(0,0,this.width,this.height);
        drawRect(this.player.x, 470, this.player.w, this.player.h, currentColors.p1);
        this.bullets.forEach(b=>drawRect(b.x, b.y, 4, 10, currentColors.p1));
        this.enemies.forEach(e=>{ if(e.active) drawRect(e.x, e.y, e.w, e.h, currentColors.p2); });
    }
}

// --- 6. WHACK-A-MOLE ---
class MoleGame {
    constructor(speedVal) {
        this.width=400; this.height=500; this.gridSize=3; this.holes=[];
        this.activeMole=-1; this.timer=0; this.updateSpeed(speedVal);
    }
    updateSpeed(val) { this.popupTime=120-(val*8); } 
    start() { this.running=true; canvas.width=this.width; canvas.height=this.height; this.score=0; scoreEl.innerText=0; this.initHoles(); this.loop(); }
    stop() { this.running=false; cancelAnimationFrame(this.animId); }
    handleMouse(x, y) {
        if (!this.running || this.paused) return;
        let hit = false;
        this.holes.forEach((h, idx) => {
            if(x>h.x && x<h.x+h.w && y>h.y && y<h.y+h.w) {
                if(this.activeMole === idx) {
                    this.score+=10; this.activeMole=-1; this.timer=0; hit=true;
                } else {
                    this.score=Math.max(0, this.score-5);
                }
                scoreEl.innerText=this.score;
            }
        });
        if(hit) { ctx.fillStyle="#333"; ctx.fillRect(0,0,this.width,this.height); setTimeout(()=>this.draw(), 50); }
    }
    initHoles() { this.holes=[]; const gap=20, size=100, startX=30, startY=80; for(let r=0;r<this.gridSize;r++) for(let c=0;c<this.gridSize;c++) this.holes.push({x:startX+c*(size+gap), y:startY+r*(size+gap), w:size}); }
    loop() {
        if(!this.running) return;
        this.animId=requestAnimationFrame(()=>this.loop());
        if(this.paused) return;
        this.timer++;
        if(this.timer>this.popupTime) {
            let newMole; do { newMole=Math.floor(Math.random()*this.holes.length); } while(newMole===this.activeMole);
            this.activeMole=newMole; this.timer=0;
        }
        this.draw();
    }
    draw() {
        ctx.clearRect(0,0,this.width,this.height);
        this.holes.forEach(h => { ctx.strokeStyle=currentColors.p2; ctx.lineWidth=4; ctx.strokeRect(h.x,h.y,h.w,h.w); });
        if(this.activeMole!==-1) { const h=this.holes[this.activeMole]; drawRect(h.x+15,h.y+15,h.w-30,h.w-30,currentColors.p1); }
    }
}