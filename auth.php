<?php
// ============================================
//  auth.php — نظام التسجيل والدخول
//  يستقبل طلبات JSON من JavaScript
// ============================================

header('Content-Type: application/json');         // الرد دائماً JSON
header('Access-Control-Allow-Origin: *');         // السماح بالطلبات

require_once 'config.php';                        // استدعاء إعدادات DB

// ---- استقبال البيانات من JS (JSON) ----
$input = json_decode(file_get_contents('php://input'), true);
$action = $input['action'] ?? '';                 // register أو login أو logout

// ============================================
//  التسجيل (Register)
// ============================================
if ($action === 'register') {

    $username = clean($conn, $input['username'] ?? '');
    $email    = clean($conn, $input['email']    ?? '');
    $password = $input['password'] ?? '';

    // --- التحقق من المدخلات ---
    if (!$username || !$email || !$password) {
        echo json_encode(['success' => false, 'message' => 'جميع الحقول مطلوبة']);
        exit;
    }
    if (strlen($password) < 6) {
        echo json_encode(['success' => false, 'message' => 'كلمة المرور يجب أن تكون 6 أحرف على الأقل']);
        exit;
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        echo json_encode(['success' => false, 'message' => 'البريد الإلكتروني غير صحيح']);
        exit;
    }

    // --- التحقق إذا البريد أو اسم المستخدم موجود مسبقاً ---
    $check = $conn->query("SELECT id FROM users WHERE email='$email' OR username='$username'");
    if ($check->num_rows > 0) {
        echo json_encode(['success' => false, 'message' => 'البريد أو اسم المستخدم مستخدم مسبقاً']);
        exit;
    }

    // --- تشفير كلمة المرور (password_hash أكثر أماناً من MD5) ---
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);

    // --- حفظ المستخدم في قاعدة البيانات ---
    $sql = "INSERT INTO users (username, email, password) VALUES ('$username', '$email', '$hashedPassword')";

    if ($conn->query($sql)) {
        // نجاح: أعد بيانات المستخدم
        $userId = $conn->insert_id;
        echo json_encode([
            'success'  => true,
            'message'  => 'تم التسجيل بنجاح!',
            'user'     => ['id' => $userId, 'username' => $username, 'email' => $email]
        ]);
    } else {
        echo json_encode(['success' => false, 'message' => 'خطأ في قاعدة البيانات']);
    }

// ============================================
//  تسجيل الدخول (Login)
// ============================================
} elseif ($action === 'login') {

    $email    = clean($conn, $input['email']    ?? '');
    $password = $input['password'] ?? '';

    if (!$email || !$password) {
        echo json_encode(['success' => false, 'message' => 'أدخل البريد وكلمة المرور']);
        exit;
    }

    // --- البحث عن المستخدم بالبريد ---
    $result = $conn->query("SELECT * FROM users WHERE email='$email'");

    if ($result->num_rows === 0) {
        echo json_encode(['success' => false, 'message' => 'البريد الإلكتروني غير موجود']);
        exit;
    }

    $user = $result->fetch_assoc();

    // --- مقارنة كلمة المرور المشفّرة ---
    if (!password_verify($password, $user['password'])) {
        echo json_encode(['success' => false, 'message' => 'كلمة المرور غير صحيحة']);
        exit;
    }

    // --- نجاح تسجيل الدخول ---
    echo json_encode([
        'success' => true,
        'message' => 'مرحباً ' . $user['username'] . '!',
        'user'    => [
            'id'       => $user['id'],
            'username' => $user['username'],
            'email'    => $user['email']
        ]
    ]);

} else {
    echo json_encode(['success' => false, 'message' => 'إجراء غير معروف']);
}

$conn->close();
?>
