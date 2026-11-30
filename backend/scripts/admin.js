// Admin yaratish yoki parolini almashtirish: npm run admin
// Avtomatik ishlatish uchun: ADMIN_USERNAME va ADMIN_PASSWORD muhit o'zgaruvchilari
require('dotenv').config({ quiet: true });
const readline = require('node:readline');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const Admin = require('../models/admin');

function ask(question, hidden) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) rl._writeToOutput = (s) => { if (s.includes(question)) process.stdout.write(s); };
    rl.question(question, (answer) => { rl.close(); if (hidden) process.stdout.write('\n'); resolve(answer.trim()); });
  });
}

function passwordProblem(p) {
  if (p.length < 8) return "Parol kamida 8 belgi bo'lsin";
  if (!/[a-z]/i.test(p) || !/\d/.test(p)) return 'Parolda harf ham, raqam ham bo\'lsin';
  return null;
}

async function main() {
  const username = (process.env.ADMIN_USERNAME || await ask('Login: ')).toLowerCase();
  if (!/^[a-z0-9_.-]{3,32}$/.test(username)) throw new Error("Login 3-32 belgi: lotin harf, raqam, _ . -");
  const password = process.env.ADMIN_PASSWORD || await ask('Parol: ', true);
  const problem = passwordProblem(password);
  if (problem) throw new Error(problem);

  await mongoose.connect(process.env.MONGO_URI);
  const hash = await bcrypt.hash(password, 12);
  const existed = await Admin.findOneAndUpdate({ username }, { $set: { password_hash: hash } }, { upsert: true });
  console.log(existed ? `"${username}" paroli almashtirildi` : `"${username}" admin yaratildi`);
}

main()
  .catch((err) => { console.error(err.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
