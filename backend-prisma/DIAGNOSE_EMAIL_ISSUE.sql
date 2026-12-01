-- Diagnostic queries to find why registration is failing for: adhil.mohamed.tp@gmail.com

-- 1. Check if email exists in users table (case-insensitive)
SELECT 
    id, 
    email, 
    "emailVerified", 
    status, 
    "createdDate"
FROM public.users 
WHERE LOWER(email) = LOWER('adhil.mohamed.tp@gmail.com');

-- 2. Check if email exists in email_otps table
SELECT 
    id, 
    email, 
    "userId", 
    purpose, 
    verified, 
    "expiresAt", 
    "createdDate"
FROM public.email_otps 
WHERE LOWER(email) = LOWER('adhil.mohamed.tp@gmail.com')
ORDER BY "createdDate" DESC;

-- 3. Check if there's a verified OTP with a userId pointing to a user
SELECT 
    otp.id as otp_id,
    otp.email,
    otp.verified,
    otp."userId",
    u.id as user_id,
    u.email as user_email,
    u."emailVerified",
    u.status
FROM public.email_otps otp
LEFT JOIN public.users u ON otp."userId" = u.id
WHERE LOWER(otp.email) = LOWER('adhil.mohamed.tp@gmail.com')
  AND otp.verified = true
  AND otp."userId" IS NOT NULL;

-- 4. Check for any case variations of the email
SELECT 
    id, 
    email, 
    LOWER(email) as normalized_email
FROM public.users 
WHERE email ILIKE '%adhil.mohamed.tp%';

-- 5. Check all OTP records for this email (all purposes)
SELECT 
    id, 
    email, 
    purpose,
    verified,
    "userId",
    "expiresAt",
    "createdDate"
FROM public.email_otps 
WHERE LOWER(email) = LOWER('adhil.mohamed.tp@gmail.com')
ORDER BY "createdDate" DESC;

