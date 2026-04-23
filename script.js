const CACHE_NAME = 'passgen-v2';
const urlsToCache = [
    '/',
    '/index.html',
    '/style.css',
    '/script.js',
    '/manifest.json'
];

self.addEventListener('install', event => {
    console.log('Service Worker установлен');
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('Кэширование файлов');
                return cache.addAll(urlsToCache);
            })
    );
    self.skipWaiting();
});

self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request)
            .then(response => {
                if (response) {
                    return response;
                }
                return fetch(event.request);
            })
    );
});

self.addEventListener('activate', event => {
    console.log('Service Worker активирован');
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys.filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            );
        })
    );
    self.clients.claim();
});

// Обработка сообщений от клиента
self.addEventListener('message', (event) => {
    if (event.data.type === 'NOTIFICATION') {
        self.registration.showNotification(event.data.title, {
            body: `Пароль: ${event.data.body}`,
            icon: 'https://cdn-icons-png.flaticon.com/512/1295/1295200.png',
            badge: 'https://cdn-icons-png.flaticon.com/512/1295/1295200.png',
            vibrate: [200, 100, 200],
            data: {
                password: event.data.password,
                url: '/'
            }
        });
    }
});

// Показ уведомления при фоновом событии
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    
    const password = event.notification.data.password;
    
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true })
            .then(windowClients => {
                // Если окно уже открыто, фокусируем его
                for (let client of windowClients) {
                    if (client.url.includes('/') && 'focus' in client) {
                        client.focus();
                        // Отправляем сообщение в окно для копирования пароля
                        client.postMessage({
                            type: 'COPY_PASSWORD',
                            password: password
                        });
                        return;
                    }
                }
                // Если окна нет, открываем новое
                if (clients.openWindow) {
                    return clients.openWindow('/');
                }
            })
    );
});