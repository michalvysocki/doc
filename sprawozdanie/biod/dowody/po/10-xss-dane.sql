-- Tymczasowe dane testu XSS (krok 10). Tylko konto biod-temp@example.invalid.
insert into courses (id, title, initial_prompt, user_id)
select '7d1c0b5e-2f4a-4c3b-9a1d-0e5f6a7b8c9d',
       'XSS test <img src=x onerror="alert(''course-title'')">',
       'Temporary course for the XSS test <script>alert(''prompt'')</script>',
       id from users where email = 'biod-temp@example.invalid';

insert into topics (id, course_id, parent_id, title, description, position, explanation, sources)
values ('4b8e2c1a-9d3f-4e7a-8b6c-1f2e3d4c5b6a', '7d1c0b5e-2f4a-4c3b-9a1d-0e5f6a7b8c9d', null,
        'Topic <b onmouseover="alert(''topic-title'')">bold</b>',
        'Description <svg onload="alert(''description'')"></svg>', 0,
$md$# Lesson with XSS payloads

1. Raw image: <img src=x onerror="alert('lesson-img')">

2. Script: <script>alert('lesson-script')</script>

3. Iframe: <iframe src="https://example.com"></iframe>

4. Markdown link: [click me](javascript:alert('lesson-link'))

5. Markdown image: ![picture](javascript:alert('lesson-image'))

6. Data link: [data](data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==)

7. Normal link: [example](https://example.com)

8. Math with \href: $\href{javascript:alert('katex')}{x}$
$md$,
'[{"kind":"web","title":"Source with javascript: address","url":"javascript:alert(''source'')"},
  {"kind":"web","title":"Normal source","url":"https://example.com"}]'::jsonb);
