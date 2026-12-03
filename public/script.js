// ===== 1. Тёмная тема =====
const themeButton = document.getElementById('themeBtn');

themeButton.addEventListener('click', function() {
    document.body.classList.toggle('dark-theme');
    if (document.body.classList.contains('dark-theme')) {
        themeButton.textContent = '☀️ Светлая тема';
    } else {
        themeButton.textContent = '🌙 Темная тема';
    }
});

// ===== 2. Глобальные переменные =====
let allArticles = [];          // сюда загрузим статьи с сервера
let editingArticleId = null;   // null = добавляем, число = редактируем

const postsContainer = document.getElementById('postsContainer');

// ===== 3. Загрузка статей с сервера =====
async function loadArticlesFromServer() {
    try {
        const response = await fetch('/api/posts');
        allArticles = await response.json();
        renderArticles(allArticles);
    } catch (error) {
        console.error('Не удалось загрузить статьи с сервера:', error);
        postsContainer.innerHTML = '<p>Ошибка соединения с сервером. Попробуйте позже.</p>';
    }
}

// ===== 4. Отрисовка статей =====
function renderArticles(articlesArray) {
    postsContainer.innerHTML = '';

    if (articlesArray.length === 0) {
        postsContainer.innerHTML = '<p class="no-results">Ничего не найдено 😔</p>';
        return;
    }

    articlesArray.forEach(article => {
        const articleHtml = `
            <article>
                <header>
                    <h3>${article.title}</h3>
                    <p>Опубликовано: <time datetime="${article.isoDate}">${article.date}</time></p>
                </header>
                
                <div class="article-text short">
                    ${article.text}
                </div>
                
                <button class="read-more-btn">Читать далее</button>
                
                <footer>
                    <p>Теги: ${article.tags}</p>
                    <button class="like-btn" data-id="${article.id}">❤️ Лайк (<span class="like-count">${article.likes || 0}</span>)</button>
                </footer>
                <div class="article-actions">
                    <button class="edit-btn" data-id="${article.id}">✏️ Редактировать</button>
                    <button class="delete-btn" data-id="${article.id}">🗑 Удалить</button>
                </div>
            </article>
        `;
        
        postsContainer.insertAdjacentHTML('beforeend', articleHtml);
    });

    attachButtonListeners();
}

// ===== 5. Обработчики кнопок в карточках =====
function attachButtonListeners() {
    // Лайк — теперь отправляем PATCH на сервер
    const likeButtons = document.querySelectorAll('.like-btn');
    likeButtons.forEach(function(button) {
        button.addEventListener('click', async function() {
            const id = Number(button.dataset.id);
            const countSpan = button.querySelector('.like-count');
            try {
                const res = await fetch(`/api/posts/${id}/like`, { method: 'PATCH' });
                if (res.ok) {
                    let currentLikes = parseInt(countSpan.textContent);
                    countSpan.textContent = currentLikes + 1;
                    button.style.backgroundColor = '#e74c3c';
                    button.style.color = 'white';
                }
            } catch (error) {
                console.error('Ошибка лайка:', error);
            }
        });
    });

    // Читать далее
    const readMoreButtons = document.querySelectorAll('.read-more-btn');
    readMoreButtons.forEach(function(btn) {
        btn.addEventListener('click', function() {
            const textBlock = btn.previousElementSibling;
            textBlock.classList.toggle('short');
            if (textBlock.classList.contains('short')) {
                btn.textContent = 'Читать далее';
            } else {
                btn.textContent = 'Свернуть';
            }
        });
    });

    // Редактировать
    const editButtons = document.querySelectorAll('.edit-btn');
    editButtons.forEach(function(btn) {
        btn.addEventListener('click', function() {
            startEdit(Number(btn.dataset.id));
        });
    });

    // Удалить
    const deleteButtons = document.querySelectorAll('.delete-btn');
    deleteButtons.forEach(function(btn) {
        btn.addEventListener('click', function() {
            deleteArticle(Number(btn.dataset.id));
        });
    });
}

