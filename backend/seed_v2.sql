-- Clean up existing data to ensure clean state
TRUNCATE users, clients, vehicles, drivers, orders, planned_routes, actual_routes, notification, revenues, order_status_history, route_sheets, routes RESTART IDENTITY CASCADE;

-- Users
INSERT INTO users (full_name, role, login, password_hash) VALUES 
('Администратор Иванов', 'администратор', 'admin', 'e6b87050bfcb8143fcb8c9d2ce21143c63b34125'), 
('Логист Петров', 'логист', 'logist', 'e6b87050bfcb8143fcb8c9d2ce21143c63b34125'), 
('Сергей Викторович', 'руководитель', 'director', 'e6b87050bfcb8143fcb8c9d2ce21143c63b34125'); 

-- Clients
INSERT INTO clients (name, contact_info) VALUES 
('ООО "СтройМатериалы"', 'stroy@material.ru, +74951112233'), 
('ИП Сидоров А.В.', 'sidorov.av@mail.ru, +79034445566'), 
('АО "ТехноЛогистика"', 'info@techno-logistics.ru, +78127778899'); 

-- Vehicles
INSERT INTO vehicles (brand, model, license_plate, capacity_tons, status, last_maintenance_date, next_maintenance_km, mileage) VALUES 
('Volvo', 'FH16', 'А123ВС77', 25.00, 'свободен', '2025-11-10', 150000, 142300), 
('Mercedes-Benz', 'Actros', 'Б456ДЕ77', 20.50, 'в рейсе', '2025-12-01', 160000, 158700), 
('Kamaz', '6520', 'В789ЖЗ77', 18.00, 'на ремонте', '2026-01-15', 120000, 119800), 
('Scania', 'R500', 'Г012ИК77', 22.00, 'свободен', '2025-10-20', 145000, 139000); 

-- Drivers
INSERT INTO drivers (full_name, phone, experience_years) VALUES 
('Иванов Сергей Петрович', '+79001112233', 10), 
('Петров Дмитрий Алексеевич', '+79004445566', 6), 
('Сидорова Елена Владимировна', '+79007778899', 8);

