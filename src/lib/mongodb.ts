import mongoose from "mongoose";

type ConnectionState = { pending?: Promise<typeof mongoose>; opened: boolean };
const runtime = globalThis as typeof globalThis & {
  wanderTrekConnections?: WeakMap<typeof mongoose.connection, ConnectionState>;
};
const connections = (runtime.wanderTrekConnections ??= new WeakMap<
  typeof mongoose.connection,
  ConnectionState
>());

export default async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Please define MONGODB_URI in .env.local");
  const connection = mongoose.connection;
  let state = connections.get(connection);
  if (!state) {
    const entry: ConnectionState = { opened: false };
    connections.set(connection, entry);
    connection.on("close", () => {
      entry.opened = false;
    });
    state = entry;
  }
  if (state.pending) return state.pending;
  if (connection.readyState === 1) return mongoose;
  // After a transient disconnect the driver still owns the pool and monitors for recovery.
  const current = state;
  current.pending = (
    current.opened && connection.db
      ? connection.db.command({ ping: 1 }).then(() => mongoose)
      : mongoose.connect(uri, { serverSelectionTimeoutMS: 8000, connectTimeoutMS: 8000 })
  )
    .then((client) => {
      current.opened = true;
      return client;
    })
    .finally(() => {
      delete current.pending;
    });
  return current.pending;
}
