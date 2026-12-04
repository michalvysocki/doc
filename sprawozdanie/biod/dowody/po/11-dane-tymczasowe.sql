-- Tymczasowe dane do walidacji HTML i konsoli (krok 11). Tylko konto biod-temp@example.invalid.
insert into courses (id, title, initial_prompt, user_id)
select '7d1c0b5e-2f4a-4c3b-9a1d-0e5f6a7b8c9d', 'Temporary course: Python basics',
       'Temporary course for HTML validation', id
from users where email = 'biod-temp@example.invalid';

insert into topics (id, course_id, parent_id, title, description, position, explanation, sources) values
('4b8e2c1a-9d3f-4e7a-8b6c-1f2e3d4c5b6a', '7d1c0b5e-2f4a-4c3b-9a1d-0e5f6a7b8c9d', null,
 'Variables', 'Names that point to values', 0,
$md$# Variables

A **variable** is a name for a value. See [Python docs](https://docs.python.org/3/).

```python
x = 5
print(x * 2)
```

| Type | Example |
|------|---------|
| int  | `5`     |
| str  | `"hi"`  |

The area of a circle is $A = \pi r^2$.

$$
\sum_{i=1}^{n} i = \frac{n(n+1)}{2}
$$
$md$,
'[{"kind":"web","title":"Python docs","url":"https://docs.python.org/3/"}]'::jsonb),
('5c9f3d2b-0e4a-4f8b-9c7d-2a3b4c5d6e7f', '7d1c0b5e-2f4a-4c3b-9a1d-0e5f6a7b8c9d', null,
 'Functions', 'Reusable blocks of code', 1,
$md$# Functions

Use `def` to define a function.
$md$, '[]'::jsonb),
('6d0a4e3c-1f5b-4a9c-8d8e-3b4c5d6e7f80', '7d1c0b5e-2f4a-4c3b-9a1d-0e5f6a7b8c9d',
 '5c9f3d2b-0e4a-4f8b-9c7d-2a3b4c5d6e7f', 'Arguments', 'Values passed to a function', 0,
$md$# Arguments

A function can take arguments.
$md$, '[]'::jsonb);

insert into topic_links (from_topic_id, to_topic_id)
values ('5c9f3d2b-0e4a-4f8b-9c7d-2a3b4c5d6e7f', '4b8e2c1a-9d3f-4e7a-8b6c-1f2e3d4c5b6a');

insert into tasks (id, topic_id, position, question, grading_notes, review_due_at) values
('8e1b5f4d-2a6c-4b0d-9e9f-4c5d6e7f8091', '4b8e2c1a-9d3f-4e7a-8b6c-1f2e3d4c5b6a', 0,
 'What does `x = 5` do?', 'Assigns 5 to x.', now() - interval '1 day'),
('9f2c6a5e-3b7d-4c1e-8f0a-5d6e7f809102', '5c9f3d2b-0e4a-4f8b-9c7d-2a3b4c5d6e7f', 0,
 'Write a function that returns its argument doubled.', 'def f(x): return 2*x', null),
('a03d7b6f-4c8e-4d2f-9a1b-6e7f8091a2b3', '6d0a4e3c-1f5b-4a9c-8d8e-3b4c5d6e7f80', 0,
 'What is an argument?', 'A value passed to a function.', null);