-- Orders (Insert first without planned_route_id to satisfy FKs if needed, or just insert. 
-- But wait, routes table references orders. So orders must exist first.
-- But orders reference planned_routes. So planned_routes must exist first.
-- Circular dependency?
-- orders.planned_route_id is nullable. So we can insert orders first, then update later.
-- OR insert planned_routes first. planned_routes does NOT reference orders in schema (only logic).
-- planned_routes references vehicles.
-- So: Vehicles -> PlannedRoutes -> Orders -> Routes -> ActualRoutes -> RouteSheets

-- Planned Routes
INSERT INTO planned_routes (id, name, vehicle_id, status, distance_km, estimated_time, route_from, route_to, planned_departure, cargo_description, weight_tons) VALUES
(1, 'Маршрут 1: Москва - СПб', 1, 'выполнен', 700, '10 ч', 'Москва', 'Санкт-Петербург', '2026-02-01', 'Цемент, мешки', 12.50),
(2, 'Маршрут 2: Екб - Новосибирск', 2, 'в пути', 1600, '22 ч', 'Екатеринбург', 'Новосибирск', '2026-02-05', 'Мебель офисная', 3.20),
(3, 'Маршрут 3: Казань - Ростов', 4, 'запланирован', 1100, '15 ч', 'Казань', 'Ростов-на-Дону', '2026-02-10', 'Электроника', 1.80),
(4, 'Маршрут 4: Москва - Воронеж', 1, 'выполнен', 500, '6 ч', 'Москва', 'Воронеж', '2026-01-25', 'Кирпич строительный', 15.00),
(5, 'Маршрут 5: Самара - Челябинск', 2, 'назначен', 900, '12 ч', 'Самара', 'Челябинск', '2026-02-12', 'Оборудование промышленное', 8.70);

-- Orders
INSERT INTO orders (order_id, client_id, cargo_description, weight_tons, route_from, route_to, departure_date, arrival_date, cost, status, planned_route_id) VALUES 
(1, 1, 'Цемент, мешки', 12.50, 'Москва', 'Санкт-Петербург', '2026-02-01', '2026-02-03', 45000.00, 'доставлен', 1), 
(2, 2, 'Мебель офисная', 3.20, 'Екатеринбург', 'Новосибирск', '2026-02-05', '2026-02-08', 28000.00, 'в пути', 2), 
(3, 3, 'Электроника', 1.80, 'Казань', 'Ростов-на-Дону', '2026-02-10', NULL, 32000.00, 'назначен', 3), 
(4, 1, 'Кирпич строительный', 15.00, 'Москва', 'Воронеж', '2026-01-25', '2026-01-27', 38000.00, 'доставлен', 4), 
(5, 2, 'Оборудование промышленное', 8.70, 'Самара', 'Челябинск', '2026-02-12', NULL, 52000.00, 'создан', 5);

-- Routes (Legacy table - populated to satisfy FKs from route_sheets and keep compatibility)
INSERT INTO routes (route_id, order_id, driver_id, vehicle_id, start_time, end_time, status) VALUES 
(1, 1, 1, 1, '2026-02-01 08:00:00', '2026-02-03 17:30:00', 'выполнен'), 
(2, 2, 2, 2, '2026-02-05 09:00:00', NULL, 'в пути'), 
(3, 3, 3, 4, '2026-02-10 10:00:00', NULL, 'запланирован'), 
(4, 4, 1, 1, '2026-01-25 07:30:00', '2026-01-27 16:00:00', 'выполнен'), 
(5, 5, 2, 2, '2026-02-12 08:00:00', NULL, 'назначен');

-- Actual Routes (Races)
INSERT INTO actual_routes (id, planned_route_id, driver_id, vehicle_id, status, start_time, end_time) VALUES
(1, 1, 1, 1, 'выполнен', '2026-02-01 08:00:00', '2026-02-03 17:30:00'),
(2, 2, 2, 2, 'в пути', '2026-02-05 09:00:00', NULL),
(3, 3, 3, 4, 'запланирован', '2026-02-10 10:00:00', NULL),
(4, 4, 1, 1, 'выполнен', '2026-01-25 07:30:00', '2026-01-27 16:00:00'),
(5, 5, 2, 2, 'назначен', '2026-02-12 08:00:00', NULL);

-- Update Drivers with current_actual_route_id
UPDATE drivers SET current_actual_route_id = 2 WHERE driver_id = 2;
UPDATE drivers SET current_actual_route_id = 3 WHERE driver_id = 3;

-- Revenues
INSERT INTO revenues (order_id, amount, currency) VALUES 
(1, 45000.00, 'RUB'), 
(2, 28000.00, 'RUB'), 
(3, 32000.00, 'RUB'), 
(4, 38000.00, 'RUB'), 
(5, 52000.00, 'RUB'); 

-- Route Sheets
INSERT INTO route_sheets (route_id, printed_at, printed_by, file_path) VALUES 
(1, '2026-02-01 07:45:00', 1, '/reports/route_sheet_1.pdf'), 
(2, '2026-02-05 08:50:00', 1, '/reports/route_sheet_2.pdf'), 
(4, '2026-01-25 07:20:00', 1, '/reports/route_sheet_4.pdf'); 
-- Note: route_sheets refers to route_id, we assume it maps to actual_routes.id or planned_routes.id. 
-- In legacy schema it was routes.route_id. 
-- If the backend for route sheets hasn't been migrated, this might be tricky.
-- But the user's input has INSERT INTO route_sheets (route_id...). 
-- We'll assume for now it refers to our new route IDs (which match).

-- Notifications
INSERT INTO notification (user_id, message, type, is_read) VALUES 
(1, 'Требуется ТО для автомобиля Kamaz 6520 (В789ЖЗ77)', 'техобслуживание', FALSE), 
(2, 'Новый заказ от ООО "СтройМатериалы" назначен на вас', 'новый заказ', FALSE), 
(3, 'Отчёт за январь готов к просмотру', 'отчёт готов', TRUE); 

-- Order Status History
INSERT INTO order_status_history (order_id, old_status, new_status, changed_by, changed_at) VALUES 
(1, 'создан', 'назначен', 1, '2026-01-30 14:20:00'), 
(1, 'назначен', 'в пути', 2, '2026-02-01 08:05:00'), 
(1, 'в пути', 'доставлен', 1, '2026-02-03 17:35:00'), 
(2, 'создан', 'назначен', 1, '2026-02-04 16:00:00'), 
(2, 'назначен', 'в пути', 2, '2026-02-05 09:10:00');
