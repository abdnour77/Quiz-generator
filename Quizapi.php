<?php
// ============================================
//  quiz_api.php — API الاختبارات
//  حفظ الدرس + الأسئلة + استرجاعها
// ============================================

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

$input  = json_decode(file_get_contents('php://input'), true);
$action = $input['action'] ?? $_GET['action'] ?? '';

// ============================================
//  حفظ الدرس والأسئلة في DB
// ============================================
if ($action === 'save_quiz') {

    $userId     = intval($input['user_id']    ?? 0);
    $title      = clean($conn, $input['title']      ?? 'اختبار جديد');
    $content    = clean($conn, $input['content']    ?? '');
    $difficulty = clean($conn, $input['difficulty'] ?? 'medium');
    $questions  = $input['questions'] ?? [];

    if (!$userId || !$content || empty($questions)) {
        echo json_encode(['success' => false, 'message' => 'بيانات ناقصة']);
        exit;
    }

    // --- 1. حفظ الدرس ---
    $conn->query("INSERT INTO lessons (user_id, title, content)
                  VALUES ($userId, '$title', '$content')");
    $lessonId = $conn->insert_id;

    // --- 2. إنشاء الاختبار ---
    $conn->query("INSERT INTO quizzes (lesson_id, user_id, title, difficulty)
                  VALUES ($lessonId, $userId, '$title', '$difficulty')");
    $quizId = $conn->insert_id;

    // --- 3. حفظ كل سؤال ---
    foreach ($questions as $i => $q) {
        $type     = clean($conn, $q['type']     ?? 'qcm');
        $qText    = clean($conn, $q['question'] ?? '');
        $correct  = clean($conn, $q['correct']  ?? '');
        // خيارات QCM: نحوّلها إلى JSON
        $options  = isset($q['options']) ? clean($conn, json_encode($q['options'], JSON_UNESCAPED_UNICODE)) : 'null';
        $order    = intval($i);

        $conn->query("INSERT INTO questions (quiz_id, type, question_text, options, correct, sort_order)
                      VALUES ($quizId, '$type', '$qText', '$options', '$correct', $order)");
    }

    echo json_encode([
        'success'   => true,
        'message'   => 'تم حفظ الاختبار بنجاح!',
        'quiz_id'   => $quizId,
        'lesson_id' => $lessonId
    ]);

// ============================================
//  جلب اختبارات المستخدم
// ============================================
} elseif ($action === 'get_my_quizzes') {

    $userId = intval($input['user_id'] ?? $_GET['user_id'] ?? 0);

    if (!$userId) {
        echo json_encode(['success' => false, 'message' => 'user_id مطلوب']);
        exit;
    }

    // جلب الاختبارات مع عدد الأسئلة
    $sql = "SELECT q.id, q.title, q.difficulty, q.created_at,
                   COUNT(qs.id) as question_count
            FROM quizzes q
            LEFT JOIN questions qs ON qs.quiz_id = q.id
            WHERE q.user_id = $userId
            GROUP BY q.id
            ORDER BY q.created_at DESC";

    $result = $conn->query($sql);
    $quizzes = [];
    while ($row = $result->fetch_assoc()) {
        $quizzes[] = $row;
    }

    echo json_encode(['success' => true, 'quizzes' => $quizzes]);

// ============================================
//  جلب أسئلة اختبار معين
// ============================================
} elseif ($action === 'get_quiz') {

    $quizId = intval($input['quiz_id'] ?? $_GET['quiz_id'] ?? 0);

    if (!$quizId) {
        echo json_encode(['success' => false, 'message' => 'quiz_id مطلوب']);
        exit;
    }

    // معلومات الاختبار
    $qRow = $conn->query("SELECT * FROM quizzes WHERE id=$quizId")->fetch_assoc();
    if (!$qRow) {
        echo json_encode(['success' => false, 'message' => 'الاختبار غير موجود']);
        exit;
    }

    // الأسئلة
    $qsResult = $conn->query("SELECT * FROM questions WHERE quiz_id=$quizId ORDER BY sort_order");
    $questions = [];
    while ($row = $qsResult->fetch_assoc()) {
        // فكّ تشفير خيارات QCM من JSON
        if ($row['options'] && $row['options'] !== 'null') {
            $row['options'] = json_decode($row['options'], true);
        }
        $questions[] = $row;
    }

    echo json_encode([
        'success'   => true,
        'quiz'      => $qRow,
        'questions' => $questions
    ]);

// ============================================
//  حفظ نتيجة الاختبار
// ============================================
} elseif ($action === 'save_result') {

    $userId  = intval($input['user_id'] ?? 0);
    $quizId  = intval($input['quiz_id'] ?? 0);
    $score   = intval($input['score']   ?? 0);
    $total   = intval($input['total']   ?? 0);

    if (!$userId || !$quizId || !$total) {
        echo json_encode(['success' => false, 'message' => 'بيانات ناقصة']);
        exit;
    }

    $conn->query("INSERT INTO results (user_id, quiz_id, score, total)
                  VALUES ($userId, $quizId, $score, $total)");

    $pct = round(($score / $total) * 100);
    echo json_encode([
        'success' => true,
        'message' => "تم حفظ النتيجة: $score / $total ($pct%)"
    ]);

} else {
    echo json_encode(['success' => false, 'message' => 'action غير معروف']);
}

$conn->close();
?>
