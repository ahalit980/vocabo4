// sw.js - Kelime Kartları Servis Çalışanı

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(clients.claim()));

let wordList = [];
let currentIndex = 0;
let isRunning = false;
let timerHandle = null;

self.addEventListener('message', (event) => {
    if (event.data.type === 'START') {
        wordList = event.data.cards || [];
        currentIndex = 0;
        if (wordList.length === 0) return;
        isRunning = true;
        clearTimeout(timerHandle);
        scheduleNext();

    } else if (event.data.type === 'STOP') {
        isRunning = false;
        clearTimeout(timerHandle);
        wordList = [];

    } else if (event.data.type === 'PING') {
        if (event.data.cards) wordList = event.data.cards;
    }
});

function scheduleNext() {
    if (!isRunning || wordList.length === 0) return;

    timerHandle = setTimeout(() => {
        showWordNotification();
        scheduleNext(); // kendini tekrar çağır
    }, 2 * 60 * 1000);
}

function showWordNotification() {
    if (!isRunning || wordList.length === 0) return;

    const card = wordList[currentIndex % wordList.length];
    currentIndex++;

    self.clients.matchAll({ type: 'window' }).then((clientList) => {
        for (const client of clientList) {
            client.postMessage({ type: 'SPEAK', word: card.word });
        }
    });

    self.registration.showNotification('🔔 Kelime Tekrarı', {
        body: card.word + '  →  ' + card.meaning,
        icon: 'icon-192.png',
        badge: 'icon-192.png',
        tag: 'ducards-word',
        renotify: true,
        requireInteraction: false,
        silent: false,
        vibrate: [200, 100, 200],
        data: { word: card.word, meaning: card.meaning }
    });
}

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
            for (const client of list) {
                if ('focus' in client) return client.focus();
            }
            if (clients.openWindow) return clients.openWindow('./');
        })
    );
});

// Keepalive fetch — index.html her 55 sn'de bir bu isteği atıyor
self.addEventListener('fetch', (event) => {
    if (event.request.url.includes('sw-keepalive')) {
        event.respondWith(new Response('alive', { status: 200 }));
    }
});
