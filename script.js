// Konfigurasi bola awal
const BALL_COLORS = ["#ff5252", "#2196f3", "#ffc107", "#43a047", "#ab47bc"];
const MIN_RADIUS = 16, MAX_RADIUS = 32;
const GRAVITY = 0.55;
const FRICTION = 0.75; // pantulan bola
const FLOOR_Y = 380; // posisi lantai pada canvas

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
let balls = [];
let draggingBall = null;
let dragOffset = {x:0, y:0};

function randomBetween(a, b) {
    return a + Math.random() * (b - a);
}

function createBall(x, y) {
    const radius = randomBetween(MIN_RADIUS, MAX_RADIUS);
    const color = BALL_COLORS[Math.floor(Math.random()*BALL_COLORS.length)];
    const mass = radius / 8;
    return {
        x, y,
        vx: 0, vy: 0,
        radius,
        color,
        mass,
        isDragging: false
    }
}

function addBall() {
    const x = randomBetween(80, canvas.width-80);
    const y = randomBetween(60, 140);
    balls.push(createBall(x, y));
}

function resetBalls() {
    balls = [];
    for (let i = 0; i < 3; i++) addBall();
}

// Deteksi klik pada bola
function getBallAtPos(x, y) {
    for (let i = balls.length-1; i >= 0; i--) {
        const b = balls[i];
        if (Math.hypot(b.x - x, b.y - y) < b.radius) return b;
    }
    return null;
}

// Mouse/touch events
canvas.addEventListener("mousedown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const b = getBallAtPos(mx, my);
    if (b) {
        draggingBall = b;
        b.isDragging = true;
        dragOffset.x = mx - b.x;
        dragOffset.y = my - b.y;
    }
});
canvas.addEventListener("mousemove", (e) => {
    if (draggingBall) {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        draggingBall.x = mx - dragOffset.x;
        draggingBall.y = my - dragOffset.y;
        draggingBall.vx = 0; // stop momentum saat drag
        draggingBall.vy = 0;
    }
});
canvas.addEventListener("mouseup", (e) => {
    if (draggingBall) {
        draggingBall.isDragging = false;
        draggingBall = null;
    }
});
canvas.addEventListener("mouseleave", (e) => {
    if (draggingBall) {
        draggingBall.isDragging = false;
        draggingBall = null;
    }
});
// Touch support
canvas.addEventListener("touchstart", (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    const mx = touch.clientX - rect.left;
    const my = touch.clientY - rect.top;
    const b = getBallAtPos(mx, my);
    if (b) {
        draggingBall = b;
        b.isDragging = true;
        dragOffset.x = mx - b.x;
        dragOffset.y = my - b.y;
    }
});
canvas.addEventListener("touchmove", (e) => {
    if (draggingBall) {
        const rect = canvas.getBoundingClientRect();
        const touch = e.touches[0];
        const mx = touch.clientX - rect.left;
        const my = touch.clientY - rect.top;
        draggingBall.x = mx - dragOffset.x;
        draggingBall.y = my - dragOffset.y;
        draggingBall.vx = 0;
        draggingBall.vy = 0;
    }
});
canvas.addEventListener("touchend", (e) => {
    if (draggingBall) {
        draggingBall.isDragging = false;
        draggingBall = null;
    }
});

// Fisika update
function updateBalls() {
    for (const b of balls) {
        if (b.isDragging) continue;
        b.vy += GRAVITY * b.mass;
        b.x += b.vx;
        b.y += b.vy;

        // Pantulan dari lantai
        if (b.y + b.radius > FLOOR_Y) {
            b.y = FLOOR_Y - b.radius;
            if (Math.abs(b.vy) > 1.2) {
                b.vy = -b.vy * FRICTION;
                b.vx *= 0.96;
            } else {
                b.vy = 0;
                b.vx *= 0.9;
            }
        }

        // Tembok kiri/kanan
        if (b.x - b.radius < 0) {
            b.x = b.radius;
            b.vx = -b.vx * 0.8;
        }
        if (b.x + b.radius > canvas.width) {
            b.x = canvas.width - b.radius;
            b.vx = -b.vx * 0.8;
        }
    }

    // Deteksi tabrakan antar bola
    for (let i = 0; i < balls.length; i++) {
        for (let j = i+1; j < balls.length; j++) {
            const b1 = balls[i], b2 = balls[j];
            const dx = b2.x - b1.x;
            const dy = b2.y - b1.y;
            const dist = Math.hypot(dx, dy);
            const minDist = b1.radius + b2.radius;
            if (dist < minDist) {
                // Resolusi overlap
                const overlap = (minDist - dist) / 2;
                const nx = dx / dist;
                const ny = dy / dist;
                b1.x -= nx * overlap;
                b1.y -= ny * overlap;
                b2.x += nx * overlap;
                b2.y += ny * overlap;
                // Saling pantul
                const kx = (b1.vx - b2.vx);
                const ky = (b1.vy - b2.vy);
                const impact = kx * nx + ky * ny;
                if (impact < 0) {
                    const m1 = b1.mass, m2 = b2.mass;
                    const totalMass = m1 + m2;
                    const p = 2 * impact / totalMass;
                    b1.vx -= p * m2 * nx;
                    b1.vy -= p * m2 * ny;
                    b2.vx += p * m1 * nx;
                    b2.vy += p * m1 * ny;
                }
            }
        }
    }
}

// Gambar semua bola dan lantai
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Lantai
    ctx.fillStyle = "#bdbdbd";
    ctx.fillRect(0, FLOOR_Y, canvas.width, canvas.height - FLOOR_Y);

    for (const b of balls) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color + "88";
        ctx.shadowBlur = 16;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#333";
        ctx.stroke();
    }
}

// Main loop
function loop() {
    updateBalls();
    draw();
    requestAnimationFrame(loop);
}

// Tombol aksi
document.getElementById("addBallBtn").onclick = addBall;
document.getElementById("resetBtn").onclick = resetBalls;

// Mulai
resetBalls();
loop();
