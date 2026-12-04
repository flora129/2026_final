(() => {
    'use strict';

    function drawBall(context, x, y, radius, color, face, rotation = 0) {
        context.save();
        context.translate(x, y);
        context.rotate(rotation);

        context.save();
        context.beginPath();
        context.ellipse(0, 0, radius * .97, radius, 0, 0, Math.PI * 2);
        context.clip();

        context.fillStyle = color;
        context.fillRect(-radius, -radius, radius * 2, radius);

        const lowerShell = context.createLinearGradient(0, 0, 0, radius);
        lowerShell.addColorStop(0, '#fff');
        lowerShell.addColorStop(1, '#eaf7f8');
        context.fillStyle = lowerShell;
        context.fillRect(-radius, 0, radius * 2, radius);

        context.beginPath();
        context.moveTo(-radius, radius * .015);
        context.quadraticCurveTo(0, -radius * .025, radius, radius * .015);
        context.strokeStyle = '#24231f';
        context.lineWidth = Math.max(1.3, radius * .065);
        context.stroke();

        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillStyle = '#171715';
        context.font = `700 ${Math.max(8, radius * .62)}px "Microsoft JhengHei", sans-serif`;
        const faceWidth = context.measureText(face).width;
        context.save();
        context.translate(0, -radius * .23);
        context.scale(Math.min(1, radius * 1.65 / faceWidth), 1);
        context.fillText(face, 0, 0);
        context.restore();

        context.beginPath();
        context.ellipse(-radius * .34, -radius * .57, radius * .15, radius * .07, -.5, 0, Math.PI * 2);
        context.fillStyle = 'rgba(255,255,255,.55)';
        context.fill();
        context.restore();

        context.beginPath();
        context.ellipse(0, 0, radius * .97, radius, 0, 0, Math.PI * 2);
        context.strokeStyle = '#24231f';
        context.lineWidth = Math.max(1.6, radius * .075);
        context.stroke();

        context.globalAlpha = .3;
        context.beginPath();
        context.ellipse(radius * .025, -radius * .015, radius * .94, radius * .96, 0, 0, Math.PI * 2);
        context.strokeStyle = '#24231f';
        context.lineWidth = Math.max(.6, radius * .025);
        context.stroke();
        context.restore();
    }

    window.PickMeGachaArt = Object.freeze({ drawBall });
})();
