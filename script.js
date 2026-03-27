document.addEventListener('DOMContentLoaded', () => {

  // --- BACKGROUND CANVAS (optimized) ---
  const canvas = document.getElementById('bg-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let W, H, particles = [];
    let isTabVisible = true;
    
    // Performance optimization: Stop rendering if tab hidden
    document.addEventListener("visibilitychange", () => {
      isTabVisible = !document.hidden;
    });

    let resizeTimer;
    function resize() {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
      
      // Adapt particle count based on screen size (less particles on mobile)
      const targetCount = W < 768 ? 40 : 120;
      
      if (particles.length > targetCount) {
        particles.splice(targetCount);
      } else {
        while (particles.length < targetCount) {
          particles.push(createParticle());
        }
      }
    }
    
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 100); // debounce resize
    }, { passive: true }); // passive for better scroll/resize perf

    function createParticle() {
      return {
        x: Math.random() * (window.innerWidth || 1000),
        y: Math.random() * (window.innerHeight || 1000),
        r: Math.random() * 2 + 0.5,
        dx: (Math.random() - 0.5) * 0.2,
        dy: (Math.random() - 0.5) * 0.2,
        alpha: Math.random() * 0.2 + 0.05,
        color: Math.random() < 0.5 ? '248,250,252' : '148,163,184', // silver theme colors
      };
    }

    resize();

    function drawParticles() {
      if (!isTabVisible) {
        requestAnimationFrame(drawParticles);
        return;
      }
      
      ctx.clearRect(0, 0, W, H);
      particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
        ctx.fill();

        p.x += p.dx;
        p.y += p.dy;

        if (p.x < -10) p.x = W + 10;
        if (p.x > W + 10) p.x = -10;
        if (p.y < -10) p.y = H + 10;
        if (p.y > H + 10) p.y = -10;
      });
      requestAnimationFrame(drawParticles);
    }
    // Only start drawing if device holds reasonable processor, or just start it.
    drawParticles();
  }

  // --- APP STATE ---
  let isFlipping = false;
  let currentRot = 0;
  
  let totalFlips = 0;
  let headsCount = 0;
  let tailsCount = 0;
  
  let streakCount = 0;
  let lastOutcome = null;

  // --- DOM ---
  const coin       = document.getElementById('coin');
  const coinStage  = document.getElementById('coin-stage');
  const flipBtn    = document.getElementById('flip-btn');
  const resultText = document.getElementById('result-text');
  
  const streakBadge = document.getElementById('streak-badge');
  const streakLabel = document.getElementById('streak-label');
  
  const headsEl    = document.getElementById('heads-count');
  const tailsEl    = document.getElementById('tails-count');
  const totalEl    = document.getElementById('total-flips');

  // --- CORE LOGIC ---
  function flip() {
    if (isFlipping) return;
    
    isFlipping = true;
    flipBtn.disabled = true;
    flipBtn.querySelector('span').textContent = 'Flipping...';
    
    // Reset result text subtly
    resultText.classList.remove('pop');
    resultText.textContent = 'Deciding fate...';

    // Randomize
    const isHeads = Math.random() < 0.5;
    
    // Calculate spins (4 to 6 full rotations)
    const spins = Math.floor(Math.random() * 3) + 4;
    let targetRot = currentRot + (spins * 360);

    // Adjust for outcome
    const isCurrentlyHeads = (currentRot % 360) === 0;
    if (isHeads && !isCurrentlyHeads) targetRot += 180;
    if (!isHeads && isCurrentlyHeads) targetRot += 180;
    
    currentRot = targetRot;

    // Trigger vertical toss animation
    coinStage.classList.remove('tossing');
    void coinStage.offsetWidth; // force reflow
    coinStage.classList.add('tossing');

    // Spin coin container (hardware accelerated mapping in CSS handles this)
    coin.style.transform = `rotateY(${currentRot}deg)`;

    // Wait for the CSS transition to complete (3.5s matched with css)
    setTimeout(() => {
      coinStage.classList.remove('tossing');
      
      const outcome = isHeads ? 'heads' : 'tails';
      
      // Update global counters
      totalFlips++;
      if (isHeads) headsCount++; else tailsCount++;
      
      // Update streak
      if (outcome === lastOutcome) {
        streakCount++;
      } else {
        streakCount = 1;
        lastOutcome = outcome;
      }
      
      // Update UI (minimal DOM writes)
      // RequestAnimationFrame guarantees writing in next frame avoids layout thrashing
      requestAnimationFrame(() => {
        totalEl.textContent = totalFlips;
        headsEl.textContent = headsCount;
        tailsEl.textContent = tailsCount;
        
        updateStreakUI(outcome, streakCount);

        // Show Result
        resultText.textContent = isHeads ? 'It landed on Heads.' : 'It landed on Tails.';
        resultText.classList.add('pop');
        
        flipBtn.querySelector('span').textContent = 'FLIP COIN';
        flipBtn.disabled = false;
        
        // Return focus for a11y, only on desktop
        if (window.innerWidth > 768) {
          flipBtn.focus();
        }
      });

      // Subtle Haptics (mobile performance friendly)
      if (navigator.vibrate) {
        navigator.vibrate([20]); // A single soft tap is cleaner
      }
      
      isFlipping = false;
      
    }, 3500); 
  }

  function updateStreakUI(outcome, count) {
    if (count > 1) {
      streakLabel.textContent = `${count}x ${outcome.toUpperCase()} Streak`;
      streakBadge.classList.add('active');
    } else {
      streakLabel.textContent = `Last: ${outcome.toUpperCase()}`;
      streakBadge.classList.remove('active');
    }
  }

  // --- EVENT LISTENERS ---
  flipBtn.addEventListener('click', flip);
  
  coin.addEventListener('click', () => {
    if (!isFlipping) flip();
  });
  
  document.addEventListener('keydown', (e) => {
    if ((e.code === 'Space' || e.code === 'Enter') && !isFlipping) {
      e.preventDefault();
      flip();
    }
  });

});
