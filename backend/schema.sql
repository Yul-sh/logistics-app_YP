-- 1. Создаём таблицы в правильном порядке 
CREATE TABLE IF NOT EXISTS users ( 
    user_id SERIAL PRIMARY KEY, 
    full_name VARCHAR(100) NOT NULL, 
    role VARCHAR(20) NOT NULL, 
    login VARCHAR(50) UNIQUE NOT NULL, 
    password_hash VARCHAR(255) NOT NULL 
); 

CREATE TABLE IF NOT EXISTS clients ( 
    client_id SERIAL PRIMARY KEY, 
    name VARCHAR(150) NOT NULL, 
    phone VARCHAR(50),
    email VARCHAR(100),
    contact_info TEXT 
); 

CREATE TABLE IF NOT EXISTS vehicles ( 
    vehicle_id SERIAL PRIMARY KEY, 
    brand VARCHAR(50), 
    model VARCHAR(50), 
    license_plate VARCHAR(20) UNIQUE, 
    capacity_tons DECIMAL(5,2) CHECK (capacity_tons > 0), 
    status VARCHAR(20) NOT NULL, 
    last_maintenance_date DATE, 
    next_maintenance_km INT CHECK (next_maintenance_km >= 0), 
    mileage INT CHECK (mileage >= 0) 
); 

CREATE TABLE IF NOT EXISTS drivers ( 
    driver_id SERIAL PRIMARY KEY, 
    full_name VARCHAR(100) NOT NULL, 
    phone VARCHAR(20), 
    experience_years INT CHECK (experience_years >= 0), 
    current_route_id INT 
); 

CREATE TABLE IF NOT EXISTS orders ( 
    order_id SERIAL PRIMARY KEY, 
    client_id INT NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE, 
    cargo_description TEXT, 
    weight_tons DECIMAL(6,2) CHECK (weight_tons >= 0), 
    route_from VARCHAR(100) NOT NULL, 
    route_to VARCHAR(100) NOT NULL, 
    distance_km INT CHECK (distance_km >= 0),
    departure_date DATE NOT NULL, 
    arrival_date DATE, 
    cost DECIMAL(10,2) CHECK (cost >= 0), 
    status VARCHAR(20) NOT NULL, 
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP 
); 

CREATE TABLE IF NOT EXISTS routes ( 
    route_id SERIAL PRIMARY KEY, 
    order_id INT NOT NULL REFERENCES orders(order_id) ON DELETE RESTRICT, 
    driver_id INT NOT NULL REFERENCES drivers(driver_id) ON DELETE RESTRICT, 
    vehicle_id INT NOT NULL REFERENCES vehicles(vehicle_id) ON DELETE RESTRICT, 
    start_time TIMESTAMP WITHOUT TIME ZONE NOT NULL, 
    end_time TIMESTAMP WITHOUT TIME ZONE, 
    status VARCHAR(20) NOT NULL, 
    CHECK (end_time IS NULL OR end_time >= start_time) 
); 

-- Связываем водителей с маршрутами (после создания обеих таблиц) 
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_drivers_current_route') THEN
        ALTER TABLE drivers 
        ADD CONSTRAINT fk_drivers_current_route 
        FOREIGN KEY (current_route_id) REFERENCES routes(route_id) ON DELETE SET NULL;
    END IF;
END $$; 

CREATE TABLE IF NOT EXISTS notification ( 
    notification_id SERIAL PRIMARY KEY, 
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE, 
    message TEXT NOT NULL, 
    type VARCHAR(30) NOT NULL, 
    is_read BOOLEAN DEFAULT FALSE, 
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP 
); 

CREATE TABLE IF NOT EXISTS route_sheets ( 
    sheet_id SERIAL PRIMARY KEY, 
    route_id INT NOT NULL REFERENCES routes(route_id) ON DELETE CASCADE, 
    printed_at TIMESTAMP WITHOUT TIME ZONE NOT NULL, 
    printed_by INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT, 
    file_path VARCHAR(255) NOT NULL 
); 

CREATE TABLE IF NOT EXISTS revenues ( 
    revenue_id SERIAL PRIMARY KEY, 
    order_id INT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE, 
    amount DECIMAL(10,2) NOT NULL CHECK (amount >= 0), 
    currency VARCHAR(3) NOT NULL DEFAULT 'RUB', 
    recorded_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP 
); 

CREATE TABLE IF NOT EXISTS order_status_history ( 
    history_id SERIAL PRIMARY KEY, 
    order_id INT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE, 
    old_status VARCHAR(20) NOT NULL, 
    new_status VARCHAR(20) NOT NULL, 
    changed_by INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT, 
    changed_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP 
); 

-- 2. Индексы 
CREATE INDEX IF NOT EXISTS idx_orders_client_id ON orders(client_id); 
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status); 
CREATE INDEX IF NOT EXISTS idx_routes_order_id ON routes(order_id); 
CREATE INDEX IF NOT EXISTS idx_routes_driver_id ON routes(driver_id); 
CREATE INDEX IF NOT EXISTS idx_routes_vehicle_id ON routes(vehicle_id); 
CREATE INDEX IF NOT EXISTS idx_revenues_order_id ON revenues(order_id); 
CREATE INDEX IF NOT EXISTS idx_order_status_history_order_id ON order_status_history(order_id); 
CREATE INDEX IF NOT EXISTS idx_notification_user_id ON notification(user_id); 
CREATE INDEX IF NOT EXISTS idx_route_sheets_route_id ON route_sheets(route_id);
