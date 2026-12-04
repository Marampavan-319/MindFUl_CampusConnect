'use strict';

const readline = require('readline');
const bcrypt = require('bcrypt');
const env = require('../config/env');
const { getDb, initializeDatabase, closeDb } = require('../database/connection');
const { ROLES, isValidEmail, isValidPassword } = require('../utils/validators');

function parseCliArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : '';
      args[key] = val;
      if (val !== '') i += 1;
    }
  }
  return args;
}

function promptQuestion(rl, question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    if (!hidden) {
      rl.question(question, (answer) => resolve(answer));
      return;
    }

    const stdin = process.stdin;
    const onData = (char) => {
      const str = char.toString('utf8');
      if (str === '\n' || str === '\r' || str === '\u0004') {
        stdin.pause();
      } else {
        process.stdout.write('\x1B[2K\x1B[200D' + question + '*'.repeat(rl.line.length));
      }
    };

    stdin.on('data', onData);
    rl.question(question, (answer) => {
      stdin.removeListener('data', onData);
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

async function main() {
  const cli = parseCliArgs(process.argv.slice(2));
  const db = getDb();
  initializeDatabase(db);

  try {
    const existingAdmin = db
      .prepare('SELECT id, email, full_name FROM users WHERE role = ? LIMIT 1')
      .get(ROLES.ADMIN);

    if (existingAdmin) {
      console.log(
        `[admin:init] An Administrator account already exists (${existingAdmin.email}). Skipping creation.`
      );
      return;
    }

    let email = cli.email || process.env.ADMIN_EMAIL || '';
    let password = cli.password || process.env.ADMIN_PASSWORD || '';
    const fullName = 'Administrator';

    if (!email || !password) {
      if (!process.stdin.isTTY) {
        throw new Error(
          'Missing administrator credentials. Pass --email and --password (or set ADMIN_EMAIL and ADMIN_PASSWORD) in non-interactive mode.'
        );
      }

      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
      });

      try {
        console.log('=== CampusConnect Initial Administrator Setup ===');
        if (!email) email = await promptQuestion(rl, 'Email Address: ');
        if (!password) password = await promptQuestion(rl, 'Password (min 8 chars): ', { hidden: true });
      } finally {
        rl.close();
      }
    }

    email = email.trim().toLowerCase();

    if (!isValidEmail(email)) {
      throw new Error('Please provide a valid email address.');
    }
    if (!isValidPassword(password)) {
      throw new Error('Password must be between 8 and 128 characters.');
    }

    const emailTaken = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (emailTaken) {
      throw new Error(`A user with email ${email} already exists.`);
    }

    const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);

    const insertAdmin = db.transaction(() => {
      const stillHasAdmin = db.prepare('SELECT id FROM users WHERE role = ? LIMIT 1').get(ROLES.ADMIN);
      if (stillHasAdmin) {
        throw new Error('Administrator account was already initialized.');
      }

      const info = db
        .prepare(
          `INSERT INTO users (full_name, email, password_hash, role, status, created_by)
           VALUES (?, ?, ?, ?, 'Active', NULL)`
        )
        .run(fullName, email, passwordHash, ROLES.ADMIN);

      return db
        .prepare(
          'SELECT id, full_name, email, role, status, created_by, created_at, updated_at FROM users WHERE id = ?'
        )
        .get(info.lastInsertRowid);
    });

    const created = insertAdmin();
    console.log('[admin:init] Initial Administrator account created successfully:');
    console.log(
      JSON.stringify(
        {
          id: created.id,
          fullName: created.full_name,
          email: created.email,
          role: created.role,
          status: created.status,
          createdBy: created.created_by,
          createdAt: created.created_at,
          updatedAt: created.updated_at,
        },
        null,
        2
      )
    );
  } finally {
    closeDb();
  }
}

main().catch((err) => {
  console.error(`[admin:init] Error: ${err.message}`);
  process.exit(1);
});
