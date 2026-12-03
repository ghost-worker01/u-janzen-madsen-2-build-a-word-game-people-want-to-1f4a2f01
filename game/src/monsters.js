// Monster portraits, drawn from canvas primitives. Each shape has its own silhouette
// so the five monsters read as different creatures at a glance.
function eye(ctx, x, y, r, lookX = 0, lookY = 0) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d2733';
  ctx.beginPath(); ctx.arc(x + lookX, y + lookY, r * 0.5, 0, Math.PI * 2); ctx.fill();
}

function mouth(ctx, x, y, w, open) {
  ctx.fillStyle = '#2b1a12';
  ctx.beginPath();
  ctx.ellipse(x, y, w / 2, open ? w * 0.28 : w * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  if (open) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.28, y - w * 0.12);
    ctx.lineTo(x - w * 0.1, y + w * 0.14);
    ctx.lineTo(x + w * 0.05, y - w * 0.12);
    ctx.closePath(); ctx.fill();
  }
}

/** Draw a monster of `shape` centred at (cx, cy) with radius `r`, bobbing by `t` seconds. */
export function drawMonster(ctx, def, cx, cy, r, t) {
  const bob = Math.sin(t * 2.2) * r * 0.05;
  const y = cy + bob;
  ctx.save();
  ctx.translate(cx, y);
  if (def.shape === 'imp') {
    // Horned spark blob.
    ctx.fillStyle = def.horn;
    ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.55); ctx.lineTo(-r * 0.85, -r * 1.15); ctx.lineTo(-r * 0.2, -r * 0.75); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(r * 0.55, -r * 0.55); ctx.lineTo(r * 0.85, -r * 1.15); ctx.lineTo(r * 0.2, -r * 0.75); ctx.closePath(); ctx.fill();
    ctx.fillStyle = def.body;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.9, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.belly;
    ctx.beginPath(); ctx.ellipse(0, r * 0.35, r * 0.5, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    eye(ctx, -r * 0.32, -r * 0.15, r * 0.16, r * 0.04, 0);
    eye(ctx, r * 0.32, -r * 0.15, r * 0.16, -r * 0.04, 0);
    mouth(ctx, 0, r * 0.28, r * 0.5, true);
  } else if (def.shape === 'golem') {
    // Blocky rock giant.
    ctx.fillStyle = def.dark;
    ctx.fillRect(-r * 0.95, -r * 0.35, r * 0.5, r * 0.5);
    ctx.fillRect(r * 0.45, -r * 0.35, r * 0.5, r * 0.5);
    ctx.fillStyle = def.body;
    ctx.beginPath(); ctx.roundRect(-r * 0.85, -r * 0.9, r * 1.7, r * 1.5, r * 0.25); ctx.fill();
    ctx.fillStyle = def.belly;
    ctx.beginPath(); ctx.roundRect(-r * 0.5, -r * 0.1, r, r * 0.55, r * 0.15); ctx.fill();
    ctx.fillStyle = def.dark;
    ctx.fillRect(-r * 0.6, -r * 1.05, r * 0.35, r * 0.3);
    ctx.fillRect(r * 0.25, -r * 1.05, r * 0.35, r * 0.3);
    eye(ctx, -r * 0.3, -r * 0.45, r * 0.13);
    eye(ctx, r * 0.3, -r * 0.45, r * 0.13);
    ctx.strokeStyle = def.dark; ctx.lineWidth = r * 0.06;
    ctx.beginPath(); ctx.moveTo(-r * 0.35, r * 0.05); ctx.lineTo(r * 0.35, r * 0.05); ctx.stroke();
  } else if (def.shape === 'wraith') {
    // Ghostly cloak with a hollow face.
    ctx.fillStyle = def.body;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.05);
    ctx.bezierCurveTo(r * 0.85, -r * 0.7, r * 0.8, r * 0.2, r * 0.95, r * 0.9);
    ctx.lineTo(r * 0.55, r * 0.65); ctx.lineTo(r * 0.25, r * 0.95); ctx.lineTo(0, r * 0.6);
    ctx.lineTo(-r * 0.25, r * 0.95); ctx.lineTo(-r * 0.55, r * 0.65); ctx.lineTo(-r * 0.95, r * 0.9);
    ctx.bezierCurveTo(-r * 0.8, r * 0.2, -r * 0.85, -r * 0.7, 0, -r * 1.05);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0b1520';
    ctx.beginPath(); ctx.ellipse(-r * 0.28, -r * 0.4, r * 0.14, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(r * 0.28, -r * 0.4, r * 0.14, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.horn;
    ctx.beginPath(); ctx.ellipse(0, -r * 0.08, r * 0.12, r * 0.22, 0, 0, Math.PI * 2); ctx.fill();
  } else if (def.shape === 'bat') {
    // Winged shadow bat.
    const flap = Math.sin(t * 6) * r * 0.25;
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, -r * 0.1);
    ctx.quadraticCurveTo(-r * 1.3, -r * 0.9 - flap, -r * 1.5, r * 0.35);
    ctx.quadraticCurveTo(-r * 0.9, r * 0.15, -r * 0.6, r * 0.35);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(r * 0.4, -r * 0.1);
    ctx.quadraticCurveTo(r * 1.3, -r * 0.9 - flap, r * 1.5, r * 0.35);
    ctx.quadraticCurveTo(r * 0.9, r * 0.15, r * 0.6, r * 0.35);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = def.body;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.75, r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.horn;
    ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.6); ctx.lineTo(-r * 0.7, -r * 1.05); ctx.lineTo(-r * 0.3, -r * 0.7); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(r * 0.55, -r * 0.6); ctx.lineTo(r * 0.7, -r * 1.05); ctx.lineTo(r * 0.3, -r * 0.7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = def.belly;
    ctx.beginPath(); ctx.ellipse(0, r * 0.3, r * 0.4, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    eye(ctx, -r * 0.28, -r * 0.2, r * 0.15, 0, r * 0.03);
    eye(ctx, r * 0.28, -r * 0.2, r * 0.15, 0, r * 0.03);
    mouth(ctx, 0, r * 0.12, r * 0.35, true);
  } else {
    // Dragon King: big body, wings, tail, horns, belly plates.
    const flap = Math.sin(t * 3) * r * 0.18;
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.2);
    ctx.quadraticCurveTo(-r * 1.5, -r * 1.1 - flap, -r * 1.7, r * 0.1);
    ctx.quadraticCurveTo(-r * 1.0, -r * 0.1, -r * 0.6, r * 0.3);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(r * 0.5, -r * 0.2);
    ctx.quadraticCurveTo(r * 1.5, -r * 1.1 - flap, r * 1.7, r * 0.1);
    ctx.quadraticCurveTo(r * 1.0, -r * 0.1, r * 0.6, r * 0.3);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = def.dark; ctx.lineWidth = r * 0.14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(r * 0.7, r * 0.5); ctx.quadraticCurveTo(r * 1.5, r * 0.7, r * 1.35, r * 0.05); ctx.stroke();
    ctx.fillStyle = def.body;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.95, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.belly;
    ctx.beginPath(); ctx.ellipse(0, r * 0.35, r * 0.55, r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.horn;
    ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.7); ctx.lineTo(-r * 0.85, -r * 1.25); ctx.lineTo(-r * 0.15, -r * 0.85); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(r * 0.5, -r * 0.7); ctx.lineTo(r * 0.85, -r * 1.25); ctx.lineTo(r * 0.15, -r * 0.85); ctx.closePath(); ctx.fill();
    eye(ctx, -r * 0.32, -r * 0.25, r * 0.17, r * 0.05, 0);
    eye(ctx, r * 0.32, -r * 0.25, r * 0.17, -r * 0.05, 0);
    mouth(ctx, 0, r * 0.15, r * 0.55, true);
  }
  ctx.restore();
}
