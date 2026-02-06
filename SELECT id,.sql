SELECT id,
       fname,
       lname,
       "fullName",
       nic,
       email,
       password,
       type,
       "isActive",
       member_id,
       is_online,
       last_seen,
       created_at,
       updated_at
FROM public.users
LIMIT 1000;