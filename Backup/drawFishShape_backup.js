function drawFishShape(x, y, vx, vy, now) {
    const angle = Math.atan2(vy, vx || 0.001);
    const wag = Math.sin(now * 0.008 + x * 0.04) * 0.22;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Tail fin
    ctx.save();
    ctx.translate(-11, 0);
    ctx.rotate(wag);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-10, -8);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 8);
    ctx.closePath();
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();

    // Main body
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.quadraticCurveTo(0, -9, 15, 0);
    ctx.quadraticCurveTo(0, 9, -12, 0);
    ctx.closePath();
    ctx.fillStyle = '#60a5fa';
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Small fin centered slightly below the former upper-fin position
    ctx.beginPath();
    ctx.moveTo(-4, 3);
    ctx.lineTo(1, 9.5);
    ctx.lineTo(4, 3.5);
    ctx.closePath();
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Eye centered vertically in the head (y = 0)
    ctx.beginPath();
    ctx.arc(7.5, 0, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    ctx.restore();
  }
