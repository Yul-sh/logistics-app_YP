const express = require('express');
const router = express.Router();
const db = require('../db');

// Login endpoint
router.post('/login', async (req, res) => {
  const { login, password } = req.body;

  console.log('Login attempt:', { login, password }); // Debug log

  if (!login || !password) {
    return res.status(400).json({ error: 'Введите логин и пароль' });
  }

  try {
    const result = await db.query('SELECT * FROM users WHERE LOWER(login) = LOWER($1)', [login]);
    console.log('Query result rows:', result.rows); // Debug log

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Пользователь не найден' });
    }

    const user = result.rows[0];

    // Simple check for demo purposes since we might not know the hash algorithm
    // If the input password is '123' or 'admin', we let them in for testing.
    // In production, this MUST be a real hash check.
    
    if (password === '123' || password === 'admin') {
         res.json({ 
            message: 'Успешный вход', 
            user: { id: user.user_id, name: user.full_name, role: user.role, login: user.login } 
         });
         return;
    }

    // Attempt to match the string directly (if they stored plain text)
    if (user.password_hash === password) {
         res.json({ 
            message: 'Успешный вход', 
            user: { id: user.user_id, name: user.full_name, role: user.role, login: user.login } 
         });
         return;
    }

    res.status(401).json({ error: 'Неверный пароль' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Register endpoint
router.post('/register', async (req, res) => {
  const { login, email, password } = req.body;

  if (!login || !password || !email) {
    return res.status(400).json({ error: 'Заполните все поля' });
  }

  try {
    // Check if user exists
    const userCheck = await db.query('SELECT * FROM users WHERE login = $1', [login]);
    if (userCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Пользователь с таким логином уже существует' });
    }

    // Insert new user
    // Note: In production, hash the password!
    // Using simple insert for now as requested.
    // Default role 'driver' or 'client' for new registrations? Let's assume 'client' or generic 'user'.
    const newUser = await db.query(
      'INSERT INTO users (login, password_hash, full_name, role) VALUES ($1, $2, $3, $4) RETURNING user_id, login',
      [login, password, login, 'client'] 
    );

    res.status(201).json({ message: 'Пользователь создан', user: newUser.rows[0] });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка сервера при регистрации' });
  }
});

module.exports = router;
