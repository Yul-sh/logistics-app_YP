-- 3. Заполняем данными 
 
 INSERT INTO users (full_name, role, login, password_hash) VALUES 
 ('Администратор Иванов', 'администратор', 'admin', 'e6b87050bfcb8143fcb8c9d2ce21143c63b34125'), 
 ('Логист Петров', 'логист', 'logist', 'e6b87050bfcb8143fcb8c9d2ce21143c63b34125'), 
 ('Сергей Викторович', 'руководитель', 'director', 'e6b87050bfcb8143fcb8c9d2ce21143c63b34125'); 
 
 INSERT INTO clients (name, contact_info) VALUES 
 ('ООО "СтройМатериалы"', 'stroy@material.ru, +74951112233'), 
 ('ИП Сидоров А.В.', 'sidorov.av@mail.ru, +79034445566'), 
 ('АО "ТехноЛогистика"', 'info@techno-logistics.ru, +78127778899'); 
 
 INSERT INTO vehicles (brand, model, license_plate, capacity_tons, status, last_maintenance_date, next_maintenance_km, mileage) VALUES 
 ('Volvo', 'FH16', 'А123ВС77', 25.00, 'свободен', '2025-11-10', 150000, 142300), 
 ('Mercedes-Benz', 'Actros', 'Б456ДЕ77', 20.50, 'в рейсе', '2025-12-01', 160000, 158700), 
 ('Kamaz', '6520', 'В789ЖЗ77', 18.00, 'на ремонте', '2026-01-15', 120000, 119800), 
 ('Scania', 'R500', 'Г012ИК77', 22.00, 'свободен', '2025-10-20', 145000, 139000); 
 
 INSERT INTO drivers (full_name, phone, experience_years, current_route_id) VALUES 
 ('Иванов Сергей Петрович', '+79001112233', 10, NULL), 
 ('Петров Дмитрий Алексеевич', '+79004445566', 6, NULL), 
 ('Сидорова Елена Владимировна', '+79007778899', 8, NULL); 
 
 INSERT INTO orders (client_id, cargo_description, weight_tons, route_from, route_to, departure_date, arrival_date, cost, status) VALUES 
 (1, 'Цемент, мешки', 12.50, 'Москва', 'Санкт-Петербург', '2026-02-01', '2026-02-03', 45000.00, 'доставлен'), 
 (2, 'Мебель офисная', 3.20, 'Екатеринбург', 'Новосибирск', '2026-02-05', '2026-02-08', 28000.00, 'в пути'), 
 (3, 'Электроника', 1.80, 'Казань', 'Ростов-на-Дону', '2026-02-10', NULL, 32000.00, 'назначен'), 
 (1, 'Кирпич строительный', 15.00, 'Москва', 'Воронеж', '2026-01-25', '2026-01-27', 38000.00, 'доставлен'), 
 (2, 'Оборудование промышленное', 8.70, 'Самара', 'Челябинск', '2026-02-12', NULL, 52000.00, 'создан'); 
 
 INSERT INTO routes (order_id, driver_id, vehicle_id, start_time, end_time, status) VALUES 
 (1, 1, 1, '2026-02-01 08:00:00', '2026-02-03 17:30:00', 'выполнен'), 
 (2, 2, 2, '2026-02-05 09:00:00', NULL, 'в пути'), 
 (3, 3, 4, '2026-02-10 10:00:00', NULL, 'запланирован'), 
 (4, 1, 1, '2026-01-25 07:30:00', '2026-01-27 16:00:00', 'выполнен'), 
 (5, 2, 2, '2026-02-12 08:00:00', NULL, 'назначен'); 
 
 UPDATE drivers SET current_route_id = 2 WHERE driver_id = 2; 
 UPDATE drivers SET current_route_id = 3 WHERE driver_id = 3; 
 
 INSERT INTO revenues (order_id, amount, currency) VALUES 
 (1, 45000.00, 'RUB'), 
 (2, 28000.00, 'RUB'), 
 (3, 32000.00, 'RUB'), 
 (4, 38000.00, 'RUB'), 
 (5, 52000.00, 'RUB'); 
 
 INSERT INTO route_sheets (route_id, printed_at, printed_by, file_path) VALUES 
 (1, '2026-02-01 07:45:00', 1, '/reports/route_sheet_1.pdf'), 
 (2, '2026-02-05 08:50:00', 1, '/reports/route_sheet_2.pdf'), 
 (4, '2026-01-25 07:20:00', 1, '/reports/route_sheet_4.pdf'); 
 
 INSERT INTO notification (user_id, message, type, is_read) VALUES 
 (1, 'Требуется ТО для автомобиля Kamaz 6520 (В789ЖЗ77)', 'техобслуживание', FALSE), 
 (2, 'Новый заказ от ООО "СтройМатериалы" назначен на вас', 'новый заказ', FALSE), 
 (3, 'Отчёт за январь готов к просмотру', 'отчёт готов', TRUE); 
 
 INSERT INTO order_status_history (order_id, old_status, new_status, changed_by, changed_at) VALUES 
 (1, 'создан', 'назначен', 1, '2026-01-30 14:20:00'), 
 (1, 'назначен', 'в пути', 2, '2026-02-01 08:05:00'), 
 (1, 'в пути', 'доставлен', 1, '2026-02-03 17:35:00'), 
 (2, 'создан', 'назначен', 1, '2026-02-04 16:00:00'), 
 (2, 'назначен', 'в пути', 2, '2026-02-05 09:10:00');
