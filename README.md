DKM Madrasa Management Center – সেটআপ নির্দেশিকা

১) GitHub Pages: এই প্যাকেজের index.html আপনার Repository-র মূল index.html-এর জায়গায় দিন। আগের ফাইল ব্যাকআপ রাখুন।

২) Firebase Rules: Firebase Console > Realtime Database > Rules-এ firebase-database.rules.json-এর সম্পূর্ণ rules object বসান। আগে বর্তমান Rules কপি করে ব্যাকআপ রাখুন। Publish করার আগে Admin login ও প্রতিটি role দিয়ে Emulator/পরীক্ষামূলক ডেটাবেজে পরীক্ষা করুন।

৩) Firebase Data: empty-data-structure.json কেবল ডেটার কাঠামো বোঝার জন্য। বিদ্যমান ডেটাবেজের Root-এ Import করবেন না। অ্যাপের Save বাটনে তথ্য যোগ করলে প্রয়োজনীয় নোড নিজে তৈরি হবে। users/{SuperAdminUID} রেকর্ড অক্ষত রাখুন।

৪) Realtime Database paths: departments, classes, students, guardians, attendance/YYYY-MM/YYYY-MM-DD, results, public_results, donations, teacher_permissions, admin_permissions, settings/app, public_settings/app, reports।

৫) Auth: Authentication > Sign-in method-এ Email/Password চালু থাকতে হবে। Admin UID rules-এ নির্দিষ্ট Super Admin UID-এর সঙ্গে মিলতে হবে।

সীমাবদ্ধতা ও উৎপাদন-পর্যায়ের নিরাপত্তা:
• শিক্ষক/Sub Admin account creation এখনো browser-side secondary Auth flow-তে আছে। Production-এ privileged account creation Cloud Functions + Firebase Admin SDK দিয়ে করতে হবে।
• Public ভর্তি ফর্ম public_admission_submissions নোডে নতুন আবেদন জমা দেয়; Firebase Rules-এ unauthenticated create সীমিতভাবে খোলা আছে, তাই production-এ App Check/Cloud Function rate limiting যোগ করা উচিত।
• Guardian record management আছে, কিন্তু guardian self-service login/নিজের সন্তানের সীমিত ডেটা দেখা এখনো চালু নয়। Guardian data access-এর আগে guardian-scoped data structure ও server-side validation প্রয়োজন।
• Donation ledger-এ রেকর্ড/TrxID status রাখা যায়; এটি bKash/Nagad payment gateway নয়। Auto verification-এর জন্য merchant API ও Cloud Functions প্রয়োজন।
• Reports অনুমোদিত মডিউলের সর্বশেষ ৫০০ রেকর্ড থেকে তৈরি হয়; পূর্ণ প্রতিষ্ঠানের নির্ভুল aggregate-এর জন্য Cloud Functions aggregation দরকার।
• Student/teacher/results/donation list view-এ সর্বশেষ ৫০০ key-based record নেওয়া হয়। মাসিক হাজিরা month node-এ সীমাবদ্ধ। বড় স্কেলে আরও server-side pagination, indexes, App Check, backup ও monitoring configure করতে হবে।
• কোনো Local Storage-কে মূল ডেটাবেজ করা হয়নি। Firebase Realtime Database cloud source of truth। Offline mode থাকলে তা শুধু app shell caching-এ সীমিত; cloud write-এর জন্য internet দরকার।
