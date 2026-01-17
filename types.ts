
export interface Position {
  x: number;
  y: number;
}

export interface Player {
  id: 'adam' | 'amir';
  name: string;
  pos: Position;
  vel: { x: number; y: number };
  score: number;
  lives: number;
  level: number;
  color: string;
  image: string;
  isGrounded: boolean;
  facing: 'left' | 'right';
  stats: {
    speed: number;
    jump: number;
  };
}

export type ObjectType = 'coin' | 'enemy' | 'platform' | 'decoration';

export interface WorldObject {
  id: string;
  pos: Position;
  width: number;
  height: number;
  type: ObjectType;
  moving?: boolean;
  dir?: number;
  variant?: string;
}

export enum GameState {
  START = 'START',
  PLAYING = 'PLAYING',
  GAMEOVER = 'GAMEOVER'
}
