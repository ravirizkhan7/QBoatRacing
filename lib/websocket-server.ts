import type { NextRequest } from 'next/server';

interface Room {
  code: string;
  players: Map<string, Player>;
  level: string;
  started: boolean;
}

interface Player {
  id: string;
  name: string;
  isReady: boolean;
  progress: number;
  answers: Answer[];
  isHost: boolean;
}

interface Answer {
  questionIndex: number;
  selected: string;
  correct: string;
  isCorrect: boolean;
}

// In-memory room storage
const rooms = new Map<string, Room>();

function serializeRoom(room: Room): string {
  return JSON.stringify({
    code: room.code,
    players: Array.from(room.players.entries()).map(([id, player]) => [
      id,
      {
        ...player,
      }
    ]),
    level: room.level,
    started: room.started,
  });
}

function deserializeRoom(data: string): Room {
  const parsed = JSON.parse(data);
  const room: Room = {
    code: parsed.code,
    players: new Map(parsed.players),
    level: parsed.level,
    started: parsed.started,
  };
  return room;
}

function loadRoomsFromStorage() {
  if (typeof window === 'undefined') return;
  
  try {
    const storedRooms = localStorage.getItem('qboat_rooms');
    if (storedRooms) {
      const parsedRooms = JSON.parse(storedRooms);
      for (const [code, roomData] of Object.entries(parsedRooms)) {
        try {
          const room = deserializeRoom(JSON.stringify(roomData));
          rooms.set(code, room);
        } catch (e) {
          console.error('Failed to deserialize room:', code);
        }
      }
    }
  } catch (error) {
    console.error('Failed to load rooms from storage:', error);
  }
}

function saveRoomsToStorage() {
  if (typeof window === 'undefined') return;
  
  try {
    const roomsObj: Record<string, any> = {};
    rooms.forEach((room, code) => {
      roomsObj[code] = {
        code: room.code,
        players: Array.from(room.players.entries()),
        level: room.level,
        started: room.started,
      };
    });
    localStorage.setItem('qboat_rooms', JSON.stringify(roomsObj));
  } catch (error) {
    console.error('Failed to save rooms to storage:', error);
  }
}

// Load on module initialization
loadRoomsFromStorage();

export function createRoom(roomCode: string, level: string, hostName: string, hostId: string): Room {
  const room: Room = {
    code: roomCode,
    players: new Map(),
    level,
    started: false,
  };
  
  const host: Player = {
    id: hostId,
    name: hostName,
    isReady: true,
    progress: 0,
    answers: [],
    isHost: true,
  };
  
  room.players.set(hostId, host);
  rooms.set(roomCode, room);
  saveRoomsToStorage(); // Persist to localStorage
  return room;
}

export function getRoom(roomCode: string): Room | undefined {
  if (typeof window !== 'undefined') {
    loadRoomsFromStorage();
  }
  
  let room = rooms.get(roomCode);
  return room;
}

export function addPlayerToRoom(roomCode: string, playerId: string, playerName: string): boolean {
  if (!rooms.has(roomCode) && typeof window !== 'undefined') {
    loadRoomsFromStorage();
  }

  const room = rooms.get(roomCode);
  if (!room || room.players.size >= 2) return false;
  
  const player: Player = {
    id: playerId,
    name: playerName,
    isReady: false,
    progress: 0,
    answers: [],
    isHost: false,
  };
  
  room.players.set(playerId, player);
  saveRoomsToStorage(); // Persist to localStorage
  return true;
}

export function setPlayerReady(roomCode: string, playerId: string, isReady: boolean): void {
  const room = rooms.get(roomCode);
  if (!room) return;
  
  const player = room.players.get(playerId);
  if (player) {
    player.isReady = isReady;
    saveRoomsToStorage(); // Persist to localStorage
  }
}

export function startGame(roomCode: string): void {
  const room = rooms.get(roomCode);
  if (!room) return;
  room.started = true;
  saveRoomsToStorage(); // Persist to localStorage
}

export function updatePlayerProgress(roomCode: string, playerId: string, progress: number, answer: Answer): void {
  const room = rooms.get(roomCode);
  if (!room) return;
  
  const player = room.players.get(playerId);
  if (player) {
    player.progress = progress;
    player.answers.push(answer);
    saveRoomsToStorage(); // Persist to localStorage
  }
}

export function getWinner(roomCode: string): Player | null {
  const room = rooms.get(roomCode);
  if (!room) return null;
  
  for (const player of room.players.values()) {
    if (player.progress >= 100) {
      return player;
    }
  }
  return null;
}

export function deleteRoom(roomCode: string): void {
  rooms.delete(roomCode);
  saveRoomsToStorage(); // Persist to localStorage
}
