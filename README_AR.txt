Jasser & Jana — نسخة PWA جاهزة للنشر

ملاحظات مهمة:
- تم ضبط إعدادات Firebase داخل app.js وتحديث الكاش والترجمة الكاملة (عربي / إنجليزي).
- يلزم رفع محتويات المجلد على استضافة HTTPS (مثل Firebase Hosting أو Vercel أو Netlify) حتى يعمل Service Worker والتثبيت كتطبيق PWA.
- لا تشارك بيانات الدخول الخاصة بحساب Firebase مع أي شخص.

قواعد أمان Firestore المقترحة (Firestore Security Rules):
انسخ هذه القواعد وضعها في تبويب Rules داخل Firestore في لوحة تحكم Firebase لحماية بيانات المساحة:

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /spaces/{spaceId} {
      allow create: if request.auth != null;
      allow read: if request.auth != null;
      allow update: if request.auth != null && (
        request.auth.uid in resource.data.members ||
        (resource.data.members.size() < 2 && request.auth.uid in request.resource.data.members)
      );
      match /{subcollection}/{docId} {
        allow read, write: if request.auth != null &&
          request.auth.uid in get(/databases/$(database)/documents/spaces/$(spaceId)).data.members;
      }
    }
  }
}
