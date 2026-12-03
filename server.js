// ===== 1. Подключение библиотек =====
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const app = express();
const PORT = 3000;

// ===== 2. Middleware =====
app.use(express.static('public'));
app.use(express.json());

// ===== 3. Подключение к базе данных =====
const db = new sqlite3.Database('./blog.db', (err) => {
  if (err) {
    console.error('Ошибка подключения к БД:', err.message);
  } else {
    console.log('Успешное подключение к базе данных SQLite (blog.db).');
  }
});

// ===== 4. Создание таблицы и стартовые статьи =====
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    isoDate TEXT NOT NULL,
    text TEXT NOT NULL,
    tags TEXT DEFAULT '#материаловедение',
    likes INTEGER DEFAULT 0
  )`);

  db.get('SELECT COUNT(*) AS count FROM posts', (err, row) => {
    if (row.count === 0) {
      const insert = 'INSERT INTO posts (title, date, isoDate, text, tags) VALUES (?, ?, ?, ?, ?)';

      // Сначала вставляем «старые» — они получат id=1,2, потом «новые» с большим id.
      // Благодаря ORDER BY id DESC самые «свежие» (с большим id) будут сверху.
      db.run(insert, [
        'Ткацкие переплетения: полотняное, саржевое, атласное',
        '05 сентября 2026',
        '2026-09-05',
        'Строение ткани зависит от переплетения нитей основы и утка.<br>— Полотняное — самое простое, нити переплетаются через одну (ситец, бязь).<br>— Саржевое — даёт диагональный рубчик на поверхности (джинса, саржа).<br>— Атласное — делает лицевую сторону гладкой и блестящей (атлас, сатин).<br><br>Вид переплетения влияет на прочность, драпируемость и внешний вид ткани.',
        '#ткани #переплетения #ситец #джинса'
      ]);

      db.run(insert, [
        'Химические волокна: искусственные и синтетические',
        '10 сентября 2026',
        '2026-09-10',
        'Химические волокна получают в заводских условиях из природного или синтетического сырья.<br><br><strong>Искусственные волокна</strong><br>— Вискоза — мягкая, гигроскопичная, похожа на шёлк.<br>— Ацетат — гладкое, блестящее волокно.<br><br><strong>Синтетические волокна</strong><br>— Полиэстер — прочный, лёгкий, не мнётся.<br>— Нейлон (капрон) — очень прочный, эластичный.<br>— Акрил — похож на шерсть.<br>— Эластан (лайкра) — растяжимое волокно.',
        '#волокна #вискоза #полиэстер #нейлон'
      ]);

      db.run(insert, [
        'Натуральные волокна: хлопок, лён, шерсть, шёлк',
        '15 сентября 2026',
        '2026-09-15',
        'Натуральные волокна — это волокна, которые существуют в природе в готовом виде.<br><br><strong>Волокна растительного происхождения</strong><br>— Хлопок — волокно с семян хлопчатника. Мягкое, гигроскопичное, прочное.<br>— Лён — волокно из стеблей льна-долгунца. Прочное, гладкое, блестящее.<br>— Джут, пенька, кенаф — грубые волокна для мешковины и канатов.<br><br><strong>Волокна животного происхождения</strong><br>— Шерсть — волокно с овец, коз, верблюдов. Тёплое, упругое.<br>— Шёлк — волокно из коконов тутового шелкопряда. Гладкое, блестящее.<br><br>Натуральные волокна ценятся за комфорт, гигиеничность и экологичность.',
        '#волокна #хлопок #лён #шерсть #шёлк'
      ]);

      console.log('Стартовые статьи успешно добавлены в базу данных.');
    }
  });
});

// ===== 5. GET — все статьи =====
app.get('/api/posts', (req, res) => {
  db.all('SELECT * FROM posts ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// ===== 6. GET — одна статья по ID =====
app.get('/api/posts/:id', (req, res) => {
  const postId = Number(req.params.id);
  db.get('SELECT * FROM posts WHERE id = ?', [postId], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Статья с таким ID не найдена' });
    res.json(row);
  });
});

// ===== 7. POST — добавить статью =====
app.post('/api/posts', (req, res) => {
  const { title, date, isoDate, text, tags } = req.body;
  if (!title || !text) {
    return res.status(400).json({ error: 'Заголовок и текст статьи обязательны!' });
  }

  const sql = 'INSERT INTO posts (title, date, isoDate, text, tags) VALUES (?, ?, ?, ?, ?)';
  const params = [title, date, isoDate, text, tags || '#материаловедение'];

  db.run(sql, params, function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({
      id: this.lastID,
      title, date, isoDate, text,
      tags: tags || '#материаловедение',
      likes: 0
    });
  });
});

// ===== 8. PUT — обновить статью (для редактирования) =====
app.put('/api/posts/:id', (req, res) => {
  const postId = Number(req.params.id);
  const { title, text, tags } = req.body;

  if (!title || !text) {
    return res.status(400).json({ error: 'Заголовок и текст статьи обязательны!' });
  }

  const sql = 'UPDATE posts SET title = ?, text = ?, tags = ? WHERE id = ?';
  db.run(sql, [title, text, tags || '#материаловедение', postId], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Статья не найдена' });
    res.json({ id: postId, title, text, tags: tags || '#материаловедение' });
  });
});

// ===== 9. PATCH — лайк =====
app.patch('/api/posts/:id/like', (req, res) => {
  const postId = Number(req.params.id);
  db.run('UPDATE posts SET likes = likes + 1 WHERE id = ?', [postId], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Статья не найдена' });
    res.json({ message: 'Лайк засчитан', changes: this.changes });
  });
});

// ===== 10. DELETE — удалить статью =====
app.delete('/api/posts/:id', (req, res) => {
  const postId = Number(req.params.id);
  db.run('DELETE FROM posts WHERE id = ?', [postId], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Статья не найдена' });
    res.json({ message: 'Статья успешно удалена', id: postId });
  });
});

// ===== 11. Запуск сервера =====
app.listen(PORT, () => {
  console.log(`Сервер и API запущены: http://localhost:${PORT}`);
});