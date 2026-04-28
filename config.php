<?php
// ============================================
//  config.php — إعدادات قاعدة البيانات
//  هذا الملف يُربط PHP بـ MySQL
// ============================================

// ---- بيانات الاتصال (غيّرها حسب إعداداتك) ----
define('DB_HOST', 'localhost');   // عنوان السيرفر (عادةً localhost)
define('DB_USER', 'quizgen_user');        // اسم مستخدم MySQL
define('DB_PASS', 'QuizGen2026!');            // كلمة مرور MySQL (فارغة في XAMPP افتراضياً)
define('DB_NAME', 'quizgen_db');  // اسم قاعدة البيانات

// ---- إنشاء الاتصال ----
$conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);

// ---- التحقق من الاتصال ----
if ($conn->connect_error) {
    // إذا فشل الاتصال → أوقف كل شيء وأظهر الخطأ
    die(json_encode([
        'success' => false,
        'message' => 'فشل الاتصال بقاعدة البيانات: ' . $conn->connect_error
    ]));
}

// ---- ضبط ترميز العربية ----
$conn->set_charset('utf8mb4');

// ---- دالة مساعدة: تنظيف المدخلات لمنع SQL Injection ----
function clean($conn, $data) {
    return $conn->real_escape_string(trim($data));
}
?>
