/**
 * İsteğe Bağlı Firebase Web Yapılandırması (Android uygulamasıyla canlı senkronizasyon için).
 *
 * Firebase Console -> Project Settings -> Your apps -> Web app bölümünden aldığınız
 * yapılandırmayı buraya girebilir veya doğrudan uygulama içindeki
 * "Ayarlar -> Bulut Senkronizasyonu" menüsünden yapıştırabilirsiniz.
 *
 * Boş bırakıldığında uygulama tamamen cihaz içi (LocalStorage) olarak sorunsuz çalışır.
 */
window.OKUDUM_FIREBASE_CONFIG = null;

// Örnek:
// window.OKUDUM_FIREBASE_CONFIG = {
//   apiKey: "...",
//   authDomain: "...",
//   projectId: "...",
//   appId: "...",
//   databaseId: "(default)" // Android firebase_applet_config.xml içindeki firestore_database_id
// };
