const canvas = document.getElementById("heartCanvas");
const ctx = canvas.getContext("2d");
const messageEl = document.querySelector(".message");

const COLORS = ["#ff4d6d", "#ff8fa3", "#ffd6ff", "#ffe5ec", "#ffc2d1"];
const NUM_PARTICLES = 650;
const HEART_SPEED = 0.06;
const TRANSITION_DELAY = 3200;
const TRANSITION_DURATION = 1400;
const MESSAGE_DELAY = 450;
const MOBILE_BREAKPOINT = 768;

let heartScale = 14;
let heartPoints = [];
const particles = [];
let phase = "heart"; // heart -> transition -> swirl
let baseY = 0;
let baseRadius = 0;
let transitionStart = null;
let transitionProgress = 0;
let messageShown = false;

function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const minSide = Math.min(window.innerWidth, window.innerHeight);
    heartScale = Math.max(10, minSide * 0.02);

    const isMobile = window.innerWidth <= MOBILE_BREAKPOINT;
    baseY = canvas.height / dpr * (isMobile ? 0.7 : 0.75);
    baseRadius =
        Math.min(canvas.width, canvas.height) / dpr * (isMobile ? 0.3 : 0.38);

    heartPoints = buildHeartPoints();

    particles.forEach(particle => {
        if (phase === "heart") {
            particle.setHeartTarget();
        } else if (phase === "transition") {
            particle.prepareSwirlTarget(true);
        } else {
            particle.updateSwirlDimensions();
            particle.updateSwirlPosition();
        }
    });
}

function buildHeartPoints() {
    const points = [];
    for (let t = 0; t < Math.PI * 2; t += 0.03) {
        const x = 16 * Math.pow(Math.sin(t), 3);
        const y =
            -(
                13 * Math.cos(t) -
                5 * Math.cos(2 * t) -
                2 * Math.cos(3 * t) -
                Math.cos(4 * t)
            );
        points.push({
            x: x * heartScale + canvas.width / (window.devicePixelRatio || 1) / 2,
            y: y * heartScale + canvas.height / (window.devicePixelRatio || 1) / 2.4
        });
    }
    return points;
}

function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

class Particle {
    constructor() {
        this.x = Math.random() * window.innerWidth;
        this.y = Math.random() * window.innerHeight;
        this.size = Math.random() * 2 + 1.3;
        this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
        this.angle = Math.random() * Math.PI * 2;
        this.speed = 0.008 + Math.random() * 0.015;
        this.swirlRadiusRatio = Math.random();
        this.ellipseFactor = 0.22 + Math.random() * 0.12;
        this.target = null;
        this.startX = this.x;
        this.startY = this.y;
        this.targetX = this.x;
        this.targetY = this.y;
        this.setHeartTarget();
        this.updateSwirlDimensions();
    }

    setHeartTarget() {
        if (!heartPoints.length) return;
        this.target =
            heartPoints[Math.floor(Math.random() * heartPoints.length)];
    }

    updateHeart() {
        if (!this.target) return;
        const dx = this.target.x - this.x;
        const dy = this.target.y - this.y;
        this.x += dx * HEART_SPEED;
        this.y += dy * HEART_SPEED;

        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {
            this.setHeartTarget();
        }
    }

    updateSwirlDimensions() {
        this.swirlRadius =
            baseRadius * (0.35 + this.swirlRadiusRatio * 0.65);
    }

    updateSwirlPosition() {
        this.x = window.innerWidth / 2 + Math.cos(this.angle) * this.swirlRadius;
        this.y =
            baseY +
            Math.sin(this.angle) * this.swirlRadius * this.ellipseFactor;
    }

    prepareSwirlTarget(keepStart = false) {
        if (!keepStart) {
            this.startX = this.x;
            this.startY = this.y;
        }
        this.angle = Math.random() * Math.PI * 2;
        this.ellipseFactor = 0.22 + Math.random() * 0.12;
        this.updateSwirlDimensions();
        this.targetX =
            window.innerWidth / 2 + Math.cos(this.angle) * this.swirlRadius;
        this.targetY =
            baseY +
            Math.sin(this.angle) * this.swirlRadius * this.ellipseFactor;
    }

    updateTransition(progress) {
        const eased = easeInOutCubic(progress);
        this.x = this.startX + (this.targetX - this.startX) * eased;
        this.y = this.startY + (this.targetY - this.startY) * eased;
    }

    finishTransition() {
        this.x = this.targetX;
        this.y = this.targetY;
    }

    updateSwirl() {
        this.angle += this.speed;
        if (this.angle > Math.PI * 2) {
            this.angle -= Math.PI * 2;
        }
        this.x = window.innerWidth / 2 + Math.cos(this.angle) * this.swirlRadius;
        this.y =
            baseY +
            Math.sin(this.angle) * this.swirlRadius * this.ellipseFactor;
    }

    update(progress = 0) {
        if (phase === "heart") {
            this.updateHeart();
        } else if (phase === "transition") {
            this.updateTransition(progress);
        } else {
            this.updateSwirl();
        }
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
    }
}

function createParticles() {
    particles.length = 0;
    for (let i = 0; i < NUM_PARTICLES; i++) {
        particles.push(new Particle());
    }
}

function animate(time = 0) {
    if (phase === "transition" && transitionStart !== null) {
        const elapsed = time - transitionStart;
        transitionProgress = Math.min(1, elapsed / TRANSITION_DURATION);
        if (transitionProgress >= 1) {
            phase = "swirl";
            particles.forEach(particle => particle.finishTransition());
            if (!messageShown) {
                messageShown = true;
                setTimeout(() => messageEl.classList.add("visible"), MESSAGE_DELAY);
            }
        }
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(particle => {
        particle.update(transitionProgress);
        particle.draw();
    });
    requestAnimationFrame(animate);
}

function startSwirlTransition() {
    if (phase !== "heart") return;
    phase = "transition";
    transitionStart = performance.now();
    transitionProgress = 0;
    particles.forEach(particle => particle.prepareSwirlTarget());
}

function init() {
    resizeCanvas();
    createParticles();
    animate();
    setTimeout(startSwirlTransition, TRANSITION_DELAY);
}

window.addEventListener("resize", resizeCanvas);
init();