// ===== 6. Живой поиск (работает по allArticles) =====
const searchInput = document.getElementById('searchInput');

searchInput.addEventListener('input', function(event) {
    const searchText = event.target.value.toLowerCase().trim();

    const filteredArticles = allArticles.filter(article => {
        const inTitle = article.title.toLowerCase().includes(searchText);
        const inText = article.text.toLowerCase().includes(searchText);
        const inTags = article.tags.toLowerCase().includes(searchText);
        return inTitle || inText || inTags;
    });

    renderArticles(filteredArticles);
});

// ===== 7. Форма добавления / редактирования =====
const addForm = document.getElementById('addArticleForm');
const postTitleInput = document.getElementById('postTitle');
const postTextInput = document.getElementById('postText');
const postTagsInput = document.getElementById('postTags');

addForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    const titleValue = postTitleInput.value.trim();
    const rawText = postTextInput.value.trim();
    const textValue = rawText.replace(/\n/g, '<br>');
    const tagsValue = postTagsInput.value.trim() || "#материаловедение";

    if (titleValue.length < 5) {
        alert('Ошибка: Заголовок статьи должен быть не короче 5 символов!');
        return;
    }
    if (rawText.length < 20) {
        alert('Ошибка: Текст статьи слишком короткий (минимум 20 символов)!');
        return;
    }

    if (editingArticleId !== null) {
        // ===== Режим редактирования =====
        try {
            const response = await fetch(`/api/posts/${editingArticleId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: titleValue, text: textValue, tags: tagsValue })
            });
            if (response.ok) {
                cancelEdit();
                await loadArticlesFromServer();
            } else {
                alert('Ошибка при сохранении изменений.');
            }
        } catch (error) {
            console.error('Ошибка:', error);
        }
    } else {
        // ===== Режим добавления =====
        const today = new Date();
        const formattedDate = today.toLocaleDateString('ru-RU', {
            day: 'numeric', month: 'long', year: 'numeric'
        });
        const isoDate = today.toISOString().split('T')[0];

        const articleData = {
            title: titleValue,
            date: formattedDate,
            isoDate: isoDate,
            text: textValue,
            tags: tagsValue
        };

        try {
            const response = await fetch('/api/posts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(articleData)
            });
            if (response.ok) {
                addForm.reset();
                await loadArticlesFromServer();
            } else {
                alert('Ошибка при сохранении статьи на сервере.');
            }
        } catch (error) {
            console.error('Сетевая ошибка:', error);
        }
    }
});

// ===== 8. Редактирование =====
function startEdit(id) {
    const article = allArticles.find(a => a.id === id);
    if (!article) return;

    editingArticleId = id;
    postTitleInput.value = article.title;
    postTextInput.value = article.text.replace(/<br\s*\/?>/gi, '\n');
    postTagsInput.value = article.tags;

    document.getElementById('formHeading').textContent = 'Редактировать публикацию';
    document.getElementById('submitBtn').textContent = 'Сохранить изменения';
    document.getElementById('cancelEditBtn').style.display = 'block';

    addForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function cancelEdit() {
    editingArticleId = null;
    addForm.reset();
    document.getElementById('formHeading').textContent = 'Добавить новую публикацию';
    document.getElementById('submitBtn').textContent = 'Опубликовать статью';
    document.getElementById('cancelEditBtn').style.display = 'none';
}

// ===== 9. Удаление =====
async function deleteArticle(id) {
    if (!confirm('Удалить эту статью? Действие нельзя отменить.')) return;

    try {
        const res = await fetch(`/api/posts/${id}`, { method: 'DELETE' });
        if (res.ok) {
            if (editingArticleId === id) cancelEdit();
            await loadArticlesFromServer();
        } else {
            alert('Не удалось удалить статью.');
        }
    } catch (error) {
        console.error('Ошибка:', error);
    }
}

// ===== 10. Кнопка «Отмена» =====
document.getElementById('cancelEditBtn').addEventListener('click', cancelEdit);

// ===== 11. Первичная загрузка =====
loadArticlesFromServer();