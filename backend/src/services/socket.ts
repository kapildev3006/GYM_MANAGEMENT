import { Server, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';
import jwt from 'jsonwebtoken';
import { isOriginAllowed } from '../config/cors';
import { getJwtSecret } from '../utils/jwt';
import User from '../models/User.model';
import Gym from '../models/Gym.model';
import Member from '../models/Member.model';
import RevokedToken from '../models/RevokedToken.model';

type SocketAuthContext =
  | {
      kind: 'user';
      userId: string;
      role: 'gym_owner' | 'superadmin';
      status: 'active' | 'suspended';
      suspensionId: string | null;
      ownedGymId: string | null;
    }
  | {
      kind: 'member';
      memberId: string;
      gymId: string | null;
      status: string;
    };

let io: Server;

function extractHandshakeToken(socket: Socket): string {
  const authToken =
    typeof socket.handshake.auth?.token === 'string'
      ? socket.handshake.auth.token.trim()
      : '';
  if (authToken) return authToken;

  const headerAuth = socket.handshake.headers?.authorization;
  if (typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')) {
    return headerAuth.slice(7).trim();
  }
  return '';
}

function isAllowedJoinRoom(auth: SocketAuthContext, room: string): boolean {
  if (auth.kind === 'member') {
    return room === auth.memberId;
  }

  if (auth.status === 'suspended') {
    return false;
  }

  if (auth.role === 'superadmin') {
    return (
      room === auth.userId ||
      room === 'superadmin' ||
      room === 'superadmin_room'
    );
  }

  // Gym owners may only join their own user room or their owned gym room
  if (room === auth.userId) return true;
  if (auth.ownedGymId && room === auth.ownedGymId) return true;
  return false;
}

export const initSocket = (server: HttpServer) => {
  io = new Server(server, {
    cors: {
      origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = extractHandshakeToken(socket);
      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const revoked = await RevokedToken.exists({ token });
      if (revoked) {
        return next(new Error('Session has been logged out'));
      }

      const decoded = jwt.verify(token, getJwtSecret()) as {
        id?: string;
        actor?: 'user' | 'member';
      };

      if (!decoded?.id) {
        return next(new Error('Invalid authentication token'));
      }

      if (decoded.actor !== 'member') {
        const user = await User.findById(decoded.id)
          .select('_id role status suspensionId')
          .lean();
        if (user) {
          const gym =
            user.role === 'gym_owner'
              ? await Gym.findOne({ ownerId: user._id }).select('_id').lean()
              : null;

          const ctx: SocketAuthContext = {
            kind: 'user',
            userId: user._id.toString(),
            role: user.role,
            status: user.status,
            suspensionId: user.suspensionId || null,
            ownedGymId: gym?._id?.toString() || null,
          };
          socket.data.auth = ctx;
          return next();
        }
      }

      const member = await Member.findById(decoded.id)
        .select('_id gymId status')
        .lean();
      if (member) {
        if (member.status === 'Suspended') {
          return next(new Error('Member account suspended'));
        }
        const ctx: SocketAuthContext = {
          kind: 'member',
          memberId: member._id.toString(),
          gymId: member.gymId?.toString() || null,
          status: member.status,
        };
        socket.data.auth = ctx;
        return next();
      }

      return next(new Error('Unauthorized socket user'));
    } catch {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const auth = socket.data.auth as SocketAuthContext | undefined;
    if (!auth) {
      socket.disconnect(true);
      return;
    }

    // Automatically bind the socket to the verified actor identity room
    if (auth.kind === 'user') {
      if (auth.status !== 'suspended') {
        socket.join(auth.userId);
        if (auth.ownedGymId) {
          socket.join(auth.ownedGymId);
        }
        if (auth.role === 'superadmin') {
          socket.join('superadmin');
          socket.join('superadmin_room');
        }
      } else if (auth.suspensionId) {
        socket.join(`suspension_${auth.suspensionId}`);
      }
    } else {
      socket.join(auth.memberId);
    }

    socket.on('join', (rawRoom: unknown) => {
      const room = typeof rawRoom === 'string' ? rawRoom.trim() : '';
      if (!room || !isAllowedJoinRoom(auth, room)) {
        socket.emit('socket_error', { event: 'join', message: 'Forbidden room' });
        return;
      }
      socket.join(room);
    });

    socket.on('join_suspension', (rawSuspensionId: unknown) => {
      const suspensionId =
        typeof rawSuspensionId === 'string' ? rawSuspensionId.trim() : '';
      if (!suspensionId || auth.kind !== 'user') {
        socket.emit('socket_error', {
          event: 'join_suspension',
          message: 'Forbidden suspension room',
        });
        return;
      }

      const canJoin =
        auth.role === 'superadmin' ||
        (auth.suspensionId !== null && suspensionId === auth.suspensionId);

      if (!canJoin) {
        socket.emit('socket_error', {
          event: 'join_suspension',
          message: 'Forbidden suspension room',
        });
        return;
      }

      socket.join(`suspension_${suspensionId}`);
    });

    socket.on('join_superadmin', () => {
      if (
        auth.kind !== 'user' ||
        auth.role !== 'superadmin' ||
        auth.status === 'suspended'
      ) {
        socket.emit('socket_error', {
          event: 'join_superadmin',
          message: 'Forbidden. Superadmin only.',
        });
        return;
      }
      socket.join('superadmin');
      socket.join('superadmin_room');
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error('Socket.io is not initialized!');
  }
  return io;
};
