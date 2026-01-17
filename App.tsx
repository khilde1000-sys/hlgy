
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Player, WorldObject, GameState } from './types';
import { 
  GAME_WIDTH, 
  GAME_HEIGHT, 
  PLAYER_SIZE, 
  GRAVITY, 
  INITIAL_LIVES,
  GROUND_Y,
  ADAM_DEFAULT_IMAGE,
  AMIR_DEFAULT_IMAGE,
  HIGH_SCORE_KEY
} from './constants';
import { PlayerAvatar } from './components/PlayerAvatar';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [worldOffset, setWorldOffset] = useState(0);
  const [objects, setObjects] = useState<WorldObject[]>([]);
  const [highScore, setHighScore] = useState(() => Number(localStorage.getItem(HIGH_SCORE_KEY)) || 0);
  const [shake, setShake] = useState(false);
  const [particles, setParticles] = useState<{id: number, x: number, y: number}[]>([]);
  
  const [player, setPlayer] = useState<Player>({
    id: 'adam',
    name: 'آدم',
    pos: { x: 100, y: GROUND_Y - PLAYER_SIZE },
    vel: { x: 0, y: 0 },
    score: 0,
    lives: INITIAL_LIVES,
    level: 1,
    color: '#3b82f6',
    image: ADAM_DEFAULT_IMAGE,
    isGrounded: false,
    facing: 'right',
    stats: { speed: 7, jump: -15 }
  });

  const keysPressed = useRef<{ [key: string]: boolean }>({});
  const gameLoopRef = useRef<number>(null);

  const spawnParticle = (x: number, y: number) => {
    const id = Date.now();
    setParticles(prev => [...prev.slice(-10), { id, x, y }]);
    setTimeout(() => {
      setParticles(prev => prev.filter(p => p.id !== id));
    }, 500);
  };

  const initWorld = useCallback(() => {
    const newObjects: WorldObject[] = [];
    
    // Decorations & Platforms
    for (let i = 0; i < 30; i++) {
      // Ground Decorations
      if (Math.random() > 0.6) {
        newObjects.push({
          id: `dec-${i}`,
          type: 'decoration',
          pos: { x: i * 200 + (Math.random() * 100), y: GROUND_Y - 30 },
          width: 40,
          height: 30,
          variant: Math.random() > 0.5 ? '🌳' : '🌻'
        });
      }

      // Platforms
      newObjects.push({
        id: `p-${i}`,
        type: 'platform',
        pos: { x: i * 350 + 400, y: 320 - (Math.random() * 120) },
        width: 160,
        height: 32
      });

      // Coins
      newObjects.push({
        id: `c-${i}`,
        type: 'coin',
        pos: { x: i * 350 + 450, y: 180 - (Math.random() * 50) },
        width: 32,
        height: 32
      });

      // Enemies
      if (i > 1 && i % 3 === 0) {
        newObjects.push({
          id: `e-${i}`,
          type: 'enemy',
          pos: { x: i * 400 + 600, y: GROUND_Y - 45 },
          width: 45,
          height: 45,
          moving: true,
          dir: 1
        });
      }
    }
    setObjects(newObjects);
  }, []);

  const startGame = (id: 'adam' | 'amir') => {
    const isAdam = id === 'adam';
    setPlayer({
      id,
      name: isAdam ? 'آدم' : 'أمير',
      pos: { x: 100, y: GROUND_Y - PLAYER_SIZE },
      vel: { x: 0, y: 0 },
      score: 0,
      lives: INITIAL_LIVES,
      level: 1,
      color: isAdam ? '#3b82f6' : '#f97316',
      image: isAdam ? ADAM_DEFAULT_IMAGE : AMIR_DEFAULT_IMAGE,
      isGrounded: false,
      facing: 'right',
      stats: isAdam ? { speed: 8, jump: -15 } : { speed: 6, jump: -19 }
    });
    setWorldOffset(0);
    initWorld();
    setGameState(GameState.PLAYING);
  };

  const update = useCallback(() => {
    if (gameState !== GameState.PLAYING) return;

    setPlayer(prev => {
      let nextVelX = 0;
      let nextFacing = prev.facing;

      if (keysPressed.current['ArrowRight'] || keysPressed.current['KeyD']) {
        nextVelX = prev.stats.speed;
        nextFacing = 'right';
      }
      if (keysPressed.current['ArrowLeft'] || keysPressed.current['KeyA']) {
        nextVelX = -prev.stats.speed;
        nextFacing = 'left';
      }

      let nextVelY = prev.vel.y + GRAVITY;
      if ((keysPressed.current['ArrowUp'] || keysPressed.current['KeyW'] || keysPressed.current['Space']) && prev.isGrounded) {
        nextVelY = prev.stats.jump;
      }

      let nextX = prev.pos.x + nextVelX;
      let nextY = prev.pos.y + nextVelY;
      let grounded = false;

      if (nextY + PLAYER_SIZE >= GROUND_Y) {
        nextY = GROUND_Y - PLAYER_SIZE;
        nextVelY = 0;
        grounded = true;
      }

      objects.forEach(obj => {
        if (obj.type === 'platform') {
          const buffer = 15;
          if (
            nextX + PLAYER_SIZE > obj.pos.x &&
            nextX < obj.pos.x + obj.width &&
            prev.pos.y + PLAYER_SIZE <= obj.pos.y + buffer &&
            nextY + PLAYER_SIZE >= obj.pos.y
          ) {
            nextY = obj.pos.y - PLAYER_SIZE;
            nextVelY = 0;
            grounded = true;
          }
        }
      });

      if (nextX - worldOffset > GAME_WIDTH * 0.6) {
        setWorldOffset(nextX - GAME_WIDTH * 0.6);
      } else if (nextX - worldOffset < GAME_WIDTH * 0.2 && worldOffset > 0) {
        setWorldOffset(Math.max(0, nextX - GAME_WIDTH * 0.2));
      }

      return {
        ...prev,
        pos: { x: nextX, y: nextY },
        vel: { x: nextVelX, y: nextVelY },
        isGrounded: grounded,
        facing: nextFacing
      };
    });

    setObjects(prev => prev.map(obj => {
      if (obj.type === 'enemy' && obj.moving) {
        let newX = obj.pos.x + (obj.dir || 1) * 2.5;
        // Basic boundary for enemy patrol
        let newDir = obj.dir;
        if (newX % 300 < 5) newDir = 1;
        if (newX % 300 > 290) newDir = -1;
        return { ...obj, pos: { ...obj.pos, x: newX }, dir: newDir };
      }
      return obj;
    }));

    setObjects(prev => {
      const remaining = prev.filter(obj => {
        if (obj.type === 'decoration') return true;

        const isColliding = (
          player.pos.x < obj.pos.x + obj.width &&
          player.pos.x + PLAYER_SIZE > obj.pos.x &&
          player.pos.y < obj.pos.y + obj.height &&
          player.pos.y + PLAYER_SIZE > obj.pos.y
        );

        if (isColliding) {
          if (obj.type === 'coin') {
            spawnParticle(obj.pos.x, obj.pos.y);
            setPlayer(p => ({ ...p, score: p.score + 10 }));
            return false;
          }
          if (obj.type === 'enemy') {
            setShake(true);
            setTimeout(() => setShake(false), 300);
            setPlayer(p => {
              const newLives = p.lives - 1;
              if (newLives <= 0) {
                setGameState(GameState.GAMEOVER);
                if (p.score > highScore) {
                  setHighScore(p.score);
                  localStorage.setItem(HIGH_SCORE_KEY, p.score.toString());
                }
              }
              return { ...p, lives: newLives, pos: { x: Math.max(0, p.pos.x - 150), y: GROUND_Y - PLAYER_SIZE } };
            });
            return false;
          }
        }
        return true;
      });
      return remaining;
    });

    gameLoopRef.current = requestAnimationFrame(update);
  }, [gameState, objects, player.pos, player.score, highScore, worldOffset]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { keysPressed.current[e.code] = true; };
    const handleKeyUp = (e: KeyboardEvent) => { keysPressed.current[e.code] = false; };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    gameLoopRef.current = requestAnimationFrame(update);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [update]);

  const handleTouch = (dir: string, active: boolean) => {
    keysPressed.current[dir] = active;
  };

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-4 bg-slate-900 text-slate-100 select-none overflow-hidden transition-all ${shake ? 'animate-shake' : ''}`}>
      
      {/* Enhanced HUD */}
      <div className="w-full max-w-[800px] flex justify-between items-center mb-4 bg-slate-800/80 backdrop-blur-lg p-4 rounded-3xl border-b-4 border-slate-700 shadow-2xl">
        <div className="flex gap-6 items-center">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">البطل</span>
            <span className="font-bold text-sky-400">{player.name}</span>
          </div>
          <div className="flex gap-1.5">
            {[...Array(INITIAL_LIVES)].map((_, i) => (
              <span key={i} className={`text-2xl transition-all duration-300 ${i < player.lives ? 'drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]' : 'opacity-20 grayscale'}`}>❤️</span>
            ))}
          </div>
        </div>
        
        <div className="flex gap-8 items-center">
          <div className="text-right">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">النقاط</span>
            <span className="text-2xl font-black text-yellow-400">🪙 {player.score}</span>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">الرقم القياسي</span>
            <span className="text-xl font-bold text-slate-200">{highScore}</span>
          </div>
        </div>
      </div>

      {/* Game Stage */}
      <div 
        className="relative bg-gradient-to-b from-sky-400 via-sky-300 to-sky-200 rounded-[2.5rem] overflow-hidden border-8 border-slate-800 shadow-[0_0_50px_rgba(0,0,0,0.5)]"
        style={{ width: GAME_WIDTH, height: GAME_HEIGHT, maxWidth: '100vw', maxHeight: '60vh' }}
      >
        {/* Parallax Background Layers */}
        <div className="absolute inset-0 transition-transform duration-500 pointer-events-none" style={{ transform: `translateX(${-worldOffset * 0.2}px)` }}>
           <div className="absolute top-10 left-40 text-8xl opacity-30">☁️</div>
           <div className="absolute top-32 left-[800px] text-6xl opacity-20">☁️</div>
           <div className="absolute top-16 left-[1600px] text-9xl opacity-30">☁️</div>
        </div>
        
        <div className="absolute inset-0 transition-transform duration-200 pointer-events-none" style={{ transform: `translateX(${-worldOffset * 0.5}px)` }}>
           <div className="absolute bottom-20 left-0 w-[5000px] flex gap-40 opacity-40">
              {[...Array(10)].map((_, i) => <div key={i} className="text-9xl">⛰️</div>)}
           </div>
        </div>

        {/* Dynamic World */}
        <div 
          className="absolute inset-0"
          style={{ transform: `translateX(${-worldOffset}px)` }}
        >
          {/* Detailed Ground */}
          <div 
            className="absolute left-0 w-[20000px] bg-gradient-to-b from-green-500 to-green-700 border-t-8 border-green-400/50"
            style={{ top: GROUND_Y, height: GAME_HEIGHT - GROUND_Y }}
          >
             <div className="w-full h-full opacity-10" style={{backgroundImage: 'repeating-linear-gradient(45deg, #000 0, #000 1px, transparent 0, transparent 50%)', backgroundSize: '10px 10px'}} />
          </div>

          {/* Particles */}
          {particles.map(p => (
            <div key={p.id} className="absolute text-2xl animate-ping pointer-events-none" style={{ left: p.x, top: p.y }}>✨</div>
          ))}

          {/* World Objects */}
          {objects.map(obj => (
            <div
              key={obj.id}
              className={`absolute ${obj.type === 'coin' ? 'animate-float' : ''}`}
              style={{
                left: obj.pos.x,
                top: obj.pos.y,
                width: obj.width,
                height: obj.height,
              }}
            >
              {obj.type === 'platform' && (
                <div className="w-full h-full bg-slate-800 rounded-xl border-t-4 border-green-400 shadow-xl relative overflow-hidden">
                   <div className="absolute top-0 left-0 w-full h-1 bg-green-300 opacity-50" />
                   <div className="flex justify-around mt-1">
                      {[...Array(3)].map((_, i) => <div key={i} className="w-1 h-4 bg-slate-700 rounded-full" />)}
                   </div>
                </div>
              )}
              {obj.type === 'coin' && (
                <div className="w-full h-full bg-yellow-400 rounded-full border-4 border-yellow-200 shadow-[0_0_15px_rgba(250,204,21,0.6)] flex items-center justify-center text-yellow-800 font-black text-xl">
                  $
                </div>
              )}
              {obj.type === 'enemy' && (
                <div className="w-full h-full text-5xl flex items-center justify-center drop-shadow-lg">
                  👾
                </div>
              )}
              {obj.type === 'decoration' && (
                <div className="w-full h-full text-4xl flex items-end justify-center">
                  {obj.variant}
                </div>
              )}
            </div>
          ))}

          {/* Player with squash/stretch */}
          <div 
            className={`absolute transition-transform ${player.vel.y < 0 ? 'scale-y-110 scale-x-90' : player.vel.y > 0 ? 'scale-y-90 scale-x-110' : ''}`}
            style={{ 
              left: player.pos.x, 
              top: player.pos.y,
              width: PLAYER_SIZE,
              height: PLAYER_SIZE,
              transform: `${player.facing === 'left' ? 'scaleX(-1)' : 'scaleX(1)'}`
            }}
          >
            <PlayerAvatar player={player} />
          </div>
        </div>

        {/* UI Overlays */}
        {gameState === GameState.START && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/90 backdrop-blur-xl">
            <div className="text-center p-8">
              <div className="text-8xl mb-6 animate-bounce">🥇</div>
              <h2 className="text-6xl font-black mb-8 text-white tracking-tighter drop-shadow-lg">مغامرة آدم وأمير</h2>
              <div className="flex gap-12 justify-center">
                <CharacterSelection id="adam" name="آدم" color="#3b82f6" img={ADAM_DEFAULT_IMAGE} ability="سريع جداً ⚡" onSelect={() => startGame('adam')} />
                <CharacterSelection id="amir" name="أمير" color="#f97316" img={AMIR_DEFAULT_IMAGE} ability="قفزة عالية 🚀" onSelect={() => startGame('amir')} />
              </div>
            </div>
          </div>
        )}

        {gameState === GameState.GAMEOVER && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-red-600/40 backdrop-blur-md">
            <div className="text-center p-12 bg-slate-900 rounded-[3.5rem] shadow-[0_0_100px_rgba(0,0,0,0.8)] border-4 border-slate-700 scale-in">
              <div className="text-8xl mb-6">💔</div>
              <h2 className="text-5xl font-black mb-2 text-white">محاولة جيدة!</h2>
              <p className="text-slate-400 mb-8 font-bold">لقد جمعت {player.score} عملة ذهبية</p>
              <button 
                onClick={() => startGame(player.id)}
                className="w-full py-6 bg-yellow-500 hover:bg-yellow-400 text-slate-900 rounded-3xl font-black text-2xl transition-all shadow-[0_10px_0_rgb(161,98,7)] active:translate-y-2 active:shadow-none mb-6"
              >
                حاول مجدداً
              </button>
              <button onClick={() => setGameState(GameState.START)} className="text-slate-500 font-bold hover:text-white transition-colors underline decoration-2 underline-offset-8">تغيير الشخصية</button>
            </div>
          </div>
        )}
      </div>

      {/* Control Dashboard */}
      <div className="mt-10 flex gap-12 items-center justify-between w-full max-w-[800px] px-8">
        <div className="w-28 h-28">
          <ControlButton onTouch={() => handleTouch('KeyW', true)} onRelease={() => handleTouch('KeyW', false)} icon="UP" isJump />
        </div>

        <div className="flex gap-6">
          <ControlButton onTouch={() => handleTouch('KeyD', true)} onRelease={() => handleTouch('KeyD', false)} icon="▶" />
          <ControlButton onTouch={() => handleTouch('KeyA', true)} onRelease={() => handleTouch('KeyA', false)} icon="◀" />
        </div>
      </div>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .animate-float { animation: float 1.5s ease-in-out infinite; }
        
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px) rotate(-1deg); }
          75% { transform: translateX(5px) rotate(1deg); }
        }
        .animate-shake { animation: shake 0.1s ease-in-out infinite; }
        
        .scale-in { animation: scaleIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards; }
        @keyframes scaleIn {
          from { transform: scale(0.8); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

const CharacterSelection: React.FC<{ name: string, color: string, img: string, ability: string, onSelect: () => void, id: string }> = ({ name, color, img, ability, onSelect }) => (
  <button onClick={onSelect} className="group flex flex-col items-center gap-4 transition-all hover:scale-110 active:scale-95">
    <div className="relative w-40 h-40 rounded-[2.5rem] p-1.5 border-4 bg-slate-800 shadow-2xl group-hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] transition-all" style={{ borderColor: color }}>
      <img src={img} alt={name} className="w-full h-full object-cover rounded-[2.2rem]" />
      <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-white text-slate-900 px-4 py-1 rounded-full text-xs font-black shadow-lg whitespace-nowrap">
        {ability}
      </div>
    </div>
    <span className="font-black text-3xl tracking-tighter mt-2 text-white">{name}</span>
  </button>
);

const ControlButton: React.FC<{ onTouch: () => void, onRelease: () => void, icon: string, isJump?: boolean }> = ({ onTouch, onRelease, icon, isJump }) => (
  <button
    className={`w-24 h-24 ${isJump ? 'bg-sky-500 w-28 h-28 text-5xl shadow-[0_10px_0_rgb(14,165,233)]' : 'bg-slate-700 text-4xl shadow-[0_10px_0_rgb(30,41,59)]'} text-white rounded-3xl flex items-center justify-center font-black active:shadow-none active:translate-y-2 transition-all touch-none`}
    onPointerDown={onTouch}
    onPointerUp={onRelease}
    onPointerLeave={onRelease}
  >
    {icon === 'UP' ? '🚀' : icon}
  </button>
);

export default App;
