-- ============================================
--  QuizGen — قاعدة البيانات
--  شغّل هذا الملف في phpMyAdmin أو MySQL
-- ============================================

-- 1. إنشاء قاعدة البيانات
CREATE DATABASE IF NOT EXISTS quizgen_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE quizgen_db;

-- ============================================
-- 2. جدول المستخدمين (users)
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  username    VARCHAR(50)  NOT NULL UNIQUE,         -- اسم المستخدم (فريد)
  email       VARCHAR(100) NOT NULL UNIQUE,         -- البريد الإلكتروني (فريد)
  password    VARCHAR(255) NOT NULL,                -- كلمة المرور مشفّرة
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP  -- تاريخ التسجيل
);

-- ============================================
-- 3. جدول الدروس (lessons)
--    كل مستخدم يمكنه حفظ عدة دروس
-- ============================================
CREATE TABLE IF NOT EXISTS lessons (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT          NOT NULL,                -- مرتبط بالمستخدم
  title       VARCHAR(200) NOT NULL,               -- عنوان الدرس
  content     TEXT         NOT NULL,               -- نص الدرس الكامل
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  -- ON DELETE CASCADE: إذا حُذف المستخدم، تُحذف دروسه تلقائياً
);

-- ============================================
-- 4. جدول الاختبارات (quizzes)
--    كل درس يمكن أن يولّد اختباراً
-- ============================================
CREATE TABLE IF NOT EXISTS quizzes (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  lesson_id   INT          NOT NULL,               -- مرتبط بالدرس
  user_id     INT          NOT NULL,               -- مرتبط بالمستخدم
  title       VARCHAR(200) NOT NULL,
  difficulty  ENUM('easy','medium','hard') DEFAULT 'medium',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)   REFERENCES users(id)   ON DELETE CASCADE
);

-- ============================================
-- 5. جدول الأسئلة (questions)
--    كل اختبار يحتوي على عدة أسئلة
-- ============================================
CREATE TABLE IF NOT EXISTS questions (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  quiz_id       INT          NOT NULL,              -- مرتبط بالاختبار
  type          ENUM('qcm','truefalse','fill','short') NOT NULL,
  question_text TEXT         NOT NULL,              -- نص السؤال
  options       TEXT,                               -- خيارات QCM بصيغة JSON
  correct       VARCHAR(500) NOT NULL,              -- الإجابة الصحيحة
  sort_order    INT DEFAULT 0,                      -- ترتيب السؤال
  FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
);

-- ============================================
-- 6. جدول نتائج المستخدمين (results)
-- ============================================
CREATE TABLE IF NOT EXISTS results (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  quiz_id     INT NOT NULL,
  score       INT NOT NULL,                        -- عدد الإجابات الصحيحة
  total       INT NOT NULL,                        -- إجمالي الأسئلة
  taken_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
);