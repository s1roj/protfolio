require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const { createApp } = require('./app');
const { startScheduler } = require('./services/jobQueue');
const { attachRoom } = require('./services/room');

for (const key of ['MONGO_URI', 'JWT_SECRET']) {
  if (!process.env[key]) {
    console.error(`.env da ${key} yo'q (namuna: .env.example)`);
    process.exit(1);
  }
}
if (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET kamida 32 belgi bo\'lsin');
  process.exit(1);
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10_000 });
  await startScheduler();
  const port = Number(process.env.PORT) || 5050;
  const host = process.env.HOST || '127.0.0.1';
  const server = createApp().listen(port, host, () => console.log(`API: http://${host}:${port}`));
  attachRoom(server);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
