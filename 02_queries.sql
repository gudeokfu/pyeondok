-- 편독 | TiDB Cloud | 구축된 pyeondok_demo에서 한 문장씩 실행
USE pyeondok_demo;

-- Q1. 제목과 저자로 작품을 찾아 매체와 이용처를 확인
SELECT w.title, w.author, e.format_code, e.volume_label,
       p.provider_name, a.access_type, a.source_url
FROM works w JOIN editions e ON w.work_id=e.work_id
JOIN access_links a ON e.edition_id=a.edition_id
JOIN providers p ON p.provider_id=a.provider_id
WHERE w.title='불편한 편의점' AND w.author='김호연'
ORDER BY e.edition_id, a.link_id;

-- Q2. 매체별 중복 제거 작품 수와 링크 수
SELECT format_code, COUNT(DISTINCT work_id) AS works_n,
 COUNT(DISTINCT CASE WHEN priority_no=1 THEN work_id END) AS member_n,
 COUNT(*) AS links_n
FROM reading_routes
GROUP BY format_code ORDER BY works_n DESC;

-- Q3. 같은 작품에 오디오북 링크가 없을 때 대체 경로 조회
SELECT r.title, r.format_code, r.volume_label, r.provider_name,
       r.source_url
FROM reading_routes r
WHERE r.title='아몬드' AND r.author='손원평'
 AND r.format_code <> '오디오북'
 AND NOT EXISTS (SELECT 1 FROM reading_routes x
   WHERE x.work_id=r.work_id AND x.format_code='오디오북')
ORDER BY r.priority_no, r.edition_id, r.link_id;

-- Q4. 통합 검산
SELECT (SELECT COUNT(*) FROM works) AS works_n,
 COUNT(DISTINCT work_id) AS linked_works,
 COUNT(*) AS routes_n, COUNT(DISTINCT link_id) AS unique_links
FROM reading_routes;

-- Q5. 회원 대출 경로를 한 번 이상 보유한 고유 작품 수
SELECT COUNT(DISTINCT work_id) AS member_works
FROM reading_routes WHERE priority_no=1
 AND format_code IN ('전자책','오디오북');

-- 실제 정의 확인
SHOW CREATE TABLE loan_stats;
SHOW CREATE VIEW reading_routes;

-- Q6. 화면별 등록 조합 검산. 숫자 1은 등록된 경로가 있음을 나타낸다.
WITH flags AS (
 SELECT w.work_id,
 MAX(CASE WHEN r.format_code='전자책' THEN 1 ELSE 0 END) AS ebook,
 MAX(CASE WHEN r.format_code='오디오북' THEN 1 ELSE 0 END) AS audio
 FROM works w LEFT JOIN reading_routes r ON w.work_id=r.work_id
 GROUP BY w.work_id
)
SELECT ebook,audio,COUNT(*) AS works_n FROM flags
GROUP BY ebook,audio ORDER BY ebook DESC,audio DESC;
