import React, { useRef, useEffect, useState } from 'react';
import { Edit2, Eraser, Trash2, Palette } from 'lucide-react';

export default function Whiteboard({ socket, roomId }) {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#38bdf8');
  const [brushSize, setBrushSize] = useState(4);
  const [prevPos, setPrevPos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Handle incoming draw events from other participants
    if (socket) {
      socket.on('whiteboardDraw', (drawData) => {
        drawLine(ctx, drawData.prevX, drawData.prevY, drawData.currX, drawData.currY, drawData.color, drawData.size);
      });

      socket.on('whiteboardClear', () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      });
    }

    return () => {
      if (socket) {
        socket.off('whiteboardDraw');
        socket.off('whiteboardClear');
      }
    };
  }, [socket]);

  const drawLine = (ctx, x1, y1, x2, y2, strokeColor, strokeSize) => {
    ctx.beginPath();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeSize;
    ctx.lineCap = 'round';
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.closePath();
  };

  const getCanvasCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height)
    };
  };

  const startDrawing = (e) => {
    setIsDrawing(true);
    setPrevPos(getCanvasCoords(e));
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const { x: currX, y: currY } = getCanvasCoords(e);

    const ctx = canvasRef.current.getContext('2d');
    drawLine(ctx, prevPos.x, prevPos.y, currX, currY, color, brushSize);

    if (socket) {
      socket.emit('whiteboardDraw', {
        roomId,
        drawData: {
          prevX: prevPos.x,
          prevY: prevPos.y,
          currX,
          currY,
          color,
          size: brushSize
        }
      });
    }

    setPrevPos({ x: currX, y: currY });
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (socket) {
      socket.emit('whiteboardClear', { roomId });
    }
  };

  return (
    <div className="card" style={{ padding: '1.25rem', marginTop: '1.5rem', background: '#1e293b' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Edit2 size={18} color="#38bdf8" /> Real-Time Collaborative Whiteboard
        </h3>

        {/* Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Palette size={16} color="#94a3b8" />
            <span style={{ fontSize: '0.85rem' }}>Color:</span>
            {['#38bdf8', '#ef4444', '#22c55e', '#eab308', '#ffffff'].map(c => (
              <div
                key={c}
                onClick={() => setColor(c)}
                style={{ width: '22px', height: '22px', borderRadius: '50%', background: c, cursor: 'pointer', border: color === c ? '2px solid white' : '1px solid #475569' }}
              />
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span style={{ fontSize: '0.85rem' }}>Size:</span>
            <input
              type="range"
              min="2"
              max="20"
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              style={{ width: '80px' }}
            />
          </div>

          <button onClick={clearCanvas} className="btn btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>
            <Trash2 size={14} /> Clear Canvas
          </button>
        </div>
      </div>

      <div style={{ background: '#0f172a', borderRadius: '0.5rem', overflow: 'hidden', border: '1px solid #334155' }}>
        <canvas
          ref={canvasRef}
          width={1000}
          height={400}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          style={{ width: '100%', height: '400px', cursor: 'crosshair', display: 'block' }}
        />
      </div>
    </div>
  );
}
